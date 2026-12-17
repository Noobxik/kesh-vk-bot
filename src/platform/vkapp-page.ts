import { BASE_CSS, TSARITSYNO_LOGO_SVG } from './brand.js';

export const VKAPP_PAGE = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<title>КЭШ · Колледж «Царицыно»</title>
<script>
(function(){
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ handler: 'VKWebAppInit', params: {}, type: 'vk-connect' }, '*');
    }
  } catch (e) {}
})();
</script>
<script src="https://cdn.jsdelivr.net/npm/@vkontakte/vk-bridge@2.15.2/dist/browser.min.js" defer></script>
<style>
${BASE_CSS}
html,body{height:100%;overflow:hidden}
body{display:flex;flex-direction:column;background:#fbfaf6;--line:#deded6;--muted:#64635d;--accent:#a53d25;--wide:1060px}
button,input{font:inherit}
button{border:0;background:none;cursor:pointer;padding:0}
[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--brick-d);outline-offset:2px}
.bar{height:calc(76px + env(safe-area-inset-top));padding:env(safe-area-inset-top) max(24px,calc((100% - var(--wide))/2)) 0;background:#fff;border-bottom:1px solid var(--line);z-index:2}
.brand{gap:9px}
.logo{width:37px;height:40px}
.brand-name{font-size:13px;letter-spacing:.035em;line-height:1.13}
.group-pill{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #d5d4cb;border-radius:8px;font-size:14px;font-weight:650;overflow-wrap:anywhere;max-width:25%}
.group-pill:after,.gbtn:after,.week-link:after{content:"";flex:none;width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);color:#89887f}
.group-pill:after{transform:rotate(45deg);margin:-4px 2px 0 0;color:inherit}
.group-pill:hover,.week-link:hover{color:var(--accent);border-color:currentColor}
.tab-lens{display:none}
.tabbar{display:flex;position:absolute;top:env(safe-area-inset-top);height:76px;left:50%;transform:translateX(-50%);z-index:3;gap:30px}
.tbtn{position:relative;display:flex;align-items:center;gap:8px;color:#565650;border-bottom:3px solid transparent;padding-top:3px;font-size:14px;font-weight:550}
.tbtn svg{width:19px;height:19px;stroke-width:1.8}
.tbtn:hover,.tbtn.on{color:var(--accent)}
.tbtn.on{border-color:var(--brick)}
.tab-dot{position:absolute;top:calc(50% - 11px);left:13px;width:9px;height:9px;border-radius:50%;background:var(--brick);border:1.5px solid white;display:none}
.tab-dot.show{display:block}
.views{flex:1;min-height:0;position:relative}
.view{position:absolute;inset:0;overflow:auto;display:none;padding:0 24px 60px}
.view.active{display:block}
.wrap{max-width:840px;margin:auto}
#v-schedule:has(.chooser) .wrap{max-width:var(--wide)}
.map-view{padding:0;overflow:hidden}
.map-frame{width:100%;height:100%;border:0;display:block}
.qr-fab{display:none;align-items:center;gap:6px;position:absolute;top:calc(10px + env(safe-area-inset-top));right:max(16px,calc((100% - var(--wide))/2));z-index:4;background:#fff;border:1px solid var(--line);padding:10px;border-radius:8px;font-size:13px;font-weight:600}
body:has(#v-map.active) .qr-fab.show{display:flex}
h1,h2,p{margin:0}
h1,.db-title{font-size:clamp(26px,3vw,36px);line-height:1.15;letter-spacing:-.04em;font-weight:700}
h2{font-size:20px;letter-spacing:-.025em;line-height:1.3}
.view-title{margin:38px 0 26px}
.intro{display:flex;align-items:center;justify-content:space-between;padding:34px 0 22px;gap:16px}
.intro h1{font-size:clamp(36px,4vw,48px);letter-spacing:-.05em}
.intro p{font-size:17px;color:var(--muted);margin-top:10px}
.campus{width:36%;max-width:356px;height:auto;display:block}
.search-in{width:100%;height:50px;border:1px solid #bbbcb3;border-radius:9px;background:white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2366655f' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='7'/%3E%3Cpath d='m16 16 5 5'/%3E%3C/svg%3E") no-repeat 16px center/21px;padding:0 14px 0 48px;font-size:16px;color:var(--ink)}
.search-in::placeholder{color:#706f68}
.search-in:focus{outline:2px solid var(--brick);outline-offset:-1px}
.lookup{position:sticky;top:0;background:#fbfaf6;padding:6px 0 0;z-index:1}
.result-count{display:flex;align-items:baseline;gap:10px;padding:28px 0 14px;border-bottom:1px solid #c9c8bf}
.result-count span{font-size:14px;color:var(--muted)}
.ggrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:30px}
.gbtn,.week-link{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;overflow-wrap:anywhere;min-height:54px;padding:9px 7px;border-bottom:1px solid var(--line);font-size:15px;font-weight:550}
.gbtn:hover,.gbtn.on,.gbtn:focus-visible{color:var(--accent);background:#f8eee6}
.gbtn:hover:after,.gbtn.on:after{color:currentColor}
.gbtn.section{display:grid;grid-template-columns:1fr auto auto;gap:10px;min-height:62px;font-weight:650;font-size:17px}
.section small{color:var(--muted);font-size:13px;font-weight:450;font-variant-numeric:tabular-nums}
.all-sections{grid-column:1/-1;display:flex;gap:9px;align-items:center;color:var(--accent);font-weight:600;font-size:14px;min-height:46px;border-bottom:1px solid var(--line)}
.all-sections:before{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 0 1.5px 1.5px;transform:rotate(45deg);margin-left:4px}
.gbtn.section[aria-current=true]{color:var(--accent)}
@media(max-width:640px){
  .gbtn.section{min-height:55px;gap:7px;font-size:16px}
  .section small{font-size:12px}
}
.ggrid .muted{grid-column:1/-1;padding:20px 0}
.seg{display:flex;align-items:center;gap:24px;border-bottom:1px solid var(--line);margin:18px 0 30px}
.seg-btn{font-size:15px;color:var(--muted);font-weight:550;padding:14px 0;border-bottom:2px solid transparent}
.seg-btn.on,.seg-btn:hover{color:var(--accent)}
.seg-btn.on{border-color:var(--brick)}
.seg-btn:last-child{margin-left:auto;display:flex;align-items:center;gap:7px}
.date-pick{display:none;margin:0 0 20px;align-items:center;gap:12px}
.date-pick.show{display:flex}
.date-pick input{min-width:0;padding:9px 14px;border-radius:7px;border:1px solid #bdbbb2;background:white;font-size:16px}
.day-banner,.whead,.chg-head,.toggle-row,.mhead{display:flex;align-items:center;justify-content:space-between;gap:12px}
.day-banner{margin-bottom:20px}
.db-sub,.muted,.lnote,.toggle-row small,.wempty{font-size:14px;color:var(--muted);line-height:1.55}
.db-sub,.lnote,.card h2+.muted{margin-top:6px}
.db-pill,.wcnt{white-space:nowrap;font-size:14px;color:var(--muted)}
.card,.lessons,.wday,.chg-list{background:white;border:1px solid var(--line);border-radius:12px;margin-bottom:18px;overflow-wrap:anywhere}
.card{padding:24px}
.card h2{margin-bottom:10px}
.week-link{color:var(--accent);width:100%;padding-inline:0;min-height:46px}
.week-link:last-child{border:0}
.weeks{margin-top:24px}
.weeks b{font-size:14px}
.lcard,.wrow{display:grid;grid-template-columns:120px minmax(0,1fr);gap:20px;padding:22px}
.lcard+.lcard,.wrow,.wempty,.chg-card+.chg-card{border-top:1px solid var(--line)}
.ltime{display:flex;align-items:flex-start;gap:12px}
.lnum{font-size:14px;color:var(--muted);line-height:24px;min-width:16px}
.lclock{white-space:pre-line;font-variant-numeric:tabular-nums;font-weight:500;line-height:1.5;color:var(--muted);font-size:15px}
.lclock::first-line{color:var(--ink);font-weight:700}
.lsubj,.chg-subj{font-size:18px;line-height:1.35;font-weight:650;letter-spacing:-.015em}
.lmeta{display:flex;align-items:center;gap:4px 18px;flex-wrap:wrap;font-size:14px;color:var(--muted);margin-top:5px}
.lroom,.links a{color:var(--accent);font-weight:600;text-underline-offset:4px}
.lroom{min-height:34px}
.lroom:hover{text-decoration:underline}
.ltag{font-size:13px;font-weight:600}
.whead{padding:16px 22px;background:#f4f2eb;border-radius:12px 12px 0 0}
.wtitle{font-weight:700;font-size:17px}
.wempty{padding:14px 22px}
.wrow{padding-block:15px}
.wrow .lsubj{font-size:16px}
.chg-card{padding:22px}
.chg-head{flex-wrap:wrap;margin-bottom:10px}
.chg-when{font-size:14px;color:var(--muted)}
.chg-badge{font-size:12px;font-weight:600;padding:3px 7px;background:var(--ochre-s);color:#794600;border-radius:4px}
.chg-badge.added{background:var(--ok-s);color:var(--ok)}
.chg-badge.removed{background:var(--err-s);color:var(--err)}
.chg-subj.removed{text-decoration:line-through;color:var(--muted)}
.chg-diff{display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 8px;font-size:14px;margin-top:8px}
.lesson-details{margin-top:5px;font-size:13px;color:var(--ink-2)}
.lesson-details summary{cursor:pointer;width:fit-content;padding:6px 0}
.chg-field,.chg-old{color:var(--muted)}
.chg-old{text-decoration:line-through}
.chg-new{font-weight:650}
.chg-arrow{color:var(--accent)}
#settingsCode{color:var(--accent);font-weight:600;overflow-wrap:anywhere}
#settingsCode:after{content:"";display:inline-block;width:7px;height:7px;border:solid currentColor;border-width:1.5px 1.5px 0 0;transform:rotate(45deg);margin-left:10px}
.toggle-row{width:100%;text-align:left}
.toggle-row:disabled{cursor:default}
.toggle-row small{display:block;margin-top:4px}
.switch{flex:none;width:44px;height:26px;border-radius:20px;background:#b8b8b3;padding:3px}
.switch:after{content:"";display:block;width:20px;height:20px;border-radius:50%;background:white}
.switch.on{background:var(--ok)}
.switch.on:after{margin-left:auto}
.links{display:flex;gap:16px;flex-wrap:wrap;font-size:14px}
dialog{width:min(580px,95vw);padding:22px;border:0;border-radius:14px;background:#fbfaf6;color:inherit;max-height:88dvh}
dialog::backdrop{background:rgba(21,20,19,.38)}
.mhead{margin-bottom:12px;font-size:20px}
.mclose{font-size:25px;width:40px;height:40px}
.mbox .ggrid{grid-template-columns:repeat(3,minmax(0,1fr));column-gap:16px}
.mbox .ggrid{max-height:50dvh;overflow-y:auto}
@media(max-width:1040px){
.tabbar{gap:18px}
.tbtn svg{display:none}
.tab-dot{left:auto;right:-8px;top:25px}
.bar{padding-inline:16px}
.group-pill{max-width:19%;font-size:13px}
}
@media(max-width:860px){
.bar{height:calc(60px + env(safe-area-inset-top))}
.logo{width:30px;height:34px}
.brand-name{font-size:11px}
.brand{gap:6px}
.group-pill{max-width:51%;padding:8px 10px}
.view:not(.map-view){padding-bottom:calc(106px + env(safe-area-inset-bottom));scroll-padding-bottom:calc(86px + env(safe-area-inset-bottom))}
.map-view{background:white;padding-bottom:calc(68px + max(12px,env(safe-area-inset-bottom)))}
.tabbar{
  touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  position:absolute;top:auto;bottom:max(12px,env(safe-area-inset-bottom));width:min(510px,calc(100% - 24px));
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;height:auto;padding:5px;
  background:rgba(255,255,255,.97);border:1px solid rgba(255,255,255,.97);border-radius:38px;
  box-shadow:0 6px 24px rgba(48,42,30,.12),0 1px 4px rgba(45,39,30,.09),inset 0 0 0 1px #ffffff90;
}
@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
  .tabbar{background:rgba(255,254,250,.76);-webkit-backdrop-filter:blur(16px) saturate(145%);backdrop-filter:blur(16px) saturate(145%)}
}
.tab-lens{
  display:block;position:absolute;inset:5px auto 5px 5px;width:calc((100% - 10px)/4);border-radius:32px;
  background:linear-gradient(155deg,#ffffff24,#db6d3414);
  box-shadow:inset 0 0 0 1px #c46b431f,inset 0 1px 2px #fff,0 1px 4px #70411f12;
  pointer-events:none;transform:translateX(var(--offset,0%));
}
@media(prefers-reduced-motion:no-preference){
  .tab-lens{transition:transform .30s cubic-bezier(.32,.08,.2,1)}
  .tabbar.dragging .tab-lens{transition:none}
  /* Only the moving lens sits above the icons. Labels are crisp at rest. */
  .tabbar:is(.gliding,.dragging) .tab-lens{
    z-index:2;background:linear-gradient(150deg,#ffffff33,#f3b08816);
    border:1px solid #ffffffdb;box-shadow:inset 0 -2px 3px #9a5c3a21,0 2px 9px #65422620;
    -webkit-backdrop-filter:blur(1.7px) saturate(145%);backdrop-filter:blur(1.7px) saturate(145%);
  }
  .tabbar.dragging .tab-lens{scale:1 1.06}
  .tbtn{transition:color .16s}
}
@media(prefers-reduced-motion:reduce){
  .tab-lens,.tbtn{transition:none!important}
}
@media(prefers-reduced-transparency:reduce){
  .tabbar{background:#fffefa;backdrop-filter:none;-webkit-backdrop-filter:none}
  .tabbar:is(.gliding,.dragging) .tab-lens{z-index:auto;backdrop-filter:none;-webkit-backdrop-filter:none;background:#f8e6db}
}
.tbtn{flex-direction:column;justify-content:center;gap:3px;font-size:clamp(10px,2.7vw,12px);min-height:56px;padding:6px 0;border:0;border-radius:32px;min-width:0}
.tbtn svg{display:block;width:22px;height:22px}
.tbtn.on{font-weight:700}
.tab-dot{top:8px;right:calc(50% - 14px)}
.ggrid{grid-template-columns:repeat(3,minmax(0,1fr));column-gap:18px}
}
@media(max-width:640px){
.view:not(.map-view){padding-inline:16px}
.view-title{margin:24px 0 16px}
.intro{padding:24px 0 14px;gap:4px}
.intro h1{font-size:clamp(24px,7vw,34px)}
.intro p{font-size:14px;margin-top:6px}
.campus{width:41%}
.search-in{height:46px;padding-left:40px;background-position:12px center}
.result-count{padding:22px 0 10px}
h2{font-size:17px}
.ggrid,.mbox .ggrid{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:14px}
.gbtn{font-size:clamp(12px,3.55vw,15px);padding:8px 2px;min-height:49px}
.seg{gap:0;justify-content:space-between;margin:4px 0 22px}
.seg-btn{font-size:clamp(12px,3.35vw,15px)}
.seg-btn:last-child{margin:0;min-width:34px;justify-content:center}
.seg-btn:last-child span{display:none}
.search-in::placeholder{font-size:14px}
.db-title{font-size:22px}
.day-banner{flex-wrap:wrap;gap:5px;margin-bottom:16px}
.card,.chg-card,.mbox{padding:16px}
.lcard,.wrow{padding:16px 12px;grid-template-columns:62px minmax(0,1fr);gap:10px}
.ltime{flex-direction:column;gap:3px}
.lnum{font-size:12px;line-height:1.4}
.lnum:after{content:" пара"}
.lclock{font-size:14px}
.lsubj,.chg-subj,.wrow .lsubj,.wtitle{font-size:16px}
.whead{padding:14px;flex-wrap:wrap;gap:5px}
.db-sub,.lnote,.lmeta,.chg-diff,.chg-when,.wcnt{font-size:13px}
.chg-head{gap:6px}
}
@media(max-width:365px){
.view:not(.map-view){padding-inline:10px}
.seg-btn{font-size:11px}
.group-pill{font-size:12px}
.tabbar{width:calc(100% - 12px);padding:4px}
.tab-lens{inset:4px auto 4px 4px;width:calc((100% - 8px)/4)}
.tbtn{font-size:9px}
}
</style>
</head>
<body>
<header class="bar">
  <a class="brand" href="/"><span class="logo">${TSARITSYNO_LOGO_SVG}</span><span class="brand-name">Колледж<br>Царицыно</span></a>
  <button hidden class="group-pill" id="groupBtn" type="button">Выбрать группу</button>
</header>

    <button class="qr-fab" id="qrScanBtn" type="button">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg>
      Сканировать QR
    </button>

<div class="views">
  <section class="view active" id="v-schedule">
    <div class="wrap">
      <div class="seg" hidden id="periodSeg">
        <button class="seg-btn on" aria-pressed="true" type="button" data-mode="today">Сегодня</button>
        <button class="seg-btn" type="button" data-mode="tomorrow">Завтра</button>
        <button class="seg-btn" type="button" data-mode="week">Неделя</button>
        <button class="seg-btn" type="button" data-mode="nextWeek">След. неделя</button>
        <button class="seg-btn" type="button" data-mode="date" aria-label="Выбрать дату"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg><span>Дата</span></button>
      </div>
      <div class="date-pick" id="datePick"><label for="dateInput">Дата</label><input id="dateInput" type="date"></div>
      <div id="scheduleBody" aria-live="polite"></div>
      <template id="chooser">
        <div class="chooser">
          <div class="intro">
            <div><h1>Расписание</h1><p>Выбери свою группу</p></div>
            <svg class="campus" viewBox="0 0 360 142" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<defs>
 <g id="spire">
  <path fill="#b44930" d="M1 67h38v65H1z"/>
  <path fill="#f3d9b2" d="M0 72h40v4H0zM1 91h38v3H1zM1 122h38v3H1zM4 71h3v56H4zM33 71h3v56h-3z"/>
  <path fill="#373c37" d="M3 66 8 52 13 43 20 18 27 43 32 52 37 66Z"/>
  <path fill="#575c4c" d="M20 18 15 65H4l9-22z"/>
  <path fill="#f3d9b2" d="m0 71 3-20 4 15h26l4-15 3 20zM11 88V78l4-4 4 4v10zM21 88V78l4-4 4 4v10zM11 119V99l4-4 4 4v20zM21 119V99l4-4 4 4v20z"/>
  <path fill="#393c36" d="M13 87v-8l2-2 2 2v8zm10 0v-8l2-2 2 2v8zm-10 30v-16l2-3 2 3v16zm10 0v-16l2-3 2 3v16z"/>
  <path stroke="#363934" stroke-width="1.6" d="M20 26V9"/>
  <circle cx="20" cy="10" r="2" fill="#ca8120"/>
 </g>
 <pattern id="arches" width="13" height="32" patternUnits="userSpaceOnUse" y="91">
  <path fill="#ffe5c7" d="M1 30V8l5.5-6L12 8v22Z"/><path fill="#493b30" d="M3 28V9l3.5-4L10 9v19Z"/><path stroke="#dcae84" d="M3 16h7M6.5 6v22"/>
 </pattern>
 <g id="fir"><path d="M0 0 -7 20h3l-9 20h6l-12 22h38L7 40h6L4 20h3Z"/></g>
</defs>
<circle fill="#f4b545" cx="238" cy="73" r="60"/>
<path fill="#e1dfce" d="M11 130q18-33 38-23 4-36 37-21 25-30 47-8h122q21-10 31 12 30-7 32 20 15-3 30 20Z"/>
<g fill="#898d70"><use href="#fir" transform="translate(52 62) scale(.98 1.12)"/><use href="#fir" transform="translate(306 73) scale(.87 .95)"/></g>
<path fill="#40453f" d="M66 90 88 64h182l22 26z"/>
<path fill="#c55a39" d="M68 87h221v45H68z"/>
<path fill="url(#arches)" d="M68 91h221v32H68z"/>
<path fill="#f2d5a5" d="M68 88h220v4H68zm0 36h220v4H68z"/>
<use href="#spire" transform="translate(73 28) scale(.79)"/><use href="#spire" transform="translate(252 28) scale(.79)"/>
<path fill="#bf5336" d="M135 132V69l44-23 44 23v63z"/>
<path fill="#f9deb4" d="m136 68 43-25 43 25v6l-43-24-43 24zM143 79h72v5h-72zM157 131v-24q0-12 22-22 22 10 22 22v24z"/>
<path fill="#373730" d="M162 132v-24q0-10 17-18 17 8 17 18v24Z"/>
<circle cx="179" cy="66" r="8" fill="#f5d6a5"/><circle cx="179" cy="66" r="5" fill="#3c4239"/>
<use href="#spire" x="116"/><use href="#spire" x="202"/>
<path fill="#525c48" d="M5 132q8-11 20-9 8-20 25-9 10-19 26 1 11-2 19 17zm246 0q11-20 24-11 14-31 31-6 15-7 22 5 15-1 25 12z"/>
<g fill="#343f37"><use href="#fir" transform="translate(63 84) scale(.75 .8)"/><use href="#fir" transform="translate(293 63) scale(1 1.12)"/></g>
<path d="M1 132h358M43 40q7-2 12 4 2-7 10-8M74 24q5 0 8 4 2-5 8-5M305 39q6 0 9 5 3-5 8-5" fill="none" stroke="#42473e" stroke-width="1.7"/>
</svg>
          </div>
          <div class="lookup">
            <input class="search-in" type="search" aria-label="Поиск группы" placeholder="Поиск по группе или коду" autocomplete="off">
            <div class="result-count"><h2>Направления</h2><span></span></div>
          </div>
          <div class="ggrid"></div>
        </div>
      </template>
    </div>
  </section>

  <section class="view map-view" id="v-map">
    <iframe class="map-frame" id="mapFrame" src="/map" title="Карта колледжа"></iframe>
  </section>

  <section class="view" id="v-changes">
    <div class="wrap"><h1 class="view-title">Изменения</h1><div id="changesBody"></div></div>
  </section>

  <section class="view" id="v-settings">
    <div class="wrap">
      <h1 class="view-title">Настройки</h1>
      <div class="card">
        <button type="button" class="toggle-row" id="settingsGroupBtn" aria-haspopup="dialog">
          <b>Моя группа</b><span id="settingsCode">Выбрать</span>
        </button>
      </div>
      <div class="card" id="notificationCard" hidden>
        <h2>Уведомления</h2>
        <button type="button" class="toggle-row" role="switch" id="notifToggle">
          <span>
            <b>Изменения расписания в VK</b>
            <small id="notifHint">Присылать сообщение, если поменяются пары</small>
          </span>
          <span class="switch" id="notifSwitch"></span>
        </button>
      </div>
      <div class="card">
        <h2>Навигация и QR-коды</h2>
        <div class="links">
          <a href="/map">Открыть карту</a>
          <a href="/map/qr">QR-коды этажей</a>
        </div>
      </div>
    </div>
  </section>
</div>

<nav class="tabbar" aria-label="Навигация">
  <span class="tab-lens" aria-hidden="true"></span>
  <button class="tbtn on" type="button" aria-current="page" data-tab="schedule">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>
    Расписание
  </button>
  <button class="tbtn" type="button" data-tab="map">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z"/><path d="M9 3v15M15 6v15"/></svg>
    Карта
  </button>
  <button class="tbtn" type="button" data-tab="changes">
    <span class="tab-dot" id="changesDot"></span>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
    Изменения
  </button>
  <button class="tbtn" type="button" data-tab="settings">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>
    Настройки
  </button>
</nav>

<dialog aria-label="Выбор группы" id="groupModal">
  <div class="mbox">
    <div class="mhead"><b>Выбери группу</b><button class="mclose" id="modalClose" aria-label="Закрыть" type="button">×</button></div>
    <input class="search-in" aria-label="Поиск группы" id="modalGroupSearch" type="text" placeholder="Поиск группы" autocomplete="off">
    <div class="ggrid" id="modalGroupGrid"></div>
  </div>
</dialog>

<script>
const $ = (id) => document.getElementById(id);
const launchParams = location.search.slice(1);
let state = {
  today: '',
  currentWeekStart: '',
  groups: [],
  weeks: [],
  group: '',
  notifications: true,
  vkAuth: false,
  mode: 'today',
  customDate: '',
  activeTab: 'schedule',
  changes: [],
};

const FIELD_LABELS = {
  date: 'Дата',
  number: 'Пара',
  startTime: 'Начало',
  endTime: 'Конец',
  subject: 'Предмет',
  teacher: 'Преподаватель',
  address: 'Адрес',
  room: 'Кабинет',
  subgroup: 'Подгруппа',
  note: 'Примечание',
};
const KIND_LABELS = {
  added: 'Добавлено',
  removed: 'Отменено',
  modified: 'Изменено',
  moved: 'Перенесено',
};

function fieldVal(field, lesson) {
  if (!lesson) return '—';
  if (field === 'date') return formatDayTitle(lesson.date);
  if (field === 'number') return lesson.number + ' пара';
  if (field === 'subject') return lesson.subject;
  const v = lesson[field];
  if (!v || !v.known) return 'не указано';
  if (field === 'room' && v.value) return 'каб. ' + shortRoom(v.value);
  return v.value || 'не указано';
}

function buildDiffRows(change) {
  const wrap = el('div', 'chg-diffs');
  for (const field of change.changedFields || []) {
    const label = FIELD_LABELS[field];
    if (!label) continue;
    const row = el('div', 'chg-diff');
    row.append(
      el('span', 'chg-field', label + ':'),
      el('span', 'chg-old', fieldVal(field, change.before)),
      el('span', 'chg-arrow', '→'),
      el('span', 'chg-new', fieldVal(field, change.after)),
    );
    wrap.append(row);
  }
  return wrap.childNodes.length ? wrap : null;
}

function findLessonChange(lesson) {
  return state.changes.find((c) => {
    const target = c.after;
    return target && target.date === lesson.date && target.number === lesson.number && target.subject === lesson.subject;
  }) || null;
}

function findRemovedForDate(date, activeLessons) {
  return state.changes.filter((c) => {
    if (c.kind !== 'removed' || !c.before || c.before.date !== date) return false;
    return !activeLessons.some((l) => l.number === c.before.number && l.subject === c.before.subject);
  });
}

async function fetchChangesQuiet() {
  if (!state.group) { state.changes = []; $('changesDot').classList.remove('show'); return; }
  const group = state.group;
  try {
    const data = await api('/api/vkapp/changes?' + new URLSearchParams({ group }));
    if (group !== state.group) return;
    state.changes = Array.isArray(data.items) ? data.items : [];
    $('changesDot').classList.toggle('show', state.changes.length > 0);
  } catch {
    if (group !== state.group) return;
    state.changes = [];
    $('changesDot').classList.remove('show');
  }
}

function initVkBridge() {
  try {
    if (window.vkBridge && typeof window.vkBridge.send === 'function') {
      window.vkBridge.send('VKWebAppInit');
      window.vkBridge.send('VKWebAppSetViewSettings', { status_bar_style: 'dark', action_bar_color: '#ffffff' }).catch(() => {});
      if (window.vkBridge.supports && window.vkBridge.supports('VKWebAppOpenCodeReader')) {
        $('qrScanBtn').classList.add('show');
      }
    }
  } catch {}
}

async function api(url, options = {}) {
  const headers = Object.assign({}, options.headers || {});
  if (launchParams) headers['x-vk-launch-params'] = launchParams;
  const res = await fetch(url, Object.assign({}, options, { headers }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function shiftDate(iso, days) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDayTitle(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  const s = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d);
  return s.charAt(0).toLocaleUpperCase('ru-RU') + s.slice(1);
}

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function shortRoom(room) {
  const m = /^(\\d+[\\p{L}\\d-]*)/u.exec(room.trim());
  return m ? m[1] : room.split(',')[0].trim();
}

function switchTab(tab) {
  state.activeTab = tab;
  updateGroupButton();
  document.querySelectorAll('.tbtn').forEach((button, index) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('on', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
    if (active) positionLens(index);
  });
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'v-' + tab));
  if (tab === 'changes') loadChanges();
}

function openRoomOnMap(roomCode) {
  const frame = $('mapFrame');
  frame.src = '/map?to=' + encodeURIComponent(roomCode);
  switchTab('map');
}

function updateGroupButton() {
  const btn = $('groupBtn');
  $('settingsCode').textContent = state.group || 'Выбрать';
  btn.hidden = ['map','settings'].includes(state.activeTab) || (!state.group && state.activeTab === 'schedule');
  $('periodSeg').hidden = !state.group;
  $('datePick').hidden = !state.group;
  btn.textContent = state.group || 'Выбрать группу';
}

async function selectGroup(code) {
  ++scheduleRequest;
  state.group = code;
  $('v-schedule').scrollTop = 0;
  state.changes = [];
  $('scheduleBody').replaceChildren(el('div', 'muted', 'Загрузка расписания…'));
  try { localStorage.setItem('kesh_group', code); } catch {}
  updateGroupButton();
  $('groupModal').close();
  if (state.activeTab === 'settings') switchTab('schedule');
  if (state.vkAuth) {
    api('/api/vkapp/profile', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ groupCode: code }),
    }).catch(() => {});
  }
  await fetchChangesQuiet();
  if (state.group !== code) return;
  await loadSchedule();
  if (state.activeTab === 'changes') await loadChanges();
}

// Group by the letters printed in each code, without inferring the year or subgroup.
function indexGroups(groups) {
  const sections = new Map();
  for (const code of groups) {
    const key = code.match(/[\\p{L}]+/u)?.[0] || 'Другие';
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key).push(code);
  }
  return new Map([...sections].sort(([a],[b]) => a.localeCompare(b, 'ru')));
}

function renderGroupGrid(container, filter, section = '') {
  // The hyphen distinguishes groups such as 24СА-31 and 24СА3-1.
  const normalize = (value) => value.toLocaleLowerCase('ru-RU').replace(/\\s/g, '').replace(/[–—‑]/g, '-');
  const q = normalize(filter || '');
  const list = q ? state.groups.filter((code) => {
    const name = normalize(code);
    return name.includes(q) || (!q.includes('-') && name.replace(/-/g, '').includes(q));
  }) : (state.sections?.get(section) || state.groups);
  const count = container.closest('.chooser')?.querySelector('.result-count');
  if (count) {
    count.querySelector('h2').textContent = q ? 'Результаты поиска' : section || 'Направления';
    count.querySelector('span').textContent = list.length + ' ' + plural(list.length, 'группа', 'группы', 'групп');
  }
  container.scrollTop = 0;
  container.replaceChildren();
  if (!list.length) { container.append(el('div', 'muted', 'Группы не найдены')); return; }
  if (!q && !section) {
    for (const [key, codes] of state.sections || []) {
      const button = el('button', 'gbtn section', key);
      button.type = 'button';
      button.append(el('small', '', String(codes.length)));
      button.setAttribute('aria-label', key + ', ' + codes.length + ' ' + plural(codes.length, 'группа', 'группы', 'групп'));
      if (codes.includes(state.group)) button.setAttribute('aria-current', 'true');
      button.addEventListener('click', () => {
        renderGroupGrid(container, '', key);
        container.querySelector('.all-sections').focus({preventScroll:true});
        if (count) $('v-schedule').scrollTop = 0;
      });
      container.append(button);
    }
    return;
  }
  if (section) {
    const back = el('button', 'all-sections', count ? 'Все направления' : section + ' · Все направления');
    back.type = 'button';
    back.addEventListener('click', () => {
      renderGroupGrid(container, '');
      const index = Array.from(state.sections.keys()).indexOf(section);
      container.children[index]?.focus();
    });
    container.append(back);
  }
  for (const code of list) {
    const b = el('button', 'gbtn' + (code === state.group ? ' on' : ''), code);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(code === state.group));
    b.addEventListener('click', () => selectGroup(code));
    container.append(b);
  }
}

function renderLessonItem(lesson, sharedAddress, compact) {
  const change = findLessonChange(lesson);
  const extraCls = change
    ? (change.kind === 'added' ? ' is-added' : ' is-changed')
    : '';
  const card = el('div', (compact ? 'wrow' : 'lcard') + extraCls);
  const left = el('div', 'ltime');
  left.setAttribute('aria-label', lesson.number + ' пара');
  left.append(el('div', 'lnum', String(lesson.number)));
  const start = lesson.startTime && lesson.startTime.known ? lesson.startTime.value : null;
  const end = lesson.endTime && lesson.endTime.known ? lesson.endTime.value : null;
  if (start) left.append(el('div', 'lclock', start + (end ? '\\n' + end : '')));

  const right = el('div');
  if (change) {
    const badge = el('span', 'chg-badge ' + change.kind, KIND_LABELS[change.kind] || 'Изменено');
    badge.style.marginBottom = '5px';
    badge.style.display = 'inline-block';
    right.append(badge);
  }
  right.append(el('div', 'lsubj', lesson.subject));
  const meta = el('div', 'lmeta');
  const teacher = lesson.teacher && lesson.teacher.known ? lesson.teacher.value : null;
  const room = lesson.room && lesson.room.known ? lesson.room.value : null;
  if (teacher) meta.append(el('span', 'lteacher', teacher));
  if (room) {
    const code = shortRoom(room);
    const rb = el('button', 'lroom', 'каб. ' + code + ' →');
    rb.type = 'button';
    rb.addEventListener('click', () => openRoomOnMap(code));
    meta.append(rb);
  }
  if (lesson.subgroup && lesson.subgroup.known && lesson.subgroup.value) {
    const lbl = lesson.subgroup.value.startsWith('вариант:') ? 'Вариант' : lesson.subgroup.value;
    meta.append(el('span', 'ltag', lbl));
  }
  if (meta.childNodes.length) right.append(meta);
  if (!sharedAddress && lesson.address && lesson.address.known && lesson.address.value) {
    right.append(el('div', 'lnote', lesson.address.value));
  }
  if (lesson.note && lesson.note.known && lesson.note.value) {
    right.append(el('div', 'lnote', lesson.note.value));
  }
  if (change && (change.kind === 'modified' || change.kind === 'moved')) {
    const diffRows = buildDiffRows(change);
    if (diffRows) {
      const details = el('details', 'lesson-details');
      details.append(el('summary', '', 'Что изменилось'), diffRows);
      right.append(details);
    }
  }
  card.append(left, right);
  return card;
}

function renderRemovedItem(change, compact) {
  const lesson = change.before;
  const card = el('div', (compact ? 'wrow' : 'lcard') + ' is-removed');
  const left = el('div', 'ltime');
  left.setAttribute('aria-label', lesson.number + ' пара');
  left.append(el('div', 'lnum', String(lesson.number)));
  const right = el('div');
  const badge = el('span', 'chg-badge removed', 'Отменено');
  badge.style.marginBottom = '5px';
  badge.style.display = 'inline-block';
  right.append(badge, el('div', 'chg-subj removed', lesson.subject));
  card.append(left, right);
  return card;
}

function weekLabel(week) {
  const fmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const from = new Date(week), to = new Date(shiftDate(week, 6));
  return fmt.formatRange ? fmt.formatRange(from, to) : fmt.format(from) + ' – ' + fmt.format(to);
}

function weekLinks(current) {
  const box = el('div');
  const weeks = state.weeks.filter((week) => week !== current);
  if (!weeks.length) return box;
  box.className = 'weeks';
  box.append(el('b', '', 'Опубликованные недели колледжа'));
  for (const week of weeks) {
    const button = el('button', 'week-link', weekLabel(week));
    button.type = 'button';
    button.addEventListener('click', () => setMode('archive', week));
    box.append(button);
  }
  return box;
}

let scheduleRequest = 0;
async function loadSchedule() {
  const request = ++scheduleRequest;
  const body = $('scheduleBody');
  if (!state.group) {
    const chooser = $('chooser').content.firstElementChild.cloneNode(true);
    const inp = chooser.querySelector('input');
    const grid = chooser.querySelector('.ggrid');
    inp.addEventListener('input', () => {
      $('v-schedule').scrollTop = 0;
      renderGroupGrid(grid, inp.value);
    });
    inp.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && grid.querySelectorAll('.gbtn').length === 1) grid.querySelector('.gbtn').click();
    });
    renderGroupGrid(grid, '');
    body.replaceChildren(chooser);
    return;
  }

  body.replaceChildren(el('div', 'card', 'Загрузка расписания…'));
  try {
    if (['week', 'nextWeek', 'archive'].includes(state.mode)) {
      const week = state.mode === 'archive' ? state.archiveWeek : state.mode === 'nextWeek' ? shiftDate(state.currentWeekStart, 7) : state.currentWeekStart;
      const data = await api('/api/vkapp/week?' + new URLSearchParams({ group: state.group, week }));
      if (request !== scheduleRequest) return;
      body.replaceChildren(el('h1', 'view-title', weekLabel(week)));
      const allNotLoaded = data.days.every((d) => d.status === 'not_loaded');
      if (allNotLoaded) {
        const empty = el('div', 'card');
        empty.append(el('h2', '', 'Расписание пока не опубликовано'), el('div', 'muted', 'На эту неделю нет данных для группы ' + state.group), weekLinks(week));
        body.append(empty);
        return;
      }
      data.days.forEach((day, idx) => {
        if (idx === 6 && day.status === 'not_loaded') return;
        const box = el('article', 'wday');
        const head = el('div', 'whead');
        head.append(el('div', 'wtitle', formatDayTitle(day.date)));
        const badge = day.status === 'not_loaded'
          ? el('span', 'wcnt none', 'Нет данных')
          : (!day.lessons.length ? el('span', 'wcnt empty', 'Пар нет') : el('span', 'wcnt', day.lessons.length + ' ' + plural(day.lessons.length, 'пара', 'пары', 'пар')));
        head.append(badge);
        box.append(head);
        if (day.status === 'not_loaded') {
          box.append(el('div', 'wempty', 'Расписание не загружено'));
        } else if (!day.lessons.length) {
          box.append(el('div', 'wempty', 'Занятий нет'));
        } else {
          const addrs = [...new Set(day.lessons.map((l) => l.address && l.address.known ? l.address.value : null).filter(Boolean))];
          const shared = addrs.length === 1 && day.lessons.every((l) => l.address && l.address.known && l.address.value === addrs[0]);
          if (shared) head.firstChild.append(el('div', 'db-sub', addrs[0]));
          for (const lesson of day.lessons) box.append(renderLessonItem(lesson, shared, true));
        }
        if (day.status !== 'not_loaded') {
          for (const rem of findRemovedForDate(day.date, day.lessons)) box.append(renderRemovedItem(rem, true));
        }
        body.append(box);
      });
      if (state.mode === 'archive') body.append(weekLinks(week));
      return;
    }

    const targetDate = state.mode === 'tomorrow'
      ? shiftDate(state.today, 1)
      : (state.mode === 'date' && state.customDate ? state.customDate : state.today);
    const day = await api('/api/vkapp/schedule?' + new URLSearchParams({ group: state.group, date: targetDate }));
    if (request !== scheduleRequest) return;
    body.replaceChildren();

    const addrs = [...new Set(day.lessons.map((l) => l.address && l.address.known ? l.address.value : null).filter(Boolean))];
    const shared = addrs.length === 1 && day.lessons.length > 0 && day.lessons.every((l) => l.address && l.address.known && l.address.value === addrs[0]);

    const banner = el('div', 'day-banner');
    const left = el('div');
    left.append(el('div', 'db-title', formatDayTitle(day.date)));
    if (shared) left.append(el('div', 'db-sub', addrs[0]));
    banner.append(left);
    if (day.lessons.length) banner.append(el('span', 'db-pill', day.lessons.length + ' ' + plural(day.lessons.length, 'пара', 'пары', 'пар')));
    body.append(banner);

    if (day.status === 'not_loaded') {
      const c = el('div', 'card');
      c.append(el('h2', '', 'Расписания пока нет'), el('div', 'muted', 'Для группы ' + state.group + ' этот день ещё не опубликован'), weekLinks());
      body.append(c);
      return;
    }
    if (!day.lessons.length) {
      const c = el('div', 'card');
      c.append(el('h2', '', 'Занятий нет'));
      for (const rem of findRemovedForDate(day.date, day.lessons)) c.append(renderRemovedItem(rem, false));
      body.append(c);
      return;
    }
    const list = el('div', 'lessons');
    for (const lesson of day.lessons) list.append(renderLessonItem(lesson, shared, false));
    for (const rem of findRemovedForDate(day.date, day.lessons)) list.append(renderRemovedItem(rem, false));
    body.append(list);
  } catch (err) {
    if (request !== scheduleRequest) return;
    body.replaceChildren(el('div', 'card', err.message));
  }
}

async function loadChanges() {
  const body = $('changesBody');
  if (!state.group) {
    body.replaceChildren(el('div', 'card', 'Сначала выбери свою группу'));
    return;
  }
  body.replaceChildren(el('div', 'card', 'Загрузка…'));
  const group = state.group;
  try {
    const data = await api('/api/vkapp/changes?' + new URLSearchParams({ group }));
    if (group !== state.group) return;
    const items = Array.isArray(data.items) ? data.items : [];
    state.changes = items;
    $('changesDot').classList.toggle('show', items.length > 0);
    if (!items.length) {
      const card = el('div', 'card');
      card.append(el('h2', '', 'Изменений нет'), el('div', 'muted', 'Для группы ' + state.group + ' пока всё без изменений'));
      body.replaceChildren(card);
      return;
    }
    const list = el('div', 'chg-list');
    for (const item of items) {
      const lesson = item.after || item.before;
      if (!lesson) continue;
      const card = el('article', 'chg-card');
      const head = el('div', 'chg-head');
      head.append(
        el('span', 'chg-when', formatDayTitle(lesson.date) + ' · ' + lesson.number + ' пара'),
        el('span', 'chg-badge ' + item.kind, KIND_LABELS[item.kind] || 'Изменено'),
      );
      card.append(head);
      card.append(el('div', 'chg-subj' + (item.kind === 'removed' ? ' removed' : ''), lesson.subject));
      if (item.kind === 'added' || item.kind === 'removed') {
        const teacher = lesson.teacher && lesson.teacher.known ? lesson.teacher.value : null;
        const room = lesson.room && lesson.room.known && lesson.room.value ? 'каб. ' + shortRoom(lesson.room.value) : null;
        const details = [teacher, room].filter(Boolean).join(' · ');
        if (details) card.append(el('div', 'muted', details));
      } else {
        const diffRows = buildDiffRows(item);
        if (diffRows) card.append(diffRows);
      }
      list.append(card);
    }
    body.replaceChildren(list);
  } catch (err) {
    if (group !== state.group) return;
    body.replaceChildren(el('div', 'card', err.message));
  }
}

function renderNotifState() {
  $('notificationCard').hidden = !state.vkAuth;
  if (!state.vkAuth) return;
  $('notifToggle').setAttribute('aria-checked', String(state.notifications));
  $('notifSwitch').classList.toggle('on', state.notifications);
  $('notifHint').textContent = state.notifications ? 'Включены' : 'Выключены';
}

const tabbar = document.querySelector('.tabbar');
const tabs = Array.from(tabbar.querySelectorAll('.tbtn'));
const lens = tabbar.querySelector('.tab-lens');
const mobileNav = matchMedia('(max-width:860px)');
let drag = null;

function positionLens(position) {
  tabbar.style.setProperty('--offset', (position * 100) + '%');
}

function finishSlide() {
  tabbar.classList.remove('gliding');
}

lens.addEventListener('transitionrun', event => {
  if (event.propertyName === 'transform') tabbar.classList.add('gliding');
});
lens.addEventListener('transitionend', finishSlide);
lens.addEventListener('transitioncancel', finishSlide);

tabbar.addEventListener('pointerdown', event => {
  if (!mobileNav.matches || !event.isPrimary || event.button !== 0 || drag) return;
  const button = event.target.closest('.tbtn');
  if (!button) return;
  drag = {
    id: event.pointerId, x: event.clientX,
    index: tabs.indexOf(button), width: button.getBoundingClientRect().width, moving: false,
  };
});

tabbar.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const delta = event.clientX - drag.x;
  if (!drag.moving) {
    if (Math.abs(delta) < 5) return;
    drag.moving = true;
    tabbar.setPointerCapture(event.pointerId);
    tabbar.classList.add('dragging');
  }
  drag.position = Math.max(0, Math.min(tabs.length - 1, drag.index + delta / drag.width));
  positionLens(drag.position);
});

function releaseLens(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const gesture = drag;
  drag = null;
  if (!gesture.moving) return;
  tabbar.classList.remove('dragging');
  const index = event.type === 'pointerup' ? Math.round(gesture.position) : tabs.findIndex(b => b.classList.contains('on'));
  positionLens(index);
  const target = tabs[index].dataset.tab;
  if (target !== state.activeTab) switchTab(target);
}
tabbar.addEventListener('pointerup', releaseLens);
tabbar.addEventListener('pointercancel', releaseLens);
tabbar.addEventListener('lostpointercapture', event => {
  // Moving capture from a touch target to the bar also fires this event on the child.
  if (event.target === tabbar) releaseLens(event);
});
tabbar.addEventListener('pointerleave', event => {
  if (drag && !drag.moving && drag.id === event.pointerId) drag = null;
});
tabs.forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));

function setMode(mode, week) {
  state.mode = mode;
  state.archiveWeek = week;
  $('v-schedule').scrollTop = 0;
  document.querySelectorAll('[data-mode]').forEach((button) => {
    const selected = button.dataset.mode === mode;
    button.classList.toggle('on', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('datePick').classList.toggle('show', mode === 'date');
  loadSchedule();
}
document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
$('dateInput').addEventListener('change', (e) => { state.customDate = e.target.value || state.today; e.target.value = state.customDate; loadSchedule(); });
function openGroupPicker() {
  $('modalGroupSearch').value = '';
  renderGroupGrid($('modalGroupGrid'), '');
  $('groupModal').showModal();
  $('modalGroupSearch').focus();
}
$('groupBtn').addEventListener('click', openGroupPicker);
$('settingsGroupBtn').addEventListener('click', openGroupPicker);
$('modalClose').addEventListener('click', () => $('groupModal').close());
$('groupModal').addEventListener('click', (e) => { if (e.target === $('groupModal')) $('groupModal').close(); });
$('modalGroupSearch').addEventListener('input', () => renderGroupGrid($('modalGroupGrid'), $('modalGroupSearch').value));

$('notifToggle').addEventListener('click', async () => {
  if (!state.vkAuth) return;
  state.notifications = !state.notifications;
  renderNotifState();
  try {
    await api('/api/vkapp/profile', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ changeNotifications: state.notifications }),
    });
  } catch {
    state.notifications = !state.notifications;
    renderNotifState();
  }
});

$('qrScanBtn').addEventListener('click', async () => {
  try {
    const res = await window.vkBridge.send('VKWebAppOpenCodeReader');
    const raw = res && res.code_data ? String(res.code_data) : '';
    const m = /[?&]from=([^&]+)/.exec(raw);
    if (m) $('mapFrame').src = '/map?from=' + encodeURIComponent(decodeURIComponent(m[1]));
  } catch {}
});

async function bootstrap() {
  initVkBridge();
  const data = await api('/api/vkapp/bootstrap');
  state.today = data.today;
  state.currentWeekStart = data.currentWeekStart;
  state.groups = data.groups || [];
  state.sections = indexGroups(state.groups);
  if ($('groupModal').open) renderGroupGrid($('modalGroupGrid'), $('modalGroupSearch').value);
  state.weeks = data.weeks || [];
  state.customDate = data.today;
  $('dateInput').value = data.today;

  if (data.vkUser) {
    state.vkAuth = true;
    state.group = data.vkUser.groupCode || '';
    state.notifications = Boolean(data.vkUser.changeNotifications);
  } else {
    try { state.group = localStorage.getItem('kesh_group') || ''; } catch {}
  }

  if (!state.vkAuth && !state.groups.includes(state.group)) state.group = '';
  updateGroupButton();
  renderNotifState();
  await fetchChangesQuiet();
  await loadSchedule();
}

bootstrap().catch((err) => {
  $('scheduleBody').replaceChildren(el('div', 'card', err.message));
});
</script>
</body>
</html>`;
