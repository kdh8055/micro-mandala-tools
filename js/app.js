/* Micro Studio — 4호기 Geometric Coaster & Wall Art SVG Generator App Controller */
(function () {
  'use strict';

  const MM_PER_IN = 25.4;
  const PX_PER_MM = 3.7795275591; // 96 DPI CSS reference

  const GRID_PATTERNS = new Set(['hexgrid', 'trigrid']);
  const NO_CENTER_PATTERNS = new Set(['sacred', 'hexgrid', 'trigrid']);

  const PRESETS = {
    roundCoaster: {
      pattern: 'mandala', shape: 'circle', sizeMm: 100, layers: 12, rings: 4,
      cellGapMm: 2.2, marginMm: 5, borderGapMm: 2.0, rotation: 0, centerMotif: 'auto',
      showOuterRing: false, gridFillEdge: true, hangingHole: false, holeDiaMm: 4, holeFitMode: 'auto',
    },
    hexCoaster: {
      pattern: 'hexgrid', shape: 'hexagon', sizeMm: 95, layers: 12, rings: 3,
      cellGapMm: 2.2, marginMm: 5, borderGapMm: 2.0, rotation: 0, centerMotif: 'auto',
      showOuterRing: false, gridFillEdge: true, hangingHole: false, holeDiaMm: 4, holeFitMode: 'auto',
    },
    ornament: {
      pattern: 'lotus', shape: 'star', sizeMm: 95, layers: 10, rings: 2,
      cellGapMm: 2.0, marginMm: 4.5, borderGapMm: 2.0, rotation: 0, centerMotif: 'star',
      showOuterRing: false, gridFillEdge: true, hangingHole: true, holeDiaMm: 4, holeFitMode: 'auto',
    },
    trivet: {
      pattern: 'trigrid', shape: 'square', sizeMm: 180, layers: 12, rings: 3,
      cellGapMm: 3.0, marginMm: 8, borderGapMm: 2.5, rotation: 0, centerMotif: 'auto',
      showOuterRing: false, gridFillEdge: true, hangingHole: false, holeDiaMm: 4, holeFitMode: 'auto',
    },
    wallArt: {
      pattern: 'spiral', shape: 'octagon', sizeMm: 250, layers: 16, rings: 5,
      cellGapMm: 2.5, marginMm: 10, borderGapMm: 3.0, rotation: 0, centerMotif: 'star',
      showOuterRing: false, gridFillEdge: true, hangingHole: false, holeDiaMm: 5, holeFitMode: 'auto',
    },
  };

  const DEFAULT_STATE = Object.assign({
    unit: 'mm',
    preset: 'roundCoaster',
    sheetMode: 'auto',
    sheetWMm: 300,
    sheetHMm: 300,
    strokeMm: 0.10,
    polyTwistDeg: 15,
    sbRings: true,
    sbRays: true,
    sbStar: true,
    showScaleGuide: false,
  }, PRESETS.roundCoaster);

  const I18N = {
    en: {
      title: 'Geometric Coaster & Wall Art',
      subtitle: 'Laser-ready mandala & sacred geometry SVG generator',
      promoTitle: 'Need 72 Ready-to-Cut Master Designs?',
      promoGumroad: 'Master Pack · $4.99 →',
      promoPaypal: 'PayPal ♥',
      modeBasic: 'Basic Mode',
      modeDetail: 'Detail Mode',
      secPresets: 'Quick Presets',
      preRoundCoaster: 'Round Coaster',
      preHexCoaster: 'Hex Coaster',
      preOrnament: 'Star Ornament',
      preTrivet: 'Trivet 180mm',
      preWallArt: 'Wall Art 250mm',
      preShortCoaster: 'Coaster',
      preShortHex: 'Hex',
      preShortOrnament: 'Ornament',
      preShortTrivet: 'Trivet',
      preShortWallArt: 'Wall Art',
      preCustomTag: 'Custom',
      secPattern: 'Pattern & Frame',
      patMandala: 'Sacred Mandala',
      patLotus: 'Lotus Petals',
      patSacred: 'Flower of Life',
      patHexgrid: 'Hex Hive Grid',
      patTrigrid: 'Triangular Grid',
      patPolygons: 'Nested Polygons',
      patSpiral: 'Fibonacci Spiral',
      patStarburst: 'Radial Starburst',
      shapeCircle: 'Circle',
      shapeHex: 'Hexagon',
      shapeOct: 'Octagon',
      shapeSquare: 'Rounded Square',
      shapeStar: '5-Point Star',
      secDimensions: 'Dimensions & Density',
      lblUnit: 'Unit',
      lblSize: 'Diameter / Width',
      lblLayers: 'Symmetry / Petals',
      lblPolygonSides: 'Polygon Sides',
      lblCellGap: 'Cell Gap',
      lblRings: 'Inner Rings',
      lblGridDensity: 'Grid Density',
      tagFixed: 'Fixed',
      tagNA: 'N/A',
      tagOff: 'Off',
      secPatternStyle: 'Pattern Style',
      secFrameBorder: 'Frame & Border',
      lblMargin: 'Frame Margin',
      lblBorderGap: 'Outer Border',
      btnBorderOff: '0 Off',
      lblRotation: 'Rotation',
      btnResetRot: '0° Reset',
      lblCenter: 'Center Motif',
      centerOff: 'Off',
      centerAuto: 'Rosette',
      centerStar: 'Star',
      centerOpen: 'Open',
      lblPolyTwist: 'Layer Twist',
      lblStarburstParts: 'Starburst Elements',
      sbRings: 'Rings',
      sbRays: 'Rays',
      sbStar: 'Star',
      optGridFill: 'Edge Fill (Trim to Frame)',
      tagFill: 'Fill',
      optOuterRing: 'Pattern Outer Ring',
      optDoubleBorder: 'Inner Decorative Border',
      optHangingHole: 'Ornament Hanging Hole',
      tagEngrave: 'Engrave',
      tagCut: 'Cut',
      lblHoleDia: 'Hole Diameter',
      lblHoleFit: 'Pattern Size',
      holeFitAuto: 'Auto',
      holeFitKeep: 'Keep',
      secLaser: 'Sheet & Laser Export',
      lblSheetSize: 'Sheet / Canvas Size',
      sheetAuto: 'Auto',
      sheetLetter: 'Letter',
      sheetCustom: 'Custom',
      lblSheetW: 'Sheet W',
      lblSheetH: 'Sheet H',
      lblStroke: 'Cut / Engrave Stroke Width',
      optScaleGuide: '30mm / 1" Scale Verification Square',
      legendCut: 'Cut (#FF0000)',
      legendEngrave: 'Engrave / Guide (#0055FF)',
      mobilePreview: 'Preview Sheet',
      mobileBackToEdit: 'Back to Edit',
      btnReset: 'Reset',
      btnSave: 'Save',
      btnLoad: 'Load',
      btnFit: 'Fit',
      btnDownload: 'Download',
      badgeAuto: 'Auto Fit',
      badgeFits: 'Fits {sheet}',
      badgeExceeds: 'Exceeds {sheet}',
      warnExceeds: 'Exceeds {sheet} ({sheetDims}) — Switch to Auto or reduce size',
      dlModalTitle: 'Download Laser Blueprint',
      dlPdfTitle: '1. Print-Ready PDF (1:1 Scale)',
      dlPdfDesc: '1:1 vector PDF. Print at "Actual Size (100%)" or open in Glowforge/AI.',
      dlPdfBtn: 'Download PDF',
      dlJpgTitle: '2. JPG Image (300dpi)',
      dlJpgDesc: '300dpi white-background image for sharing or quick reference.',
      dlJpgBtn: 'Download JPG',
      svgEditTitle: '3. Editable Text SVG (Laser Ready)',
      svgEditDesc: 'True {unit} scale, transparent artboard. Red = Cut · Blue = Engrave.',
      svgEditBtn: 'Download Editable SVG',
      btnGetFont: 'Get Used Free Font (Inter) ↗',
      svgOutlineTitle: '4. Outline Path SVG (Zero Missing Fonts)',
      svgOutlineDesc: 'Text converted to vector paths — opens identically in any laser app.',
      svgOutlineBtn: 'Download Outline SVG',
      dlNotePdf: 'PDF downloaded (1:1 vector). Print at 100% scale.',
      dlNoteJpg: 'JPG downloaded (300dpi)',
      dlNoteSvgEdit: 'Editable SVG downloaded ({unit})',
      dlNoteSvgOut: 'Outline SVG downloaded',
      dlWorking: 'Generating file...',
      dlFailed: 'Export failed. Please try again.',
      toastDlOk: 'Download ready!',
      modalPromoTitle: 'Want 72 Ready-to-Cut Master Designs?',
      modalPromoSub: '231 Files · 3D Layers · Coaster Holders · SVG · DXF · PDF',
      modalPromoBtn: 'Master Pack · $4.99 →',
      scopeBanner: '1 Sheet · {w} × {h} · Exact 1:1 Real Scale',
      toastReset: 'Settings reset to default.',
      toastSaved: 'Settings saved as JSON.',
      toastLoaded: 'Settings loaded.',
      toastLoadError: 'Invalid settings JSON file.',
      toastPreset: 'Preset applied: {name}',
    },
    ko: {
      title: '기하학 코스터 · 월아트 생성기',
      subtitle: '레이저 컷팅·각인용 만다라 & 신성 기하학 SVG 생성기',
      promoTitle: '바로 컷팅할 72종 마스터 팩이 필요하신가요?',
      promoGumroad: '마스터 팩 · $4.99 →',
      promoPaypal: 'PayPal 후원 ♥',
      modeBasic: '기본 모드',
      modeDetail: '상세 모드',
      secPresets: '빠른 프리셋',
      preRoundCoaster: '원형 코스터',
      preHexCoaster: '육각 코스터',
      preOrnament: '별 오너먼트',
      preTrivet: '냄비받침 180mm',
      preWallArt: '월아트 250mm',
      preShortCoaster: '코스터',
      preShortHex: '육각',
      preShortOrnament: '오너먼트',
      preShortTrivet: '냄비받침',
      preShortWallArt: '월아트',
      preCustomTag: '사용자 설정',
      secPattern: '패턴 & 외곽 형태',
      patMandala: '만다라 꽃잎',
      patLotus: '로터스 연꽃',
      patSacred: '생명의 꽃',
      patHexgrid: '육각 벌집',
      patTrigrid: '삼각 격자',
      patPolygons: '중첩 다각형',
      patSpiral: '피보나치 나선',
      patStarburst: '방사형 스타버스트',
      shapeCircle: '원형',
      shapeHex: '육각형',
      shapeOct: '팔각형',
      shapeSquare: '둥근 사각형',
      shapeStar: '5각 별',
      secDimensions: '치수 & 밀도',
      lblUnit: '단위',
      lblSize: '지름 / 가로폭',
      lblLayers: '대칭 / 꽃잎 수',
      lblPolygonSides: '다각형 변 수',
      lblCellGap: '셀 간격',
      lblRings: '내부 링 밀도',
      lblGridDensity: '격자 밀도',
      tagFixed: '고정',
      tagNA: '미적용',
      tagOff: '꺼짐',
      secPatternStyle: '패턴 스타일',
      secFrameBorder: '프레임 & 테두리',
      lblMargin: '외곽 여백',
      lblBorderGap: '외곽 장식선',
      btnBorderOff: '0 끄기',
      lblRotation: '전체 회전각',
      btnResetRot: '0° 정방향',
      lblCenter: '중심 모티프',
      centerOff: '없음',
      centerAuto: '로제트',
      centerStar: '별',
      centerOpen: '비움',
      lblPolyTwist: '단별 회전각',
      lblStarburstParts: '스타버스트 요소',
      sbRings: '동심원',
      sbRays: '방사선',
      sbStar: '별',
      optGridFill: '외곽 채우기 (프레임 맞춤)',
      tagFill: '채우기',
      optOuterRing: '패턴 외곽 원',
      optDoubleBorder: '내부 장식 테두리',
      optHangingHole: '오너먼트 걸이 구멍',
      tagEngrave: '각인',
      tagCut: '컷팅',
      lblHoleDia: '구멍 지름',
      lblHoleFit: '문양 크기',
      holeFitAuto: '자동',
      holeFitKeep: '유지',
      secLaser: '대지 & 레이저 출력',
      lblSheetSize: '대지 크기 (시트)',
      sheetAuto: '자동',
      sheetLetter: '레터',
      sheetCustom: '직접입력',
      lblSheetW: '대지 가로',
      lblSheetH: '대지 세로',
      lblStroke: '컷팅 / 각인 선굵기',
      optScaleGuide: '30mm / 1" 실측 검증 스퀘어',
      legendCut: '컷팅 (#FF0000)',
      legendEngrave: '각인 / 가이드 (#0055FF)',
      mobilePreview: '도면 미리보기',
      mobileBackToEdit: '편집으로 돌아가기',
      btnReset: '초기화',
      btnSave: '저장',
      btnLoad: '불러오기',
      btnFit: '맞춤',
      btnDownload: '다운로드',
      badgeAuto: '자동 맞춤',
      badgeFits: '{sheet} 적합',
      badgeExceeds: '{sheet} 초과',
      warnExceeds: '{sheet} ({sheetDims}) 초과 — 자동 대지 또는 크기 축소 권장',
      dlModalTitle: '레이저 도면 다운로드',
      dlPdfTitle: '1. 인쇄용 PDF (1:1 실측)',
      dlPdfDesc: '1:1 실측 벡터 PDF. 종이 시안은 "실제 크기(100%)" 인쇄, Glowforge·AI 바로 열기.',
      dlPdfBtn: 'PDF 다운로드',
      dlJpgTitle: '2. JPG 이미지 (300dpi)',
      dlJpgDesc: '공유·시안 확인·작업 참고용 300dpi 흰 배경 이미지.',
      dlJpgBtn: 'JPG 다운로드',
      svgEditTitle: '3. 편집용 텍스트 SVG (레이저 표준)',
      svgEditDesc: '실측 {unit} · 투명 대지. 빨강(#ff0000)=컷팅 · 파랑(#0055ff)=각인.',
      svgEditBtn: '편집용 SVG 다운로드',
      btnGetFont: '사용된 무료 폰트 받기 (Inter) ↗',
      svgOutlineTitle: '4. 아웃라인 패스 SVG (폰트 깨짐 0%)',
      svgOutlineDesc: '텍스트를 벡터 패스로 변환 — 모든 레이저 앱에서 폰트 깨짐 0%.',
      svgOutlineBtn: '아웃라인 SVG 다운로드',
      dlNotePdf: 'PDF 다운로드 완료 (1:1 벡터). 100% 인쇄 권장.',
      dlNoteJpg: 'JPG 다운로드 완료 (300dpi)',
      dlNoteSvgEdit: '편집용 SVG 다운로드 완료 ({unit})',
      dlNoteSvgOut: '아웃라인 SVG 다운로드 완료',
      dlWorking: '파일 생성 중...',
      dlFailed: '내보내기에 실패했습니다.',
      toastDlOk: '다운로드 완료!',
      modalPromoTitle: '바로 컷팅할 72종 마스터 디자인 팩이 필요하신가요?',
      modalPromoSub: '231파일 · 3D 레이어 · 코스터 거치대 · SVG · DXF · PDF (상업용)',
      modalPromoBtn: '마스터 팩 · $4.99 →',
      scopeBanner: '1 시트 · {w} × {h} · 1:1 실측 스케일',
      toastReset: '설정이 기본값으로 초기화되었습니다.',
      toastSaved: '설정이 JSON 파일로 저장되었습니다.',
      toastLoaded: '설정을 불러왔습니다.',
      toastLoadError: '올바른 설정 JSON 파일이 아닙니다.',
      toastPreset: '프리셋 적용됨: {name}',
    },
    ja: {
      title: '幾何学コースター・ウォールアート',
      subtitle: 'レーザー加工用 曼荼羅＆神聖幾何学 SVGジェネレーター',
      promoTitle: 'すぐ使える72種マスターパックが必要ですか？',
      promoGumroad: 'マスターパック · $4.99 →',
      promoPaypal: 'PayPal 支援 ♥',
      modeBasic: '基本モード',
      modeDetail: '詳細モード',
      secPresets: 'クイックプリセット',
      preRoundCoaster: '丸型コースター',
      preHexCoaster: '六角コースター',
      preOrnament: '星型オーナメント',
      preTrivet: '鍋敷き 180mm',
      preWallArt: 'ウォールアート 250mm',
      preShortCoaster: 'コースター',
      preShortHex: '六角',
      preShortOrnament: '星飾り',
      preShortTrivet: '鍋敷き',
      preShortWallArt: '壁飾り',
      preCustomTag: 'カスタム',
      secPattern: 'パターン＆外枠',
      patMandala: '曼荼羅ペタル',
      patLotus: 'ロータス蓮華',
      patSacred: 'フラワーオブライフ',
      patHexgrid: '六角ハニカム',
      patTrigrid: '三角グリッド',
      patPolygons: '多重ポリゴン',
      patSpiral: 'フィボナッチ螺旋',
      patStarburst: '放射スターバースト',
      shapeCircle: '円形',
      shapeHex: '六角形',
      shapeOct: '八角形',
      shapeSquare: '角丸四角',
      shapeStar: '五芒星',
      secDimensions: 'サイズ＆密度',
      lblUnit: '単位',
      lblSize: '直径 / 横幅',
      lblLayers: '対称数 / 花弁',
      lblPolygonSides: '多角形の辺数',
      lblCellGap: 'セル間隔',
      lblRings: 'リング密度',
      lblGridDensity: 'グリッド密度',
      tagFixed: '固定',
      tagNA: '対象外',
      tagOff: 'OFF',
      secPatternStyle: 'パターンスタイル',
      secFrameBorder: 'フレーム＆ボーダー',
      lblMargin: '外枠余白',
      lblBorderGap: '外周装飾枠',
      btnBorderOff: '0 OFF',
      lblRotation: '回転角度',
      btnResetRot: '0° リセット',
      lblCenter: '中央モチーフ',
      centerOff: 'なし',
      centerAuto: 'ロゼット',
      centerStar: 'スター',
      centerOpen: '空白',
      lblPolyTwist: '層ひねり角',
      lblStarburstParts: 'スターバースト要素',
      sbRings: 'リング',
      sbRays: '放射ライン',
      sbStar: '星型',
      optGridFill: '外枠ぴったり埋め (境界トリム)',
      tagFill: '埋め',
      optOuterRing: 'パターン外周リング',
      optDoubleBorder: '内側装飾ボーダー',
      optHangingHole: '吊り下げ穴を追加',
      tagEngrave: '彫刻',
      tagCut: 'カット',
      lblHoleDia: '穴の直径',
      lblHoleFit: '模様サイズ',
      holeFitAuto: '自動',
      holeFitKeep: '維持',
      secLaser: 'シート＆レーザー出力',
      lblSheetSize: 'シート / 用紙サイズ',
      sheetAuto: '自動',
      sheetLetter: 'レター',
      sheetCustom: 'カスタム',
      lblSheetW: 'シート幅',
      lblSheetH: 'シート高',
      lblStroke: 'カット / 彫刻 線幅',
      optScaleGuide: '30mm / 1" 実寸確認スクエア',
      legendCut: 'カット (#FF0000)',
      legendEngrave: '彫刻 / ガイド (#0055FF)',
      mobilePreview: 'プレビューを表示',
      mobileBackToEdit: '編集に戻る',
      btnReset: 'リセット',
      btnSave: '保存',
      btnLoad: '読込',
      btnFit: '全体',
      btnDownload: 'ダウンロード',
      badgeAuto: '自動フィット',
      badgeFits: '{sheet} 収まりOK',
      badgeExceeds: '{sheet} 超過',
      warnExceeds: '{sheet} ({sheetDims}) 超過 — 自動シートまたは縮小推奨',
      dlModalTitle: 'レーザー図面ダウンロード',
      dlPdfTitle: '1. 印刷用 PDF (1:1 実寸)',
      dlPdfDesc: '1:1実寸ベクターPDF。仮出力は「実際のサイズ(100%)」で印刷。',
      dlPdfBtn: 'PDFを保存',
      dlJpgTitle: '2. JPG画像 (300dpi)',
      dlJpgDesc: '共有・確認用の300dpi白背景イメージ。',
      dlJpgBtn: 'JPGを保存',
      svgEditTitle: '3. 編集用テキスト SVG',
      svgEditDesc: '実寸{unit}・透過アートボード。赤=カット・青=彫刻。',
      svgEditBtn: '編集用SVGを保存',
      btnGetFont: '使用中の無料フォント (Inter) ↗',
      svgOutlineTitle: '4. アウトラインパス SVG（フォント不要）',
      svgOutlineDesc: '全テキストをパス化 — LightBurn等で文字化けゼロ。',
      svgOutlineBtn: 'アウトラインSVG保存',
      dlNotePdf: 'PDF保存完了（1:1ベクター）。100%倍率で印刷推奨。',
      dlNoteJpg: 'JPG保存完了 (300dpi)',
      dlNoteSvgEdit: '編集用SVG保存完了 ({unit})',
      dlNoteSvgOut: 'アウトラインSVG保存完了',
      dlWorking: 'ファイル生成中...',
      dlFailed: 'エクスポートに失敗しました。',
      toastDlOk: 'ダウンロード完了！',
      modalPromoTitle: 'すぐカットできる72種マスターパック',
      modalPromoSub: '231ファイル · 3Dレイヤー · コースタースタンド · SVG · DXF · PDF',
      modalPromoBtn: 'マスターパック · $4.99 →',
      scopeBanner: '1シート · {w} × {h} · 1:1実寸スケール',
      toastReset: '設定を初期値にリセットしました。',
      toastSaved: '設定をJSONファイルに保存しました。',
      toastLoaded: '設定を読み込みました。',
      toastLoadError: '無効なJSON設定ファイルです。',
      toastPreset: 'プリセット適用: {name}',
    },
    zh: {
      title: '几何杯垫与墙饰生成器',
      subtitle: '激光切割与雕刻专用曼陀罗及神圣几何 SVG 生成器',
      promoTitle: '需要 72 款即用激光切割大师合集？',
      promoGumroad: '大师合集 · $4.99 →',
      promoPaypal: 'PayPal 赞助 ♥',
      modeBasic: '基础模式',
      modeDetail: '高级模式',
      secPresets: '快捷预设',
      preRoundCoaster: '圆形杯垫',
      preHexCoaster: '六角杯垫',
      preOrnament: '星形挂饰',
      preTrivet: '隔热垫 180mm',
      preWallArt: '墙面艺术 250mm',
      preShortCoaster: '杯垫',
      preShortHex: '六角',
      preShortOrnament: '星挂饰',
      preShortTrivet: '隔热垫',
      preShortWallArt: '墙饰',
      preCustomTag: '自定义',
      secPattern: '图案与外框',
      patMandala: '神圣曼陀罗',
      patLotus: '莲花花瓣',
      patSacred: '生命之花',
      patHexgrid: '六角蜂巢',
      patTrigrid: '三角网格',
      patPolygons: '嵌套多边形',
      patSpiral: '斐波那契螺旋',
      patStarburst: '放射星芒',
      shapeCircle: '圆形',
      shapeHex: '六边形',
      shapeOct: '八边形',
      shapeSquare: '圆角方形',
      shapeStar: '五角星',
      secDimensions: '尺寸与密度',
      lblUnit: '单位',
      lblSize: '直径 / 宽度',
      lblLayers: '对称数 / 花瓣',
      lblPolygonSides: '多边形边数',
      lblCellGap: '网格间距',
      lblRings: '内环密度',
      lblGridDensity: '网格密度',
      tagFixed: '固定',
      tagNA: '不适用',
      tagOff: '关闭',
      secPatternStyle: '图案样式',
      secFrameBorder: '边框与挂孔',
      lblMargin: '外框边距',
      lblBorderGap: '外装饰框',
      btnBorderOff: '0 关闭',
      lblRotation: '旋转角度',
      btnResetRot: '0° 复位',
      lblCenter: '中心样式',
      centerOff: '无',
      centerAuto: '花结',
      centerStar: '星形',
      centerOpen: '留空',
      lblPolyTwist: '逐层旋转',
      lblStarburstParts: '星芒显示元素',
      sbRings: '同心圆',
      sbRays: '放射线',
      sbStar: '星形',
      optGridFill: '贴边填满 (按外框裁切)',
      tagFill: '填充',
      optOuterRing: '图案外圆环',
      optDoubleBorder: '内部装饰边框',
      optHangingHole: '添加挂饰圆孔',
      tagEngrave: '雕刻',
      tagCut: '切割',
      lblHoleDia: '圆孔直径',
      lblHoleFit: '图案尺寸',
      holeFitAuto: '自动',
      holeFitKeep: '保持',
      secLaser: '画布与激光导出',
      lblSheetSize: '画布 / 纸张尺寸',
      sheetAuto: '自动',
      sheetLetter: '美标信纸',
      sheetCustom: '自定义',
      lblSheetW: '画布宽',
      lblSheetH: '画布高',
      lblStroke: '切割 / 雕刻 线宽',
      optScaleGuide: '30mm / 1" 实寸校验方框',
      legendCut: '切割 (#FF0000)',
      legendEngrave: '雕刻 / 引导 (#0055FF)',
      mobilePreview: '预览图纸',
      mobileBackToEdit: '返回编辑',
      btnReset: '重置',
      btnSave: '保存',
      btnLoad: '导入',
      btnFit: '适应',
      btnDownload: '下载',
      badgeAuto: '自动适配',
      badgeFits: '适配 {sheet}',
      badgeExceeds: '超出 {sheet}',
      warnExceeds: '超出 {sheet} ({sheetDims}) — 请切换自动画布或缩小尺寸',
      dlModalTitle: '下载激光图纸',
      dlPdfTitle: '1. 打印版 PDF (1:1 实寸)',
      dlPdfDesc: '1:1 实寸矢量 PDF。打样请按“实际大小(100%)”打印。',
      dlPdfBtn: '下载 PDF',
      dlJpgTitle: '2. JPG 高清图 (300dpi)',
      dlJpgDesc: '300dpi 白底高清图纸，便于分享与参考。',
      dlJpgBtn: '下载 JPG',
      svgEditTitle: '3. 可编辑文字 SVG (激光标准)',
      svgEditDesc: '实寸 {unit} · 透明画板。红=切割 · 蓝=雕刻。',
      svgEditBtn: '下载可编辑 SVG',
      btnGetFont: '获取所用免费字体 (Inter) ↗',
      svgOutlineTitle: '4. 路径转曲 SVG (零缺字)',
      svgOutlineDesc: '文字转为矢量路径 — 任意激光软件无损打开。',
      svgOutlineBtn: '下载转曲 SVG',
      dlNotePdf: 'PDF已下载（1:1矢量），建议100%比例打印。',
      dlNoteJpg: 'JPG已下载 (300dpi)',
      dlNoteSvgEdit: '可编辑 SVG 已下载 ({unit})',
      dlNoteSvgOut: '转曲 SVG 已下载',
      dlWorking: '正在生成文件...',
      dlFailed: '导出失败，请重试。',
      toastDlOk: '下载完成！',
      modalPromoTitle: '想要 72 款即用精选切割大师包？',
      modalPromoSub: '231个文件 · 3D分层 · 杯垫支架 · SVG · DXF · PDF (含商用)',
      modalPromoBtn: '大师合集 · $4.99 →',
      scopeBanner: '1 张图纸 · {w} × {h} · 1:1 真实比例',
      toastReset: '已重置为默认参数。',
      toastSaved: '参数已保存为 JSON 文件。',
      toastLoaded: '参数导入成功。',
      toastLoadError: '无效的 JSON 参数文件。',
      toastPreset: '已应用预设：{name}',
    },
  };

  let state = Object.assign({}, DEFAULT_STATE);
  let lastRender = { widthMm: 112, heightMm: 112, sizeMm: 100, exceedsSheet: false };
  let currentZoom = 1;

  const $ = (id) => document.getElementById(id);
  const sheetPage = $('sheetPage');
  const pageInfoEl = $('pageInfo');
  const sheetBadgeEl = $('sheetBadge');
  const dlScopeBanner = $('dlScopeBanner');
  const holeSubBox = $('holeSubBox');
  const customSheetBox = $('customSheetBox');
  const canvasWarnPill = $('canvasWarnPill');
  const canvasWarnMsg = $('canvasWarnMsg');
  const activePresetTag = $('activePresetTag');

  const fieldLayers = $('fieldLayers');
  const lblLayersEl = $('lblLayersEl');
  const pillLayersFixed = $('pillLayersFixed');
  const fieldCellGap = $('fieldCellGap');
  const lblRingsEl = $('lblRingsEl');
  const fieldCenter = $('fieldCenter');
  const pillCenterFixed = $('pillCenterFixed');
  const fieldPolyTwist = $('fieldPolyTwist');
  const pillTwistNA = $('pillTwistNA');
  const btnFlushBorder = $('btnFlushBorder');
  const btnResetRot = $('btnResetRot');
  const btnResetTwist = $('btnResetTwist');
  const starburstOptBox = $('starburstOptBox');
  const rowGridFill = $('rowGridFill');
  const rowOuterRing = $('rowOuterRing');

  const inpSize = $('inpSize');
  const inpLayers = $('inpLayers');
  const inpCellGap = $('inpCellGap');
  const inpRings = $('inpRings');
  const inpMargin = $('inpMargin');
  const inpBorderGap = $('inpBorderGap');
  const inpRotation = $('inpRotation');
  const inpPolyTwist = $('inpPolyTwist');
  const inpHoleDia = $('inpHoleDia');
  const inpSheetW = $('inpSheetW');
  const inpSheetH = $('inpSheetH');
  const chkGridFill = $('chkGridFill');
  const chkOuterRing = $('chkOuterRing');
  const chkHangingHole = $('chkHangingHole');
  const chkScaleGuide = $('chkScaleGuide');

  function getLang() {
    return (window.MicroShell && typeof MicroShell.getLang === 'function')
      ? MicroShell.getLang()
      : (document.documentElement.lang || 'en');
  }

  function t(key) {
    const lang = getLang();
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function showToast(msg) {
    if (window.MicroShell && typeof MicroShell.toast === 'function') {
      MicroShell.toast(msg);
      return;
    }
    if (window.MicroShell && typeof MicroShell.showToast === 'function') {
      MicroShell.showToast(msg);
      return;
    }
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function formatDisplayUnit(mmVal, decimalsIn) {
    if (state.unit === 'in') {
      return Number((mmVal / MM_PER_IN).toFixed(decimalsIn || 2));
    }
    return Number(mmVal.toFixed(1));
  }

  function parseInputToMm(val) {
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return null;
    return state.unit === 'in' ? n * MM_PER_IN : n;
  }

  function getEffectiveMarginMm() {
    const holeDia = Math.max(2, Math.min(12, Number(state.holeDiaMm) || 4));
    const holeR = holeDia / 2;
    const holeEdgePad = Math.max(2.6, holeR * 0.95);
    if (state.hangingHole && state.holeFitMode !== 'keep' && state.shape !== 'star') {
      return Math.max(state.marginMm, holeEdgePad + holeDia + 2.2);
    }
    return state.marginMm;
  }

  function syncBorderGapLimit() {
    const isIn = state.unit === 'in';
    const maxGapMm = Math.max(0, Math.floor((getEffectiveMarginMm() - 1.2) * 10) / 10);
    if (state.borderGapMm > maxGapMm) {
      state.borderGapMm = maxGapMm;
    }
    inpBorderGap.min = '0';
    inpBorderGap.max = String(formatDisplayUnit(maxGapMm, 2));
    inpBorderGap.step = isIn ? '0.02' : '0.5';
    inpBorderGap.value = formatDisplayUnit(state.borderGapMm, 2);
  }

  function syncUnitAttributes() {
    const isIn = state.unit === 'in';
    const unitLabel = isIn ? 'in' : 'mm';
    $('sizeUnitLabel').textContent = unitLabel;
    $('gapUnitLabel').textContent = unitLabel;
    $('marginUnitLabel').textContent = unitLabel;
    $('borderGapUnitLabel').textContent = unitLabel;
    $('holeUnitLabel').textContent = unitLabel;
    $('sheetWUnitLabel').textContent = unitLabel;
    $('sheetHUnitLabel').textContent = unitLabel;

    inpSize.min = isIn ? '0.8' : '20';
    inpSize.max = isIn ? '23.6' : '600';
    inpSize.step = isIn ? '0.25' : '5';

    inpCellGap.min = isIn ? '0.03' : '0.8';
    inpCellGap.max = isIn ? '0.40' : '10';
    inpCellGap.step = isIn ? '0.01' : '0.2';

    inpMargin.min = isIn ? '0.08' : '2';
    inpMargin.max = isIn ? '1.38' : '35';
    inpMargin.step = isIn ? '0.05' : '0.5';

    syncBorderGapLimit();

    inpHoleDia.min = isIn ? '0.08' : '2';
    inpHoleDia.max = isIn ? '0.47' : '12';
    inpHoleDia.step = isIn ? '0.02' : '0.5';

    inpSheetW.min = isIn ? '2.4' : '60';
    inpSheetW.max = isIn ? '47.2' : '1200';
    inpSheetW.step = isIn ? '0.5' : '10';

    inpSheetH.min = isIn ? '2.4' : '60';
    inpSheetH.max = isIn ? '47.2' : '1200';
    inpSheetH.step = isIn ? '0.5' : '10';
  }

  function setFieldDisabled(fieldEl, pillEl, disabled) {
    if (!fieldEl) return;
    fieldEl.classList.toggle('is-disabled', disabled);
    if (pillEl) pillEl.classList.toggle('is-invisible', !disabled);
    fieldEl.querySelectorAll('input, button').forEach((el) => {
      el.disabled = disabled;
    });
  }

  function syncPatternCapabilities() {
    const isGrid = GRID_PATTERNS.has(state.pattern);
    const isSacred = state.pattern === 'sacred';
    const isPolygons = state.pattern === 'polygons';
    const noCenter = NO_CENTER_PATTERNS.has(state.pattern);

    // Swap Symmetry/Petals <-> Cell Gap for Grid patterns (Hex Hive & Triangular Grid)
    fieldLayers.hidden = isGrid;
    fieldCellGap.hidden = !isGrid;

    if (!isGrid) {
      setFieldDisabled(fieldLayers, pillLayersFixed, isSacred);
      if (isPolygons) {
        lblLayersEl.textContent = t('lblPolygonSides');
        inpLayers.min = '3';
        inpLayers.max = '16';
        inpLayers.step = '1';
        if (state.layers > 16) {
          state.layers = 6;
          inpLayers.value = '6';
        }
      } else {
        lblLayersEl.textContent = t('lblLayers');
        inpLayers.min = '6';
        inpLayers.max = '36';
        inpLayers.step = '2';
        if (state.layers < 6) {
          state.layers = 6;
          inpLayers.value = '6';
        }
      }
    }

    lblRingsEl.textContent = isGrid ? t('lblGridDensity') : t('lblRings');
    setFieldDisabled(fieldCenter, pillCenterFixed, noCenter);

    // Layer Twist sits cleanly beside Rotation (zero jump: grayed out when not Nested Polygons)
    setFieldDisabled(fieldPolyTwist, pillTwistNA, !isPolygons);
    if (btnResetTwist) {
      btnResetTwist.hidden = !isPolygons;
      if (pillTwistNA) pillTwistNA.hidden = isPolygons;
    }

    // Starburst-only element toggles
    if (starburstOptBox) starburstOptBox.hidden = state.pattern !== 'starburst';

    // Edge Fill is UNLOCKED for all 8 patterns (user's choice!)
    if (rowGridFill && chkGridFill) {
      rowGridFill.classList.remove('is-disabled');
      chkGridFill.disabled = false;
    }

    // Pattern Outer Ring applies to the 6 circular/radial patterns (not Hex/Tri grid)
    if (rowOuterRing && chkOuterRing) {
      rowOuterRing.classList.toggle('is-disabled', isGrid);
      chkOuterRing.disabled = isGrid;
    }
  }

  function setSegActive(segId, val) {
    const seg = $(segId);
    if (!seg) return;
    seg.querySelectorAll('button').forEach((b) => {
      const active = b.dataset.val === String(val);
      b.classList.toggle('active', active);
      if (b.hasAttribute('aria-pressed')) {
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    });
  }

  function syncLocalizedTitles() {
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const label = t(el.dataset.i18nTitle);
      el.setAttribute('title', label);
      el.setAttribute('aria-label', label);
    });
  }

  function syncRotationResetBtn() {
    if (btnResetRot) {
      btnResetRot.classList.toggle('is-invisible', (Number(state.rotation) || 0) === 0);
    }
    if (btnResetTwist) {
      btnResetTwist.classList.toggle('is-invisible', (Number(state.polyTwistDeg) || 0) === 0 || state.pattern !== 'polygons');
    }
    if (btnFlushBorder) {
      btnFlushBorder.classList.toggle('is-invisible', (Number(state.borderGapMm) || 0) <= 0);
    }
  }

  function syncStarburstToggles() {
    document.querySelectorAll('#starburstToggleGrid .chip').forEach((btn) => {
      const k = btn.dataset.sb;
      const on = k === 'rings' ? state.sbRings : (k === 'rays' ? state.sbRays : state.sbStar);
      btn.classList.toggle('active', Boolean(on));
    });
  }

  function syncControlsFromState() {
    syncUnitAttributes();

    inpSize.value = formatDisplayUnit(state.sizeMm);
    inpLayers.value = state.layers;
    inpCellGap.value = formatDisplayUnit(state.cellGapMm, 2);
    inpRings.value = state.rings;
    inpMargin.value = formatDisplayUnit(state.marginMm);
    inpBorderGap.value = formatDisplayUnit(state.borderGapMm, 2);
    inpRotation.value = state.rotation;
    inpPolyTwist.value = state.polyTwistDeg;
    inpHoleDia.value = formatDisplayUnit(state.holeDiaMm);
    inpSheetW.value = formatDisplayUnit(state.sheetWMm);
    inpSheetH.value = formatDisplayUnit(state.sheetHMm);

    chkGridFill.checked = state.gridFillEdge !== false;
    chkOuterRing.checked = state.showOuterRing !== false;
    chkHangingHole.checked = Boolean(state.hangingHole);
    chkScaleGuide.checked = Boolean(state.showScaleGuide);
    holeSubBox.hidden = !state.hangingHole;
    customSheetBox.hidden = state.sheetMode !== 'custom';

    document.querySelectorAll('#presetGrid .preset-pic-card').forEach((btn) => {
      const active = btn.dataset.preset === state.preset;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.querySelectorAll('#patternGrid .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pattern === state.pattern);
    });

    setSegActive('shapeSeg', state.shape);
    setSegActive('unitSeg', state.unit);
    setSegActive('centerSeg', state.centerMotif);
    setSegActive('segHoleFit', state.holeFitMode || 'auto');
    setSegActive('segSheet', state.sheetMode);
    setSegActive('segStroke', String(state.strokeMm));

    syncPatternCapabilities();
    syncRotationResetBtn();
    syncStarburstToggles();
    syncLocalizedTitles();

    if (window.MicroShell && typeof MicroShell.syncSegments === 'function') {
      MicroShell.syncSegments();
    }
  }

  function getSheetLabel(mode) {
    if (mode === 'a4') return 'A4';
    if (mode === 'letter') return t('sheetLetter');
    if (mode === 'custom') return t('sheetCustom');
    return t('sheetAuto');
  }

  function updateToolbarMeta() {
    const isIn = state.unit === 'in';
    const wStr = isIn
      ? `${(lastRender.widthMm / MM_PER_IN).toFixed(2)}"`
      : `${Math.round(lastRender.widthMm)} mm`;
    const hStr = isIn
      ? `${(lastRender.heightMm / MM_PER_IN).toFixed(2)}"`
      : `${Math.round(lastRender.heightMm)} mm`;
    const sizeStr = isIn
      ? `${(lastRender.sizeMm / MM_PER_IN).toFixed(2)}"`
      : `${Math.round(lastRender.sizeMm)} mm`;

    if (activePresetTag) {
      const presetMap = {
        roundCoaster: 'preRoundCoaster',
        hexCoaster: 'preHexCoaster',
        ornament: 'preOrnament',
        trivet: 'preTrivet',
        wallArt: 'preWallArt',
      };
      const name = state.preset && presetMap[state.preset] ? t(presetMap[state.preset]) : t('preCustomTag');
      activePresetTag.textContent = `${name} · ${sizeStr}`;
    }

    if (pageInfoEl) {
      pageInfoEl.textContent = `${wStr} × ${hStr} · Ø${sizeStr}`;
    }

    if (sheetBadgeEl) {
      const sheetName = getSheetLabel(state.sheetMode);
      if (state.sheetMode === 'auto') {
        sheetBadgeEl.textContent = t('badgeAuto');
        sheetBadgeEl.classList.remove('warn');
      } else if (lastRender.exceedsSheet) {
        sheetBadgeEl.textContent = t('badgeExceeds').replace('{sheet}', sheetName);
        sheetBadgeEl.classList.add('warn');
      } else {
        sheetBadgeEl.textContent = t('badgeFits').replace('{sheet}', sheetName);
        sheetBadgeEl.classList.remove('warn');
      }
    }

    // Floating canvas warning pill (ZERO sidebar jump!)
    if (canvasWarnPill && canvasWarnMsg) {
      if (lastRender.exceedsSheet && state.sheetMode !== 'auto') {
        const sheetName = getSheetLabel(state.sheetMode);
        canvasWarnMsg.textContent = t('warnExceeds')
          .replace('{sheet}', sheetName)
          .replace('{sheetDims}', `${wStr} × ${hStr}`);
        canvasWarnPill.hidden = false;
      } else {
        canvasWarnPill.hidden = true;
      }
    }

    if (dlScopeBanner) {
      dlScopeBanner.textContent = t('scopeBanner').replace('{w}', wStr).replace('{h}', hStr);
    }

    const unitWord = isIn ? 'inch' : 'mm';
    const badgeSvgEdit = $('badgeSvgEdit');
    if (badgeSvgEdit) {
      badgeSvgEdit.textContent = `${unitWord} Vector`;
    }
    const svgEditDescEl = $('svgEditDescEl');
    if (svgEditDescEl) {
      svgEditDescEl.textContent = t('svgEditDesc').replace('{unit}', unitWord);
    }

    syncPatternCapabilities();
    syncLocalizedTitles();
  }

  function applyZoom(zoom) {
    currentZoom = zoom || currentZoom || 1;
    const baseW = lastRender.widthMm * PX_PER_MM;
    const baseH = lastRender.heightMm * PX_PER_MM;
    sheetPage.style.width = `${Math.max(80, Math.floor(baseW * currentZoom))}px`;
    sheetPage.style.height = `${Math.max(80, Math.floor(baseH * currentZoom))}px`;
  }

  function render() {
    const result = window.MandalaEngine.generate(state, { forPreview: true });
    lastRender = result;
    sheetPage.innerHTML = result.svgMarkup;
    updateToolbarMeta();
    applyZoom(currentZoom);

    if (window.MicroShell && typeof MicroShell.refreshPages === 'function') {
      MicroShell.refreshPages();
    }
  }

  /**
   * Build exact export-grade detached SVG node with TRUE laser stroke (0.01 / 0.10 / 0.25 mm)
   */
  function buildExportPage() {
    const exp = window.MandalaEngine.generate(state, { forPreview: false });
    const parser = new DOMParser();
    const doc = parser.parseFromString(exp.svgMarkup, 'image/svg+xml');
    return {
      svg: doc.documentElement,
      widthMm: exp.widthMm,
      heightMm: exp.heightMm,
      name: 'Sheet1',
    };
  }

  function markCustomPreset() {
    if (state.preset !== null) {
      state.preset = null;
      document.querySelectorAll('#presetGrid .preset-pic-card').forEach((btn) => {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
      });
    }
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    state = Object.assign({}, state, p, { preset: key });
    syncControlsFromState();
    render();
    if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
      MicroShell.fitZoom();
    }
    const labelMap = {
      roundCoaster: 'preRoundCoaster',
      hexCoaster: 'preHexCoaster',
      ornament: 'preOrnament',
      trivet: 'preTrivet',
      wallArt: 'preWallArt',
    };
    showToast(t('toastPreset').replace('{name}', t(labelMap[key] || key)));
  }

  function doReset() {
    state = Object.assign({}, DEFAULT_STATE);
    syncControlsFromState();
    render();
    if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
      MicroShell.fitZoom();
    }
    showToast(t('toastReset'));
  }

  function doSaveJson() {
    const payload = JSON.stringify({
      tool: 'micro-mandala-tools',
      version: 2,
      state,
    }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `MicroStudio_Mandala_${state.pattern}_${Math.round(state.sizeMm)}mm.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast(t('toastSaved'));
  }

  function doLoadJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const next = parsed && parsed.state ? parsed.state : parsed;
        if (!next || typeof next !== 'object' || !('sizeMm' in next || 'pattern' in next)) {
          throw new Error('Invalid schema');
        }
        state = Object.assign({}, DEFAULT_STATE, next, { preset: null });
        syncControlsFromState();
        render();
        if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
          MicroShell.fitZoom();
        }
        showToast(t('toastLoaded'));
      } catch (_err) {
        showToast(t('toastLoadError'));
      }
    };
    reader.readAsText(file);
  }

  /**
   * Wire 4-Format Download Modal matching 1호기 Laser Cut Box Generator's exact 4-language completion notes
   */
  function wireDownloadModal() {
    const fontUrlMap = {
      inter_400: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-400-normal.ttf',
      inter_600: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-600-normal.ttf',
      inter_700: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf',
    };

    const getPrefix = () => `MicroStudio_Mandala_${state.pattern}_${state.shape}_${Math.round(state.sizeMm)}mm`;

    function bindExport(btnId, statusId, exportFn, doneNoteFn) {
      const btn = $(btnId);
      const statusEl = $(statusId);
      if (!btn) return;

      const setStatus = (msg, isErr) => {
        if (!statusEl) return;
        statusEl.textContent = msg;
        statusEl.classList.toggle('error', Boolean(isErr));
        statusEl.style.display = msg ? 'block' : 'none';
      };

      btn.addEventListener('click', async () => {
        if (!window.MicroExport) return;
        btn.disabled = true;
        setStatus(t('dlWorking'), false);
        try {
          const pages = [buildExportPage()];
          await exportFn(pages, {
            prefix: getPrefix(),
            fontUrlMap,
            onStatus: (m) => setStatus(m, false),
          });
          const note = doneNoteFn();
          setStatus(`✓ ${note}`, false);
          showToast(note);
        } catch (err) {
          setStatus((err && err.message) || t('dlFailed'), true);
        } finally {
          btn.disabled = false;
        }
      });
    }

    bindExport(
      'btnDlPdf',
      'pdfStatus',
      (pages, opts) => MicroExport.exportPdf(pages, opts),
      () => t('dlNotePdf')
    );

    bindExport(
      'btnDlJpg',
      'jpgStatus',
      (pages, opts) => MicroExport.exportJpg(pages, opts),
      () => t('dlNoteJpg')
    );

    bindExport(
      'btnSvgEditable',
      'svgEditStatus',
      (pages, opts) => MicroExport.exportEditableSvg(pages, opts),
      () => t('dlNoteSvgEdit').replace('{unit}', state.unit === 'in' ? 'inch' : 'mm')
    );

    bindExport(
      'btnSvgOutline',
      'svgOutlineStatus',
      (pages, opts) => MicroExport.exportOutlineSvg(pages, opts),
      () => t('dlNoteSvgOut')
    );
  }

  function wireControls() {
    // 5 Visual Preset Cards
    $('presetGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-pic-card[data-preset]');
      if (!btn) return;
      applyPreset(btn.dataset.preset);
    });

    // 8 Pattern Chips
    $('patternGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip[data-pattern]');
      if (!btn) return;
      const nextPat = btn.dataset.pattern;
      // Default to 6-sided hexagon nicely when entering Nested Polygons from high symmetry count
      if (nextPat === 'polygons' && state.layers > 12) {
        state.layers = 6;
      }
      state.pattern = nextPat;
      markCustomPreset();
      document.querySelectorAll('#patternGrid .chip').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      syncPatternCapabilities();
      syncRotationResetBtn();
      inpLayers.value = state.layers;
      render();
    });

    // 5 Outer Frame Shape Icon Buttons
    $('shapeSeg').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      state.shape = btn.dataset.val;
      markCustomPreset();
      setSegActive('shapeSeg', state.shape);
      syncBorderGapLimit();
      render();
    });

    // Unit Seg
    $('unitSeg').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn || btn.dataset.val === state.unit) return;
      state.unit = btn.dataset.val;
      syncControlsFromState();
      render();
    });

    // Center Motif Seg
    $('centerSeg').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn || btn.disabled) return;
      state.centerMotif = btn.dataset.val;
      markCustomPreset();
      setSegActive('centerSeg', state.centerMotif);
      if (window.MicroShell && MicroShell.syncSegments) MicroShell.syncSegments();
      render();
    });

    // Sheet Size Seg
    $('segSheet').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      state.sheetMode = btn.dataset.val;
      customSheetBox.hidden = state.sheetMode !== 'custom';
      setSegActive('segSheet', state.sheetMode);
      if (window.MicroShell && MicroShell.syncSegments) MicroShell.syncSegments();
      render();
      if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
        MicroShell.fitZoom();
      }
    });

    // Cut / Engrave Stroke Width Seg
    $('segStroke').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      state.strokeMm = parseFloat(btn.dataset.val) || 0.10;
      setSegActive('segStroke', String(btn.dataset.val));
      if (window.MicroShell && MicroShell.syncSegments) MicroShell.syncSegments();
      render();
    });

    // Numeric inputs
    inpSize.addEventListener('input', () => {
      const mm = parseInputToMm(inpSize.value);
      if (mm !== null) {
        state.sizeMm = Math.max(20, Math.min(600, mm));
        markCustomPreset();
        render();
      }
    });

    inpLayers.addEventListener('input', () => {
      const v = parseInt(inpLayers.value, 10);
      if (Number.isFinite(v)) {
        const lo = state.pattern === 'polygons' ? 3 : 6;
        const hi = state.pattern === 'polygons' ? 16 : 36;
        state.layers = Math.max(lo, Math.min(hi, v));
        markCustomPreset();
        render();
      }
    });

    inpCellGap.addEventListener('input', () => {
      const mm = parseInputToMm(inpCellGap.value);
      if (mm !== null) {
        state.cellGapMm = Math.max(0.8, Math.min(10, mm));
        markCustomPreset();
        render();
      }
    });

    inpRings.addEventListener('input', () => {
      const v = parseInt(inpRings.value, 10);
      if (Number.isFinite(v)) {
        state.rings = Math.max(1, Math.min(10, v));
        markCustomPreset();
        render();
      }
    });

    inpMargin.addEventListener('input', () => {
      const mm = parseInputToMm(inpMargin.value);
      if (mm !== null) {
        state.marginMm = Math.max(2, Math.min(35, mm));
        syncBorderGapLimit();
        syncRotationResetBtn();
        markCustomPreset();
        render();
      }
    });

    if (inpBorderGap) {
      inpBorderGap.addEventListener('input', () => {
        const mm = parseInputToMm(inpBorderGap.value);
        if (mm !== null) {
          const maxGapMm = Math.max(0, Math.floor((getEffectiveMarginMm() - 1.2) * 10) / 10);
          state.borderGapMm = Math.max(0, Math.min(maxGapMm, mm));
          if (mm > maxGapMm) {
            inpBorderGap.value = formatDisplayUnit(state.borderGapMm, 2);
          }
          syncRotationResetBtn();
          markCustomPreset();
          render();
        }
      });
    }
    if (btnFlushBorder) {
      btnFlushBorder.addEventListener('click', () => {
        state.borderGapMm = 0;
        inpBorderGap.value = '0';
        syncRotationResetBtn();
        render();
      });
    }

    inpRotation.addEventListener('input', () => {
      const v = parseFloat(inpRotation.value);
      if (Number.isFinite(v)) {
        // Normalize cleanly to -360..360 -> 0..345
        const norm = ((v % 360) + 360) % 360;
        state.rotation = norm;
        if (v < 0 || v >= 360) inpRotation.value = String(norm);
        syncRotationResetBtn();
        markCustomPreset();
        render();
      }
    });

    if (btnResetRot) {
      btnResetRot.addEventListener('click', () => {
        state.rotation = 0;
        inpRotation.value = '0';
        syncRotationResetBtn();
        render();
      });
    }

    inpHoleDia.addEventListener('input', () => {
      const mm = parseInputToMm(inpHoleDia.value);
      if (mm !== null) {
        state.holeDiaMm = Math.max(2, Math.min(12, mm));
        syncBorderGapLimit();
        markCustomPreset();
        render();
      }
    });

    inpSheetW.addEventListener('input', () => {
      const mm = parseInputToMm(inpSheetW.value);
      if (mm !== null) {
        state.sheetWMm = Math.max(60, Math.min(1200, mm));
        render();
      }
    });

    inpSheetH.addEventListener('input', () => {
      const mm = parseInputToMm(inpSheetH.value);
      if (mm !== null) {
        state.sheetHMm = Math.max(60, Math.min(1200, mm));
        render();
      }
    });

    // Nested Polygons Layer Twist
    if (inpPolyTwist) {
      inpPolyTwist.addEventListener('input', () => {
        const v = parseFloat(inpPolyTwist.value);
        if (Number.isFinite(v)) {
          state.polyTwistDeg = Math.max(0, Math.min(45, v));
          syncRotationResetBtn();
          markCustomPreset();
          render();
        }
      });
    }
    if (btnResetTwist) {
      btnResetTwist.addEventListener('click', () => {
        state.polyTwistDeg = 0;
        inpPolyTwist.value = '0';
        syncRotationResetBtn();
        render();
      });
    }

    // Starburst 3 Element Toggles (Rings / Rays / Star)
    const sbGrid = $('starburstToggleGrid');
    if (sbGrid) {
      sbGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip[data-sb]');
        if (!btn) return;
        const k = btn.dataset.sb;
        const keyMap = { rings: 'sbRings', rays: 'sbRays', star: 'sbStar' };
        const prop = keyMap[k];
        if (!prop) return;
        // Prevent turning all 3 off simultaneously so starburst never becomes blank
        const activeCount = [state.sbRings, state.sbRays, state.sbStar].filter(Boolean).length;
        if (state[prop] && activeCount <= 1) return;
        state[prop] = !state[prop];
        syncStarburstToggles();
        markCustomPreset();
        render();
      });
    }

    // Hanging Hole Pattern Size Fit (Auto | Keep)
    const segHoleFit = $('segHoleFit');
    if (segHoleFit) {
      segHoleFit.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-val]');
        if (!btn) return;
        state.holeFitMode = btn.dataset.val;
        setSegActive('segHoleFit', state.holeFitMode);
        syncBorderGapLimit();
        if (window.MicroShell && MicroShell.syncSegments) MicroShell.syncSegments();
        render();
      });
    }

    // Checkboxes
    chkGridFill.addEventListener('change', () => {
      state.gridFillEdge = chkGridFill.checked;
      markCustomPreset();
      render();
    });

    chkOuterRing.addEventListener('change', () => {
      state.showOuterRing = chkOuterRing.checked;
      markCustomPreset();
      render();
    });

    chkHangingHole.addEventListener('change', () => {
      state.hangingHole = chkHangingHole.checked;
      holeSubBox.hidden = !state.hangingHole;
      syncBorderGapLimit();
      if (state.hangingHole && window.MicroShell && MicroShell.syncSegments) {
        MicroShell.syncSegments();
      }
      markCustomPreset();
      render();
    });

    chkScaleGuide.addEventListener('change', () => {
      state.showScaleGuide = chkScaleGuide.checked;
      render();
      if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
        MicroShell.fitZoom();
      }
    });

    // Reset / Save / Load / Download
    const btnReset = $('btnReset');
    const btnSaveJson = $('btnSaveJson');
    const btnLoadJson = $('btnLoadJson');
    const btnOpenDownload = $('btnOpenDownload');
    const fileInput = $('jsonFileInput');

    if (btnReset) btnReset.addEventListener('click', doReset);
    if (btnSaveJson) btnSaveJson.addEventListener('click', doSaveJson);
    if (btnLoadJson && fileInput) {
      btnLoadJson.addEventListener('click', () => {
        fileInput.value = '';
        fileInput.click();
      });
    }
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files[0]) {
          doLoadJson(fileInput.files[0]);
        }
      });
    }
    if (btnOpenDownload) {
      btnOpenDownload.addEventListener('click', () => {
        ['pdfStatus', 'jpgStatus', 'svgEditStatus', 'svgOutlineStatus'].forEach((id) => {
          const el = $(id);
          if (el) {
            el.textContent = '';
            el.style.display = 'none';
            el.classList.remove('error');
          }
        });
        updateToolbarMeta();
        if (window.MicroShell && typeof MicroShell.openModal === 'function') {
          MicroShell.openModal('downloadModal');
        } else {
          const m = $('downloadModal');
          if (m) m.classList.add('open');
        }
      });
    }

    const langBar = $('langBar');
    if (langBar) {
      langBar.addEventListener('click', () => {
        setTimeout(updateToolbarMeta, 0);
      });
    }
  }

  function init() {
    syncControlsFromState();
    wireControls();
    wireDownloadModal();

    if (window.MicroShell && typeof MicroShell.init === 'function') {
      MicroShell.init({
        i18n: I18N,
        showPcBannerOnMobile: false,
        getContentSize: () => ({
          width: lastRender.widthMm * PX_PER_MM,
          height: lastRender.heightMm * PX_PER_MM,
        }),
        onZoomChange: (zoom) => applyZoom(zoom),
        onActivePageChange: () => updateToolbarMeta(),
      });
    }

    render();
    if (window.MicroShell && typeof MicroShell.fitZoom === 'function') {
      MicroShell.fitZoom();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
