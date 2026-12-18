import { BASE_CSS, TSARITSYNO_LOGO_SVG } from './brand.js';

export const MAP_PAGE = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fffdf8">
<title>Карта · Колледж «Царицыно»</title>
<style>
${BASE_CSS}
html,body{height:100%;overflow:hidden}
body{display:flex;flex-direction:column}

/* кнопка меню */
.burger{width:44px;height:44px;border:1px solid #d5d3c9;border-radius:9px;background:var(--ink);cursor:pointer;display:grid;place-content:center;gap:5px}
.burger span{display:block;width:20px;height:2.5px;border-radius:2px;background:#fff}
.burger span:nth-child(2){width:14px;margin-left:auto}
.burger.x{background:var(--brick)}
.burger.x span:nth-child(1){transform:translateY(7.5px) rotate(45deg)}
.burger.x span:nth-child(2){opacity:0}
.burger.x span:nth-child(3){transform:translateY(-7.5px) rotate(-45deg)}

/* рабочая область */
.app{flex:1;min-height:0;position:relative;display:grid;grid-template-columns:410px minmax(0,1fr)}
.sheet{position:relative;z-index:20;background:#fff; border-right:1px solid var(--line);padding:20px 18px 24px;overflow-y:auto;display:flex;flex-direction:column;gap:14px}
.handle{display:none}
.stage{position:relative;overflow:hidden;touch-action:none;cursor:grab;background-color:#f8f5ee;}
.stage:active{cursor:grabbing}
svg#plan{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none}

.map-title h1{font-size:24px;letter-spacing:-.035em;margin:0 0 3px}
.map-title span,.bridge-note{font-size:14px;color:var(--ink-2)}
.bridge-note{margin:0 0 18px;line-height:1.55}
/* маршрут */
.route{display:none;flex-shrink:0;flex-direction:column;gap:12px}
.sheet.has-route .route{display:flex}
.rt{position:relative;overflow:hidden;background:#f7f2e9;color:#312c27;border-radius:14px;padding:16px}
.rt>*{position:relative;z-index:1}
.rt-title{font-size:25px;font-weight:650;letter-spacing:-.03em;line-height:1.08;max-width:100%}
.rt-sub{margin-top:7px;color:#665d52;font-weight:500;font-size:14px}
.rt-go{margin-top:14px;border:0;border-radius:9px;background:#a33f27;color:#fff;font:600 14px var(--font);padding:10px 16px;cursor:pointer;display:inline-flex;gap:8px;align-items:center}
.rt-go svg{width:16px;height:16px}
.steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.st{display:flex;gap:13px;align-items:center;padding:8px 6px;border-radius:9px;cursor:pointer;position:relative}
.st:hover{background:var(--cream)}
.st .ic{width:38px;height:38px;border-radius:12px;background:var(--cream);border:1px solid #d5d3c9;display:grid;place-items:center;flex:0 0 auto}
.st .ic svg{width:20px;height:20px}
.st.on .ic{background:#302b26;color:#fff}
.st.up .ic,.st.down .ic{background:var(--ochre-s)}
.st.up.on .ic,.st.down.on .ic{background:var(--ochre);color:var(--ink)}
.st.arrive .ic{background:#b9492c;color:white;border:0}
.st span{font-weight:650;font-size:15px;line-height:1.25}

/* плавающие кнопки */
.floors{position:absolute;right:14px;top:14px;z-index:10;display:flex;flex-direction:column;gap:9px}
.fb{width:44px;height:44px;border:1px solid #d5d3c9;border-radius:9px;background:#fff;font:600 17px var(--font);cursor:pointer;position:relative}
.fb.on{background:#302b26;color:#fff}
.fb i{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:50%;border:2.5px solid var(--cream);background:#342f28}
.fb i.goal{right:auto;left:4px;background:#be482e;border-color:white;border-width:2px}
.tools{position:absolute;left:14px;top:14px;z-index:10;display:flex;flex-direction:column;gap:8px}
.tb{width:44px;height:44px;border:1px solid #d5d3c9;border-radius:9px;background:#fff;font:600 14px var(--font);cursor:pointer}
.tb.on{background:#302b26;color:#fff}
.next{position:absolute;left:50%;top:14px;z-index:10;transform:translateX(-50%);border:1px solid #d5d3c9;border-radius:8px;background:#a33f27;color:#fff;padding:10px 18px;font:600 14px var(--font);cursor:pointer;white-space:nowrap;display:none}
.next.show{display:block}

/* карта */
.rm.hot{cursor:pointer}
.rm.hot:hover>.top[stroke]{stroke:#b9492c;stroke-width:2}
.r-main,.r-glow{fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.r-main{stroke:#c74b2c;stroke-width:6}
.r-light{fill:none;stroke:#ffe0ac;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;pointer-events:none;stroke-dasharray:15 115;stroke-dashoffset:16;opacity:0}
@media(prefers-reduced-motion:no-preference){
  .r-light{animation:traceRoute 1.65s ease-in-out 2}
  @keyframes traceRoute{0%{stroke-dashoffset:16;opacity:0}15%,80%{opacity:.95}100%{stroke-dashoffset:-101;opacity:0}}
}
#routeSummary{display:none}
.r-glow{stroke:#fff;stroke-width:11}
.lbl text{font:650 18px var(--font);fill:#332d26;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.lbl text.v{fill:#716658;font-size:15px}
.lbl text.w{fill:white}
@media(max-width:600px){
  .lbl text{font-size:23px}
  .lbl text.v{font-size:18px}
}
/* меню */
.menu{position:fixed;inset:0;z-index:100;visibility:hidden}
.menu.open{visibility:visible}
.mbg{position:absolute;inset:0;background:rgba(21,20,19,.5);opacity:0}
.menu.open .mbg{opacity:1}
.mp{position:absolute;top:0;right:0;bottom:0;width:min(420px,100%);background:var(--cream);border-left:1px solid var(--line);padding:16px 18px 30px;overflow-y:auto;transform:translateX(102%)}
.menu.open .mp{transform:none}
.mh{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.mh h2{margin:0;font-size:34px;font-weight:650;letter-spacing:-.04em}
.mx{width:44px;height:44px;border:1px solid #d5d3c9;border-radius:9px;background:#fff;font:600 22px var(--font);cursor:pointer}
.fcard{display:grid;grid-template-columns:136px 1fr;gap:14px;align-items:center;width:100%;text-align:left;border:1px solid #d5d3c9;border-radius:12px;background:#fff;padding:10px;margin-bottom:12px;cursor:pointer;font:inherit}
.fcard:hover{border-color:var(--brick)}
.fcard.on{background:var(--ochre-s)}
.fcard svg{width:136px;height:auto;display:block;border-radius:9px;background:var(--cream)}
.fnum{font-size:46px;font-weight:650;line-height:.95;letter-spacing:-.05em}
.fnum small{font-size:15px;letter-spacing:0;margin-left:5px;color:var(--ink-2)}
.ftxt{margin-top:7px;font-size:13px;font-weight:700;color:var(--ink-2);line-height:1.3}
.qrcard{display:flex;align-items:center;gap:14px;text-decoration:none;border:1px solid #d5d3c9;border-radius:12px;background:var(--ink);color:#fff;padding:14px 16px}
.qrcard:hover{background:var(--brick)}
.qrcard svg{width:44px;height:44px;flex:0 0 auto}
.qrcard b{font-size:22px;font-weight:650;letter-spacing:-.03em}

@media (max-width:860px){
  .map-title{display:none}
  .app{display:block}
  body.embedded{background:#fff}
  .stage{position:absolute;inset:0}
  svg#plan{bottom:auto;height:calc(100% - var(--sheet-h,0px))}
  .sheet{position:absolute;left:0;right:0;bottom:0;height:min(54%,410px);overflow:hidden;border-right:0;border-top:1px solid var(--line);border-radius:16px 16px 0 0;padding:6px 14px calc(12px + env(safe-area-inset-bottom));box-shadow:0 -2px 8px rgba(21,20,19,.05)}
  .handle-bar{display:flex;align-items:center;justify-content:center;position:relative;padding:6px 0 8px;margin:-4px -14px 0;cursor:grab;touch-action:none}
  .handle{display:block;flex:0 0 auto;width:48px;height:5px;border-radius:3px;background:var(--ink);opacity:.26}
  .sheet-toggle{position:absolute;right:14px;top:2px;width:30px;height:26px;border:0;background:transparent;display:grid;place-items:center;cursor:pointer;color:var(--ink-2)}
  .sheet.min .sheet-toggle{transform:rotate(180deg)}
  .sheet-body{display:grid;grid-template-rows:1fr;opacity:1;min-height:0}
  .sheet-inner{overflow-y:auto;overflow-x:hidden;min-height:0;display:flex;flex-direction:column;gap:14px}
  .sheet{--safe:env(safe-area-inset-bottom);gap:10px}
  .sheet.min{gap:0;height:calc(80px + var(--safe));padding-bottom:calc(10px + var(--safe))}
  .sheet.has-route.min{height:calc(92px + var(--safe))}
  .sheet:not(.has-route):not(.min){height:min(52%,290px)}
  .handle-bar{flex-shrink:0}
  .sheet.has-route.min #routeSummary{display:flex;align-items:center;gap:6px;min-height:54px}
  #routeSummary button{border:0;background:transparent;cursor:pointer;color:var(--ink);padding:0}
  #routeDetails{min-width:0;flex:1;text-align:left}
  #routeDetails strong,#routeDetails small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #routeDetails strong{font-size:16px;line-height:1.4}
  #routeDetails small{font-size:13px;color:var(--ink-2);margin-top:3px}
  #routeSummary .summary-icon{width:40px;height:40px;flex:none;border-radius:50%;background:#f7f2e9;display:grid;place-items:center}
  #routeSummary #expandRoute{font-size:13px;color:var(--brick-d);font-weight:650;padding:10px 5px}
  #routeSummary svg{width:19px;height:19px}
  .sheet.min .sheet-body{visibility:hidden}
  @media(prefers-reduced-motion:no-preference){
    .sheet:not(.dragging){transition:height .3s cubic-bezier(.22,.75,.22,1)}
    .sheet-toggle{transition:transform .23s ease}
  }
  .embedded .sheet{--safe:0px;padding-bottom:10px}
  .sheet.min .sheet-inner{overflow:hidden}
  .rt-title{font-size:21px}

  .brand-name{font-size:12px}
}
@media (min-width:861px){
  .handle-bar{display:none}
  .sheet-body,.sheet-inner{display:contents}
}
.embedded .bar{display:contents}
.embedded .brand{display:none}
.embedded .burger{position:absolute;top:14px;right:14px;z-index:15}
.embedded .floors{top:68px}
#routeError{color:var(--err);font-size:14px}
@media(max-height:570px) and (max-width:860px){
  .floors,.tools{gap:4px}
  .fb,.tb,.embedded .burger{width:34px;height:34px}
  .embedded .floors{top:52px}
  .sheet:not(.min){height:60%;min-height:min(174px,85%)}
}
.burger,.tb,.fb{border:0;border-radius:12px;color:#3e3931;background:white;box-shadow:0 1px 3px #412e1b1a,0 0 0 1px #422e1f0d}
.burger span{background:currentColor;height:2px}
.floors,.tools{gap:5px}
.tb:hover:not(.on),.fb:hover:not(.on),.burger:hover{background:#fbf5ec}
.fcard.on{background:#faece1}
.mp,.fcard svg{background:#f7f2e9}
.rt-clear{position:absolute;top:11px;right:11px;width:36px;height:36px;border:0;border-radius:50%;background:white;color:#3e3931;cursor:pointer;font-size:23px}
.rt-title{padding-right:40px}
#planner{flex:none}
.points{display:grid;grid-template-columns:minmax(0,1fr) 42px;gap:6px 10px;align-items:center}
.points button,#catalog button,#actions button{font:inherit;color:inherit;cursor:pointer;background:white;border:0}
.points button:not(#swap){text-align:left;border:1px solid #ded9d1;border-radius:12px;padding:7px 10px 7px 32px;position:relative;font-size:15px;font-weight:600}
.points button:not(#swap):before{content:'';position:absolute;left:11px;top:calc(50% - 5px);height:8px;width:8px;border:2px solid #207575;border-radius:50%}
.points #goal:before{border-color:#dd6814;background:#ffb656}
.points small{display:block;color:#71695f;font-size:12px;font-weight:500;margin-bottom:2px}
.points span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.points #swap{grid-area:1/2/3/3;border-radius:50%;height:42px;font-size:22px;background:#f6f3ee}
#swap:disabled{opacity:.42;cursor:default}
#actions{display:flex;align-items:center;margin-top:8px;gap:8px}
#actions button{font-size:14px;padding:11px 8px;border-radius:11px}
#actions #build{background:#ffab41;color:#322413;flex:1;font-weight:650}
#actions[hidden],.has-route #planner #actions{display:none}
#catalog{margin:auto;padding:20px;border:0;border-radius:20px;width:min(850px,95vw);max-width:96vw;height:min(670px,94dvh);max-height:96dvh;color:#332c26;overflow:hidden}
#catalog[open]{display:flex;flex-direction:column;gap:14px}
#catalog::backdrop{background:#211b1761}
#catalog header,#levels,#categories button,#results button{display:flex;align-items:center;justify-content:space-between;gap:10px}
#heading{font-size:20px}
#catalog #dismiss{font-size:24px;width:36px;height:36px;border-radius:50%;background:#f6f4f0}
#catalog input{border:0;background:#f5f3ef;border-radius:12px;padding:13px;font:inherit;width:100%;font-size:16px}
.browse{display:grid;grid-template-columns:205px minmax(0,1fr);gap:18px;min-height:0;flex:1}
.places{display:flex;flex-direction:column;min-height:0}
#categories,#results{overflow:auto;overscroll-behavior:contain}
#categories button,#levels button{padding:10px 12px;border-radius:10px;font-size:14px;white-space:nowrap}
#categories button{width:100%;margin-bottom:3px}
#categories small,#total,#results small{font-size:13px;color:#746b61;white-space:nowrap}
#levels{justify-content:flex-start;gap:5px}
#levels button{border:1px solid #e6e1d9}
#catalog button[aria-pressed=true],#results button:hover,#categories button:hover{background:#fff0dd;color:#9e410f}
#total{padding:14px 4px 6px}
#results button{width:100%;padding:15px 6px;text-align:left;border-bottom:1px solid #ede9e3;font-size:15px;font-weight:600}
#results button:before{content:'';width:8px;height:8px;background:#cd6835;border-radius:50%;flex:none}
#results span{flex:1}
#catalog button:focus-visible,.points button:focus-visible{outline:2px solid #b75228;outline-offset:-2px}
#plan .destination .top{fill:#ffa33b}
#plan .lbl text.selected{fill:#442b14}
#plan .origin .top{fill:#a3ded4}
#plan .lbl text.startLabel{fill:#123f3b}
#plan .stairs-link{stroke-dasharray:6 9}
#plan .deck{transition:opacity .4s}
@media(max-width:860px){
  #sheet.min:not(.has-route){height:calc(142px + var(--safe))}
  #sheet.min.ready:not(.has-route){height:calc(191px + var(--safe))}
  #sheet.has-route.min #planner{display:none}
  #sheet:not(.has-route){gap:0;overflow-y:auto}
  #sheet.has-route:not(.min){overflow-y:auto;display:block}
  #sheet.has-route:not(.min) .sheet-inner{overflow:visible;margin-top:12px}
  #sheet:not(.has-route) .handle-bar{display:none}
  #sheet.min:not(.has-route){padding-top:10px}
  #sheet.has-route:not(.min) .handle-bar{position:sticky;top:-6px;background:white;z-index:3}
  #sheet:not(.has-route) .sheet-body{display:none}
  #catalog{padding:14px;gap:10px}
  .browse{display:flex;flex-direction:column;gap:8px}
  #categories{display:flex;gap:4px;flex:none}
  #categories button{width:auto;gap:6px}
  #levels button{font-size:13px;padding:8px 9px}
  #results button{font-size:14px}
  #next{font-size:12px;padding:11px 9px}
}
</style>
</head>
<body>
<script>
if (window.parent !== window) document.body.classList.add('embedded');
</script>
<header class="bar">
  <a class="brand" href="/"><span class="logo">${TSARITSYNO_LOGO_SVG}</span><span class="brand-name">Колледж<br>Царицыно</span></a>
  <button class="burger" id="burger" type="button" aria-label="Меню"><span></span><span></span><span></span></button>
</header>

<div class="app">
  <aside class="sheet" id="sheet">
    <div class="map-title"><h1>Карта корпуса</h1><span id="buildingAddress"></span></div>
    <div class="handle-bar" id="handleBar">
      <div class="handle" id="handle"></div>
      <button class="sheet-toggle" id="sheetToggle" type="button" aria-label="Свернуть или развернуть панель">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l5 5 5-5"/></svg>
      </button>
    </div>
    <div id="routeSummary">
      <button id="routeDetails" type="button" aria-controls="routeBox"><strong id="summaryTitle"></strong><small id="summaryMeta"></small></button>
      <button id="expandRoute" type="button" aria-controls="routeBox">Шаги</button>
      <button class="summary-icon" id="routeSearch" type="button" aria-label="Найти другое место"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>
      <button class="summary-icon" id="routeReset" type="button" aria-label="Сбросить маршрут"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </div>
    <div id="planner">
      <div class="points">
        <button id="origin"><small>Откуда</small><span></span></button>
        <button id="goal"><small>Куда</small><span>Выберите место</span></button>
        <button id="swap" aria-label="Поменять местами">⇅</button>
      </div>
      <div id="actions"><button id="build">Построить маршрут</button><button id="reset">Сбросить</button></div>
    </div>
    <dialog id="catalog" aria-labelledby="heading">
      <header><strong id="heading"></strong><button id="dismiss" aria-label="Закрыть">×</button></header>
      <input id="q" type="search" autocomplete="off" placeholder="Номер кабинета или название" aria-label="Поиск места">
      <div class="browse"><nav id="categories"></nav><div class="places">
        <div id="levels"></div><div id="total" role="status"></div><div id="results"></div>
      </div></div>
    </dialog>
    <div id="routeError" role="status" hidden></div>
    <div class="sheet-body"><div class="sheet-inner">
      <div class="route" id="routeBox"></div>
    </div></div>
  </aside>

  <section class="stage" id="stage">
    <div class="tools">
      <button class="tb on" id="b3d" aria-pressed="true" aria-label="Переключить 2D и 3D" type="button">3D</button>
      <button class="tb" id="bin" aria-label="Приблизить" type="button">+</button>
      <button class="tb" id="bout" aria-label="Отдалить" type="button">−</button>
      <button class="tb" id="ball" aria-label="Вернуть исходный масштаб" type="button">⤢</button>
    </div>
    <div class="floors" id="floors"></div>
    <button class="next" id="next" type="button"></button>
    <svg id="plan" viewBox="20 14 880 540" preserveAspectRatio="xMidYMid meet"></svg>
  </section>
</div>

<div class="menu" id="menu">
  <div class="mbg" id="mbg"></div>
  <nav class="mp">
    <div class="mh"><h2>Этажи</h2><button class="mx" id="mx" type="button" aria-label="Закрыть">×</button></div>
    <p class="bridge-note">Переход между корпусами находится на первом этаже</p>
    <div id="mfloors"></div>
    <a class="qrcard" href="/map/qr" target="_top">
      <svg viewBox="0 0 44 44" fill="none"><rect x="3" y="3" width="15" height="15" rx="4" fill="#fff"/><rect x="26" y="3" width="15" height="15" rx="4" fill="#f2a62b"/><rect x="3" y="26" width="15" height="15" rx="4" fill="#cf5a3c"/><rect x="26" y="26" width="6" height="6" rx="2" fill="#fff"/><rect x="35" y="35" width="6" height="6" rx="2" fill="#fff"/></svg>
      <b>QR-коды</b>
    </a>
  </nav>
</div>

<script>
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
function $(id){return document.getElementById(id);}
/* The building, route and camera use the same oblique projection.
   Labels are drawn in screen coordinates to keep the type horizontal. */
var SLAB=14;
var B=null, floor=1, fromId='stairs-1', route=null, toCode='', is3d=true;
var svg=$('plan'), stage=$('stage'), sheet=$('sheet');
var vb={x:20,y:14,w:880,h:540}, ar=1.6, vbRaf=0, userMoved=false, moved=false, tourTimers=[];
var HOME={x:30,y:20,w:860,h:530};
var routeRequest=0, segmentIndex=0, focusOrigin=false;
var cos, sin, pitch, elevation;
function configureProjection(){
  // Move closer to overhead for the room preview, retaining raised walls.
  var previewing=goal&&!route&&goal.floor===floor;
  var angle=previewing ? .09:stacked ? .18:.34;
  cos=Math.cos(angle);sin=Math.sin(angle);
  pitch=previewing ? .95:stacked ? .86:.76;
  elevation=previewing ? .65:1;
}
function project(x,y,z){
  if(!is3d)return [x,y];
  return [460+(x-460)*cos-(y-290)*sin,290+((x-460)*sin+(y-290)*cos)*pitch-z*elevation];
}
function el(tag,attrs,parent){var n=document.createElementNS(NS,tag);for(var k in attrs){n.setAttribute(k,attrs[k]);}if(parent){parent.appendChild(n);}return n;}

/* Верх, фасад и торец */
var PAL={
  classroom:['#fffefa','#ded4c4','#c4b8a5'],
  lab:['#f5e1d3','#e3c2b0','#cb9f8c'],
  admin:['#f3eadc','#dcccb4','#beaf99'],
  service:['#eee8df','#cec3b2','#b6a68e'],
  hall:['#ebd2b1','#d3ac83','#bb9268'],
  canteen:['#f5dfb6','#dfc08e','#c5a16b'],
  wardrobe:['#ede4d6','#d8cbb7','#c0b29d'],
  lockers:['#f7e9c8','#ddc99c','#c6ab77'],
  stairs:['#eed9ae','#c9aa74','#ab9065'],
  entrance:['#453e36','#363029','#26221e'],
  'void':['url(#hatch)','#e6dfd0','#bcae98']
};
var SHELL=['#e2dacd','#b6a894','#9c8b76'];
var TARGET=['#b9492c','#913823','#78301e'];
function polygon(parent,points,fill,cls){
  return el('polygon',{points:points.map(function(p){return p.join(',');}).join(' '),fill:fill,'class':cls||''},parent);
}
function plane(x,y,w,h,z){
  return [project(x,y,z),project(x+w,y,z),project(x+w,y+h,z),project(x,y+h,z)];
}
function box(g,x,y,w,h,z0,z1,pal){
  var top=plane(x,y,w,h,z1);
  if(is3d&&z1>z0){
    var base=plane(x,y,w,h,z0);
    polygon(g,[top[3],top[2],base[2],base[3]],pal[1]);
    polygon(g,[top[1],top[2],base[2],base[1]],pal[2]);
  }
  return polygon(g,top,pal[0],'top');
}
function line(g,points,color,width){
  return el('polyline',{points:points.map(function(p){return p.join(',');}).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round'},g);
}
function stair(g,r){
  var run=r.h-14,n=Math.round(run/9),tread=run/n;
  for(var i=0;i<n;i++){
    var y=r.y+7+i*tread,z=SLAB+3+(n-i)*1.4;
    box(g,r.x+8,y,r.w-16,tread,SLAB+2,z,['#f8eaca','#c7a568','#bb9b67']);
    if(!is3d)line(g,[project(r.x+8,y,0),project(r.x+r.w-8,y,0)],'#b59b71',1.8);
  }
  [r.x+6,r.x+r.w-6].forEach(function(x){
    line(g,[project(x,r.y+7,SLAB+6+n*1.4),project(x,r.y+r.h-7,SLAB+6)],'#ab8a53',2);
  });
}
function roomDetail(g,r,z){
  var x=r.x,y=r.y,w=r.w,h=r.h;
  if(r.category==='stairs'){stair(g,r);return;}
  if(r.category==='void')return;
  if(r.id==='room-gym'){
    var court=plane(x+13,y+13,w-26,h-26,z);
    line(g,court.concat([court[0]]),'#fffaf1',2);
    line(g,[project(x+w/2,y+13,z),project(x+w/2,y+h-13,z)],'#fffaf1',2);
    [x+13,x+w-53].forEach(function(a){var k=plane(a,y+h/2-26,40,52,z);line(g,k.concat([k[0]]),'#fffaf1',2);});
  }
  if(!is3d)return;
  // A low parapet along the back and side gives the plan a cutaway profile.
  var rim=['#ffffff','#d5c9b9','#aa9b85'];
  box(g,x,y,w,3,z,z+5,rim);
  box(g,x,y+3,3,h-3,z,z+5,rim);
  if(r.category==='entrance'){
    for(var step=0;step<3;step++)box(g,x+23,y+h+step*6,w-46,6,0,z-5-step*5,SHELL);
  }else if(r.category!=='hall'&&r.category!=='canteen'&&r.category!=='lockers'){
    var count=Math.max(2,Math.floor(w/25)),gap=(w-14)/count;
    for(var k=0;k<count;k++){
      var a=x+8+k*gap,b=a+gap-5;
      polygon(g,[project(a,y+h,z-3),project(b,y+h,z-3),project(b,y+h,SLAB+3),project(a,y+h,SLAB+3)],'#928576');
    }
  }
}
function garden(g){
  [[141,247,266,57],[513,247,266,57]].forEach(function(a){
    polygon(g,plane(a[0],a[1],a[2],a[3],0),'#e7e8d6');
  });
  [[176,278,15],[215,271,11],[365,276,12],[552,274,13],[694,276,15],[739,270,11]].forEach(function(t,i){
    var p=project(t[0],t[1],0),x=p[0],y=p[1],r=t[2];
    if(is3d){
      el('ellipse',{cx:x+6,cy:y+3,rx:r*1.1,ry:r*.56,fill:'#c9cfb8'},g);
      line(g,[[x,y],[x,y-12]],'#727b59',3);
      y-=r;
    }
    el('circle',{cx:x,cy:y,r:r,fill:i%2?'#a4af87':'#82966f'},g);
    if(is3d)el('circle',{cx:x-2,cy:y-3,r:r*.84,fill:i%2?'#bcc69f':'#a1b58a'},g);
  });
}
function nodeById(id){for(var i=0;i<B.nodes.length;i++){if(B.nodes[i].id===id){return B.nodes[i];}}return null;}
// A route can visit the same floor twice, in different wings.
function segFor(f){
  var seg=route&&route.segments[segmentIndex];
  return seg&&seg.floor===f?seg:null;
}
function indexForFloor(f){
  if(!route)return -1;
  if(f===route.toRoom.floor)return route.segments.length-1;
  return route.segments.findIndex(function(seg){return seg.floor===f;});
}
function roomLabel(r){
  if(r.code===r.name){return r.name;}
  if(/^[0-9]+$/.test(r.code)){return r.name.endsWith(r.code)?r.code:r.code+' · '+r.name;}
  return r.name;
}
function render(){
  configureProjection();
  svg.replaceChildren();
  var defs=el('defs',{},svg);
  var pat=el('pattern',{id:'hatch',width:9,height:9,patternTransform:'rotate(45)',patternUnits:'userSpaceOnUse'},defs);
  el('rect',{width:9,height:9,fill:'#f1eee5'},pat);
  el('line',{x1:0,y1:0,x2:0,y2:9,stroke:'#ded6c9','stroke-width':2},pat);
  var fp=B.floors.find(function(f){return f.floor===floor;});
  var gg=el('g',{},svg);
  garden(gg);
  if(is3d)fp.wings.forEach(function(w){
    polygon(gg,plane(w.x+9,w.y+8,w.w,w.h,0),'#e8e1d5');
    polygon(gg,plane(w.x+4,w.y+4,w.w,w.h,0),'#d8cebc');
  });
  fp.wings.forEach(function(w){box(gg,w.x,w.y,w.w,w.h,0,SLAB,SHELL);});
  fp.corridors.forEach(function(c){
    polygon(gg,plane(c.x,c.y,c.w,c.h,SLAB),'#fffdf7');
  });
  var labels=[];
  var rooms=B.rooms.filter(function(r){return r.floor===floor;}).sort(function(a,b){return a.y-b.y||a.x-b.x;});
  rooms.forEach(function(r){
    var target=goal===r;
    var click=r.category!=='void';
    var g=el('g',{'class':'rm'+(click?' hot':'')+(target?' destination':origin===r?' origin':''),'data-code':r.code},svg);
    var z=SLAB+(click&&r.category!=='stairs'?(target?18:13):2);
    var top=box(g,r.x,r.y,r.w,r.h,SLAB,z,target?TARGET:(PAL[r.category]||PAL.classroom));
    top.setAttribute('stroke',target?'#8f341e':'#cbbda9');
    top.setAttribute('stroke-width',is3d ? .75 : 1.6);
    if(!target&&!(origin===r&&r.category==='stairs'))roomDetail(g,r,z);
    if(click){
      g.addEventListener('click',function(){if(!moved)choose(r);});
    }
    if(r.category!=='stairs'||target||origin===r)labels.push({room:r,pos:project(r.x+r.w/2,r.y+r.h/2,z),target:target});
  });

  var seg=segFor(floor);
  if(seg&&seg.points.length>1){
    var pts=seg.points.map(function(p,i){
      // Front rooms rise above the corridor in 3D. Stop the line at their top edge.
      var door=p.nodeId===route.toRoom.id && (p.y===route.toRoom.y || route.toRoom.category==='lockers');
      return project(p.x,p.y,SLAB+(door?18:5));
    });
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    el('path',{d:d,'class':'r-glow'},svg);
    el('path',{d:d,'class':'r-main'},svg);
    el('path',{d:d,'class':'r-light',pathLength:100},svg);
    var end=pts[pts.length-1];
    el('circle',{cx:end[0],cy:end[1],r:6,fill:'#b9492c',stroke:'#fff','stroke-width':2.5},svg);
  }
  var st=nodeById(fromId);
  if(st&&st.floor===floor){
    var start=project(st.x,st.y,SLAB+5);
    el('circle',{cx:start[0],cy:start[1],r:8,fill:'#fff',stroke:'#342f28','stroke-width':4},svg);
  }
  var gl=el('g',{'class':'lbl'},svg);
  labels.forEach(function(item){
    var r=item.room;
    var cls=item.target?'selected':origin===r?'startLabel':r.category==='entrance'?'w':(r.category==='void'?'v':'');
    var t=el('text',{x:item.pos[0],y:item.pos[1],'class':cls},gl);
    t.textContent=r.category==='void'?'Второй свет':(r.label||r.code);
    if(r.category==='lockers'){
      // Long names follow the narrow side of the projected sports wing.
      if(is3d)t.setAttribute('transform','rotate('+(Math.atan2(sin*pitch,cos)*180/Math.PI)+' '+item.pos.join(' ')+')');
      if(r.id==='room-womens-lockers'){
        t.setAttribute('textLength','220');
        t.setAttribute('lengthAdjust','spacingAndGlyphs');
      }
    }
  });
}

/* ---------- камера: зум и панорама через viewBox ---------- */
function applyVB(){svg.setAttribute('viewBox',vb.x.toFixed(1)+' '+vb.y.toFixed(1)+' '+vb.w.toFixed(1)+' '+vb.h.toFixed(1));}
function fit(box,pad){
  var w=box.w+pad*2, h=box.h+pad*2;
  if(w/h<ar){w=h*ar;}else{h=w/ar;}
  return {x:box.x+box.w/2-w/2,y:box.y+box.h/2-h/2,w:w,h:h};
}
function tweenTo(target){
  cancelAnimationFrame(vbRaf);vbRaf=0;
  var s={x:vb.x,y:vb.y,w:vb.w,h:vb.h}, t0=performance.now(), D=300;
  function step(now){
    var t=target();
    var k=Math.min(1,(now-t0)/D), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    vb={x:s.x+(t.x-s.x)*e,y:s.y+(t.y-s.y)*e,w:s.w+(t.w-s.w)*e,h:s.h+(t.h-s.h)*e};
    applyVB();
    vbRaf=k<1?requestAnimationFrame(step):0;
  }
  vbRaf=requestAnimationFrame(step);
}
function focusBox(){
  var pts=[], s=segFor(floor), st=nodeById(fromId);
  if(s){s.points.forEach(function(p){pts.push(project(p.x,p.y,SLAB));});}
  if(route&&segmentIndex===route.segments.length-1&&route.toRoom.floor===floor){
    var r=route.toRoom;
    pts.push.apply(pts,plane(r.x,r.y,r.w,r.h,SLAB+18));
  }
  if(st&&st.floor===floor&&(!route||segmentIndex===0)){pts.push(project(st.x,st.y,SLAB));}
  if(!pts.length){return null;}
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);});
  var w=Math.max(x1-x0,430), h=Math.max(y1-y0,270);
  return {x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w:w,h:h};
}
function fly(instant,overview){
  userMoved=false;
  if(overview)focusOrigin=false;
  if(stacked&&overviewBox){var all=function(){
    // Leave room above the top floor for the floor-by-floor control.
    var inset=Math.min(.25,60/Math.max(1,svg.clientHeight));
    var extra=(overviewBox.h+48)*inset/(1-inset);
    return fit({x:overviewBox.x,y:overviewBox.y-extra,w:overviewBox.w,h:overviewBox.h+extra},24);
  };if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){cancelAnimationFrame(vbRaf);vbRaf=0;vb=all();applyVB();}else tweenTo(all);return;}
  var focus=!overview && (route || focusOrigin) ? focusBox() : null;
  if(!overview&&!route&&goal&&goal.floor===floor){
    var center=project(goal.x+goal.w/2,goal.y+goal.h/2,SLAB+18);
    var w=Math.max(310,goal.w+115);
    focus={x:center[0]-w/2,y:center[1]-105,w:w,h:210};
  }
  var bounds=is3d?{x:-18,y:0,w:915,h:587}:HOME;
  function target(){return focus?fit(focus,58):fit(bounds,ar>1?65:12);}
  if(instant||window.matchMedia('(prefers-reduced-motion: reduce)').matches){cancelAnimationFrame(vbRaf);vbRaf=0;vb=target();applyVB();}else{tweenTo(target);}
}
function zoomAt(f,cx,cy){
  cancelAnimationFrame(vbRaf);vbRaf=0;
  var nw=Math.max(150,Math.min(1500,vb.w*f)), nh=nw/ar, k=nw/vb.w;
  vb={x:cx-(cx-vb.x)*k,y:cy-(cy-vb.y)*k,w:nw,h:nh};
  userMoved=true;applyVB();
}
function toUnits(clientX,clientY){
  var r=svg.getBoundingClientRect();
  return [vb.x+(clientX-r.left)/r.width*vb.w, vb.y+(clientY-r.top)/r.height*vb.h];
}

var ptrs=new Map(), drag0=null, pinch0=null;
stage.addEventListener('pointerdown',function(e){
  if(e.target.closest&&e.target.closest('button')){return;}
  cancelAnimationFrame(vbRaf);vbRaf=0;
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  moved=false;
  if(ptrs.size===1){drag0={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y};}
  else if(ptrs.size===2){
    var p=Array.from(ptrs.values());
    pinch0={d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),w:vb.w,cx:vb.x+vb.w/2,cy:vb.y+vb.h/2};
    drag0=null;moved=true;
  }
});
stage.addEventListener('pointermove',function(e){
  if(!ptrs.has(e.pointerId)){return;}
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2&&pinch0){
    var p=Array.from(ptrs.values()), d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
    var nw=Math.max(150,Math.min(1500,pinch0.w*pinch0.d/Math.max(d,1)));
    vb={x:pinch0.cx-nw/2,y:pinch0.cy-nw/ar/2,w:nw,h:nw/ar};userMoved=true;applyVB();
  }else if(ptrs.size===1&&drag0){
    var dx=e.clientX-drag0.x, dy=e.clientY-drag0.y;
    if(Math.abs(dx)+Math.abs(dy)>7){moved=true;}
    if(moved){
      vb.x=drag0.vx-dx*vb.w/svg.clientWidth;
      vb.y=drag0.vy-dy*vb.h/svg.clientHeight;
      userMoved=true;applyVB();
    }
  }
});
function endPtr(e){ptrs.delete(e.pointerId);if(ptrs.size<2){pinch0=null;}if(ptrs.size===0){drag0=null;}}
stage.addEventListener('pointerup',endPtr);
stage.addEventListener('pointercancel',endPtr);
stage.addEventListener('pointerleave',endPtr);
stage.addEventListener('wheel',function(e){
  e.preventDefault();
  var u=toUnits(e.clientX,e.clientY);
  zoomAt(e.deltaY<0?.86:1.16,u[0],u[1]);
},{passive:false});
$('bin').addEventListener('click',function(){zoomAt(.75,vb.x+vb.w/2,vb.y+vb.h/2);});
$('bout').addEventListener('click',function(){zoomAt(1.33,vb.x+vb.w/2,vb.y+vb.h/2);});
$('ball').addEventListener('click',function(){fly(false,true);});
$('b3d').addEventListener('click',function(){
  clearTour();setView(!is3d);
  try{sessionStorage.setItem('kesh-map-view',is3d?'3D':'2D');}catch{}
  renderAll();fly(true);
});

if(window.ResizeObserver){
  new ResizeObserver(function(){
    if(!svg.clientHeight){return;}
    ar=svg.clientWidth/svg.clientHeight;
    // The running animation already fits its target to the changing sheet height.
    if(!B||vbRaf){return;}
    if(userMoved){var h=vb.w/ar;vb.y+=(vb.h-h)/2;vb.h=h;applyVB();}else{fly(true);}
  }).observe(svg);
  new ResizeObserver(function(){
    document.documentElement.style.setProperty('--sheet-h',sheet.offsetHeight+'px');
  }).observe(sheet);
}

/* ---------- интерфейс ---------- */
var ICONS={
  here:'<circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="12" cy="12" r="8"/>',
  right:'<path d="M4 12h15M13 6l6 6-6 6"/>',
  left:'<path d="M20 12H5M11 6l-6 6 6 6"/>',
  forward:'<path d="M12 20V5M6 11l6-6 6 6"/>',
  up:'<path d="M3 20h5v-5h5v-5h5V5h3"/><path d="M15 8l3-3 3 3"/>',
  down:'<path d="M3 5h5v5h5v5h5v5h3"/><path d="M15 17l3 3 3-3"/>',
  bridge:'<path d="M3 17h18M6 17v-4a6 6 0 0 1 12 0v4"/>',
  arrive:'<path d="M5 12l5 5L20 6"/>'
};
function icon(dir){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[dir]||ICONS.forward)+'</svg>';}

function buildFloors(){
  var wrap=$('floors'); wrap.replaceChildren();
  var st=nodeById(fromId);
  B.floors.forEach(function(f){
    var b=document.createElement('button');
    b.setAttribute('aria-label',f.floor+' этаж');
    b.setAttribute('aria-pressed',String(f.floor===floor));
    b.type='button';b.className='fb'+(f.floor===floor?' on':'');b.textContent=String(f.floor);
    if(st&&st.floor===f.floor){var me=document.createElement('i');b.appendChild(me);}
    if(goal&&goal.floor===f.floor){var gl=document.createElement('i');gl.className='goal';b.appendChild(gl);}
    b.addEventListener('click',function(){clearTour();showFloor(f.floor);});
    wrap.appendChild(b);
  });
  var nx=$('next'),idx=segmentIndex;
  if(stacked){nx.textContent='По этажам';nx.onclick=function(){clearTour();showFloor(route.segments[0].floor,0);};nx.classList.add('show');return;}
  if(route&&idx>=0&&idx+1<route.segments.length){
    var to=route.segments[idx+1].floor;
    nx.textContent=(to>floor?'Вверх':'Вниз')+' на '+to+' этаж';
    nx.onclick=function(){clearTour();showFloor(to,idx+1);};
    nx.classList.add('show');
  }else if(route&&idx<0&&route.toRoom.floor!==floor){
    nx.textContent='Показать '+route.toRoom.floor+' этаж';
    nx.onclick=function(){clearTour();showFloor(route.toRoom.floor);};
    nx.classList.add('show');
  }else{nx.classList.remove('show');}
}

function buildRoute(){
  var box=$('routeBox'); box.replaceChildren();
  sheet.classList.toggle('has-route',!!route);
  if(!route){return;}
  var r=route.toRoom;
  var card=document.createElement('div');card.className='rt';
  var t=document.createElement('div');t.className='rt-title';t.textContent=title(goal);
  var s=document.createElement('div');s.className='rt-sub';
  s.textContent=r.floor+' этаж · '+route.distanceMeters+' м · '+(route.estimatedSeconds<60?route.estimatedSeconds+' сек':Math.ceil(route.estimatedSeconds/60)+' мин');
  $('summaryTitle').textContent=/^[0-9]+$/.test(r.code)?'Кабинет '+r.code:t.textContent;
  $('summaryMeta').textContent=s.textContent;
  var go=document.createElement('button');go.type='button';go.className='rt-go';
  go.innerHTML='<svg viewBox="0 0 16 16"><path d="M4 2.5l10 5.5-10 5.5z" fill="currentColor"/></svg>Показать путь';
  go.addEventListener('click',function(){setMin(true);playTour();});
  var reset=document.createElement('button');
  reset.type='button';reset.className='rt-clear';reset.textContent='×';reset.setAttribute('aria-label','Сбросить маршрут');
  reset.onclick=$('reset').onclick;
  card.append(t,s,go,reset);
  box.appendChild(card);
  var ol=document.createElement('ol');ol.className='steps';
  var stepIndex=0;
  route.steps.forEach(function(step){
    if(step.kind==='stairs')stepIndex++;
    var index=stepIndex;
    var li=document.createElement('li');
    li.className='st '+(step.dir||'')+(index===segmentIndex?' on':'');

    var ic=document.createElement('div');ic.className='ic';ic.innerHTML=icon(step.dir);
    var sp=document.createElement('span');sp.textContent=step.kind==='start'?'Старт: '+title(origin):step.text;
    li.appendChild(ic);li.appendChild(sp);
    li.addEventListener('click',function(){clearTour();showFloor(step.floor,index);});
    ol.appendChild(li);
  });
  box.appendChild(ol);
}

function renderAll(){buildFloors();buildRoute();render();}

function showFloor(n,index){
  focusOrigin=false;
  if(index===undefined)index=indexForFloor(n);
  
  segmentIndex=index;
  floor=n;
  renderAll();
  fly(true);
}

var stacked=false,overviewBox=null;
function setView(on){
  is3d=on;$('b3d').textContent=on?'3D':'2D';
  $('b3d').classList.toggle('on',on);$('b3d').setAttribute('aria-pressed',String(on));
}
function clearTour(){
  tourTimers.forEach(clearTimeout);tourTimers=[];
  stacked=false;overviewBox=null;
}
function playTour(){
  if(!route)return;
  clearTour();
  var segments=route.segments;
  floor=segments[0].floor;segmentIndex=0;
  renderAll();
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!is3d||segments.length===1){
    fly(false);
    if(!reduce){
      drawLine(svg.querySelector('.r-main'),0,1450);
      drawLine(svg.querySelector('.r-glow'),0,1450);
      var light=svg.querySelector('.r-light');if(light)light.style.animationDelay='1.45s';
    }
    return;
  }
  stacked=true;
  var levels=Array.from(new Set(segments.map(function(s){return s.floor;}))).sort();
  var scene=el('g',{}),decks=[],delay=650,previous=null;
  // Keep the projected plan and the path in the same coordinate system.
  // Reserve clearance for the label above each floor.
  var spacing=610;
  function offset(n){return -levels.indexOf(n)*spacing;}
  levels.forEach(function(n){
    floor=n;segmentIndex=-1;render();
    var deck=el('g',{'class':'deck',transform:'translate(0 '+offset(n)+')',opacity:.79},scene);
    Array.from(svg.children).forEach(function(child){
      if(child.tagName==='defs'){if(!decks.length)scene.prepend(child);return;}
      if(child.classList.contains('lbl'))child.setAttribute('opacity','.92');
      deck.appendChild(child);
    });
    if(!reduce){
      // Translate entire floors without stretching rooms, stairs or type.
      deck.animate([
        {transform:'translateY(0px)',opacity:n===goal.floor?1:0},
        {transform:'translateY('+offset(n)+'px)',opacity:.79}
      ],{duration:570,easing:'cubic-bezier(.22,.7,.25,1)'});
    }
    decks.push(deck);
    var label=el('text',{x:165,y:offset(n)+12,fill:'#625341','font-size':26,'font-weight':650},scene);
    label.textContent=n+' этаж';
  });
  svg.replaceChildren(scene);
  function strokeLine(points,stairs,duration){
    var d=points.map(function(p,i){return (i?'L':'M')+p.join(' ');}).join(' ');
    var halo=el('path',{d:d,'class':'r-glow',opacity:.85},scene);
    if(!reduce)drawLine(halo,delay,duration);
    var line=el('path',{d:d,'class':'r-main'+(stairs?' stairs-link':''),style:'stroke:#176673;stroke-width:7'},scene);
    if(!reduce){
      if(stairs)line.animate([{opacity:0},{opacity:1}],{delay:delay,duration:duration,fill:'backwards'});
      else drawLine(line,delay,duration);
    }
    delay+=duration;
  }
  segments.forEach(function(s,i){
    var pts=s.points.map(function(p){var onTop=p.nodeId===goal.id&&(p.y===goal.y||goal.category==='lockers');
      var v=project(p.x,p.y,SLAB+(onTop?18:5));
      return [v[0],v[1]+offset(s.floor)];});
    if(previous)strokeLine([previous,pts[0]],true,400);
    var start=delay;
    if(pts.length>1)strokeLine(pts,false,1150);
    else delay+=350;
    previous=pts[pts.length-1];
    if(!reduce)tourTimers.push(setTimeout(function(){
      floor=s.floor;segmentIndex=i;buildFloors();buildRoute();
      decks.forEach(function(d,j){d.style.opacity=levels[j]===floor?'1':'.52';});
      var xs=pts.map(function(p){return p[0];}),ys=pts.map(function(p){return p[1];});
      var w=Math.max(360,Math.max.apply(null,xs)-Math.min.apply(null,xs)+160);
      var h=Math.max(235,Math.max.apply(null,ys)-Math.min.apply(null,ys)+140);
      var cx=(Math.min.apply(null,xs)+Math.max.apply(null,xs))/2,cy=(Math.min.apply(null,ys)+Math.max.apply(null,ys))/2;
      if(!userMoved)tweenTo(function(){return fit({x:cx-w/2,y:cy-h/2,w:w,h:h},32);});
    },start));
  });
  el('circle',{cx:previous[0],cy:previous[1],r:8,fill:'#fc942c',stroke:'white','stroke-width':3},scene);
  // A deck may still be moving. Measure its local bounds at the final offset.
  var boxes=decks.map(function(deck,i){
    var b=deck.getBBox();
    return {left:b.x,right:b.x+b.width,top:offset(levels[i])+Math.min(-16,b.y),bottom:offset(levels[i])+b.y+b.height};
  });
  var left=Math.min.apply(null,boxes.map(function(b){return b.left;}));
  var right=Math.max.apply(null,boxes.map(function(b){return b.right;}));
  var top=boxes[boxes.length-1].top;
  overviewBox={x:left,y:top,w:right-left,h:boxes[0].bottom-top};
  function overview(){
    floor=segments[0].floor;segmentIndex=0;
    decks.forEach(function(d){d.style.opacity='.85';});
    buildFloors();buildRoute();
    if(!userMoved)fly(false);
  }
  userMoved=false;overview();
  if(!reduce)tourTimers.push(setTimeout(overview,delay+450));
}
function drawLine(line,delay,duration){
  if(!line)return;
  line.setAttribute('pathLength','100');
  line.animate([{strokeDasharray:'100 100',strokeDashoffset:100},{strokeDasharray:'100 100',strokeDashoffset:0}],{delay:delay,duration:duration,fill:'backwards',easing:'ease-in-out'});
}
function navigateTo(code){
  clearTour();
  $('build').disabled=true;$('build').textContent='Строим…';
  var from=fromId,request=++routeRequest;
  fetch('/api/map/route?'+new URLSearchParams({from:from,to:code})).then(function(res){
    if(!res.ok){throw new Error(res.status===404?'Кабинет или точка старта не найдены':'Не удалось построить маршрут');}
    return res.json();
  }).then(function(data){
    if(!data||request!==routeRequest){return;}
    $('routeError').hidden=true;
    route=data;segmentIndex=0;toCode=data.toRoom.code;
    syncPlanner();setMin(true);sheet.scrollTop=0;
    var f=data.segments[0]?data.segments[0].floor:data.toRoom.floor;
    var u=new URL(location.href);u.searchParams.set('from',origin.id);u.searchParams.set('to',toCode);
    history.replaceState(null,'',u);
    floor=f;playTour();
  }).catch(function(error){
    if(request!==routeRequest)return;
    syncPlanner();var msg=$('routeError');
    msg.textContent=error instanceof TypeError?'Проверь подключение к сети':error.message;
    msg.hidden=false;
    setMin(false);
  });
}

function setMin(min){
  sheet.classList.toggle('min',min);
  $('sheetToggle').setAttribute('aria-expanded',String(!min));
}

var origin=null,goal=null,places=[],editing='',category='',level=0;
var groups={classroom:'Кабинеты',lab:'Лаборатории',admin:'Администрация',hall:'Залы',canteen:'Питание',stairs:'Лестницы',entrance:'Вход',wardrobe:'Гардероб',service:'Служебные',lockers:'Раздевалки'};
function title(r){
  if(r.category==='stairs')return r.name+' · '+r.floor+' этаж';
  return /^[0-9]+$/.test(r.code)?'Кабинет '+roomLabel(r):roomLabel(r);
}
function lookup(value){
  if(!value)return null;
  var key=value.toLowerCase().trim().replace(/^(кабинет|каб[.]?|аудитория|ауд[.]?) */,'');
  return places.find(function(r){return r.id.toLowerCase()===key||r.code.toLowerCase()===key||r.name.toLowerCase()===key;})
    ||places.find(function(r){return r.category==='stairs'&&r.doorNodeId===key;})
    ||places.find(function(r){return r.doorNodeId===key;});
}
function syncPlanner(){
  $('origin').lastElementChild.textContent=title(origin);
  $('goal').lastElementChild.textContent=goal?title(goal):'Выберите место';
  $('actions').hidden=!goal;
  $('swap').disabled=!goal||goal===origin;
  sheet.classList.toggle('ready',!!goal);
  $('build').disabled=false;
  $('build').textContent='Построить маршрут';
}
function preview(){
  clearTour();routeRequest++;route=null;segmentIndex=0;
  fromId=origin.doorNodeId;toCode=goal?goal.code:'';
  $('routeError').hidden=true;
  floor=(goal||origin).floor;
  focusOrigin=false;
  syncPlanner();setMin(true);sheet.scrollTop=0;
  var u=new URL(location.href);
  u.searchParams.set('from',origin.id);
  if(goal)u.searchParams.set('to',goal.code);else u.searchParams.delete('to');
  history.replaceState(null,'',u);
  renderAll();fly(false);
}
function choose(r){
  if(editing==='origin'){origin=r;if(goal===origin)goal=null;}
  else goal=r;
  editing='';$('catalog').close();preview();
  if(goal===origin){$('routeError').textContent='Вы уже здесь. Выберите другое место';$('routeError').hidden=false;setMin(false);$('build').disabled=true;}
}
function option(parent,label,selected,action){
  var b=document.createElement('button');b.textContent=label;b.onclick=action;
  if(selected!==null)b.setAttribute('aria-pressed',String(selected));
  parent.appendChild(b);return b;
}
function listPlaces(){
  var q=$('q').value.trim().toLowerCase().replace(/^(кабинет|каб[.]?|аудитория|ауд[.]?) */,'');
  var found=places.filter(function(r){
    return (!level||r.floor===level)&&(!category||r.category===category)&&
      (r.code+' '+r.name+' '+groups[r.category]).toLowerCase().includes(q);
  });
  var box=$('results');box.replaceChildren();box.scrollTop=0;
  $('total').textContent=found.length?'Найдено: '+found.length:'Нет совпадений. Измените запрос или фильтр';
  found.forEach(function(r){
    var row=option(box,'',null,function(){choose(r);});
    var label=document.createElement('span'),f=document.createElement('small');
    label.textContent=r.category==='stairs'?r.name:title(r);f.textContent=r.floor+' этаж';
    row.append(label,f);
  });
}
function filters(){
  var cats=$('categories'),levels=$('levels');
  cats.replaceChildren();levels.replaceChildren();
  [''].concat(Object.keys(groups)).forEach(function(key){
    var n=places.filter(function(r){return !key||r.category===key;}).length;
    if(!n)return;
    var b=option(cats,groups[key]||'Все места',category===key,function(){category=key;filters();});
    var count=document.createElement('small');count.textContent=n;b.appendChild(count);
  });
  [0].concat(B.floors.map(function(f){return f.floor;})).forEach(function(n){
    option(levels,n?n+' этаж':'Все',level===n,function(){level=n;filters();});
  });
  listPlaces();
}
function pick(which){
  editing=which;category='';level=0;$('q').value='';
  $('heading').textContent=which==='origin'?'Откуда идём?':'Куда идём?';
  filters();$('catalog').showModal();$('categories').scrollLeft=0;$('q').focus();
}
function setupSearch(){
  $('origin').onclick=function(){pick('origin');};
  $('goal').onclick=$('routeSearch').onclick=function(){pick('goal');};
  $('dismiss').onclick=function(){$('catalog').close();};
  $('catalog').onclose=function(){editing='';};
  $('q').oninput=listPlaces;
  $('q').onkeydown=function(e){if(e.key==='Enter'&&$('results').childElementCount===1)$('results').firstChild.click();};
  $('swap').onclick=function(){var old=origin;origin=goal;goal=old;preview();};
  $('reset').onclick=$('routeReset').onclick=function(){goal=null;preview();};
  $('build').onclick=function(){if(goal)navigateTo(goal.id);};
  $('routeDetails').onclick=$('expandRoute').onclick=function(){sheet.scrollTop=0;setMin(false);};
  syncPlanner();
  /* свайп вниз/вверх и кнопка сворачивания нижней шторки на мобильном */
  var hb=$('handleBar'), swipe=null;
  function toggleSheet(){setMin(!sheet.classList.contains('min'));}
  $('sheetToggle').addEventListener('click',toggleSheet);
  hb.addEventListener('pointerdown',function(e){
    if(!route||!e.isPrimary || e.target.closest('button'))return;
    swipe={id:e.pointerId,y:e.clientY,h:sheet.offsetHeight,min:sheet.classList.contains('min')};
    hb.setPointerCapture(e.pointerId);
  });
  hb.addEventListener('pointermove',function(e){
    if(!swipe||swipe.id!==e.pointerId)return;
    var dy=e.clientY-swipe.y;
    if(Math.abs(dy)<5)return;
    sheet.classList.add('dragging');
    var low=92;
    var high=Math.min(410,stage.clientHeight*.54);
    sheet.style.height=Math.max(low,Math.min(high,swipe.h-dy))+'px';
  });
  function endSwipe(e){
    if(!swipe||swipe.id!==e.pointerId)return;
    var dy=e.clientY-swipe.y;
    var next=e.type==='pointercancel'?swipe.min:Math.abs(dy)<5?!swipe.min:Math.abs(dy)>24?dy>0:swipe.min;
    swipe=null;
    sheet.classList.remove('dragging');
    sheet.style.height='';
    setMin(next);
  }
  hb.addEventListener('pointerup',endSwipe);
  hb.addEventListener('pointercancel',endSwipe);

  /* при перетаскивании карты на мобильном — сворачиваем шторку, чтобы не мешала обзору */
  stage.addEventListener('pointermove',function(){
    if(moved&&window.innerWidth<=860&&!sheet.classList.contains('min'))setMin(true);
  });
  setMin(true);
}

function thumb(f){
  var s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','30 28 860 520');
  var fp=B.floors.filter(function(x){return x.floor===f;})[0];
  fp.wings.forEach(function(w){el('rect',{x:w.x,y:w.y,width:w.w,height:w.h,rx:16,fill:'#d9cebb'},s);});
  B.rooms.filter(function(r){return r.floor===f;}).forEach(function(r){
    el('rect',{x:r.x+2,y:r.y+2,width:r.w-4,height:r.h-4,rx:9,fill:r.category==='void'?'#efe9de':(PAL[r.category]||PAL.classroom)[0]},s);
  });
  return s;
}
function buildMenu(){
  var wrap=$('mfloors');wrap.replaceChildren();
  B.floors.forEach(function(f,i){
    var b=document.createElement('button');b.type='button';b.className='fcard'+(f.floor===floor?' on':'');

    b.appendChild(thumb(f.floor));
    var d=document.createElement('div');
    var n=document.createElement('div');n.className='fnum';n.innerHTML=f.floor+'<small>этаж</small>';
    var t=document.createElement('div');t.className='ftxt';t.textContent=f.blurb;
    d.appendChild(n);d.appendChild(t);b.appendChild(d);
    b.addEventListener('click',function(){closeMenu();clearTour();showFloor(f.floor);});
    wrap.appendChild(b);
  });
}
function openMenu(){buildMenu();$('menu').classList.add('open');$('burger').classList.add('x');}
function closeMenu(){$('menu').classList.remove('open');$('burger').classList.remove('x');}
$('burger').addEventListener('click',function(){if($('menu').classList.contains('open')){closeMenu();}else{openMenu();}});
$('mx').addEventListener('click',closeMenu);
$('mbg').addEventListener('click',closeMenu);
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeMenu();}});

function init(){
  try{setView(sessionStorage.getItem('kesh-map-view')!=='2D');}catch{}
  if(svg.clientHeight && svg.clientWidth) ar=svg.clientWidth/svg.clientHeight;
  fetch('/api/map/building').then(function(r){return r.json();}).then(function(data){
    B=data;
    $('buildingAddress').textContent=B.address;
    var params=new URLSearchParams(location.search);
    var qFrom=params.get('from'), qTo=params.get('to');
    places=B.rooms.filter(function(r){return r.category!=='void';}).sort(function(a,b){return a.floor-b.floor||a.code.localeCompare(b.code,'ru',{numeric:true});});
    origin=lookup(qFrom)||lookup('entrance-main');
    fromId=origin.doorNodeId;floor=origin.floor;focusOrigin=!!qFrom;
    setupSearch();
    renderAll();
    fly(true);
    if(qTo){
      var dest=lookup(qTo);
      if(dest)choose(dest);
      else{pick('goal');$('q').value=qTo;listPlaces();}
    }
  });
}
init();
})();
</script>
</body>
</html>`;
