import { BASE_CSS, TSARITSYNO_LOGO_SVG } from './brand.js';

export const ADMIN_PAGE = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Расписание · Колледж «Царицыно»</title>
  <style>
${BASE_CSS}
    body{background:#fbfaf6;--line:#deded6;--muted:#64635d;--accent:#a53d25;--wide:1060px}
    button,input{font:inherit}
    button{border:0;background:none;cursor:pointer;padding:0}
    :focus-visible,.dropzone:focus-within{outline:2px solid var(--brick-d);outline-offset:3px}
    .bar{height:76px;padding:0 max(24px,calc((100% - var(--wide))/2));border-bottom:1px solid var(--line);background:white}
    .brand{gap:9px}
    .logo{width:37px;height:40px}
    .brand-name{letter-spacing:.035em;line-height:1.13}
    .bar-nav{display:flex;height:76px;position:absolute;left:50%;transform:translateX(-50%);gap:30px}
    .bar-nav>*{display:flex;gap:8px;align-items:center;color:#565650;border-bottom:3px solid transparent;padding-top:3px;font-size:14px;font-weight:550;text-decoration:none}
    .bar-nav svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .bar-nav>*:hover,.tab-btn.active,.room-link{color:var(--accent)}
    .tab-btn.active{border-color:var(--brick)}
    .count-tag,.field-hint,.status-empty,.file-size,.problem-msg,.lesson-meta,.day-date,.day-placeholder,.day-foot,.group-empty{color:var(--muted);font-size:14px}
    main{max-width:calc(var(--wide) + 48px);margin:auto;padding:36px 24px 64px}
    .panel,.group-dropdown,.file-selected{display:none}
    .panel.active,.group-dropdown.open{display:block}
    h1{font-size:clamp(26px,3vw,36px);line-height:1.15;letter-spacing:-.04em;margin:0 0 26px;font-weight:700}
    .card,.day-card{background:white;border:1px solid var(--line);border-radius:14px;min-width:0;overflow-wrap:anywhere}
    .card{padding:24px}
    .upload-grid,.schedule-grid{display:grid;grid-template-columns:minmax(0,1.58fr) minmax(0,1fr);gap:20px;align-items:start}
    .field{margin-bottom:22px}
    .field-label,.day-head,.file-selected.show{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .field-label{font-weight:650;margin-bottom:10px;flex-wrap:wrap}
    .field-hint{font-weight:400;font-size:13px}
    .week-row,.weeks-bar,.toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .chip,input[type=date],input[type=text],.week-chip{border:1px solid var(--line);border-radius:9px;background:white;height:42px;padding:0 12px;min-width:0;font-size:14px;font-weight:500}
    .chip:hover,.week-chip:hover,.week-chip.active,.chip[aria-pressed=true]{color:var(--accent);border-color:#d6a895;background:#fff7f1}
    .icon-btn{width:42px;padding:0;font-size:20px}
    .dropzone{position:relative;text-align:center;padding:26px 10px;border:1px dashed #bcb9af;border-radius:12px;background:#fbfaf6}
    .dropzone input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
    .dropzone:hover,.dropzone.drag{border-color:var(--accent);background:#fff7f1}
    .dropzone svg{display:block;margin:0 auto 10px;color:var(--accent)}
    .dropzone-title{font-size:15px;font-weight:600}
    .dropzone-title span{color:var(--accent)}
    .file-selected{background:#f7f6f1;padding:12px 14px;border-radius:10px;margin-top:8px}
    .file-name{font-weight:600;overflow-wrap:anywhere}
    .file-clear{width:38px;height:38px;flex:none;font-size:23px}
    .option{display:flex;align-items:center;gap:12px;cursor:pointer;font-size:14px;padding:10px 0}
    .option+.option{border-top:1px solid #eeede8}
    .option input{accent-color:var(--accent);width:18px;height:18px;flex:none;margin:0}
    .btn-primary{background:var(--accent);color:white;border-radius:10px;font-weight:600;padding:14px;width:100%}
    .btn-primary:hover{background:#8c321e}
    .btn-primary:disabled{opacity:.55;cursor:wait}
    #statusCard{scroll-margin-top:16px}
    .status-title{font-size:20px;letter-spacing:-.025em;margin:0 0 14px;font-weight:650}
    .progress-track{height:6px;border-radius:6px;background:#ecebe5;overflow:hidden;margin:16px 0 8px}
    .progress-fill{height:100%;background:var(--accent)}
    .progress-fill.done{background:var(--ok)}
    .progress-fill.failed{background:var(--err)}
    .stats-row{margin-top:16px}
    .stat-box{display:flex;flex-direction:row-reverse;justify-content:space-between;align-items:center;border-top:1px solid #eeede8;padding:10px 0;font-size:14px}
    .stat-val{font-weight:650;font-variant-numeric:tabular-nums}
    .banner{padding:12px;border-radius:8px;font-size:14px;margin-top:10px}
    .ok{color:var(--ok);background:var(--ok-s)}
    .warn{background:#fff2dc;color:#71420c}
    .err{color:var(--err);background:var(--err-s)}
    .problems-list{list-style:none;padding:0;margin:12px 0 0;max-height:300px;overflow:auto}
    .problems-list li{padding:10px 0;border-top:1px solid var(--line)}
    .problem-group,.lesson-subject,.day-title{font-weight:650}
    .toolbar{margin-bottom:18px;gap:14px}
    .group-picker{position:relative;flex:1;max-width:300px;min-width:190px}
    .group-picker input{width:100%}
    .group-dropdown{position:absolute;inset:calc(100% + 5px) 0 auto;background:white;border:1px solid var(--line);border-radius:10px;max-height:265px;overflow:auto;z-index:3;box-shadow:0 8px 22px #312c2012}
    .group-item,.group-empty{padding:10px 14px;cursor:pointer}
    .group-item:hover,.group-item.active{color:var(--accent);background:#fff5ee}
    .weeks-bar{margin-bottom:22px}
    .week-chip{font-size:13px;height:36px}
    .schedule-grid{grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}
    .day-card{display:flex;flex-direction:column}
    .day-head{padding:16px 18px;border-bottom:1px solid var(--line)}
    .day-title{font-size:17px}
    .day-date{margin-left:8px}
    .badge,.lesson-tag{font-size:13px;white-space:nowrap;color:var(--muted)}
    .badge-count,.lesson-tag{color:var(--accent)}
    .day-body{flex:1;padding:0 18px}
    .day-placeholder,.day-foot{padding:14px 0}
    .day-foot{margin:0 18px;border-top:1px solid var(--line);font-size:13px}
    .lesson{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px;padding:14px 0}
    .lesson+.lesson{border-top:1px solid #eeede8}
    .lesson-num,.lesson-time{font-variant-numeric:tabular-nums;color:var(--muted);font-size:13px}
    .lesson-subject{margin:3px 0}
    .room-link{text-underline-offset:3px}
    @media(max-width:900px){
      .bar{height:60px;padding:0 16px}
      .logo{width:30px;height:32px}
      .brand-name{font-size:11px}
      .brand{gap:6px}
      .bar-nav{position:fixed;bottom:max(12px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:min(510px,calc(100% - 24px));height:68px;padding:5px;gap:0;z-index:10;background:#fffefaed;border-radius:38px;box-shadow:0 6px 24px #302a1e20,0 1px 4px #2d271e16;border:1px solid #fff}
      @supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
        .bar-nav{background:#fffefacc;backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%)}
      }
      .bar-nav>*{flex-direction:column;justify-content:center;gap:4px;padding:0;font-size:clamp(10px,2.7vw,12px);border:0;position:relative}
      .bar-nav svg{width:21px;height:21px}
      .bar-nav:before{content:'';position:absolute;inset:5px auto 5px 5px;width:calc((100% - 10px)/4);background:linear-gradient(155deg,#ffffff24,#db6d3414);box-shadow:inset 0 0 0 1px #c46b431f,inset 0 1px 2px #fff,0 1px 4px #70411f12;border-radius:32px;transition:transform .28s ease}
      .bar-nav.schedule:before{transform:translateX(100%)}
      main{padding:24px 16px calc(110px + env(safe-area-inset-bottom))}
      html{scroll-padding-bottom:100px}
      h1{margin-bottom:20px}
      .upload-grid,.schedule-grid{grid-template-columns:minmax(0,1fr);gap:16px}
      .card{padding:18px}
      input[type=date],input[type=text]{font-size:16px}
    }
    @media(max-width:600px){
      .field-label{gap:4px 10px}
      .week-row{display:grid;width:100%;grid-template-columns:42px minmax(0,1fr) 42px}
      .week-row input{width:100%}
      .week-row .chip:not(.icon-btn){grid-column:1/-1}
      .quick{display:grid;grid-template-columns:1fr 1fr;gap:8px;grid-column:1/-1}
      .week-row .quick .chip{grid-column:auto;padding:0 4px;font-size:13px}
      .group-picker{max-width:none;flex-basis:100%}
      .day-date{display:block;margin:2px 0 0}
      .weeks-bar{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}
      .week-chip{flex:none}
      .dropzone-title{font-size:14px}
      .dropzone-title .drag-hint{display:none}
      .card{padding:15px}
    }
    @media(min-width:601px){.quick{display:contents}}
  </style>
</head>
<body>
  <header class="bar">
    <a class="brand" href="/admin"><span class="logo">${TSARITSYNO_LOGO_SVG}</span><span class="brand-name">Колледж<br>Царицыно</span></a>
    <nav class="bar-nav" aria-label="Разделы">
      <button class="tab-btn active" type="button" aria-pressed="true" data-tab="upload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>Загрузка</button>
      <button class="tab-btn" type="button" aria-pressed="false" data-tab="schedule"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4"/></svg>Расписание</button>
      <a href="/map" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/></svg>Карта</a>
      <a href="/map/qr" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 0v4h3m4-1v1m0-7h-1"/></svg>QR-коды</a>
    </nav>
    <span class="count-tag" id="groupCount"></span>
  </header>

  <main>
    <section class="panel active" id="tab-upload">
      <h1>Загрузка расписания</h1>
      <div class="upload-grid">
        <div class="card">
          <form id="uploadForm">
            <div class="field">
              <div class="field-label">
                <span>Неделя</span>
                <span class="field-hint" id="uploadWeekLabel"></span>
              </div>
              <div class="week-row">
                <button class="chip icon-btn" type="button" id="uploadPrevWeek" aria-label="Предыдущая неделя">←</button>
                <input id="uploadWeek" aria-label="Неделя публикации" type="date" required>
                <button class="chip icon-btn" type="button" id="uploadNextWeek" aria-label="Следующая неделя">→</button>
                <div class="quick"><button class="chip" type="button" id="uploadThisWeek">Эта неделя</button>
                <button class="chip" type="button" id="uploadFollowingWeek">Следующая</button></div>
              </div>
            </div>

            <div class="field">
              <div class="field-label">
                <span>Файл расписания</span>
                <span class="field-hint">XLSX или JSON до 20 МБ</span>
              </div>
              <div class="dropzone" id="dropzone">
                <input id="fileInput" aria-label="Файл расписания" type="file" accept=".xlsx,.json" required>
                <svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM13 2v7h7M8 13h8m-8 4h5"/></svg>
                <div class="dropzone-title"><span>Выбрать файл</span><span class="drag-hint" style="color:var(--muted);font-weight:400"> или перетащить сюда</span></div>
              </div>
              <div class="file-selected" id="fileSelected">
                <div style="min-width:0">
                  <div class="file-name" id="fileName"></div>
                  <div class="file-size" id="fileSize"></div>
                </div>
                <button class="file-clear" type="button" id="fileClear" aria-label="Убрать файл">×</button>
              </div>
            </div>

            <div class="field">
              <label class="option">
                <input id="parallelOpt" type="checkbox" checked>
                <span class="option-title">Показывать параллельные пары как варианты</span>
              </label>
              <label class="option">
                <input id="emptyDaysOpt" type="checkbox">
                <span class="option-title">Подтвердить, что в пустые дни занятий нет</span>
              </label>
            </div>

            <button class="btn-primary" id="sendBtn" type="submit">Загрузить и опубликовать</button>
          </form>
        </div>

        <aside class="card" id="statusCard">
          <h2 class="status-title">Статус публикации</h2>
          <div id="statusBody" role="status" class="status-empty">Файл ещё не загружен</div>
        </aside>
      </div>
    </section>

    <section class="panel" id="tab-schedule">
      <h1>Расписание групп</h1>
      <div class="toolbar">
        <div class="group-picker">
          <input id="groupSearch" aria-label="Группа" type="text" placeholder="Группа…" autocomplete="off">
          <div class="group-dropdown" id="groupDropdown"></div>
        </div>
        <div class="week-row">
          <button class="chip icon-btn" type="button" id="viewPrevWeek" aria-label="Предыдущая неделя">←</button>
          <input id="viewWeek" aria-label="Неделя просмотра" type="date">
          <button class="chip icon-btn" type="button" id="viewNextWeek" aria-label="Следующая неделя">→</button>
          <button class="chip" type="button" id="viewThisWeek">Эта неделя</button>
        </div>
      </div>

      <div class="weeks-bar" id="loadedWeeks" style="display:none"></div>
      <div id="scheduleGrid" class="schedule-grid"></div>
    </section>
  </main>

  <script>
    const $ = (id) => document.getElementById(id);
    let allGroups = [];
    let selectedGroup = '';
    let loadedWeeks = [];
    let pollTimer = null;

    async function api(url, options) {
      const response = await fetch(url, options);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Ошибка запроса');
      return data;
    }

    function toIsoDate(d) {
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }
    function snapMonday(iso) {
      const base = iso ? new Date(iso + 'T12:00:00') : new Date();
      if (Number.isNaN(base.getTime())) return snapMonday();
      base.setHours(12, 0, 0, 0);
      base.setDate(base.getDate() - ((base.getDay() + 6) % 7));
      return toIsoDate(base);
    }
    function shiftDays(iso, delta) {
      const d = new Date(iso + 'T12:00:00');
      d.setDate(d.getDate() + delta);
      return toIsoDate(d);
    }
    function formatShortDate(iso) {
      const d = new Date(iso + 'T12:00:00');
      const s = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(d);
      return s.endsWith('.') ? s.slice(0, -1) : s;
    }
    function formatWeekRange(mondayIso) {
      return formatShortDate(mondayIso) + ' — ' + formatShortDate(shiftDays(mondayIso, 6)) + ' ' + mondayIso.slice(0, 4);
    }
    function formatDayHeader(iso) {
      const d = new Date(iso + 'T12:00:00');
      const wd = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(d);
      const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(d);
      return { weekday: wd.charAt(0).toUpperCase() + wd.slice(1), date: day };
    }
    function formatBytes(n) {
      if (n < 1024) return n + ' Б';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' КБ';
      return (n / (1024 * 1024)).toFixed(2) + ' МБ';
    }
    function plural(n, one, few, many) {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return one;
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
      return many;
    }
    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelector('.bar-nav').classList.toggle('schedule', btn.dataset.tab === 'schedule');
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        window.scrollTo(0, 0);
        document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
        if (btn.dataset.tab === 'schedule' && selectedGroup) loadSchedule();
      });
    });

    function setUploadWeek(iso) {
      const mon = snapMonday(iso);
      $('uploadWeek').value = mon;
      $('uploadThisWeek').setAttribute('aria-pressed', String(mon === snapMonday()));
      $('uploadFollowingWeek').setAttribute('aria-pressed', String(mon === shiftDays(snapMonday(), 7)));
      $('uploadWeekLabel').textContent = formatWeekRange(mon);
    }
    function setViewWeek(iso, reload = true) {
      const mon = snapMonday(iso);
      $('viewWeek').value = mon;
      renderLoadedWeeks();
      if (reload && selectedGroup) loadSchedule();
    }

    const thisMonday = snapMonday();
    setUploadWeek(thisMonday);
    setViewWeek(thisMonday, false);

    $('uploadWeek').addEventListener('change', (e) => setUploadWeek(e.target.value));
    $('uploadPrevWeek').addEventListener('click', () => setUploadWeek(shiftDays($('uploadWeek').value, -7)));
    $('uploadNextWeek').addEventListener('click', () => setUploadWeek(shiftDays($('uploadWeek').value, 7)));
    $('uploadThisWeek').addEventListener('click', () => setUploadWeek(snapMonday()));
    $('uploadFollowingWeek').addEventListener('click', () => setUploadWeek(shiftDays(snapMonday(), 7)));

    $('viewWeek').addEventListener('change', (e) => setViewWeek(e.target.value));
    $('viewPrevWeek').addEventListener('click', () => setViewWeek(shiftDays($('viewWeek').value, -7)));
    $('viewNextWeek').addEventListener('click', () => setViewWeek(shiftDays($('viewWeek').value, 7)));
    $('viewThisWeek').addEventListener('click', () => setViewWeek(snapMonday()));

    const fileInput = $('fileInput');
    const dropzone = $('dropzone');
    function updateFileView() {
      const file = fileInput.files && fileInput.files[0];
      dropzone.hidden = Boolean(file);
      if (!file) { $('fileSelected').classList.remove('show'); return; }
      $('fileName').textContent = file.name;
      $('fileSize').textContent = formatBytes(file.size);
      $('fileSelected').classList.add('show');
    }
    fileInput.addEventListener('change', updateFileView);
    $('fileClear').addEventListener('click', () => { fileInput.value = ''; updateFileView(); });
    ['dragenter', 'dragover'].forEach((ev) => dropzone.addEventListener(ev, () => dropzone.classList.add('drag')));
    ['dragleave', 'drop'].forEach((ev) => dropzone.addEventListener(ev, () => dropzone.classList.remove('drag')));

    $('uploadForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.size > 20 * 1024 * 1024) { renderError('Максимум 20 МБ'); return; }
      $('sendBtn').disabled = true;
      renderStatus({ status: 'running', total: 0, done: 0, published: 0, notifications: 0, problems: [], fileName: file.name, weekStart: $('uploadWeek').value });
      revealStatus();
      try {
        const content = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
          reader.readAsDataURL(file);
        });
        await api('/admin/api/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            content,
            weekStart: $('uploadWeek').value,
            showParallelOptions: $('parallelOpt').checked,
            confirmEmptyDays: $('emptyDaysOpt').checked,
          }),
        });
        await pollJob();
      } catch (err) {
        renderError(err.message);
        $('sendBtn').disabled = false;
      }
    });

    function revealStatus() {
      if (window.matchMedia('(max-width: 900px)').matches) {
        $('statusCard').scrollIntoView({ block: 'start' });
      }
    }

    function renderError(message) {
      const body = $('statusBody');
      body.className = '';
      body.replaceChildren(el('div', 'banner err', message));
      revealStatus();
    }

    function renderStatus(job) {
      const body = $('statusBody');
      if (!job || job.status === 'idle') {
        body.className = 'status-empty';
        body.textContent = 'Файл ещё не загружен';
        return;
      }
      body.className = '';
      body.replaceChildren();

      const header = el('div', 'field-hint');
      header.textContent = [job.fileName, job.weekStart ? formatWeekRange(job.weekStart) : ''].filter(Boolean).join(' · ');
      body.append(header);

      const pct = job.total > 0 ? Math.round((job.done / job.total) * 100) : (job.status === 'running' ? 12 : 100);
      const track = el('div', 'progress-track');
      const fill = el('div', 'progress-fill' + (job.status === 'done' ? ' done' : job.status === 'failed' ? ' failed' : ''));
      fill.style.width = pct + '%';
      track.append(fill);
      body.append(track);

      const line = el('div', 'field-hint');
      line.textContent = job.status === 'running'
        ? (job.total ? job.done + ' из ' + job.total + (job.currentGroup ? ' · ' + job.currentGroup : '') : 'Чтение файла…')
        : (job.status === 'done' ? 'Готово (' + job.done + ' из ' + job.total + ')' : 'Ошибка');
      body.append(line);

      const published = typeof job.published === 'number' ? job.published : Math.max(0, job.done - (job.problems ? job.problems.length : 0));
      const problemsCount = job.problems ? job.problems.length : 0;
      const notifications = typeof job.notifications === 'number' ? job.notifications : 0;

      const stats = el('div', 'stats-row');
      [[published, 'Опубликовано'], [notifications, 'Уведомлений'], [problemsCount, 'Проблем']].forEach(([val, lbl]) => {
        const box = el('div', 'stat-box');
        box.append(el('div', 'stat-val', String(val)), el('div', 'stat-lbl', lbl));
        stats.append(box);
      });
      body.append(stats);

      if (job.status === 'done' && problemsCount === 0) body.append(el('div', 'banner ok', 'Все группы опубликованы'));
      else if (job.status === 'done') body.append(el('div', 'banner warn', 'Опубликовано: ' + published + ' · Проверить: ' + problemsCount));
      else if (job.status === 'failed') body.append(el('div', 'banner err', 'Загрузка прервана'));

      if (problemsCount > 0) {
        const list = el('ul', 'problems-list');
        for (const p of job.problems) {
          const li = el('li');
          li.append(el('div', 'problem-group', p.group), el('div', 'problem-msg', p.message));
          list.append(li);
        }
        body.append(list);
      }
    }

    async function pollJob() {
      if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
      const job = await api('/admin/api/job');
      renderStatus(job);
      $('sendBtn').disabled = job.status === 'running';
      if (job.status === 'running') pollTimer = setTimeout(pollJob, 1200);
      else if (job.status === 'done') await Promise.all([loadGroups(), loadWeeks()]);
    }

    const groupSearch = $('groupSearch');
    const groupDropdown = $('groupDropdown');
    function renderGroupDropdown(filter = '') {
      const q = filter.trim().toLocaleLowerCase('ru-RU');
      const matches = q ? allGroups.filter((g) => g.toLocaleLowerCase('ru-RU').includes(q)) : allGroups;
      groupDropdown.replaceChildren();
      if (!matches.length) { groupDropdown.append(el('div', 'group-empty', 'Не найдено')); return; }
      for (const code of matches.slice(0, 80)) {
        const item = el('div', 'group-item' + (code === selectedGroup ? ' active' : ''), code);
        item.addEventListener('mousedown', (e) => {
          e.preventDefault();
          selectGroup(code);
          groupDropdown.classList.remove('open');
        });
        groupDropdown.append(item);
      }
    }
    function selectGroup(code) { selectedGroup = code; groupSearch.value = code; loadSchedule(); }
    groupSearch.addEventListener('focus', () => { renderGroupDropdown(''); groupDropdown.classList.add('open'); });
    groupSearch.addEventListener('input', () => { renderGroupDropdown(groupSearch.value); groupDropdown.classList.add('open'); });
    groupSearch.addEventListener('blur', () => {
      setTimeout(() => {
        groupDropdown.classList.remove('open');
        if (selectedGroup && groupSearch.value !== selectedGroup) {
          const exact = allGroups.find((g) => g.toLocaleLowerCase('ru-RU') === groupSearch.value.trim().toLocaleLowerCase('ru-RU'));
          if (exact) selectGroup(exact); else groupSearch.value = selectedGroup;
        }
      }, 120);
    });

    async function loadGroups() {
      const list = await api('/admin/api/groups');
      allGroups = list.map((g) => g.code);
      $('groupCount').textContent = allGroups.length ? allGroups.length + ' ' + plural(allGroups.length, 'группа', 'группы', 'групп') : '0 групп';
      if (!selectedGroup && allGroups.length) { selectedGroup = allGroups[0]; groupSearch.value = selectedGroup; }
    }
    async function loadWeeks() {
      try {
        loadedWeeks = await api('/admin/api/weeks');
        renderLoadedWeeks();
        if (loadedWeeks.length && !loadedWeeks.includes($('viewWeek').value)) setViewWeek(loadedWeeks[0], false);
      } catch { loadedWeeks = []; }
    }
    function renderLoadedWeeks() {
      const bar = $('loadedWeeks');
      bar.replaceChildren();
      if (!loadedWeeks.length) { bar.style.display = 'none'; return; }
      bar.style.display = 'flex';
      for (const week of loadedWeeks) {
        const chip = el('button', 'week-chip' + (week === $('viewWeek').value ? ' active' : ''), formatWeekRange(week));
        chip.type = 'button';
        chip.addEventListener('click', () => setViewWeek(week));
        bar.append(chip);
      }
    }

    async function loadSchedule() {
      const grid = $('scheduleGrid');
      if (!selectedGroup) { grid.replaceChildren(el('div', 'status-empty', 'Расписание ещё не загружено')); return; }
      grid.replaceChildren(el('div', 'status-empty', 'Загрузка…'));
      try {
        const days = await api('/admin/api/schedule?' + new URLSearchParams({ group: selectedGroup, week: $('viewWeek').value }));
        grid.replaceChildren();
        days.forEach((day, index) => {
          if (index === 6 && day.status === 'not_loaded') return;
          const card = el('article', 'day-card');
          const { weekday, date } = formatDayHeader(day.date);

          const head = el('div', 'day-head');
          const left = el('div');
          left.append(el('span', 'day-title', weekday), el('span', 'day-date', date));
          const badge = day.status === 'not_loaded'
            ? el('span', 'badge badge-none', 'Нет данных')
            : (!day.lessons.length ? el('span', 'badge badge-empty', 'Пар нет') : el('span', 'badge badge-count', day.lessons.length + ' ' + plural(day.lessons.length, 'пара', 'пары', 'пар')));
          head.append(left, badge);
          card.append(head);

          const body = el('div', 'day-body');
          const addresses = [...new Set(day.lessons.map((l) => l.address && l.address.known ? l.address.value : null).filter(Boolean))];
          const sharedAddress = addresses.length === 1 && day.lessons.length > 0 && day.lessons.every((l) => l.address && l.address.known && l.address.value === addresses[0]);

          if (day.status === 'not_loaded') body.append(el('div', 'day-placeholder', 'Расписание не загружено'));
          else if (!day.lessons.length) body.append(el('div', 'day-placeholder', 'Занятий нет'));
          else {
            for (const lesson of day.lessons) {
              const row = el('div', 'lesson');
              row.append(el('div', 'lesson-num', String(lesson.number)));
              const info = el('div');
              const start = lesson.startTime && lesson.startTime.known ? lesson.startTime.value : null;
              const end = lesson.endTime && lesson.endTime.known ? lesson.endTime.value : null;
              if (start) info.append(el('div', 'lesson-time', start + (end ? '–' + end : '')));
              info.append(el('div', 'lesson-subject', lesson.subject));
              const teacher = lesson.teacher && lesson.teacher.known ? lesson.teacher.value : null;
              const room = lesson.room && lesson.room.known ? lesson.room.value : null;
              const address = !sharedAddress && lesson.address && lesson.address.known ? lesson.address.value : null;
              const meta = el('div', 'lesson-meta');
              if (teacher) meta.append(document.createTextNode(teacher));
              if (room) {
                if (teacher) meta.append(document.createTextNode(' · '));
                const link = el('a', 'room-link', room);
                link.href = '/map?to=' + encodeURIComponent(room.split(',')[0].trim());
                link.target = '_blank';
                meta.append(link);
              }
              if (address) {
                if (teacher || room) meta.append(document.createTextNode(' · '));
                meta.append(document.createTextNode(address));
              }
              if (meta.childNodes.length) info.append(meta);
              if (lesson.subgroup && lesson.subgroup.known && lesson.subgroup.value) {
                const label = lesson.subgroup.value.startsWith('вариант:') ? 'Вариант' : lesson.subgroup.value;
                info.append(el('span', 'lesson-tag', label));
              }
              if (lesson.note && lesson.note.known && lesson.note.value) info.append(el('div', 'lesson-meta', lesson.note.value));
              row.append(info);
              body.append(row);
            }
          }
          card.append(body);
          if (sharedAddress) card.append(el('div', 'day-foot', addresses[0]));
          grid.append(card);
        });
      } catch (err) {
        grid.replaceChildren(el('div', 'banner err', err.message));
      }
    }

    Promise.all([loadGroups(), loadWeeks()]).then(() => pollJob()).catch((err) => renderError(err.message));
  </script>
</body>
</html>`;
