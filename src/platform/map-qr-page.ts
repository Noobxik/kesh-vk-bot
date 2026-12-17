import { QR_TEST_POINTS } from '../modules/navigation/building.js';
import { renderQrSvg } from '../modules/navigation/qr.js';
import { BASE_CSS, TSARITSYNO_LOGO_SVG } from './brand.js';

const THEMES = [
  { bg: '#151413', fg: '#f8f4ea', tile: '#ffffff', qr: '#151413', note: '#cfc8bb' },
  { bg: '#cf5a3c', fg: '#ffffff', tile: '#ffffff', qr: '#151413', note: '#fbe3dc' },
  { bg: '#f2a62b', fg: '#151413', tile: '#ffffff', qr: '#151413', note: '#5b3d07' },
];

const SPOT_NAMES: Record<string, string> = {
  'stairs-1': 'у левой лестницы',
  'stairs-2': 'у левой лестницы',
  'stairs-3': 'у левой лестницы',
};

export function renderQrTestPage(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cards = QR_TEST_POINTS.map((point, index) => {
    const theme = THEMES[index % THEMES.length]!;
    const targetUrl = `${cleanBase}/map?from=${encodeURIComponent(point.id)}`;
    const svg = renderQrSvg(targetUrl, { quietZone: 2, color: theme.qr, background: theme.tile });
    return `
    <a class="qc" href="/map?from=${encodeURIComponent(point.id)}" style="--bg:${theme.bg};--fg:${theme.fg};--note:${theme.note}">
      <span class="top"><span class="num">${point.floor}</span><span class="word">этаж</span></span>
      <span class="qr">${svg}</span>
      <span class="cap">${SPOT_NAMES[point.id] ?? ''}</span>
    </a>`;
  }).join('');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>QR-коды · Колледж «Царицыно»</title>
  <style>
${BASE_CSS}
    .bar .back{font-weight:800;font-size:14px;text-decoration:none;border:1px solid var(--line);border-radius:8px;padding:8px 16px;background:#fff}
    .bar .back:hover{background:var(--ochre);color:var(--ink)}
    main{max-width:1020px;margin:0 auto;padding:30px 18px 64px}
    h1{margin:0 0 24px;font-size:clamp(34px,6vw,56px);font-weight:800;letter-spacing:-.045em;line-height:.95}
    .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
    .qc{display:flex;flex-direction:column;align-items:center;gap:16px;text-decoration:none;padding:20px 20px 22px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--fg)}
    .top{align-self:flex-start;display:flex;align-items:baseline;gap:8px}
    .num{font-size:92px;font-weight:800;line-height:.82;letter-spacing:-.07em}
    .word{font-size:20px;font-weight:800;letter-spacing:-.02em}
    .qr{display:block;width:100%;max-width:230px;aspect-ratio:1;padding:10px;border-radius:22px;background:#fff;border:1px solid var(--line)}
    .qr svg{width:100%;height:100%;display:block}
    .cap{font-size:15px;font-weight:700;color:var(--note)}
    @media (max-width:820px){.grid{grid-template-columns:1fr;max-width:380px;margin:0 auto}}
    @media print{.bar{display:none}body{background:#fff}.qc{box-shadow:none!important;transform:none!important;break-inside:avoid}}
  </style>
</head>
<body>
  <header class="bar">
    <a class="brand" href="/map"><span class="logo">${TSARITSYNO_LOGO_SVG}</span><span class="brand-name">Колледж<br>Царицыно</span></a>
    <a class="back" href="/map">К карте</a>
  </header>
  <main>
    <h1>QR-коды у лестниц</h1>
    <section class="grid">${cards}
    </section>
  </main>
</body>
</html>`;
}
