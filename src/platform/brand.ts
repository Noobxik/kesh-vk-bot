/**
 * Фирменные элементы Колледжа «Царицыно»: эмблема, звезда и общая основа стилей
 * для карты, QR-табличек и админки. Цвета взяты с логотипа:
 * графит #151413, терракота #CF5A3C, охра #F2A62B.
 */
export const TSARITSYNO_LOGO_SVG = `<svg viewBox="0 0 88 94" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M12 10.5C12 7.8 15 6.2 17.3 7.6L39.5 21.4C40.7 22.1 41.5 23.5 41.5 24.9V39.5C41.5 41.7 39.7 43.5 37.5 43.5H16C13.8 43.5 12 41.7 12 39.5V10.5Z" fill="#151413"/>
  <path d="M46.5 24.9C46.5 23.5 47.3 22.1 48.5 21.4L70.7 7.6C73 6.2 76 7.8 76 10.5V52.5C76 54.7 74.2 56.5 72 56.5H50.5C48.3 56.5 46.5 54.7 46.5 52.5V24.9Z" fill="#CF5A3C"/>
  <path d="M12 52.5C12 50.3 13.8 48.5 16 48.5H37.5C39.7 48.5 41.5 50.3 41.5 52.5V82.5C36.8 76.2 31.2 74.5 24.8 74.5C17.8 74.5 12 69.2 12 61.5V52.5Z" fill="#F2A62B"/>
  <path d="M46.5 64.5C46.5 62.3 48.3 60.5 50.5 60.5H72C74.2 60.5 76 62.3 76 64.5C76 70.6 71.2 74.5 64.5 74.5C57.8 74.5 51.4 76.2 46.5 82.5V64.5Z" fill="#F2A62B"/>
  <path d="M77.5 68L80.2 74.8L87 77.5L80.2 80.2L77.5 87L74.8 80.2L68 77.5L74.8 74.8L77.5 68Z" fill="#F2A62B"/>
</svg>`;

export const TSARITSYNO_STAR_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.2 7.8L23 12l-7.8 3.2L12 23l-3.2-7.8L1 12l7.8-3.2z" fill="#F2A62B" stroke="#151413" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

export const BASE_CSS = `
:root{--cream:#f8f4ea;--paper:#fffdf8;--ink:#151413;--ink-2:#55504a;--ink-3:#8b847a;--line:#e6dfd0;--brick:#cf5a3c;--brick-d:#b3452a;--brick-s:#fdebe5;--ochre:#f2a62b;--ochre-s:#fff3d6;--ok:#2f7a52;--ok-s:#e9f6ee;--err:#b42318;--err-s:#fef0ee;--font:"Montserrat","Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0}
body{font-family:var(--font);font-size:15px;line-height:1.4;color:var(--ink);background:var(--cream);-webkit-font-smoothing:antialiased}
button,input,select{font-family:inherit;color:inherit}
a{color:inherit}
.bar{flex:0 0 auto;height:60px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 16px;background:#fff;border-bottom:1px solid var(--line);position:relative;z-index:60}
.brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:var(--ink);min-width:0}
.logo{width:30px;height:32px;flex:0 0 auto;display:block}
.logo svg{width:100%;height:100%;display:block}
.brand-name{font-weight:800;font-size:13px;letter-spacing:.06em;text-transform:uppercase;line-height:1.05}
@media (prefers-reduced-motion:reduce){*{animation-duration:.001ms!important;animation-delay:0s!important;transition-duration:.001ms!important}}
`;
