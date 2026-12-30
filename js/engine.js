/* Micro Studio — 4호기 Geometric Coaster & Wall Art SVG Engine
 * Pure vector geometry (zero clip-paths, zero proprietary fonts, zero unintended overlaps)
 * Cut Layer: #ff0000 | Engrave Layer: #0055ff | Optional Print Guide: #334155
 * Preview vs Export dual stroke mapping (matching 1호기 Laser Cut Box standard)
 */
(function (global) {
  'use strict';

  const MM_PER_IN = 25.4;
  const PI = Math.PI;
  const TAU = Math.PI * 2;
  const STAR_INNER_RATIO = 0.50; // balanced 5-point star ornament ratio (strong wooden points)

  const SHEET_SIZES = {
    a4: { w: 210, h: 297 },
    letter: { w: 215.9, h: 279.4 },
  };

  function f(n) {
    return Number(n).toFixed(3).replace(/\.?0+$/, '') || '0';
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function rotPt(x, y, cx, cy, rad) {
    if (!rad) return [x, y];
    const dx = x - cx;
    const dy = y - cy;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }

  function polygonPoints(cx, cy, r, sides, startAngle) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = startAngle + (TAU / sides) * i;
      pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
    }
    return pts.join(' ');
  }

  /**
   * 5-pointed star vertices pointing straight up (-PI/2), ordered in positive screen orientation (CW on screen).
   */
  function getStarVertices(cx, cy, outerR, innerRatio) {
    const verts = [];
    const rIn = outerR * innerRatio;
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (PI / 5) * i;
      const r = i % 2 === 0 ? outerR : rIn;
      verts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return verts;
  }

  /**
   * Signed polygon area (positive in screen coords +X right / +Y down when vertices go CW).
   */
  function polySignedArea(pts) {
    let a = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % n];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
  }

  function ensurePositivePoly(pts) {
    return polySignedArea(pts) < 0 ? pts.slice().reverse() : pts;
  }

  /**
   * Sutherland-Hodgman convex polygon clipper:
   * Clips `subject` polygon against `clipPoly` (both positive screen orientation).
   */
  function clipConvexPoly(subject, clipPoly) {
    let output = subject;
    for (let i = 0; i < clipPoly.length && output.length >= 3; i++) {
      const a = clipPoly[i];
      const b = clipPoly[(i + 1) % clipPoly.length];
      const ex = b[0] - a[0];
      const ey = b[1] - a[1];
      const input = output;
      output = [];

      const inside = (p) => (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) >= -1e-6;
      const intersect = (p1, p2) => {
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const denom = ex * dy - ey * dx;
        if (Math.abs(denom) < 1e-10) return p1;
        const t = (ex * (a[1] - p1[1]) - ey * (a[0] - p1[0])) / denom;
        return [p1[0] + t * dx, p1[1] + t * dy];
      };

      for (let j = 0; j < input.length; j++) {
        const curr = input[j];
        const prev = input[(j + input.length - 1) % input.length];
        const currIn = inside(curr);
        const prevIn = inside(prev);
        if (currIn) {
          if (!prevIn) output.push(intersect(prev, curr));
          output.push(curr);
        } else if (prevIn) {
          output.push(intersect(prev, curr));
        }
      }
    }
    return output;
  }

  /**
   * True equidistant parallel corner radius for Rounded Square at any insetMm.
   * Used identically by buildFrameElement, isPointInsideFrame, and getFrameClipPieces
   * so corners stay 100% parallel and ZERO lines ever poke outside!
   */
  function getSquareCornerRadius(sizeMm, insetMm) {
    const half = Math.max(2, sizeMm / 2 - insetMm);
    const baseRx = Math.min(sizeMm * 0.12, 16);
    return clamp(baseRx - insetMm, 0.5, half * 0.48);
  }

  /**
   * Build disjoint positive-oriented convex pieces covering ANY outer frame inset by `insetMm`.
   * - Circle / Hexagon / Octagon / Rounded Square: 1 single convex piece
   * - 5-Point Star: 6 disjoint convex pieces (central pentagon + 5 star tip triangles)
   */
  function getFrameClipPieces(cx, cy, sizeMm, shape, insetMm) {
    if (shape === 'circle') {
      const r = Math.max(2, sizeMm / 2 - insetMm);
      const segs = 72;
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = (TAU / segs) * i;
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
      return [ensurePositivePoly(pts)];
    }

    if (shape === 'hexagon') {
      const apothem = Math.max(2, (sizeMm / 2) * Math.cos(PI / 6) - insetMm);
      const rCirc = apothem / Math.cos(PI / 6);
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (TAU / 6) * i;
        pts.push([cx + rCirc * Math.cos(a), cy + rCirc * Math.sin(a)]);
      }
      return [ensurePositivePoly(pts)];
    }

    if (shape === 'octagon') {
      const apothem = Math.max(2, sizeMm / 2 - insetMm);
      const rCirc = apothem / Math.cos(PI / 8);
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = PI / 8 + (TAU / 8) * i;
        pts.push([cx + rCirc * Math.cos(a), cy + rCirc * Math.sin(a)]);
      }
      return [ensurePositivePoly(pts)];
    }

    if (shape === 'square') {
      const half = Math.max(2, sizeMm / 2 - insetMm);
      const rx = getSquareCornerRadius(sizeMm, insetMm);
      const corners = [
        [cx + half - rx, cy - half + rx, -PI / 2, 0],
        [cx + half - rx, cy + half - rx, 0, PI / 2],
        [cx - half + rx, cy + half - rx, PI / 2, PI],
        [cx - half + rx, cy - half + rx, PI, PI * 1.5],
      ];
      const pts = [];
      const arcSteps = 10;
      for (const [ccx, ccy, a0, a1] of corners) {
        for (let k = 0; k <= arcSteps; k++) {
          const a = a0 + ((a1 - a0) * k) / arcSteps;
          pts.push([ccx + rx * Math.cos(a), ccy + rx * Math.sin(a)]);
        }
      }
      return [ensurePositivePoly(pts)];
    }

    if (shape === 'star') {
      const outerR = sizeMm / 2;
      const apothem = getStarEdgeApothem(outerR);
      const scale = clamp((apothem - insetMm) / apothem, 0.12, 1);
      const v = getStarVertices(cx, cy, outerR * scale, STAR_INNER_RATIO);
      // 1 central pentagon + 5 star tip triangles (disjoint union; shared chords cancel on merge!)
      const pieces = [
        ensurePositivePoly([v[1], v[3], v[5], v[7], v[9]]),
      ];
      for (let k = 0; k < 5; k++) {
        const prevIn = v[(2 * k + 9) % 10];
        const tip = v[2 * k];
        const nextIn = v[(2 * k + 1) % 10];
        pieces.push(ensurePositivePoly([prevIn, tip, nextIn]));
      }
      return pieces;
    }

    return [];
  }

  /**
   * Clip a single convex cell polygon against a union of disjoint convex pieces,
   * canceling opposite shared interior chords so concave Star trims have ZERO internal seams!
   */
  function clipCellToFramePieces(cellPoly, pieces, minAreaMm2) {
    const subj = ensurePositivePoly(cellPoly);
    if (pieces.length === 1) {
      const clipped = clipConvexPoly(subj, pieces[0]);
      if (clipped.length < 3 || Math.abs(polySignedArea(clipped)) < minAreaMm2) return [];
      return [clipped];
    }

    // Multiple disjoint convex pieces (Star): clip against each, cancel shared interior chords
    const subPolys = [];
    for (let i = 0; i < pieces.length; i++) {
      const c = clipConvexPoly(subj, pieces[i]);
      if (c.length >= 3 && Math.abs(polySignedArea(c)) > 0.02) {
        subPolys.push(c);
      }
    }
    if (subPolys.length === 0) return [];
    if (subPolys.length === 1) {
      return Math.abs(polySignedArea(subPolys[0])) >= minAreaMm2 ? [subPolys[0]] : [];
    }

    // Robust spatial vertex welding (0.06mm tolerance) so shared interior chords ALWAYS cancel cleanly!
    const weldPts = [];
    const weldId = (p) => {
      for (let i = 0; i < weldPts.length; i++) {
        if (Math.hypot(weldPts[i][0] - p[0], weldPts[i][1] - p[1]) <= 0.06) {
          return i;
        }
      }
      weldPts.push(p);
      return weldPts.length - 1;
    };

    const edgeMap = new Map();

    for (const poly of subPolys) {
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i];
        const p2 = poly[(i + 1) % poly.length];
        if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 0.04) continue;
        const u = weldId(p1);
        const v = weldId(p2);
        if (u === v) continue;
        const revKey = `${v}|${u}`;
        const fwdKey = `${u}|${v}`;
        if (edgeMap.has(revKey)) {
          edgeMap.delete(revKey);
        } else {
          edgeMap.set(fwdKey, [u, v]);
        }
      }
    }

    // Build adjacency and walk closed boundary loop(s)
    const nextOf = new Map();
    for (const [u, v] of edgeMap.values()) {
      if (!nextOf.has(u)) nextOf.set(u, []);
      nextOf.get(u).push(v);
    }

    const used = new Set();
    const loops = [];
    for (const [fwdKey, [startU, startV]] of edgeMap.entries()) {
      if (used.has(fwdKey)) continue;
      const loop = [weldPts[startU]];
      used.add(fwdKey);
      let curr = startV;
      let guard = 0;
      while (curr !== startU && guard < 160) {
        loop.push(weldPts[curr]);
        const cands = nextOf.get(curr) || [];
        let found = null;
        for (const nxt of cands) {
          const ek = `${curr}|${nxt}`;
          if (!used.has(ek)) {
            used.add(ek);
            found = nxt;
            break;
          }
        }
        if (found === null) break;
        curr = found;
        guard++;
      }
      if (curr === startU && loop.length >= 3 && Math.abs(polySignedArea(loop)) >= minAreaMm2) {
        loops.push(loop);
      }
    }
    return loops;
  }

  function polyIsTinySliver(pts) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return (maxX - minX) < 1.3 || (maxY - minY) < 1.3;
  }

  function ptsToSvgAttr(pts) {
    return pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  }

  /**
   * Sample a cubic Bezier curve into a polyline array of [x, y] points.
   */
  function sampleCubic(p0, p1, p2, p3, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      pts.push([x, y]);
    }
    return pts;
  }

  /**
   * Universal pure-vector polyline clipper against ANY outer frame (Circle, Hex, Oct, Square, 5-Point Star).
   * Subdivides long segments and locates exact boundary crossings via binary search (< 0.002mm accuracy).
   * Produces pure native SVG <path> strings with ZERO <clipPath>!
   */
  function clipPolylineToFramePaths(rawPts, closed, cx, cy, sizeMm, shape, insetMm) {
    if (!rawPts || rawPts.length < 2) return [];
    const pts = closed ? rawPts.concat([rawPts[0]]) : rawPts;

    // Subdivide any long segment (> 1.8mm) so concave star notches are never skipped
    const dense = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const subs = Math.max(1, Math.ceil(dist / 1.8));
      for (let k = 1; k <= subs; k++) {
        const t = k / subs;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }

    const isIn = (p) => isPointInsideFrame(p[0], p[1], cx, cy, sizeMm, shape, insetMm);

    function findCrossing(a, b, aIn) {
      let lo = 0, hi = 1;
      for (let iter = 0; iter < 11; iter++) {
        const mid = (lo + hi) * 0.5;
        const mp = [a[0] + (b[0] - a[0]) * mid, a[1] + (b[1] - a[1]) * mid];
        if (isIn(mp) === aIn) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) * 0.5;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }

    const runs = [];
    let curr = null;
    let prevIn = isIn(dense[0]);
    if (prevIn) curr = [dense[0]];

    for (let i = 1; i < dense.length; i++) {
      const a = dense[i - 1];
      const b = dense[i];
      const bIn = isIn(b);
      if (prevIn && bIn) {
        curr.push(b);
      } else if (prevIn && !bIn) {
        curr.push(findCrossing(a, b, true));
        if (curr.length >= 2) runs.push(curr);
        curr = null;
      } else if (!prevIn && bIn) {
        curr = [findCrossing(a, b, false), b];
      }
      prevIn = bIn;
    }
    if (curr && curr.length >= 2) runs.push(curr);

    // If closed loop stayed 100% inside, close cleanly with Z
    if (closed && runs.length === 1 && runs[0].length === dense.length) {
      const r = rawPts;
      let d = `M ${f(r[0][0])} ${f(r[0][1])}`;
      for (let i = 1; i < r.length; i++) d += ` L ${f(r[i][0])} ${f(r[i][1])}`;
      return [`<path d="${d} Z" />`];
    }

    // Merge wrap-around seam on closed curves when start & end both lie inside
    if (closed && runs.length >= 2) {
      const first = runs[0];
      const last = runs[runs.length - 1];
      const a = last[last.length - 1];
      const b = first[0];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) {
        runs[0] = last.concat(first.slice(1));
        runs.pop();
      }
    }

    const paths = [];
    for (const run of runs) {
      // Skip micro dust segments (< 0.8mm total length)
      let len = 0;
      for (let i = 1; i < run.length; i++) {
        len += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
      }
      if (len < 0.8) continue;
      let d = `M ${f(run[0][0])} ${f(run[0][1])}`;
      for (let i = 1; i < run.length; i++) {
        d += ` L ${f(run[i][0])} ${f(run[i][1])}`;
      }
      paths.push(`<path d="${d}" />`);
    }
    return paths;
  }

  function clipCircleToFramePaths(ccx, ccy, cr, cx, cy, sizeMm, shape, insetMm) {
    const segs = Math.max(48, Math.min(96, Math.round(cr * 2.2)));
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (TAU / segs) * i;
      pts.push([ccx + cr * Math.cos(a), ccy + cr * Math.sin(a)]);
    }
    return clipPolylineToFramePaths(pts, true, cx, cy, sizeMm, shape, insetMm);
  }

  function buildPetalPoints(cx, cy, angle, r0, r1, halfSpreadRad, bulge1, bulge2, c2Spread) {
    const base = [cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0];
    const tip = [cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1];
    const c1R = r0 + (r1 - r0) * bulge1;
    const c2R = r0 + (r1 - r0) * bulge2;
    const l1 = [cx + Math.cos(angle - halfSpreadRad) * c1R, cy + Math.sin(angle - halfSpreadRad) * c1R];
    const l2 = [cx + Math.cos(angle - halfSpreadRad * c2Spread) * c2R, cy + Math.sin(angle - halfSpreadRad * c2Spread) * c2R];
    const r2p = [cx + Math.cos(angle + halfSpreadRad * c2Spread) * c2R, cy + Math.sin(angle + halfSpreadRad * c2Spread) * c2R];
    const r1p = [cx + Math.cos(angle + halfSpreadRad) * c1R, cy + Math.sin(angle + halfSpreadRad) * c1R];
    const left = sampleCubic(base, l1, l2, tip, 16);
    const right = sampleCubic(tip, r2p, r1p, base, 16);
    return left.concat(right.slice(1, -1));
  }

  /**
   * Maximum circumradius needed for a radial pattern to fill ALL corners / star tips of the frame
   */
  function getFillOuterRadius(sizeMm, shape, insetMm) {
    const half = sizeMm / 2;
    if (shape === 'square') return Math.max(6, half * Math.SQRT2 - insetMm * 0.8);
    if (shape === 'octagon') return Math.max(6, half / Math.cos(PI / 8) - insetMm);
    return Math.max(6, half - insetMm);
  }

  /**
   * Exact point-to-segment distance
   */
  function distPointToSeg(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  /**
   * Standard ray-casting point-in-polygon
   */
  function pointInPolygon(px, py, verts) {
    let inside = false;
    for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
      const xi = verts[i][0], yi = verts[i][1];
      const xj = verts[j][0], yj = verts[j][1];
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /**
   * Perpendicular distance from center to each edge of the 5-pointed star
   */
  function getStarEdgeApothem(outerR) {
    const rIn = outerR * STAR_INNER_RATIO;
    const s36 = Math.sin(PI / 5);
    const c36 = Math.cos(PI / 5);
    const segLen = Math.hypot(rIn * s36, outerR - rIn * c36);
    return (outerR * rIn * s36) / segLen;
  }

  /**
   * Largest safe inscribed circle radius inside outer frame
   */
  function getInscribedRadius(sizeMm, shape) {
    const half = sizeMm / 2;
    if (shape === 'hexagon') return half * Math.cos(PI / 6);
    if (shape === 'star') return getStarEdgeApothem(half);
    return half;
  }

  function getTopEdgeDistance(sizeMm, shape) {
    const half = sizeMm / 2;
    if (shape === 'hexagon') return half * Math.cos(PI / 6);
    return half;
  }

  /**
   * Exact point-in-inset-shape test (clips Hex Hive & Triangular Grid cleanly to ANY frame incl. Star!)
   */
  function isPointInsideFrame(x, y, cx, cy, sizeMm, shape, insetMm) {
    const dx = x - cx;
    const dy = y - cy;
    const half = sizeMm / 2;

    if (shape === 'circle') {
      const r = Math.max(1, half - insetMm);
      return dx * dx + dy * dy <= r * r + 1e-4;
    }

    if (shape === 'square') {
      const s = Math.max(1, half - insetMm);
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ax > s || ay > s) return false;
      const rx = getSquareCornerRadius(sizeMm, insetMm);
      if (rx > 0 && ax > s - rx && ay > s - rx) {
        const cx2 = ax - (s - rx);
        const cy2 = ay - (s - rx);
        return cx2 * cx2 + cy2 * cy2 <= rx * rx + 1e-4;
      }
      return true;
    }

    if (shape === 'hexagon') {
      const apothem = Math.max(1, half * Math.cos(PI / 6) - insetMm);
      for (let i = 0; i < 6; i++) {
        const a = PI / 6 + (PI / 3) * i;
        if (dx * Math.cos(a) + dy * Math.sin(a) > apothem + 1e-4) return false;
      }
      return true;
    }

    if (shape === 'octagon') {
      const apothem = Math.max(1, half - insetMm);
      for (let i = 0; i < 8; i++) {
        const a = (PI / 4) * i;
        if (dx * Math.cos(a) + dy * Math.sin(a) > apothem + 1e-4) return false;
      }
      return true;
    }

    if (shape === 'star') {
      // Test strictly against the EXACT same mitered inset star polygon used by buildFrameElement & getFrameClipPieces
      // (prevents any arc/line from poking outside the 5 concave star notches!)
      const apothem = getStarEdgeApothem(half);
      const scale = clamp((apothem - insetMm) / apothem, 0.12, 1);
      const insetVerts = getStarVertices(cx, cy, half * scale, STAR_INNER_RATIO);
      return pointInPolygon(x, y, insetVerts);
    }

    return false;
  }

  /**
   * Build exact inset polygon for 5-pointed star (parallel edge offset)
   */
  function buildStarPolygonPoints(cx, cy, outerR, insetMm) {
    const apothem = getStarEdgeApothem(outerR);
    const scale = clamp((apothem - insetMm) / apothem, 0.15, 1);
    const verts = getStarVertices(cx, cy, outerR * scale, STAR_INNER_RATIO);
    return verts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  }

  function buildFrameElement(cx, cy, sizeMm, shape, insetMm) {
    const half = Math.max(2, sizeMm / 2 - insetMm);
    if (shape === 'circle') {
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(half)}" />`;
    }
    if (shape === 'square') {
      const s = half * 2;
      const rx = getSquareCornerRadius(sizeMm, insetMm);
      return `<rect x="${f(cx - half)}" y="${f(cy - half)}" width="${f(s)}" height="${f(s)}" rx="${f(rx)}" ry="${f(rx)}" />`;
    }
    if (shape === 'hexagon') {
      const apothem = Math.max(2, (sizeMm / 2) * Math.cos(PI / 6) - insetMm);
      const rCirc = apothem / Math.cos(PI / 6);
      return `<polygon points="${polygonPoints(cx, cy, rCirc, 6, 0)}" />`;
    }
    if (shape === 'octagon') {
      const apothem = Math.max(2, sizeMm / 2 - insetMm);
      const rCirc = apothem / Math.cos(PI / 8);
      return `<polygon points="${polygonPoints(cx, cy, rCirc, 8, PI / 8)}" />`;
    }
    if (shape === 'star') {
      return `<polygon points="${buildStarPolygonPoints(cx, cy, sizeMm / 2, insetMm)}" />`;
    }
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(half)}" />`;
  }

  /**
   * Shared center motif outer boundary radius — guarantees ZERO pattern lines poking into Center Motif!
   * When centerMotif === 'off', returns minimal center clearance (0 -> patterns radiate from center cleanly).
   */
  function getCenterBoundaryR(innerR, centerMotif, pattern) {
    if (centerMotif === 'off' || pattern === 'hexgrid' || pattern === 'trigrid' || pattern === 'sacred') return 0;
    if (centerMotif === 'open') return innerR * 0.22;
    if (centerMotif === 'star') return innerR * 0.16;
    return innerR * 0.14; // 'auto' rosette
  }

  function buildPetalPath(cx, cy, angle, r0, r1, halfSpreadRad) {
    const tipX = cx + Math.cos(angle) * r1;
    const tipY = cy + Math.sin(angle) * r1;
    const baseX = cx + Math.cos(angle) * r0;
    const baseY = cy + Math.sin(angle) * r0;

    const c1R = r0 + (r1 - r0) * 0.36;
    const c2R = r0 + (r1 - r0) * 0.72;

    const lx1 = cx + Math.cos(angle - halfSpreadRad * 0.92) * c1R;
    const ly1 = cy + Math.sin(angle - halfSpreadRad * 0.92) * c1R;
    const lx2 = cx + Math.cos(angle - halfSpreadRad * 0.56) * c2R;
    const ly2 = cy + Math.sin(angle - halfSpreadRad * 0.56) * c2R;

    const rx1 = cx + Math.cos(angle + halfSpreadRad * 0.92) * c1R;
    const ry1 = cy + Math.sin(angle + halfSpreadRad * 0.92) * c1R;
    const rx2 = cx + Math.cos(angle + halfSpreadRad * 0.56) * c2R;
    const ry2 = cy + Math.sin(angle + halfSpreadRad * 0.56) * c2R;

    return `M ${f(baseX)} ${f(baseY)} C ${f(lx1)} ${f(ly1)} ${f(lx2)} ${f(ly2)} ${f(tipX)} ${f(tipY)} C ${f(rx2)} ${f(ry2)} ${f(rx1)} ${f(ry1)} ${f(baseX)} ${f(baseY)} Z`;
  }

  /**
   * Pattern 1: Sacred Mandala Petals — supports optional outer ring & full-frame Edge Fill trimming.
   */
  function buildMandala(cx, cy, innerR, count, rings, rotRad, coreR, opts) {
    const out = [];
    const { showOuterRing, fillEdge, sizeMm, shape, clipInset } = opts;
    const petalLimitR = innerR * 0.965;
    const band = (petalLimitR - coreR) / rings;
    const halfSpread = (PI / count) * 0.88;

    for (let k = 0; k < rings; k++) {
      const rStart = k === 0 ? coreR : coreR + band * (k - 0.14);
      const rEnd = coreR + band * (k + 1);
      const phase = rotRad + (k % 2 === 1 ? PI / count : 0);

      for (let i = 0; i < count; i++) {
        const ang = phase + (TAU / count) * i;
        if (fillEdge) {
          const pts = buildPetalPoints(cx, cy, ang, rStart, rEnd, halfSpread * 0.92, 0.36, 0.72, 0.61);
          out.push(...clipPolylineToFramePaths(pts, true, cx, cy, sizeMm, shape, clipInset));
        } else {
          out.push(`<path d="${buildPetalPath(cx, cy, ang, rStart, rEnd, halfSpread)}" />`);
        }
        if (k === rings - 1 && (rEnd - rStart) > 4.5) {
          const beadR = rStart + (rEnd - rStart) * 0.56;
          const bx = cx + Math.cos(ang) * beadR;
          const by = cy + Math.sin(ang) * beadR;
          const br = Math.min((rEnd - rStart) * 0.11, (beadR * PI / count) * 0.24);
          if (br >= 0.45) {
            if (fillEdge) {
              if (isPointInsideFrame(bx, by, cx, cy, sizeMm, shape, clipInset + br)) {
                out.push(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}" />`);
              }
            } else {
              out.push(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}" />`);
            }
          }
        }
      }
    }

    if (showOuterRing) {
      if (fillEdge) {
        out.push(...clipCircleToFramePaths(cx, cy, innerR, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(innerR)}" />`);
      }
    }
    return out;
  }

  /**
   * Pattern 2: Lotus Petals — sculpted lotus blossom + scalloped halo + optional outer ring & Edge Fill.
   */
  function buildLotus(cx, cy, innerR, count, rings, rotRad, coreR, opts) {
    const out = [];
    const { showOuterRing, fillEdge, sizeMm, shape, clipInset } = opts;
    const ringCount = clamp(rings, 1, 10);

    const scallopCount = count * 2;
    const halfAngle = PI / scallopCount;
    const maxPeakR = innerR * 0.97;
    const sinH = Math.sin(halfAngle);
    const cosH = Math.cos(halfAngle);
    const ratioK = 0.65;
    const sagittaFactor = 2 * sinH * (ratioK - Math.sqrt(Math.max(0.01, ratioK * ratioK - 0.25)));
    const scallopBaseR = maxPeakR / (cosH + sagittaFactor);

    const petalOuterR = Math.min(innerR * 0.87, scallopBaseR - Math.max(0.8, innerR * 0.025));
    const step = (petalOuterR - coreR) / ringCount;

    for (let k = 0; k < ringCount; k++) {
      const r0 = k === 0 ? coreR : coreR + step * k * 0.66;
      const r1 = coreR + step * (k + 1);
      const phase = rotRad + (k % 2 === 1 ? PI / count : 0);
      const spread = (PI / count) * (1.12 - Math.min(k, 5) * 0.04);

      for (let i = 0; i < count; i++) {
        const ang = phase + (TAU / count) * i;
        if (fillEdge) {
          const pts = buildPetalPoints(cx, cy, ang, r0, r1, spread, 0.46, 0.80, 0.34);
          out.push(...clipPolylineToFramePaths(pts, true, cx, cy, sizeMm, shape, clipInset));
        } else {
          const bX = cx + Math.cos(ang) * r0;
          const bY = cy + Math.sin(ang) * r0;
          const tX = cx + Math.cos(ang) * r1;
          const tY = cy + Math.sin(ang) * r1;
          const c1R = r0 + (r1 - r0) * 0.46;
          const c2R = r0 + (r1 - r0) * 0.80;
          const lx1 = cx + Math.cos(ang - spread) * c1R;
          const ly1 = cy + Math.sin(ang - spread) * c1R;
          const lx2 = cx + Math.cos(ang - spread * 0.34) * c2R;
          const ly2 = cy + Math.sin(ang - spread * 0.34) * c2R;
          const rx1 = cx + Math.cos(ang + spread) * c1R;
          const ry1 = cy + Math.sin(ang + spread) * c1R;
          const rx2 = cx + Math.cos(ang + spread * 0.34) * c2R;
          const ry2 = cy + Math.sin(ang + spread * 0.34) * c2R;
          out.push(`<path d="M ${f(bX)} ${f(bY)} C ${f(lx1)} ${f(ly1)} ${f(lx2)} ${f(ly2)} ${f(tX)} ${f(tY)} C ${f(rx2)} ${f(ry2)} ${f(rx1)} ${f(ry1)} ${f(bX)} ${f(bY)} Z" />`);
        }

        if (k === ringCount - 1) {
          const vStart = r0 + (r1 - r0) * 0.24;
          const vEnd = r0 + (r1 - r0) * 0.78;
          const p0 = [cx + Math.cos(ang) * vStart, cy + Math.sin(ang) * vStart];
          const p1 = [cx + Math.cos(ang) * vEnd, cy + Math.sin(ang) * vEnd];
          if (fillEdge) {
            out.push(...clipPolylineToFramePaths([p0, p1], false, cx, cy, sizeMm, shape, clipInset));
          } else {
            out.push(`<line x1="${f(p0[0])}" y1="${f(p0[1])}" x2="${f(p1[0])}" y2="${f(p1[1])}" />`);
          }
        }
      }
    }

    // Scalloped outer halo
    if (!fillEdge) {
      let scallopD = '';
      for (let i = 0; i < scallopCount; i++) {
        const a0 = rotRad + (TAU / scallopCount) * i;
        const a1 = rotRad + (TAU / scallopCount) * (i + 1);
        const x0 = cx + Math.cos(a0) * scallopBaseR;
        const y0 = cy + Math.sin(a0) * scallopBaseR;
        const x1 = cx + Math.cos(a1) * scallopBaseR;
        const y1 = cy + Math.sin(a1) * scallopBaseR;
        const chord = Math.hypot(x1 - x0, y1 - y0);
        const sr = chord * ratioK;
        if (i === 0) scallopD += `M ${f(x0)} ${f(y0)}`;
        scallopD += ` A ${f(sr)} ${f(sr)} 0 0 1 ${f(x1)} ${f(y1)}`;
      }
      scallopD += ' Z';
      out.push(`<path d="${scallopD}" />`);
      if (showOuterRing) {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(innerR)}" />`);
      }
    } else if (showOuterRing) {
      out.push(...clipCircleToFramePaths(cx, cy, innerR, cx, cy, sizeMm, shape, clipInset));
    }
    return out;
  }

  /**
   * Pattern 3: Flower of Life — supports classic double-halo circle mode AND full-frame Edge Fill (square/hex/oct/star)!
   */
  function buildFlowerOfLife(cx, cy, innerR, rings, rotRad, opts) {
    const out = [];
    const { showOuterRing, fillEdge, sizeMm, shape, clipInset } = opts;
    const rStep = clamp(rings, 1, 10);

    if (fillEdge) {
      // Full-frame Flower of Life: lattice fills all corners / star tips and trims cleanly at clipInset!
      const baseR = shape === 'star' ? sizeMm / 2 : getInscribedRadius(sizeMm, shape);
      const divisor = rStep === 1 ? 2.0 : 2.0 + (rStep - 1) * 0.65;
      const cellR = Math.max(4, (baseR - clipInset) / divisor);
      const fillRadius = getFillOuterRadius(sizeMm, shape, clipInset);
      const maxQ = Math.ceil((fillRadius + cellR) / cellR) + 2;

      for (let q = -maxQ; q <= maxQ; q++) {
        for (let s = -maxQ; s <= maxQ; s++) {
          const lx = cellR * (q + s * 0.5);
          const ly = cellR * (s * Math.sqrt(3) / 2);
          const [px, py] = rotPt(cx + lx, cy + ly, cx, cy, rotRad);
          if (Math.hypot(px - cx, py - cy) > fillRadius + cellR + 1) continue;
          out.push(...clipCircleToFramePaths(px, py, cellR, cx, cy, sizeMm, shape, clipInset));
        }
      }
      if (showOuterRing && shape === 'circle') {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sizeMm / 2 - clipInset)}" />`);
      }
      return out;
    }

    // Classic circular Flower of Life — single clean outer ring when showOuterRing is ON (consistent with all patterns)
    const latticeR = innerR;
    const divisor = rStep === 1 ? 2.0 : 2.0 + (rStep - 1) * 0.65;
    const cellR = latticeR / divisor;
    const maxQ = Math.ceil(divisor) + 2;

    for (let q = -maxQ; q <= maxQ; q++) {
      for (let s = -maxQ; s <= maxQ; s++) {
        if (rStep === 1 && (Math.abs(q) > 1 || Math.abs(s) > 1 || Math.abs(q + s) > 1)) {
          continue;
        }
        const lx = cellR * (q + s * 0.5);
        const ly = cellR * (s * Math.sqrt(3) / 2);
        const [px, py] = rotPt(cx + lx, cy + ly, cx, cy, rotRad);
        const d = Math.hypot(px - cx, py - cy);

        if (d + cellR <= latticeR + 0.05) {
          out.push(`<circle cx="${f(px)}" cy="${f(py)}" r="${f(cellR)}" />`);
        } else if (d < latticeR + cellR - 0.15 && d > 0.001) {
          const cosHalf = clamp((d * d + cellR * cellR - latticeR * latticeR) / (2 * d * cellR), -1, 1);
          const delta = Math.acos(cosHalf);
          if (delta > 0.04 && delta < PI - 0.04) {
            const toCenter = Math.atan2(cy - py, cx - px);
            const a1 = toCenter - delta;
            const a2 = toCenter + delta;
            const x1 = px + cellR * Math.cos(a1);
            const y1 = py + cellR * Math.sin(a1);
            const x2 = px + cellR * Math.cos(a2);
            const y2 = py + cellR * Math.sin(a2);
            const largeArc = delta > PI / 2 ? 1 : 0;
            out.push(`<path d="M ${f(x1)} ${f(y1)} A ${f(cellR)} ${f(cellR)} 0 ${largeArc} 1 ${f(x2)} ${f(y2)}" />`);
          }
        }
      }
    }

    if (showOuterRing) {
      out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(innerR)}" />`);
    }
    return out;
  }

  /**
   * Pattern 4: Hexagonal Hive Grid — exact uniform Cell Gap + pure-vector Edge Fill clipping (incl. 5-Point Star!).
   */
  function buildHexGrid(cx, cy, sizeMm, shape, marginMm, rings, cellGapMm, rotRad, fillEdge) {
    const out = [];
    const baseR = shape === 'star' ? sizeMm / 2 : getInscribedRadius(sizeMm, shape);
    const usableR = Math.max(4, baseR - marginMm);
    const rStep = clamp(rings, 1, 10);
    const density = 0.95 + rStep * 0.72;
    const step = usableR / density;
    const maxGap = step * 0.55;
    const gap = clamp(cellGapMm, 0.5, maxGap);
    const apothem = (step - gap) / 2;
    const hexR = Math.max(1.0, apothem / Math.cos(PI / 6));

    const maxRange = Math.ceil((sizeMm / 2) / (step * 0.62)) + 3;
    const safeInset = marginMm;
    const clipPieces = fillEdge ? getFrameClipPieces(cx, cy, sizeMm, shape, safeInset) : null;
    const fullHexArea = (3 * Math.sqrt(3) / 2) * hexR * hexR;
    const minArea = Math.max(1.8, fullHexArea * 0.14);

    for (let q = -maxRange; q <= maxRange; q++) {
      for (let s = -maxRange; s <= maxRange; s++) {
        const lx = step * (q + s * 0.5);
        const ly = step * (s * Math.sqrt(3) / 2);
        const [px, py] = rotPt(cx + lx, cy + ly, cx, cy, rotRad);

        // Quick bounding reject
        if (Math.hypot(px - cx, py - cy) > sizeMm * 0.75 + hexR) continue;

        const verts = [];
        let allInside = true;
        for (let i = 0; i < 6; i++) {
          const a = rotRad + PI / 6 + (PI / 3) * i;
          const vx = px + hexR * Math.cos(a);
          const vy = py + hexR * Math.sin(a);
          verts.push([vx, vy]);
          if (allInside && !isPointInsideFrame(vx, vy, cx, cy, sizeMm, shape, safeInset)) {
            allInside = false;
          }
        }

        if (allInside) {
          out.push(`<polygon points="${ptsToSvgAttr(verts)}" />`);
        } else if (fillEdge && clipPieces) {
          const clippedLoops = clipCellToFramePieces(verts, clipPieces, minArea);
          for (const loop of clippedLoops) {
            if (!polyIsTinySliver(loop)) {
              out.push(`<polygon points="${ptsToSvgAttr(loop)}" />`);
            }
          }
        }
      }
    }
    return out;
  }

  /**
   * Pattern 5: Triangular Grid — alternating equilateral △ / ▽ mosaic with exact uniform Cell Gap
   * and pure-vector Edge Fill clipping (Circle, Hex, Oct, Square, 5-Point Star!).
   */
  function buildTriGrid(cx, cy, sizeMm, shape, marginMm, rings, cellGapMm, rotRad, fillEdge) {
    const out = [];
    const baseR = shape === 'star' ? sizeMm / 2 : getInscribedRadius(sizeMm, shape);
    const usableR = Math.max(4, baseR - marginMm);
    const rStep = clamp(rings, 1, 10);
    const side = usableR / (0.85 + rStep * 0.68);
    const triH = side * Math.sqrt(3) / 2;

    const maxGap = triH * 0.48;
    const gap = clamp(cellGapMm, 0.5, maxGap);
    const insetPerp = gap / 2;
    const scale = clamp(1 - (insetPerp / (triH / 3)), 0.25, 0.98);

    const maxRows = Math.ceil((sizeMm / 2) / triH) + 3;
    const maxCols = Math.ceil((sizeMm / 2) / (side / 2)) + 3;
    const safeInset = marginMm;
    const clipPieces = fillEdge ? getFrameClipPieces(cx, cy, sizeMm, shape, safeInset) : null;
    const fullTriArea = (Math.sqrt(3) / 4) * side * side * scale * scale;
    const minArea = Math.max(1.8, fullTriArea * 0.15);

    function tryAddTri(v0, v1, v2) {
      const mx = (v0[0] + v1[0] + v2[0]) / 3;
      const my = (v0[1] + v1[1] + v2[1]) / 3;
      const [rmx, rmy] = rotPt(cx + mx, cy + my, cx, cy, rotRad);
      if (Math.hypot(rmx - cx, rmy - cy) > sizeMm * 0.75 + side) return;

      const verts = [v0, v1, v2];
      const worldVerts = [];
      let allInside = true;
      for (let i = 0; i < 3; i++) {
        const sx = mx + (verts[i][0] - mx) * scale;
        const sy = my + (verts[i][1] - my) * scale;
        const [rx, ry] = rotPt(cx + sx, cy + sy, cx, cy, rotRad);
        worldVerts.push([rx, ry]);
        if (allInside && !isPointInsideFrame(rx, ry, cx, cy, sizeMm, shape, safeInset)) {
          allInside = false;
        }
      }

      if (allInside) {
        out.push(`<polygon points="${ptsToSvgAttr(worldVerts)}" />`);
      } else if (fillEdge && clipPieces) {
        const clippedLoops = clipCellToFramePieces(worldVerts, clipPieces, minArea);
        for (const loop of clippedLoops) {
          if (!polyIsTinySliver(loop)) {
            out.push(`<polygon points="${ptsToSvgAttr(loop)}" />`);
          }
        }
      }
    }

    for (let row = -maxRows; row <= maxRows; row++) {
      const yTop = row * triH;
      const yBot = (row + 1) * triH;
      const rowOffset = (Math.abs(row) % 2 === 1) ? side / 2 : 0;
      for (let col = -maxCols; col <= maxCols; col++) {
        const xLeft = col * side + rowOffset;
        tryAddTri(
          [xLeft + side / 2, yTop],
          [xLeft + side, yBot],
          [xLeft, yBot]
        );
        tryAddTri(
          [xLeft + side / 2, yTop],
          [xLeft + side * 1.5, yTop],
          [xLeft + side, yBot]
        );
      }
    }
    return out;
  }

  /**
   * Pattern 6: Nested Polygons — user-controllable Layer Twist (0deg = aligned concentric, 1..45deg = spiral)
   * At 0deg, orientation naturally matches outer frames (n=4 flat Square, n=6 flat Hex, n=8 flat Octagon, n=3/5 upright)!
   */
  function buildNestedPolygons(cx, cy, innerR, sides, rings, rotRad, coreR, opts) {
    const out = [];
    const { polyTwistDeg, showOuterRing, fillEdge, sizeMm, shape, clipInset } = opts;
    const n = clamp(Math.round(sides) || 6, 3, 16);
    const layers = clamp(rings, 1, 10) + 1;
    // Align 0-degree orientation to match standard Micro Studio outer frames:
    // n % 4 === 0 (4,8,12,16) -> PI/n (flat top/bottom/left/right)
    // n % 4 === 2 (6,10,14)   -> 0    (flat top/bottom, matching Hexagon frame)
    // odd n (3,5,7,9...)      -> -PI/2 (upright point-top, matching 5-Point Star frame)
    const naturalStart = (n % 2 === 1) ? (-PI / 2) : (n % 4 === 0 ? (PI / n) : 0);
    const baseAngle = naturalStart + rotRad;
    const twistPerLayer = clamp(Number(polyTwistDeg) || 0, 0, 45) * (PI / 180);

    if (showOuterRing) {
      if (fillEdge) {
        out.push(...clipCircleToFramePaths(cx, cy, innerR, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(innerR)}" />`);
      }
    }

    const minR = coreR > 0 ? Math.max(coreR * 1.15, innerR * 0.16) : innerR * 0.12;
    const maxR = innerR * 0.96;
    for (let k = 0; k < layers; k++) {
      const t = layers === 1 ? 0 : k / (layers - 1);
      const r = maxR * Math.pow(minR / maxR, t);
      const ang = baseAngle + twistPerLayer * k;
      if (fillEdge) {
        const verts = [];
        for (let i = 0; i < n; i++) {
          const a = ang + (TAU / n) * i;
          verts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
        out.push(...clipPolylineToFramePaths(verts, true, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<polygon points="${polygonPoints(cx, cy, r, n, ang)}" />`);
      }
    }
    return out;
  }

  /**
   * Pattern 7: Fibonacci Geometric Spiral — optional Outer Ring + Center Off support + universal Edge Fill trimming.
   */
  function buildSpiral(cx, cy, innerR, count, rings, rotRad, coreR, opts) {
    const out = [];
    const { showOuterRing, fillEdge, sizeMm, shape, clipInset } = opts;
    const rStep = clamp(rings, 1, 10);
    const rStart = coreR > 0 ? coreR : innerR * 0.04;
    const twist = (PI * 0.32) + rStep * (PI * 0.16);
    const steps = 48;

    for (let dir = -1; dir <= 1; dir += 2) {
      const armCount = dir === 1 ? count : Math.max(6, Math.round(count * 0.75));
      for (let i = 0; i < armCount; i++) {
        const baseAng = rotRad + (TAU / armCount) * i;
        const pts = [];
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const r = rStart + (innerR - rStart) * Math.pow(t, 1.06);
          const ang = baseAng + dir * twist * t;
          pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
        }
        if (fillEdge) {
          out.push(...clipPolylineToFramePaths(pts, false, cx, cy, sizeMm, shape, clipInset));
        } else {
          let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
          for (let s = 1; s < pts.length; s++) d += ` L ${f(pts[s][0])} ${f(pts[s][1])}`;
          out.push(`<path d="${d}" />`);
        }
      }
    }

    const ringSteps = Math.min(rStep, 8);
    for (let k = 1; k <= ringSteps; k++) {
      if (k === ringSteps && !showOuterRing) continue;
      const cr = rStart + ((innerR - rStart) / ringSteps) * k;
      if (fillEdge) {
        out.push(...clipCircleToFramePaths(cx, cy, cr, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cr)}" />`);
      }
    }
    return out;
  }

  /**
   * Pattern 8: Radial Starburst — individual toggles for Rings / Rays / Star + Center Off + Outer Ring + Edge Fill!
   */
  function buildStarburst(cx, cy, innerR, count, rings, rotRad, coreR, opts) {
    const out = [];
    const { showOuterRing, fillEdge, sizeMm, shape, clipInset, sbRings, sbRays, sbStar } = opts;
    const rCore = coreR > 0 ? coreR : innerR * 0.04;

    if (sbRings) {
      for (let k = 1; k <= rings; k++) {
        if (k === rings && !showOuterRing) continue;
        const cr = rCore + ((innerR - rCore) / rings) * k;
        if (fillEdge) {
          out.push(...clipCircleToFramePaths(cx, cy, cr, cx, cy, sizeMm, shape, clipInset));
        } else {
          out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cr)}" />`);
        }
      }
    } else if (showOuterRing) {
      if (fillEdge) {
        out.push(...clipCircleToFramePaths(cx, cy, innerR, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(innerR)}" />`);
      }
    }

    if (sbRays) {
      const totalRays = count * 2;
      for (let i = 0; i < totalRays; i++) {
        const ang = rotRad + (TAU / totalRays) * i;
        const isPrimary = i % 2 === 0;
        const r0 = isPrimary ? rCore : rCore + (innerR - rCore) * 0.34;
        const r1 = isPrimary ? innerR : innerR * 0.92;
        const p0 = [cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0];
        const p1 = [cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1];
        if (fillEdge) {
          out.push(...clipPolylineToFramePaths([p0, p1], false, cx, cy, sizeMm, shape, clipInset));
        } else {
          out.push(`<line x1="${f(p0[0])}" y1="${f(p0[1])}" x2="${f(p1[0])}" y2="${f(p1[1])}" />`);
        }
      }
    }

    if (sbStar) {
      const starOuter = rCore + (innerR - rCore) * 0.62;
      const starInner = rCore + (innerR - rCore) * 0.34;
      const verts = [];
      for (let i = 0; i < count * 2; i++) {
        const ang = rotRad + (PI / count) * i;
        const r = i % 2 === 0 ? starOuter : starInner;
        verts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
      }
      if (fillEdge) {
        out.push(...clipPolylineToFramePaths(verts, true, cx, cy, sizeMm, shape, clipInset));
      } else {
        out.push(`<polygon points="${ptsToSvgAttr(verts)}" />`);
      }
    }
    return out;
  }

  /**
   * Center Motif Overlay — sits strictly INSIDE coreR with a clean boundary ring so outer lines meet flush!
   */
  function buildCenterMotif(cx, cy, coreR, count, rotRad, centerMotif, pattern) {
    if (coreR <= 0 || pattern === 'hexgrid' || pattern === 'trigrid' || pattern === 'sacred') return [];
    const out = [];
    if (centerMotif === 'open') {
      out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(coreR)}" />`);
      out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(coreR * 0.86)}" />`);
      return out;
    }
    if (centerMotif === 'star') {
      // Crisp outer collar at exact coreR so spiral/petal endpoints dock cleanly!
      out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(coreR)}" />`);
      const rOut = coreR * 0.90;
      const rIn = coreR * 0.42;
      const pts = [];
      const spikes = clamp(Math.floor(count / 2) * 2, 6, 12);
      for (let i = 0; i < spikes * 2; i++) {
        const a = rotRad + (PI / spikes) * i;
        const r = i % 2 === 0 ? rOut : rIn;
        pts.push(`${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`);
      }
      out.push(`<polygon points="${pts.join(' ')}" />`);
      out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rIn * 0.46)}" />`);
      return out;
    }
    // Default 'auto': rosette with outer collar at exact coreR
    out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(coreR)}" />`);
    out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(coreR * 0.54)}" />`);
    const miniCount = clamp(count, 6, 12);
    for (let i = 0; i < miniCount; i++) {
      const a = rotRad + (TAU / miniCount) * i;
      out.push(`<line x1="${f(cx + Math.cos(a) * (coreR * 0.54))}" y1="${f(cy + Math.sin(a) * (coreR * 0.54))}" x2="${f(cx + Math.cos(a) * coreR)}" y2="${f(cy + Math.sin(a) * coreR)}" />`);
    }
    return out;
  }

  function buildPrintGuideLayer(totalW, guideTopY, state, sizeMm) {
    const isIn = state.unit === 'in';
    const sqSize = isIn ? MM_PER_IN : 30;
    const sqLabel = isIn ? '1.00 in (25.4 mm)' : '30 mm (1.18 in)';
    const sizeText = isIn
      ? `${(sizeMm / MM_PER_IN).toFixed(2)} in (${Math.round(sizeMm)} mm)`
      : `${f(sizeMm)} mm (${(sizeMm / MM_PER_IN).toFixed(2)} in)`;

    const sqX = 10;
    const sqY = guideTopY;
    const textX = sqX + sqSize + 8;
    const patNames = {
      mandala: 'Sacred Mandala',
      lotus: 'Lotus Petals',
      sacred: 'Flower of Life',
      hexgrid: 'Hex Hive Grid',
      trigrid: 'Triangular Grid',
      polygons: 'Nested Polygons',
      spiral: 'Fibonacci Spiral',
      starburst: 'Radial Starburst',
    };
    const shapeNames = {
      circle: 'Circle',
      hexagon: 'Hexagon',
      octagon: 'Octagon',
      square: 'Rounded Square',
      star: '5-Point Star',
    };

    const parts = [];
    parts.push(`<line x1="8" y1="${f(guideTopY - 4)}" x2="${f(totalW - 8)}" y2="${f(guideTopY - 4)}" stroke="#cbd5e1" stroke-width="0.25" stroke-dasharray="1.5 1.5" />`);
    parts.push(`<rect x="${f(sqX)}" y="${f(sqY)}" width="${f(sqSize)}" height="${f(sqSize)}" fill="none" stroke="#334155" stroke-width="0.35" />`);
    parts.push(`<line x1="${f(sqX + sqSize / 2)}" y1="${f(sqY + 1.5)}" x2="${f(sqX + sqSize / 2)}" y2="${f(sqY + sqSize - 1.5)}" stroke="#94a3b8" stroke-width="0.2" stroke-dasharray="1 1" />`);
    parts.push(`<line x1="${f(sqX + 1.5)}" y1="${f(sqY + sqSize / 2)}" x2="${f(sqX + sqSize - 1.5)}" y2="${f(sqY + sqSize / 2)}" stroke="#94a3b8" stroke-width="0.2" stroke-dasharray="1 1" />`);
    parts.push(`<text x="${f(sqX + sqSize / 2)}" y="${f(sqY + sqSize / 2 - 1.5)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="2.6" font-weight="700" fill="#1e293b">SCALE CHECK</text>`);
    parts.push(`<text x="${f(sqX + sqSize / 2)}" y="${f(sqY + sqSize / 2 + 2.8)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="2.5" font-weight="600" fill="#334155">${sqLabel}</text>`);

    parts.push(`<text x="${f(textX)}" y="${f(sqY + 6.2)}" font-family="Inter, sans-serif" font-size="3.9" font-weight="700" fill="#0f172a">PRINT AT 100% / ACTUAL SIZE</text>`);
    parts.push(`<text x="${f(textX)}" y="${f(sqY + 12.0)}" font-family="Inter, sans-serif" font-size="2.9" font-weight="600" fill="#334155">Size: ${sizeText} · ${shapeNames[state.shape] || state.shape} · ${patNames[state.pattern] || state.pattern}</text>`);
    parts.push(`<text x="${f(textX)}" y="${f(sqY + 17.2)}" font-family="Inter, sans-serif" font-size="2.6" font-weight="400" fill="#475569">Rings: ${state.rings} · Stroke: ${state.strokeMm || 0.1}mm · Red = Cut · Blue = Engrave</text>`);
    parts.push(`<text x="${f(textX)}" y="${f(sqY + 22.4)}" font-family="Inter, sans-serif" font-size="2.4" font-weight="400" fill="#64748b">Check left square with a ruler before cutting.</text>`);
    parts.push(`<text x="${f(textX)}" y="${f(sqY + 26.8)}" font-family="Inter, sans-serif" font-size="2.4" font-weight="400" fill="#64748b">Uncheck Scale Square for raw laser-only SVG.</text>`);

    return parts.join('\n    ');
  }

  /**
   * Main SVG Generator Entry
   * @param {Object} rawState
   * @param {Object} [opts] - { forPreview: boolean }
   */
  function generate(rawState, opts) {
    const forPreview = opts && typeof opts.forPreview === 'boolean' ? opts.forPreview : true;
    const sizeMm = clamp(Number(rawState.sizeMm) || 100, 20, 600);
    const shape = ['circle', 'hexagon', 'octagon', 'square', 'star'].includes(rawState.shape) ? rawState.shape : 'circle';
    const pattern = ['mandala', 'lotus', 'sacred', 'hexgrid', 'trigrid', 'polygons', 'spiral', 'starburst'].includes(rawState.pattern) ? rawState.pattern : 'mandala';
    const minLayers = pattern === 'polygons' ? 3 : 6;
    const maxLayers = pattern === 'polygons' ? 16 : 36;
    const count = clamp(Math.round(Number(rawState.layers) || 12), minLayers, maxLayers);
    const rings = clamp(Math.round(Number(rawState.rings) || 4), 1, 10);
    const cellGapMm = clamp(Number(rawState.cellGapMm) || 2.2, 0.8, 10);
    const inscribedR = getInscribedRadius(sizeMm, shape);
    const marginMm = clamp(Number(rawState.marginMm) || 5, 2, Math.max(2, inscribedR * 0.42));
    const rotRad = ((Number(rawState.rotation) || 0) % 360) * (PI / 180);
    const centerMotif = ['off', 'auto', 'star', 'open'].includes(rawState.centerMotif) ? rawState.centerMotif : 'auto';
    const borderGapMm = clamp(Number(rawState.borderGapMm ?? 2), 0, 35);
    const showOuterRing = rawState.showOuterRing !== false;
    const gridFillEdge = rawState.gridFillEdge !== false;
    const polyTwistDeg = clamp(Number(rawState.polyTwistDeg ?? 15), 0, 45);
    const sbRings = rawState.sbRings !== false;
    const sbRays = rawState.sbRays !== false;
    const sbStar = rawState.sbStar !== false;
    const hangingHole = Boolean(rawState.hangingHole);
    const holeFitMode = rawState.holeFitMode === 'keep' ? 'keep' : 'auto';
    const holeDia = clamp(Number(rawState.holeDiaMm) || 4, 2, Math.min(12, sizeMm * 0.18));
    const strokeMm = clamp(Number(rawState.strokeMm) || 0.10, 0.01, 0.50);
    const showScaleGuide = Boolean(rawState.showScaleGuide);
    const sheetMode = ['auto', 'a4', 'letter', 'custom'].includes(rawState.sheetMode) ? rawState.sheetMode : 'auto';

    // Dual Stroke Mapping (matching 1호기 Laser Cut Box)
    const previewStroke = strokeMm <= 0.03 ? 0.22
      : (strokeMm <= 0.15 ? 0.38 : 0.62);
    const cutStrokeW = forPreview ? previewStroke : strokeMm;
    const engraveStrokeW = forPreview ? +(previewStroke * 0.84).toFixed(2) : strokeMm;

    // Sheet / Canvas sizing
    const pad = Math.max(6, Math.min(12, sizeMm * 0.05));
    const pieceHeight = shape === 'hexagon' ? sizeMm * Math.cos(PI / 6) : sizeMm;
    const guideExtraH = showScaleGuide ? 44 : 0;
    const minGuideW = showScaleGuide ? 160 : 0;

    let widthMm, heightMm, cx, cy, guideTopY;
    let exceedsSheet = false;

    if (sheetMode === 'auto') {
      widthMm = Math.max(sizeMm + pad * 2, minGuideW);
      heightMm = pieceHeight + pad * 2 + guideExtraH;
      cx = widthMm / 2;
      cy = pad + pieceHeight / 2;
      guideTopY = cy + pieceHeight / 2 + 8;
    } else {
      const dims = sheetMode === 'custom'
        ? {
            w: clamp(Number(rawState.sheetWMm) || 300, 60, 1200),
            h: clamp(Number(rawState.sheetHMm) || 300, 60, 1200),
          }
        : SHEET_SIZES[sheetMode];
      widthMm = dims.w;
      heightMm = dims.h;
      const usableH = showScaleGuide ? Math.max(20, heightMm - 44) : heightMm;
      cx = widthMm / 2;
      cy = usableH / 2;
      guideTopY = heightMm - 38;
      if (sizeMm > widthMm - 8 || pieceHeight > usableH - 8) {
        exceedsSheet = true;
      }
    }

    // Hanging hole placement & optional pattern size preservation ('keep' vs 'auto')
    const topEdgeDist = getTopEdgeDistance(sizeMm, shape);
    const holeR = holeDia / 2;
    const holeEdgePad = shape === 'star'
      ? Math.max(5.5, sizeMm * 0.095)
      : Math.max(2.6, holeR * 0.95);
    const holeCy = cy - topEdgeDist + holeEdgePad + holeR;
    const effectiveMargin = (hangingHole && holeFitMode === 'auto' && shape !== 'star')
      ? Math.max(marginMm, holeEdgePad + holeDia + 2.2)
      : marginMm;

    // 1. OUTER_CUT layer
    const outerCutEls = [buildFrameElement(cx, cy, sizeMm, shape, 0)];
    if (hangingHole) {
      outerCutEls.push(`<circle cx="${f(cx)}" cy="${f(holeCy)}" r="${f(holeR)}" />`);
    }

    // 2. ENGRAVE_PATTERN layer
    const engraveEls = [];
    // clipInset = exact distance from Red Cut Edge to Pattern Trim Boundary (effectiveMargin)
    const clipInset = effectiveMargin;
    const maxBorderGapMm = Math.max(0, +(clipInset - 1.2).toFixed(2));
    const appliedBorderGap = clamp(borderGapMm, 0, maxBorderGapMm);

    // Edge Fill automatically draws its own clean trim-enclosing border at clipInset
    // (closes all trimmed endpoints cleanly, independent of Outer Border Gap!).
    if (gridFillEdge) {
      engraveEls.push(buildFrameElement(cx, cy, sizeMm, shape, clipInset));
    }

    // Unified Outer Decorative Border: controlled solely by borderGapMm (> 0 = ON, 0 = Off)
    if (appliedBorderGap > 0.05) {
      const borderInset = clamp(clipInset - appliedBorderGap, 1.2, clipInset - 0.1);
      engraveEls.push(buildFrameElement(cx, cy, sizeMm, shape, borderInset));
    }

    const baseInnerR = Math.max(4, inscribedR - (shape === 'star' ? Math.min(marginMm * 0.65, inscribedR * 0.25) : effectiveMargin));
    // When Edge Fill is ON for radial patterns, expand radius out to frame corners/tips and trim cleanly at clipInset!
    const innerR = gridFillEdge
      ? Math.max(baseInnerR, getFillOuterRadius(sizeMm, shape, clipInset))
      : baseInnerR;
    // Keep Center Motif proportional to baseInnerR so center doesn't bloat when Edge Fill expands!
    const coreR = getCenterBoundaryR(baseInnerR, centerMotif, pattern);

    const patOpts = {
      showOuterRing,
      fillEdge: gridFillEdge,
      sizeMm,
      shape,
      clipInset,
      polyTwistDeg,
      sbRings,
      sbRays,
      sbStar,
    };

    let patEls = [];
    if (pattern === 'mandala') {
      patEls = buildMandala(cx, cy, innerR, count, rings, rotRad, coreR, patOpts);
    } else if (pattern === 'lotus') {
      patEls = buildLotus(cx, cy, innerR, count, rings, rotRad, coreR, patOpts);
    } else if (pattern === 'sacred') {
      patEls = buildFlowerOfLife(cx, cy, innerR, rings, rotRad, patOpts);
    } else if (pattern === 'hexgrid') {
      patEls = buildHexGrid(cx, cy, sizeMm, shape, clipInset, rings, cellGapMm, rotRad, gridFillEdge);
    } else if (pattern === 'trigrid') {
      patEls = buildTriGrid(cx, cy, sizeMm, shape, clipInset, rings, cellGapMm, rotRad, gridFillEdge);
    } else if (pattern === 'polygons') {
      patEls = buildNestedPolygons(cx, cy, innerR, count, rings, rotRad, coreR, patOpts);
    } else if (pattern === 'spiral') {
      patEls = buildSpiral(cx, cy, innerR, count, rings, rotRad, coreR, patOpts);
    } else {
      patEls = buildStarburst(cx, cy, innerR, count, rings, rotRad, coreR, patOpts);
    }
    engraveEls.push(...patEls);
    engraveEls.push(...buildCenterMotif(cx, cy, coreR, count, rotRad, centerMotif, pattern));

    // 3. Optional PRINT_GUIDE layer
    const guideMarkup = showScaleGuide
      ? `\n  <g id="PRINT_GUIDE">\n    ${buildPrintGuideLayer(widthMm, guideTopY, rawState, sizeMm)}\n  </g>`
      : '';

    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(widthMm)}mm" height="${f(heightMm)}mm" viewBox="0 0 ${f(widthMm)} ${f(heightMm)}">
  <rect data-preview-bg="true" x="0" y="0" width="${f(widthMm)}" height="${f(heightMm)}" fill="#ffffff" />
  <g id="OUTER_CUT" fill="none" stroke="#ff0000" stroke-width="${f(cutStrokeW)}" stroke-linecap="round" stroke-linejoin="round">
    ${outerCutEls.join('\n    ')}
  </g>
  <g id="ENGRAVE_PATTERN" fill="none" stroke="#0055ff" stroke-width="${f(engraveStrokeW)}" stroke-linecap="round" stroke-linejoin="round">
    ${engraveEls.join('\n    ')}
  </g>${guideMarkup}
</svg>`;

    return { svgMarkup, widthMm, heightMm, sizeMm, exceedsSheet, effectiveMargin, maxBorderGapMm };
  }

  global.MandalaEngine = {
    MM_PER_IN,
    SHEET_SIZES,
    generate,
  };
})(window);
