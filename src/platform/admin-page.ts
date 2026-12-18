import { BASE_CSS, TSARITSYNO_LOGO_SVG } from './brand.js';

export const ADMIN_PAGE = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Расписание · Колледж «Царицыно»</title>
  <style>
${BASE_CSS}
    .bar-nav { display: flex; align-items: center; gap: 6px; }
    .tab-btn {
      border: 2px solid transparent;
      background: transparent;
      color: var(--ink-2);
      font: 800 14px var(--font);
      padding: 7px 14px;
      border-radius: 8px;
      cursor: pointer;
    }
    .tab-btn:hover { color: var(--ink); background: var(--cream); }
    .tab-btn.active { background: var(--ink); color: #fff; border-color: var(--ink); }

    .bar-right { display: flex; align-items: center; gap: 8px; }
    .pill-link {
      text-decoration: none;
      font: 800 13px var(--font);
      border: 1px solid #d4d1c8;
      border-radius: 8px;
      padding: 6px 13px;
      background: #fff;
    }
    .pill-link:hover { background: var(--ochre); }
    .count-tag {
      font: 800 12px var(--font);
      background: var(--cream);
      border: 1px solid #d4d1c8;
      border-radius: 8px;
      padding: 5px 11px;
      white-space: nowrap;
    }

    main { max-width: 1120px; margin: 0 auto; padding: 26px 18px 64px; }
    .panel { display: none; }
    .panel.active { display: block; }

    h1 {
      margin: 0 0 20px;
      font-size: clamp(28px, 4.5vw, 40px);
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
    }

    .card {
      background: var(--paper);
      border: 1px solid #d4d1c8;
      border-radius: 12px;
      padding: 22px;
    }
    .upload-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.9fr);
      gap: 20px;
      align-items: start;
    }

    .field { margin-bottom: 18px; }
    .field:last-child { margin-bottom: 0; }
    .field-label {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      font-weight: 800;
      font-size: 13px;
      margin-bottom: 8px;
    }
    .field-hint { font-size: 12.5px; font-weight: 700; color: var(--ink-2); }

    .week-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
    input[type="date"], input[type="text"] {
      font: 700 14px var(--font);
      color: var(--ink);
      background: #fff;
      border: 1px solid #d4d1c8;
      border-radius: 14px;
      padding: 0 12px;
      height: 42px;
      outline: none;
    }
    input[type="date"]:focus, input[type="text"]:focus { outline: 2px solid var(--brick); }

    .chip {
      border: 1px solid #d4d1c8;
      background: #fff;
      color: var(--ink);
      font: 800 13px var(--font);
      padding: 0 13px;
      height: 42px;
      border-radius: 14px;
      cursor: pointer;

      white-space: nowrap;
    }
    .chip:hover { background: var(--ochre-s); }
    .icon-btn { width: 42px; padding: 0; display: inline-grid; place-items: center; }

    .dropzone {
      position: relative;
      border: 2px dashed var(--ink);
      border-radius: 18px;
      padding: 26px 18px;
      text-align: center;
      background: var(--cream);
      cursor: pointer;
    }
    .dropzone:hover, .dropzone.drag { background: var(--ochre-s); border-color: var(--brick); }
    .dropzone input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .dropzone-title { font-weight: 800; font-size: 15px; }
    .dropzone-sub { font-size: 12.5px; font-weight: 600; color: var(--ink-2); margin-top: 3px; }

    .file-selected {
      margin-top: 10px;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 14px;
      background: var(--ochre-s);
      border: 1px solid #d4d1c8;
    }
    .file-selected.show { display: flex; }
    .file-name { font-weight: 800; font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .file-size { font-size: 12px; font-weight: 700; color: var(--ink-2); }
    .file-clear {
      border: 1px solid #d4d1c8;
      background: #fff;
      color: var(--ink);
      cursor: pointer;
      font: 800 16px var(--font);
      width: 30px;
      height: 30px;
      border-radius: 10px;
      display: grid;
      place-items: center;
    }

    .option {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 13px;
      border: 1px solid #d4d1c8;
      border-radius: 14px;
      background: #fff;
      cursor: pointer;
    }
    .option + .option { margin-top: 8px; }
    .option:hover { background: var(--cream); }
    .option input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: var(--brick);
      cursor: pointer;
      flex-shrink: 0;
    }
    .option-title { font-weight: 700; font-size: 13.5px; }

    .btn-primary {
      width: 100%;
      height: 48px;
      border: 1px solid #d4d1c8;
      border-radius: 16px;
      background: var(--brick);
      color: #fff;
      font: 800 15px var(--font);
      cursor: pointer;


    }
    .btn-primary:hover:not(:disabled) { background: var(--brick-d); }
    .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }

    .status-title { font-weight: 800; font-size: 18px; margin: 0 0 12px; letter-spacing: -0.02em; }
    .status-empty { color: var(--ink-2); font-size: 13.5px; font-weight: 600; }
    .progress-track {
      height: 10px;
      background: var(--cream);
      border: 1px solid #d4d1c8;
      border-radius: 8px;
      overflow: hidden;
      margin: 12px 0;
    }
    .progress-fill { height: 100%; width: 0; background: var(--ochre); }
    .progress-fill.done { background: var(--ok); }
    .progress-fill.failed { background: var(--err); }

    .stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
    .stat-box { padding: 10px; background: var(--cream); border: 1px solid #d4d1c8; border-radius: 14px; }
    .stat-val { font-size: 22px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; }
    .stat-lbl { font-size: 11px; font-weight: 700; color: var(--ink-2); margin-top: 2px; }

    .banner {
      padding: 10px 13px;
      border-radius: 14px;
      font-size: 13px;
      font-weight: 700;
      margin-top: 12px;
      border: 1px solid #d4d1c8;
    }
    .banner.ok { background: var(--ok-s); color: var(--ok); }
    .banner.warn { background: var(--ochre-s); color: #704404; }
    .banner.err { background: var(--err-s); color: var(--err); }

    .problems-list {
      margin: 12px 0 0;
      padding: 0;
      list-style: none;
      max-height: 300px;
      overflow-y: auto;
      border: 1px solid #d4d1c8;
      border-radius: 14px;
      background: #fff;
    }
    .problems-list li { padding: 10px 12px; border-bottom: 1px solid var(--line); font-size: 12.5px; }
    .problems-list li:last-child { border-bottom: 0; }
    .problem-group { font-weight: 800; }
    .problem-msg { color: var(--ink-2); margin-top: 2px; word-break: break-word; }

    /* Просмотр расписания */
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
    .group-picker { position: relative; min-width: 220px; flex: 1 1 220px; max-width: 300px; }
    .group-picker input { width: 100%; }
    .group-dropdown {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% + 5px);
      background: #fff;
      border: 1px solid #d4d1c8;
      border-radius: 16px;

      max-height: 260px;
      overflow-y: auto;
      z-index: 30;
      display: none;
    }
    .group-dropdown.open { display: block; }
    .group-item { padding: 9px 13px; cursor: pointer; font-weight: 700; font-size: 13.5px; }
    .group-item:hover, .group-item.active { background: var(--ochre-s); }
    .group-empty { padding: 10px 13px; color: var(--ink-2); font-size: 13px; }

    .weeks-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 18px; }
    .week-chip {
      border: 1px solid #d4d1c8;
      background: #fff;
      color: var(--ink);
      font: 800 12px var(--font);
      padding: 5px 11px;
      border-radius: 8px;
      cursor: pointer;
    }
    .week-chip:hover { background: var(--ochre-s); }
    .week-chip.active { background: var(--ink); color: #fff; }

    .schedule-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .day-card {
      background: var(--paper);
      border: 1px solid #d4d1c8;
      border-radius: 12px;

      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .day-head {
      padding: 13px 16px;
      border-bottom: 1px solid #d4d1c8;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--cream);
    }
    .day-title { font-weight: 800; font-size: 15px; }
    .day-date { color: var(--ink-2); font-weight: 700; margin-left: 6px; font-size: 13px; }
    .badge {
      font-size: 11.5px;
      padding: 3px 9px;
      border-radius: 8px;
      font-weight: 800;
      border: 1.5px solid var(--ink);
      white-space: nowrap;
    }
    .badge-count { background: var(--ochre); color: var(--ink); }
    .badge-empty { background: var(--ok-s); color: var(--ok); }
    .badge-none { background: #fff; color: var(--ink-2); }

    .day-body { padding: 6px 16px 14px; flex: 1; }
    .day-placeholder { padding: 18px 0 10px; color: var(--ink-2); font-weight: 600; font-size: 13px; }
    .lesson {
      display: grid;
      grid-template-columns: 32px minmax(0, 1fr);
      gap: 10px;
      padding: 11px 0;
      border-bottom: 1px solid var(--line);
    }
    .lesson:last-child { border-bottom: 0; }
    .lesson-num {
      width: 30px;
      height: 30px;
      border-radius: 10px;
      background: var(--ink);
      color: #fff;
      font-weight: 800;
      font-size: 13px;
      display: grid;
      place-items: center;
    }
    .lesson-time { font-size: 12px; font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; }
    .lesson-subject { font-weight: 800; font-size: 14px; }
    .lesson-meta { font-size: 12.5px; font-weight: 600; color: var(--ink-2); margin-top: 2px; }
    .room-link {
      color: var(--brick);
      font-weight: 800;
      text-decoration: none;
    }
    .room-link:hover { text-decoration: underline; }
    .lesson-tag {
      display: inline-block;
      margin-top: 4px;
      font-size: 11.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 8px;
      background: var(--ochre-s);
      border: 1px solid var(--ink);
    }
    .day-foot {
      padding: 9px 16px;
      border-top: 1px solid var(--line);
      background: var(--cream);
      font-size: 12px;
      font-weight: 700;
      color: var(--ink-2);
    }

    @media (max-width: 860px) {
      .upload-grid, .schedule-grid { grid-template-columns: 1fr; }
      .count-tag, .pill-link { display: none; }
    }
    @media (max-width: 560px) {
      .bar { flex-wrap: wrap; height: auto; gap: 8px; padding: 12px; }
      .bar-right { display: none; }
      .tab-btn { padding: 8px; font-size: 13px; }
      main { padding: 20px 12px; }
      .card { padding: 14px; min-width: 0; }
      .week-row { gap: 5px; }
      .week-row input { min-width: 0; flex: 1 1 140px; }
      .field-label { flex-wrap: wrap; gap: 4px; }
      .group-picker { min-width: 0; }
      .upload-grid, .schedule-grid { grid-template-columns: minmax(0, 1fr); }
    }
  </style>
</head>
<body>
  <header class="bar">
    <a class="brand" href="/admin"><span class="logo">${TSARITSYNO_LOGO_SVG}</span><span class="brand-name">Колледж<br>Царицыно</span></a>
    <nav class="bar-nav" aria-label="Разделы">
      <button class="tab-btn active" type="button" data-tab="upload">Загрузка</button>
      <button class="tab-btn" type="button" data-tab="schedule">Просмотр</button>
    </nav>
    <div class="bar-right">
      <a class="pill-link" href="/map" target="_blank">Карта</a>
      <a class="pill-link" href="/map/qr" target="_blank">QR</a>
      <span class="count-tag" id="groupCount">…</span>
    </div>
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
                <button class="chip icon-btn" type="button" id="uploadPrevWeek">←</button>
                <input id="uploadWeek" type="date" required>
                <button class="chip icon-btn" type="button" id="uploadNextWeek">→</button>
                <button class="chip" type="button" id="uploadThisWeek">Эта</button>
                <button class="chip" type="button" id="uploadFollowingWeek">Следующая</button>
              </div>
            </div>

            <div class="field">
              <div class="field-label">
                <span>Файл расписания</span>
                <span class="field-hint">.xlsx или .json до 20 МБ</span>
              </div>
              <div class="dropzone" id="dropzone">
                <input id="fileInput" type="file" accept=".xlsx,.json" required>
                <div class="dropzone-title">Перетащи .xlsx или .json сюда или нажми</div>
                <div class="dropzone-sub">Выгрузка расписания колледжа</div>
              </div>
              <div class="file-selected" id="fileSelected">
                <div style="min-width:0">
                  <div class="file-name" id="fileName"></div>
                  <div class="file-size" id="fileSize"></div>
                </div>
                <button class="file-clear" type="button" id="fileClear">×</button>
              </div>
            </div>

            <div class="field">
              <label class="option">
                <input id="parallelOpt" type="checkbox" checked>
                <span class="option-title">Показывать параллельные пары как варианты</span>
              </label>
              <label class="option">
                <input id="emptyDaysOpt" type="checkbox">
                <span class="option-title">Пустой день в файле = пар нет</span>
              </label>
            </div>

            <button class="btn-primary" id="sendBtn" type="submit">Загрузить и опубликовать</button>
          </form>
        </div>

        <aside class="card" id="statusCard">
          <h2 class="status-title">Статус</h2>
          <div id="statusBody" class="status-empty">Ожидает файл</div>
        </aside>
      </div>
    </section>

    <section class="panel" id="tab-schedule">
      <h1>Расписание групп</h1>
      <div class="toolbar">
        <div class="group-picker">
          <input id="groupSearch" type="text" placeholder="Группа…" autocomplete="off">
          <div class="group-dropdown" id="groupDropdown"></div>
        </div>
        <div class="week-row">
          <button class="chip icon-btn" type="button" id="viewPrevWeek">←</button>
          <input id="viewWeek" type="date">
          <button class="chip icon-btn" type="button" id="viewNextWeek">→</button>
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
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
        if (btn.dataset.tab === 'schedule' && selectedGroup) loadSchedule();
      });
    });

    function setUploadWeek(iso) {
      const mon = snapMonday(iso);
      $('uploadWeek').value = mon;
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

    function renderError(message) {
      const body = $('statusBody');
      body.className = '';
      body.replaceChildren(el('div', 'banner err', message));
    }

    function renderStatus(job) {
      const body = $('statusBody');
      if (!job || job.status === 'idle') {
        body.className = 'status-empty';
        body.textContent = 'Ожидает файл';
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
      if (!selectedGroup) { grid.replaceChildren(el('div', 'status-empty', 'Сначала загрузи расписание')); return; }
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
