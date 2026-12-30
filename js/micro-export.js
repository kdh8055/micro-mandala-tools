/* ==========================================================================
   Micro Studio UI v2 — Unified 4-Format Export Engine (Single Source of Truth)
   Path in workspace:  micro-studio/_shared/micro-export.js
   Path in each repo:  js/micro-export.js (synced via _shared/sync-core.ps1)

   Unified Outputs (all 4 formats across every Micro Studio tool):
   1. Print-Ready PDF      (exact mm physical scale; vector via svg2pdf or 300dpi fallback)
   2. JPG Image (300dpi)   (white background; 220dpi memory-safe cap on mobile / 5+ pages)
   3. Editable Text SVG    (transparent artboard; strips [data-preview-bg="true"] rect)
   4. Outline Path SVG     (converts <text> to vector <path> via opentype.js; zero missing fonts)
   * Multi-page sheets automatically bundle JPG & SVG into a single ZIP via JSZip.

   Required CDN scripts in index.html (defer):
   - jspdf.umd.min.js      (for PDF)
   - opentype.min.js       (for Outline SVG when SVG contains <text>)
   - jszip.min.js          (for multi-page ZIP)
   - (optional) svg2pdf.umd.min.js (for pure vector PDF)
   ========================================================================== */
(function (global) {
  'use strict';

  const otFontCache = new Map();

  // Default static TTF/OTF CDN fallbacks for common UI / print fonts (CORS-friendly jsDelivr/Fontsource)
  const DEFAULT_FONT_URLS = {
    'inter_400': [
      'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-400-normal.woff',
      'https://cdn.jsdelivr.net/npm/@fontsource/inter/files/inter-latin-400-normal.woff',
    ],
    'inter_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.woff',
      'https://cdn.jsdelivr.net/npm/@fontsource/inter/files/inter-latin-700-normal.woff',
    ],
    'roboto_400': [
      'https://cdn.jsdelivr.net/fontsource/fonts/roboto@latest/latin-400-normal.woff',
    ],
    'roboto_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/roboto@latest/latin-700-normal.woff',
    ],
    'jetbrains mono_400': [
      'https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@latest/latin-400-normal.woff',
    ],
    'jetbrains mono_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@latest/latin-700-normal.woff',
    ],
    'noto sans_400': [
      'https://cdn.jsdelivr.net/fontsource/fonts/noto-sans@latest/latin-400-normal.woff',
    ],
    'noto sans_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/noto-sans@latest/latin-700-normal.woff',
    ],
    'noto serif_400': [
      'https://cdn.jsdelivr.net/fontsource/fonts/noto-serif@latest/latin-400-normal.woff',
    ],
    'noto serif_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/noto-serif@latest/latin-700-normal.woff',
    ],
    'montserrat_700': [
      'https://cdn.jsdelivr.net/fontsource/fonts/montserrat@latest/latin-700-normal.woff',
    ],
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function safeSlug(str, fallback = 'Sheet') {
    const cleaned = String(str || fallback)
      .replace(/[^a-zA-Z0-9가-힣ぁ-んァ-ヶ一-龥_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || fallback;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function getSmartDpi(pageCount, overrideDpi) {
    if (overrideDpi && Number.isFinite(overrideDpi)) return overrideDpi;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 960;
    if (isMobile || pageCount > 4) return 220;
    return 300;
  }

  function parseSvgElement(input) {
    if (typeof input === 'string') {
      const parser = new DOMParser();
      const doc = parser.parseFromString(input.trim(), 'image/svg+xml');
      const svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== 'svg') {
        throw new Error('Invalid SVG string passed to MicroExport.');
      }
      return svg;
    }
    if (input && input.nodeName && input.nodeName.toLowerCase() === 'svg') {
      return input.cloneNode(true);
    }
    throw new Error('MicroExport expects an <svg> DOM element or SVG markup string.');
  }

  function normalizePages(rawPages) {
    const list = Array.isArray(rawPages) ? rawPages : [rawPages];
    return list.map((item, idx) => {
      const isDesc = item && typeof item === 'object' && !(item instanceof Element) && item.svg;
      const svgEl = parseSvgElement(isDesc ? item.svg : item);

      let widthMm = isDesc ? Number(item.widthMm) : NaN;
      let heightMm = isDesc ? Number(item.heightMm) : NaN;

      if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm)) {
        const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
        const attrW = parseFloat(svgEl.getAttribute('width'));
        const attrH = parseFloat(svgEl.getAttribute('height'));
        widthMm = Number.isFinite(attrW) && (svgEl.getAttribute('width') || '').includes('mm')
          ? attrW
          : (vb.length === 4 && Number.isFinite(vb[2]) ? vb[2] : 210);
        heightMm = Number.isFinite(attrH) && (svgEl.getAttribute('height') || '').includes('mm')
          ? attrH
          : (vb.length === 4 && Number.isFinite(vb[3]) ? vb[3] : 297);
      }

      return {
        svgEl,
        widthMm,
        heightMm,
        name: (isDesc && item.name) ? item.name : `p${pad2(idx + 1)}`,
      };
    });
  }

  function prepareCleanSvg(svgEl, widthMm, heightMm, { transparent = true } = {}) {
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('version', '1.1');
    clone.setAttribute('width', `${widthMm}mm`);
    clone.setAttribute('height', `${heightMm}mm`);
    if (!clone.getAttribute('viewBox')) {
      clone.setAttribute('viewBox', `0 0 ${widthMm} ${heightMm}`);
    }
    clone.removeAttribute('style');

    // Remove preview-only white paper rect when exporting transparent artboard SVGs
    if (transparent) {
      clone.querySelectorAll('[data-preview-bg="true"], rect.preview-bg').forEach((el) => el.remove());
    }
    return clone;
  }

  function serializeSvg(svgEl) {
    const raw = new XMLSerializer().serializeToString(svgEl);
    return `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`;
  }

  function normalizeFontKey(fontFamily, fontWeight) {
    const primary = String(fontFamily || 'Inter')
      .split(',')[0]
      .replace(/['"]/g, '')
      .trim()
      .toLowerCase();
    const wNum = parseInt(fontWeight, 10);
    const isBold = fontWeight === 'bold' || (Number.isFinite(wNum) && wNum >= 600);
    return `${primary}_${isBold ? '700' : '400'}`;
  }

  async function loadOpentypeFont(key, customFontUrls) {
    if (otFontCache.has(key)) return otFontCache.get(key);
    const customMap = customFontUrls || {};
    const candidates = [
      ...(customMap[key] ? (Array.isArray(customMap[key]) ? customMap[key] : [customMap[key]]) : []),
      ...(DEFAULT_FONT_URLS[key] || []),
      ...(key.endsWith('_700') ? DEFAULT_FONT_URLS.inter_700 : DEFAULT_FONT_URLS.inter_400),
    ];

    let lastErr = null;
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        const parsed = global.opentype.parse(buf);
        otFontCache.set(key, parsed);
        return parsed;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Could not load outline font for "${key}".`);
  }

  function svgToCanvas(svgEl, widthMm, heightMm, dpi, withWhiteBg = true) {
    return new Promise((resolve, reject) => {
      const pxPerMm = dpi / 25.4;
      const wPx = Math.max(1, Math.round(widthMm * pxPerMm));
      const hPx = Math.max(1, Math.round(heightMm * pxPerMm));

      const clone = prepareCleanSvg(svgEl, widthMm, heightMm, { transparent: false });
      clone.setAttribute('width', String(wPx));
      clone.setAttribute('height', String(hPx));

      const svgStr = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = wPx;
          canvas.height = hPx;
          const ctx = canvas.getContext('2d');
          if (withWhiteBg) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, wPx, hPx);
          }
          ctx.drawImage(img, 0, 0, wPx, hPx);
          URL.revokeObjectURL(url);
          resolve(canvas);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to rasterize SVG to canvas.'));
      };
      img.src = url;
    });
  }

  function releaseCanvas(canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }

  const MicroExport = {
    downloadBlob,
    safeSlug,

    /**
     * 1. Editable Text SVG (Transparent artboard, clean layers, auto-ZIP if >1 page)
     */
    async exportEditableSvg(rawPages, opts = {}) {
      const pages = normalizePages(rawPages);
      const prefix = safeSlug(opts.prefix, 'MicroStudio_Sheet');

      if (pages.length === 1) {
        const clean = prepareCleanSvg(pages[0].svgEl, pages[0].widthMm, pages[0].heightMm, { transparent: true });
        downloadBlob(new Blob([serializeSvg(clean)], { type: 'image/svg+xml;charset=utf-8' }), `${prefix}_${pages[0].name}.svg`);
        return 1;
      }

      if (!global.JSZip) throw new Error('JSZip failed to load.');
      const zip = new global.JSZip();
      pages.forEach((p) => {
        const clean = prepareCleanSvg(p.svgEl, p.widthMm, p.heightMm, { transparent: true });
        zip.file(`${prefix}_${p.name}.svg`, serializeSvg(clean));
      });
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${prefix}_EditableSVG.zip`);
      return pages.length;
    },

    /**
     * 2. Outline Path SVG (Converts all <text> nodes to pure vector <path> via opentype.js)
     */
    async exportOutlineSvg(rawPages, opts = {}) {
      const pages = normalizePages(rawPages);
      const prefix = safeSlug(opts.prefix, 'MicroStudio_Sheet');
      const onStatus = opts.onStatus || null;

      // Collect font keys needed across all <text> nodes
      const fontKeys = new Set();
      pages.forEach((p) => {
        p.svgEl.querySelectorAll('text').forEach((tx) => {
          const fam = tx.getAttribute('font-family') || tx.style.fontFamily || 'Inter';
          const wt = tx.getAttribute('font-weight') || tx.style.fontWeight || '400';
          fontKeys.add(normalizeFontKey(fam, wt));
        });
      });

      const loadedFonts = new Map();
      if (fontKeys.size > 0) {
        if (!global.opentype) throw new Error('opentype.js failed to load.');
        if (onStatus) onStatus('Loading vector fonts for path outlining...');
        for (const key of fontKeys) {
          loadedFonts.set(key, await loadOpentypeFont(key, opts.fontUrlMap));
        }
      }

      const outlineOne = (p) => {
        const clean = prepareCleanSvg(p.svgEl, p.widthMm, p.heightMm, { transparent: true });
        const ns = 'http://www.w3.org/2000/svg';
        const textNodes = Array.from(clean.querySelectorAll('text'));

        textNodes.forEach((tx) => {
          const content = (tx.textContent || '').trim();
          if (!content) {
            tx.remove();
            return;
          }
          const fam = tx.getAttribute('font-family') || tx.style.fontFamily || 'Inter';
          const wt = tx.getAttribute('font-weight') || tx.style.fontWeight || '400';
          const font = loadedFonts.get(normalizeFontKey(fam, wt));
          if (!font) return;

          const x = parseFloat(tx.getAttribute('x')) || 0;
          const y = parseFloat(tx.getAttribute('y')) || 0;
          const size = parseFloat(tx.getAttribute('font-size') || tx.style.fontSize) || 12;
          const anchor = tx.getAttribute('text-anchor') || 'start';
          const baseline = tx.getAttribute('dominant-baseline') || 'alphabetic';

          const adv = font.getAdvanceWidth(content, size);
          let drawX = x;
          if (anchor === 'middle') drawX = x - adv / 2;
          else if (anchor === 'end') drawX = x - adv;

          let drawY = y;
          if (baseline === 'middle' || baseline === 'central') {
            drawY = y + size * 0.35;
          } else if (baseline === 'hanging' || baseline === 'text-before-edge') {
            drawY = y + size * 0.78;
          }

          const d = font.getPath(content, drawX, drawY, size).toPathData(2);
          if (!d) {
            tx.remove();
            return;
          }

          const pathEl = clean.ownerDocument.createElementNS(ns, 'path');
          pathEl.setAttribute('d', d);
          ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform', 'class', 'id'].forEach((attr) => {
            const v = tx.getAttribute(attr);
            if (v !== null) pathEl.setAttribute(attr, v);
          });
          if (!pathEl.getAttribute('fill')) pathEl.setAttribute('fill', '#111827');
          tx.replaceWith(pathEl);
        });

        return serializeSvg(clean);
      };

      if (pages.length === 1) {
        if (onStatus) onStatus('Converting text to vector paths...');
        downloadBlob(new Blob([outlineOne(pages[0])], { type: 'image/svg+xml;charset=utf-8' }), `${prefix}_Outline_${pages[0].name}.svg`);
        return 1;
      }

      if (!global.JSZip) throw new Error('JSZip failed to load.');
      const zip = new global.JSZip();
      for (let i = 0; i < pages.length; i++) {
        if (onStatus) onStatus(`Outlining page ${i + 1} / ${pages.length}...`);
        zip.file(`${prefix}_Outline_${pages[i].name}.svg`, outlineOne(pages[i]));
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${prefix}_OutlineSVG.zip`);
      return pages.length;
    },

    /**
     * 3. 300dpi JPG Image (White background, auto-ZIP if >1 page)
     */
    async exportJpg(rawPages, opts = {}) {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const pages = normalizePages(rawPages);
      const prefix = safeSlug(opts.prefix, 'MicroStudio_Sheet');
      const dpi = getSmartDpi(pages.length, opts.dpi);
      const onStatus = opts.onStatus || null;

      const toJpgBlob = (canvas) => new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPG encode failed.'))), 'image/jpeg', 0.94);
      });

      if (pages.length === 1) {
        if (onStatus) onStatus(`Rendering JPG (${dpi} DPI)...`);
        const canvas = await svgToCanvas(pages[0].svgEl, pages[0].widthMm, pages[0].heightMm, dpi, true);
        const blob = await toJpgBlob(canvas);
        releaseCanvas(canvas);
        downloadBlob(blob, `${prefix}_${dpi}dpi_${pages[0].name}.jpg`);
        return 1;
      }

      if (!global.JSZip) throw new Error('JSZip failed to load.');
      const zip = new global.JSZip();
      for (let i = 0; i < pages.length; i++) {
        if (onStatus) onStatus(`Rendering JPG ${i + 1} / ${pages.length} (${dpi} DPI)...`);
        const canvas = await svgToCanvas(pages[i].svgEl, pages[i].widthMm, pages[i].heightMm, dpi, true);
        const blob = await toJpgBlob(canvas);
        releaseCanvas(canvas);
        zip.file(`${prefix}_${dpi}dpi_${pages[i].name}.jpg`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${prefix}_JPG_${dpi}dpi.zip`);
      return pages.length;
    },

    /**
     * 4. Print-Ready PDF (Exact mm physical scale; pure vector via svg2pdf if available, else 300dpi PNG-in-PDF)
     */
    async exportPdf(rawPages, opts = {}) {
      if (!global.jspdf || !global.jspdf.jsPDF) throw new Error('jsPDF failed to load.');
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      const pages = normalizePages(rawPages);
      const prefix = safeSlug(opts.prefix, 'MicroStudio_Sheet');
      const dpi = getSmartDpi(pages.length, opts.dpi);
      const onStatus = opts.onStatus || null;
      const { jsPDF } = global.jspdf;

      const first = pages[0];
      const doc = new jsPDF({
        orientation: first.widthMm > first.heightMm ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [first.widthMm, first.heightMm],
        compress: true,
      });

      const canVectorSvg = typeof doc.svg === 'function' && opts.forceRaster !== true;

      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        if (onStatus) onStatus(`Building PDF ${i + 1} / ${pages.length}...`);
        if (i > 0) {
          doc.addPage([p.widthMm, p.heightMm], p.widthMm > p.heightMm ? 'landscape' : 'portrait');
        }
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, p.widthMm, p.heightMm, 'F');

        if (canVectorSvg) {
          const clean = prepareCleanSvg(p.svgEl, p.widthMm, p.heightMm, { transparent: true });
          await doc.svg(clean, { x: 0, y: 0, width: p.widthMm, height: p.heightMm });
        } else {
          const canvas = await svgToCanvas(p.svgEl, p.widthMm, p.heightMm, dpi, true);
          doc.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, p.widthMm, p.heightMm, undefined, 'FAST');
          releaseCanvas(canvas);
        }
      }

      doc.save(`${prefix}.pdf`);
      return pages.length;
    },

    /**
     * One-liner binder for the standard 4-format #downloadModal.
     * @param {Object} cfg
     * @param {Function} cfg.getPages - Returns array of { svg, widthMm, heightMm, name? }
     * @param {Function} [cfg.getPrefix] - Returns filename prefix string
     * @param {Object} [cfg.fontUrlMap] - Optional custom opentype font URLs
     */
    wireModal(cfg) {
      const bindBtn = (btnId, statusId, runner) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        btn.addEventListener('click', async () => {
          const statusEl = statusId ? document.getElementById(statusId) : null;
          const setStatus = (msg, isErr = false) => {
            if (!statusEl) return;
            statusEl.textContent = msg;
            statusEl.classList.toggle('error', isErr);
            statusEl.style.display = msg ? 'block' : 'none';
          };

          btn.disabled = true;
          setStatus('Preparing...');
          try {
            const pages = cfg.getPages();
            const prefix = typeof cfg.getPrefix === 'function' ? cfg.getPrefix() : (cfg.prefix || 'MicroStudio_Sheet');
            const count = await runner(pages, {
              prefix,
              fontUrlMap: cfg.fontUrlMap,
              dpi: cfg.dpi,
              forceRaster: cfg.forceRaster,
              onStatus: (m) => setStatus(m, false),
            });
            setStatus(`Done (${count} page${count > 1 ? 's' : ''}).`);
            if (global.MicroShell) global.MicroShell.toast('Download started');
          } catch (err) {
            setStatus(err && err.message ? err.message : 'Export failed.', true);
          } finally {
            btn.disabled = false;
          }
        });
      };

      bindBtn('btnDlPdf', 'pdfStatus', (p, o) => this.exportPdf(p, o));
      bindBtn('btnDlJpg', 'jpgStatus', (p, o) => this.exportJpg(p, o));
      bindBtn('btnSvgEditable', 'svgEditStatus', (p, o) => this.exportEditableSvg(p, o));
      bindBtn('btnSvgOutline', 'svgOutlineStatus', (p, o) => this.exportOutlineSvg(p, o));
    },
  };

  global.MicroExport = MicroExport;
})(window);
