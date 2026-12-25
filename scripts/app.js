/* 鎏金星穹 · 主程序：状态、路由、星图、十夜、手帐与自由星域 */
(function () {
  'use strict';

  const D = window.NContent, G = window.NGames, A = window.NArt, N = window.NExp, audio = window.NocturneAudio, X = window.NCodex || null;
  const site = D.site, chapters = D.chapters, radioData = D.radio;
  const RITE_DATA = window.NRites || {};
  chapters.forEach(function (c) { c.rite = RITE_DATA[c.id]; });
  const chapterById = {}; chapters.forEach(function (c) { chapterById[c.id] = c; });
  const STORAGE_KEY = 'gilded-nocturne-v1';
  const NIGHT_ICONS = ['sun', 'hourglass', 'mirror', 'amber', 'gate', 'wave', 'alembic', 'twinstars', 'petal', 'crown'];
  const EXP_KEYS = { 1: 'first-light', 2: 'time-loom', 3: 'mirror-echo', 4: 'memory-amber', 5: 'seven-doors', 6: 'silent-sea', 7: 'dream-forge', 8: 'twin-stars', 9: 'impermanence', 10: 'finale' };
  const PRACTICE_TITLES = { 1: '初光画布', 2: '时光织机', 3: '镜中回声', 4: '记忆琥珀与星屑配对', 5: '七扇门与选择花园', 6: '静海听息', 7: '梦境炼金炉', 8: '双星共振与星笺信箱', 9: '落星花园', 10: '加冕之夜' };
  const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const app = document.getElementById('app');
  const topbar = document.getElementById('topbar');
  const soundBtn = document.getElementById('soundBtn'), soundUse = document.getElementById('soundIconUse'), starCountEl = document.getElementById('starCount'), topRouteEl = document.getElementById('topRoute'), menuBtn = document.getElementById('menuBtn'), editLink = document.getElementById('editLink');
  const drawerRoot = document.getElementById('drawerRoot'), modalRoot = document.getElementById('modalRoot'), toastRoot = document.getElementById('toastRoot'), cursorGlow = document.getElementById('cursorGlow'), lampRiverRoot = document.getElementById('lampRiverRoot'), keepPill = document.getElementById('keepPill'), keepPillText = document.getElementById('keepPillText');
  const starfield = new A.Starfield(document.getElementById('cosmos'));
  const fx = new A.FxLayer(document.getElementById('fxCanvas'));
  const reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  /* ============================================================
     基础工具
     ============================================================ */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayISO() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISODate(s) { const p = String(s || '').split('-').map(Number); if (p.length < 3 || !p[0] || !p[1] || !p[2]) return null; const d = new Date(p[0], p[1] - 1, p[2]); return isNaN(d.getTime()) ? null : d; }
  function fmtDateCN(s) { const p = String(s || '').split('-'); if (p.length < 3) return ''; return Number(p[1]) + ' 月 ' + Number(p[2]) + ' 日'; }
  function fmtDateFull(s) { const p = String(s || '').split('-'); if (p.length < 3) return ''; return p[0] + ' 年 ' + Number(p[1]) + ' 月 ' + Number(p[2]) + ' 日'; }
  function fmtDateCompact(s) { const p = String(s || '').split('-'); if (p.length < 3) return ''; return p[0] + '.' + pad2(Number(p[1])) + '.' + pad2(Number(p[2])); }
  function zodiacOf(s) {
    const p = String(s || '').split('-'); if (p.length < 3) return ''; const m = Number(p[1]), d = Number(p[2]);
    // 每月一段：前一个星座延续到切分日之前，切分日当天起换下一个星座。
    const rows = [['摩羯座', '水瓶座', 20], ['水瓶座', '双鱼座', 19], ['双鱼座', '白羊座', 21], ['白羊座', '金牛座', 20], ['金牛座', '双子座', 21], ['双子座', '巨蟹座', 22], ['巨蟹座', '狮子座', 23], ['狮子座', '处女座', 23], ['处女座', '天秤座', 23], ['天秤座', '天蝎座', 24], ['天蝎座', '射手座', 23], ['射手座', '摩羯座', 22]];
    const row = rows[m - 1]; if (!row || !d) return '';
    return d < row[2] ? row[0] : row[1];
  }
  function birthdayInfo(s) {
    const p = String(s || '').split('-').map(Number); if (p.length < 3 || !p[1] || !p[2]) return { label: '', days: null };
    const now = new Date(); now.setHours(0, 0, 0, 0); let next = new Date(now.getFullYear(), p[1] - 1, p[2]);
    let days = Math.round((next - now) / 86400000); if (days < 0) { next = new Date(now.getFullYear() + 1, p[1] - 1, p[2]); days = Math.round((next - now) / 86400000); }
    return { days: days, label: days === 0 ? '就是今天' : (days === 1 ? '就在明天' : '还有 ' + days + ' 天') };
  }
  function formatActive(sec) { sec = Math.max(0, Math.round(sec || 0)); if (sec < 60) return '刚刚起步'; const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h > 0 ? h + ' 小时 ' + m + ' 分钟' : m + ' 分钟'; }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec || 0)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
  function safeFileName(s) { return String(s || '旅人').replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 36) || '旅人'; }
  function fmtMinutes(min) { min = Math.max(0, Math.round(min || 0)); const h = Math.floor(min / 60), m = min % 60; return h + ' 小时 ' + (m < 10 ? '0' + m : m) + ' 分'; }
  function prefersReduced() { return !!(state.settings.reducedMotion || (reduceQuery && reduceQuery.matches)); }
  function scrollBehavior() { return prefersReduced() ? 'auto' : 'smooth'; }

  /* ============================================================
     状态
     ============================================================ */
  function defaultState() {
    const progress = {}; for (let i = 1; i <= 10; i++) progress[String(i)] = { visited: false, completed: false, completedAt: null, startedAt: null };
    return {
      version: 1,
      profile: { configured: false, name: '', birthDate: '', dedicatedBy: '', createdAt: null, updatedAt: null },
      settings: { sound: true, volume: 0.65, deepMode: true, reducedMotion: false },
      progress: progress,
      journals: {},
      relics: {
        '1': { lightPct: 0, updatedAt: null },
        '2': { memories: [] },
        '3': { answers: [], title: '', poem: [], completedAt: null },
        '4': { ambers: [], matchBest: null },
        '5': { doors: {}, completedAt: null },
        '6': { breathMinutes: 0, sessions: 0, lastKind: 'sea', lastSessionAt: null },
        '7': { dreams: {} },
        '8': { dance: null, letters: [] },
        '9': { releasedCount: 0, savedAt: null },
        '10': { crowned: false, crownedAt: null, wishes: [], songPlayed: false, certificateAt: null, futureLetters: [] }
      },
      free: { notes: [], weaveCount: 0, radioRead: [], radioLast: 'r01', oracleDraws: 0, keptQuotes: [] },
      activeTimeSec: 0, visits: 0, lastVisit: null
    };
  }
  function mergeDeep(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra : clone(base);
    if (base && typeof base === 'object') {
      const out = clone(base);
      if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
        Object.keys(extra).forEach(function (k) {
          if (k === '__proto__' || k === 'prototype' || k === 'constructor') return;
          if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = mergeDeep(base[k], extra[k]); else out[k] = extra[k];
        });
      }
      return out;
    }
    if (extra === undefined) return base;
    if (base === null) return extra;
    return typeof extra === typeof base ? extra : base;
  }
  let storageOK = true;
  function safeGet(key) { try { return window.localStorage.getItem(key); } catch (e) { storageOK = false; return null; } }
  function safeSet(key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { storageOK = false; return false; } }
  function loadState() {
    let raw = safeGet(STORAGE_KEY); if (!raw) return defaultState();
    try { const saved = JSON.parse(raw); return mergeDeep(defaultState(), saved); } catch (e) { return defaultState(); }
  }
  let state = loadState();
  let storageWarned = false;
  function saveState() {
    const ok = safeSet(STORAGE_KEY, JSON.stringify(state));
    if (!ok && !storageWarned) { storageWarned = true; setTimeout(function () { toast('浏览器没有开放本地存储。旅程仍可进行，但刷新后进度可能不会保存。'); }, 600); }
    return ok;
  }
  state.visits = (state.visits || 0) + 1; state.lastVisit = new Date().toISOString();

  /* ============================================================
     全局状态：路由、清理、弹层、声景
     ============================================================ */
  let currentRoute = { page: 'home' };
  let pageCleanups = [];
  let activeOrrery = null;
  let activeModal = null;
  let focusMode = false;
  let lampRiverOpen = false;
  let activeKeep = null;
  let keepHideTimer = null;
  let keepPressing = false;
  let drawerOpen = false, lastFocusBeforeDrawer = null;
  let pendingScroll = null;
  let revealObserver = null;
  function onPageCleanup(fn) { pageCleanups.push(fn); }
  function cleanupPage() {
    while (pageCleanups.length) { const fn = pageCleanups.pop(); try { fn(); } catch (e) {} }
    if (revealObserver) { try { revealObserver.disconnect(); } catch (e) {} revealObserver = null; }
    activeOrrery = null;
    try { N.cleanupAll(); } catch (e) {}
  }

  function toast(msg) {
    if (!toastRoot) return;
    while (toastRoot.children.length >= 3) toastRoot.removeChild(toastRoot.firstChild);
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; toastRoot.appendChild(t);
    setTimeout(function () { t.classList.add('is-out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 420); }, 3600);
  }
  function burstAt(target, opts) {
    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    if (target && target.getBoundingClientRect) { const r = target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + Math.min(r.height / 2, 260); }
    else if (typeof target === 'number') { x = target; y = opts && opts.y || y; }
    fx.burst(x, y, opts || {});
  }
  function celebrate(ms) { fx.fireworks(ms || 3600); }
  function doneCount() { let n = 0; for (let i = 1; i <= 10; i++) if (state.progress[String(i)] && state.progress[String(i)].completed) n++; return n; }
  function oilCount() { let n = 0; for (let i = 1; i <= 10; i++) { const r = state.relics[String(i)]; if (r && r.rite && r.rite.done) n++; } return n; }
  function totalJournalChars() { let n = 0; Object.keys(state.journals).forEach(function (k) { const v = state.journals[k]; if (typeof v === 'string') n += v.trim().length; }); return n; }
  // 跨夜回声：把用户在每一间星室里真正做过的事，压缩成可以在首页、灯河、礼成卡片与手帐里复用的回声。
  function echoLinesFor(c) {
    const r = state.relics[String(c.id)] || {};
    const lines = [];
    const done = !!(state.progress[String(c.id)] && state.progress[String(c.id)].completed);
    if (r.rite && r.rite.done) lines.push('已为' + c.tower + '添灯油 1 滴');
    if (c.id === 1) { const pct = Math.round(r.lightPct || 0); lines.push(pct > 0 ? '初光已亮 ' + pct + '%' : (done ? '初光仍暗 · 你曾在暗处站过' : '初光尚暗 · 等你伸手')); }
    if (c.id === 2) { const ms = r.memories || []; if (ms.length) { const m = ms[ms.length - 1]; lines.push('星河已系 ' + ms.length + ' 枚记忆' + (m && m.title ? ' · ' + m.title : '')); } else lines.push(done ? '你没有系下记忆，只来听了听河水' : '时间之河上，还只有你与此刻两盏灯'); }
    if (c.id === 3) { if (r.title) lines.push('镜中尊名 · ' + r.title); else lines.push(done ? '你没有留下尊名，只带走了一面镜子' : '镜中尚未显出尊名'); }
    if (c.id === 4) { const as = r.ambers || []; if (as.length) lines.push('已封存 ' + as.length + ' 枚琥珀 · ' + (as[as.length - 1].title || '')); if (r.matchBest && r.matchBest.moves) lines.push('星屑配对最佳 · ' + r.matchBest.moves + ' 步'); if (!lines.length) lines.push(done ? '你只是来闻了闻旧木头的气味' : '琥珀还在等一段值得封存的旧时光'); }
    if (c.id === 5) { const ks = Object.keys(r.doors || {}); if (ks.length) { const tags = { '入': 0, '坐': 0, '行': 0 }; ks.forEach(function (k) { const t = r.doors[k].tag; if (tags[t] != null) tags[t]++; }); lines.push('已推开 ' + ks.length + ' / 7 扇门 · 入 ' + tags['入'] + ' / 坐 ' + tags['坐'] + ' / 行 ' + tags['行']); } else lines.push(done ? '七扇门都曾为你开过，你只是没有选择' : '七扇门仍在雾里'); }
    if (c.id === 6) { const mins = Math.round(r.breathMinutes || 0); lines.push(mins > 0 ? '累计静息 ' + mins + ' 分钟' + (r.sessions ? ' · ' + r.sessions + ' 段听息' : '') : (done ? '没有丈量分钟，只坐下来听了会儿海' : '尚未听海 · 只等一口气')); }
    if (c.id === 7) { const ds = Object.keys(r.dreams || {}); if (ds.length) { const d = r.dreams[ds[ds.length - 1]]; lines.push('《梦谱》' + ds.length + ' 篇 · 最新《' + (d && d.title ? d.title : '未命名之梦') + '》'); } else lines.push(done ? '炉火空着，梦来过又走了' : '梦境炼金炉尚且空着'); }
    if (c.id === 8) { if (r.dance && r.dance.completedAt) lines.push('十二次和鸣 · 双星共明'); else if (r.dance && r.dance.harmony) lines.push('双星已和鸣 ' + r.dance.harmony + ' / 12 次'); if ((r.letters || []).length) lines.push('星笺信箱 · ' + r.letters.length + ' 封未寄出的信'); if (!lines.length) lines.push(done ? '你走过了桥，没有留下信' : '对星桥下，两颗星还未曾同时亮起'); }
    if (c.id === 9) { const n = r.releasedCount || 0; lines.push(n > 0 ? '已让 ' + n + ' 朵花归于风' : (done ? '花还开着，你只是来看过它们' : '花仍开在灯下，尚未松手')); }
    if (c.id === 10) { if (r.crowned) lines.push('星冕已落定'); if ((r.wishes || []).length) lines.push('生日愿望 · ' + r.wishes.length + ' 盏'); if ((r.futureLetters || []).length) lines.push('给未来的信 · ' + r.futureLetters.length + ' 封'); if (r.songPlayed) lines.push('《星夜加冕曲》已奏响'); if (!lines.length) lines.push('无极殿的星冕仍在等你'); }
    if (c.id === 10 || c.id === 3) { const kept = (state.free.keptQuotes || []).length; if (kept) lines.push('拾光集 · ' + kept + ' 句'); }
    return lines.length ? lines : [c.finish.relicLine];
  }
  function headlineEcho(c) {
    const ls = echoLinesFor(c);
    return ls.find(function (l) { return !/^已为.*添灯油/.test(l) && !/^拾光集/.test(l); }) || ls[0] || '';
  }
  function keptQuotes() { return (state.free && state.free.keptQuotes) || []; }
  function heroWhisper() {
    const done = doneCount();
    if (done === 0) return '灯刚亮，城门已开。慢慢走。';
    if (done >= 10) return '十楼皆亮。灯已在你手里。';
    const first = chapters.find(function (c) { return !(state.progress[String(c.id)] && state.progress[String(c.id)].completed); });
    return first ? (done === 1 ? '第一楼' : '前' + CN_NUMS[done] + '座楼') + '的灯已亮。我在' + first.tower + '下等你。' : '灯还亮着。';
  }
  function relicText(id) {
    const r = state.relics[String(id)];
    if (!r) return '';
    switch (Number(id)) {
      case 1: return r.lightPct > 0 ? '已点亮 ' + r.lightPct + '% 的初光' : '初光仍是一张等待被触碰的黑暗';
      case 2: return r.memories.length ? '已织入 ' + r.memories.length + ' 枚记忆星点' : '时间之河上，还只有你与此刻两盏灯';
      case 3: return r.completedAt ? '镜中尊名：' + r.title : '还没有与镜灵对答';
      case 4: return '已封存 ' + r.ambers.length + ' 枚琥珀' + (r.matchBest ? ' · 配对最佳 ' + r.matchBest.moves + ' 步' : '');
      case 5: return '已推开 ' + Object.keys(r.doors || {}).length + ' / 7 扇门' + (r.completedAt ? ' · 七门已过' : '');
      case 6: return '累计静息 ' + Math.round(r.breathMinutes || 0) + ' 分钟 · ' + (r.sessions || 0) + ' 段';
      case 7: return '《梦谱》已收录 ' + Object.keys(r.dreams || {}).length + ' 篇';
      case 8: return (r.dance && r.dance.completedAt ? '十二次和鸣 · 双星共明' : '尚未完成双星共舞') + ' · 星笺信箱 ' + (r.letters || []).length + ' 封';
      case 9: return '已让 ' + (r.releasedCount || 0) + ' 朵花归于风';
      case 10: return (r.crowned ? '星冕已落定' : '星冕尚在等待') + ' · 愿望 ' + (r.wishes || []).length + ' 盏 · 未来信 ' + (r.futureLetters || []).length + ' 封';
      default: return '';
    }
  }
  function relicIcon(id) { return NIGHT_ICONS[id - 1]; }

  /* ---------- 弹层 ---------- */
  function closeActiveModal(result) {
    if (!activeModal) return;
    const m = activeModal; activeModal = null;
    try { m.close(result); } catch (e) {}
    modalRoot.innerHTML = ''; document.body.classList.remove('modal-open');
  }
  function confirmDialog(opts) {
    opts = opts || {};
    closeActiveModal(false);
    return new Promise(function (resolve) {
      modalRoot.innerHTML = [
        '<div class="modal-backdrop" data-modal-backdrop></div>',
        '<div class="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">',
        '  <div class="eyebrow">星穹确认</div>',
        '  <h2 id="confirmTitle"></h2>',
        '  <p class="confirm-text"></p>',
        '  <div class="confirm-actions"><button class="btn btn--ghost btn--sm" data-confirm-cancel type="button"></button><button class="btn btn--gold btn--sm" data-confirm-ok type="button"></button></div>',
        '</div>'
      ].join('');
      const titleEl = modalRoot.querySelector('#confirmTitle'), textEl = modalRoot.querySelector('.confirm-text');
      titleEl.textContent = opts.title || '确认'; textEl.textContent = opts.text || '';
      const cancelBtn = modalRoot.querySelector('[data-confirm-cancel]'), okBtn = modalRoot.querySelector('[data-confirm-ok]');
      cancelBtn.textContent = opts.cancel || '再想想'; okBtn.textContent = opts.ok || '确认';
      function finish(v) { if (!activeModal) return; closeActiveModal(v); resolve(v); }
      cancelBtn.addEventListener('click', function () { finish(false); });
      okBtn.addEventListener('click', function () { finish(true); });
      modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', function () { finish(false); });
      activeModal = { close: function (v) { resolve(!!v); } };
      document.body.classList.add('modal-open'); setTimeout(function () { okBtn.focus(); }, 30);
    });
  }
  function showCompletionModal(night, already) {
    closeLampRiver(true);
    closeActiveModal(false);
    if (toastRoot) toastRoot.innerHTML = '';
    const next = night.id < 10 ? chapterById[night.id + 1] : null;
    const c = night, done = doneCount();
    modalRoot.innerHTML = [
      '<div class="modal-backdrop completion-backdrop" data-modal-backdrop></div>',
      '<div class="completion-modal" role="dialog" aria-modal="true" aria-labelledby="compTitle" tabindex="-1">',
      '  <div class="completion-rays" aria-hidden="true"></div>',
      '  <div class="completion-stamp" aria-hidden="true"><span>拾夜城</span><b>礼成</b><span>NOCTURNE</span></div>',
      '  <button class="modal-close" type="button" aria-label="关闭礼成卡片" data-modal-close>×</button>',
      '  <div class="completion-emblem" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + '">' + A.icon(NIGHT_ICONS[c.id - 1], 'completion-icon') + '</div>',
      '  <div class="eyebrow">NIGHT ' + c.roman + ' · ' + (already ? '再次回望' : '星火礼成') + '</div>',
      '  <h2 id="compTitle">第' + CN_NUMS[c.id] + '枚星火 · ' + esc(c.finish.relic) + '</h2>',
      '  <p class="completion-text">' + esc(c.finish.text) + '</p>',
      '  <div class="completion-relic" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + '"><span>' + esc(c.finish.relic) + '</span><small>“' + esc(c.finish.relicLine) + '”</small></div>',
      '  <div class="completion-echo"><span class="eyebrow">ECHOES OF THIS NIGHT · 今夜回声</span><div class="completion-echo-list">' + echoLinesFor(c).slice(0, 4).map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div></div>',
      '  <div class="completion-letter">',
      '    <div class="completion-letter-head"><span class="eyebrow">NIGHT FERRY NOTE · 夜航笺</span><span class="letter-seal">闻灯</span></div>',
      (c.bridge || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''),
      '    <cite>' + (c.id === 10 ? '闻灯 · 于退潮之前' : '闻灯 · 第' + CN_NUMS[c.id] + '夜灯下') + '</cite>',
      '  </div>',
      '  <div class="completion-progress">星火已归位 <strong>' + done + ' / 10</strong></div>',
      '  <div class="completion-actions">',
      next ? '<button class="btn btn--gold" type="button" data-comp-go="#/night/' + next.id + '">继续 · 第' + CN_NUMS[next.id] + '夜 ' + esc(next.title) + ' →</button>' : '<button class="btn btn--gold" type="button" data-comp-go="#/codex">展读星穹志 · 卷终 →</button>',
      '    <button class="btn btn--ghost" type="button" data-comp-go="#/home">回到星图</button>',
      '  </div>',
      '</div>'
    ].join('');
    function close(result) { document.body.classList.remove('modal-open'); modalRoot.innerHTML = ''; if (result && typeof result === 'string') { setTimeout(function () { location.hash = result; }, 60); } }
    modalRoot.querySelectorAll('[data-comp-go]').forEach(function (b) { b.addEventListener('click', function () { close(b.getAttribute('data-comp-go')); }); });
    modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', function () { close(null); });
    modalRoot.querySelector('[data-modal-close]').addEventListener('click', function () { close(null); });
    activeModal = { close: close };
    document.body.classList.add('modal-open');
    if (state.settings.sound && audio.ctx) { try { audio.stamp(); } catch (e) {} }
    setTimeout(function () { const m = modalRoot.querySelector('.completion-modal'); if (m) { try { m.focus({ preventScroll: true }); } catch (e) { m.focus(); } } }, 50);
  }
  function onGlobalKeydown(e) {
    if (e.key === 'Escape') {
      if (activeModal) { closeActiveModal(false); return; }
      if (drawerOpen) { closeDrawer(); return; }
      if (lampRiverOpen) { closeLampRiver(); return; }
      if (focusMode) { setFocusMode(false, true); return; }
    }
    const typing = (function () { const t = e.target; const tag = (t && t.tagName || '').toLowerCase(); return tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable); })();
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (typing) return;
      setSound(!state.settings.sound);
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && currentRoute.page === 'night' && !activeModal && !drawerOpen && !lampRiverOpen && !typing) {
      e.preventDefault(); setFocusMode(!focusMode);
    }
  }

  /* ---------- 声景 ---------- */
  function updateSoundUI() {
    const on = !!state.settings.sound;
    if (soundUse) soundUse.setAttribute('href', on ? '#i-sound-on' : '#i-sound-off');
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); soundBtn.classList.toggle('is-on', on); soundBtn.classList.toggle('is-ready', !!audio.ready);
      soundBtn.title = on ? (audio.ready ? '声景已开启（M）' : '轻触任意处唤醒声景（M）') : '声景已静音（M）';
    }
  }
  function setSound(on, silent) {
    state.settings.sound = !!on; saveState();
    audio.enabled = !!on; audio.volume = state.settings.volume;
    if (on) {
      audio.unlock().then(function () { audio.setEnabled(true); audio.setVolume(state.settings.volume); updateSoundUI(); }).catch(function () {});
    } else { audio.setEnabled(false); }
    updateSoundUI();
    if (!silent) toast(on ? '声景已开启。让声音陪你待一会儿。' : '声景已静音。星穹仍然在这里。');
  }
  let firstGestureDone = false;
  function onFirstGesture() {
    if (firstGestureDone) return; firstGestureDone = true;
    if (state.settings.sound) {
      audio.enabled = true; audio.volume = state.settings.volume;
      audio.unlock().then(function () { audio.setVolume(state.settings.volume); updateSoundUI(); }).catch(function () {});
    }
  }
  function applySettings() {
    document.body.classList.toggle('no-deep', !state.settings.deepMode);
    document.body.classList.toggle('reduce-motion', !!state.settings.reducedMotion);
    starfield.setReduced(!!state.settings.reducedMotion);
    if (activeOrrery) activeOrrery.setReduced(!!state.settings.reducedMotion);
    audio.volume = state.settings.volume; audio.setVolume(state.settings.volume);
    if (audio.ctx) { audio.enabled = !!state.settings.sound; audio.setEnabled(!!state.settings.sound); if (state.settings.sound) audio.unlock().catch(function () {}); }
    updateSoundUI();
  }

  /* ---------- 导航与路由 ---------- */
  function parseHash() {
    let raw = String(location.hash || '').replace(/^#\/?/, ''); raw = raw.replace(/\/+$/, '');
    if (!raw) return state.profile.configured ? { page: 'home' } : { page: 'threshold', edit: false };
    const parts = raw.split('/');
    if (parts[0] === 'threshold') return { page: 'threshold', edit: parts[1] === 'edit' };
    if (parts[0] === 'home') return { page: 'home' };
    if (parts[0] === 'journal') return { page: 'journal' };
    if (parts[0] === 'codex') return { page: 'codex' };
    if (parts[0] === 'night' && parts[1]) return { page: 'night', id: Number(parts[1]) };
    if (parts[0] === 'free') return { page: 'free', kind: parts[1] || 'oracle' };
    return { page: 'notfound' };
  }
  function go(hash) { if (location.hash === hash) handleRoute(true); else location.hash = hash; }
  function routeLabel() {
    const r = currentRoute;
    if (r.page === 'threshold') return r.edit ? '改写星图' : '入场星券';
    if (r.page === 'home') return '序章 · 封面';
    if (r.page === 'night') { const c = chapterById[r.id]; return c ? '第' + CN_NUMS[c.id] + '夜 · ' + c.title : '星图'; }
    if (r.page === 'journal') return '星穹手帐';
    if (r.page === 'codex') return '星穹志 · 拾夜城';
    if (r.page === 'free') return '自由星域 · ' + ({ oracle: '星屑诗坊', breath: '静海长息', radio: '夜航电台', canvas: '星穹画布' }[r.kind] || '');
    return '迷途的星';
  }
  function updateChrome() {
    const done = doneCount();
    const oil = oilCount();
    if (starCountEl) { const s = starCountEl.querySelector('span'); if (s) s.textContent = done + ' / 10'; starCountEl.title = '灯河航程 · 已点亮 ' + done + ' / 10 · 灯油 ' + oil + ' 滴'; starCountEl.setAttribute('aria-label', '打开灯河航程，已点亮 ' + done + ' / 10，灯油 ' + oil + ' 滴'); }
    if (topRouteEl) topRouteEl.textContent = routeLabel();
    document.title = state.profile.configured ? site.title + ' · 给' + state.profile.name + '的十日生辰纪' : site.title + ' · 十日生辰纪';
  }
  function scrollTopInstant() { try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); } }
  function scrollToSection(id, instant) {
    if (id === 'hero' || !id) { if (instant || prefersReduced()) scrollTopInstant(); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const el = document.getElementById(id); if (!el) return;
    try { el.scrollIntoView({ behavior: instant || prefersReduced() ? 'instant' : 'smooth', block: 'start' }); }
    catch (e) { el.scrollIntoView(true); }
  }
  function setFocusMode(on, silent) {
    if (on && currentRoute.page !== 'night') return;
    focusMode = !!on;
    document.body.classList.toggle('focus-mode', focusMode);
    const btn = document.getElementById('focusToggle'); if (btn) { btn.setAttribute('aria-pressed', focusMode ? 'true' : 'false'); btn.classList.toggle('is-active', focusMode); }
    if (!silent && focusMode) toast('沉浸阅读已开启。按 F 或 Esc 收起书页。');
  }

  /* ---------- 灯河航程：贯穿全站的十楼导航与个人回声 ---------- */
  function firstOpenNight() {
    for (let i = 1; i <= 10; i++) { const p = state.progress[String(i)]; if (p && p.completed) continue; return i; }
    return null;
  }
  function lampRiverInlineHTML() {
    const nextId = firstOpenNight();
    return [
      '<div class="river-track" aria-hidden="true"></div>',
      chapters.map(function (c) {
        const done = !!(state.progress[String(c.id)] && state.progress[String(c.id)].completed);
        return '<a class="river-node' + (done ? ' is-lit' : '') + (c.id === nextId ? ' is-next' : '') + '" href="#/night/' + c.id + '" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';" aria-label="第' + CN_NUMS[c.id] + '夜 · ' + esc(c.tower) + ' · ' + (done ? '已点亮' : (c.id === nextId ? '下一座' : '尚未点亮')) + '"><span class="river-dot"><i>' + c.roman + '</i></span><span class="river-name">' + esc(c.tower) + '</span><span class="river-theme">' + esc(c.theme) + '</span></a>';
      }).join('')
    ].join('');
  }
  function lampRiverPopHTML() {
    const nextId = firstOpenNight(), done = doneCount(), kept = keptQuotes().length, oil = oilCount();
    const items = chapters.map(function (c) {
      const lit = !!(state.progress[String(c.id)] && state.progress[String(c.id)].completed);
      const isNext = c.id === nextId;
      const echoes = echoLinesFor(c);
      return [
        '<button type="button" class="lamp-river-item' + (lit ? ' is-lit' : '') + (isNext ? ' is-next' : '') + '" data-river-night="' + c.id + '" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';">',
        '  <span class="river-item-no">' + c.roman + '</span>',
        '  <span class="river-item-main"><strong>' + esc(c.tower) + '<em>第' + CN_NUMS[c.id] + '夜 · ' + esc(c.theme) + '</em></strong><small>' + esc(lit ? echoes.slice(0, 2).join(' · ') : '约 ' + c.minutes + ' 分钟 · ' + c.question) + '</small></span>',
        '  <span class="river-item-state">' + (lit ? '已亮 ✦' : (isNext ? '下一座 →' : '未亮')) + '</span>',
        '</button>'
      ].join('');
    }).join('');
    return [
      '<div class="lamp-river-scrim" data-river-close></div>',
      '<section class="lamp-river-panel" role="dialog" aria-modal="false" aria-label="灯河航程" tabindex="-1">',
      '  <div class="lamp-river-head"><div><span class="eyebrow">THE LAMP RIVER · 灯河航程</span><h2>你的十座灯楼</h2><p>' + (done === 0 ? '灯河还没有亮起。挑一座楼推门进去，回来时这里会留下你的回声。' : '灯河会记住你走过的每一楼。点亮的那一盏，可以随时回去；未亮的，也随时可以推门。') + '</p></div><button class="icon-btn" type="button" data-river-close aria-label="收起灯河">' + A.icon('close', 'icon') + '</button></div>',
      '  <div class="lamp-river-list">' + items + '</div>',
      '  <div class="lamp-river-foot"><span>已点亮 ' + done + ' / 10 · 灯油 ' + oil + ' 滴 · 拾光 ' + kept + ' 句 · 星笺 ' + totalJournalChars() + ' 字</span><span class="lamp-river-links"><a href="#/codex" data-river-link>星穹志</a><a href="#/journal" data-river-link>手帐</a></span></div>',
      '</section>'
    ].join('');
  }
  function closeLampRiver(silent) {
    if (!lampRiverOpen) return;
    lampRiverOpen = false;
    if (lampRiverRoot) { lampRiverRoot.innerHTML = ''; lampRiverRoot.classList.remove('is-open'); }
    if (starCountEl) starCountEl.setAttribute('aria-expanded', 'false');
    if (!silent && starCountEl && document.activeElement !== starCountEl) { try { starCountEl.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openLampRiver() {
    if (!lampRiverRoot) return;
    hideKeepPill();
    if (drawerOpen) closeDrawer();
    if (focusMode) setFocusMode(false, true);
    lampRiverRoot.innerHTML = lampRiverPopHTML();
    lampRiverRoot.classList.add('is-open');
    lampRiverOpen = true;
    if (starCountEl) starCountEl.setAttribute('aria-expanded', 'true');
    const closeBtn = lampRiverRoot.querySelector('[data-river-close].icon-btn'); if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
    lampRiverRoot.querySelectorAll('[data-river-close]').forEach(function (b) { b.addEventListener('click', function () { closeLampRiver(); }); });
    lampRiverRoot.querySelectorAll('[data-river-night]').forEach(function (b) { b.addEventListener('click', function () { const id = b.getAttribute('data-river-night'); closeLampRiver(true); if (state.settings.sound) audio.pageTurn(); go('#/night/' + id); }); });
    lampRiverRoot.querySelectorAll('[data-river-link]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); const h = a.getAttribute('href'); closeLampRiver(true); go(h); }); });
    if (state.settings.sound) audio.chime(2);
  }
  function toggleLampRiver() { if (lampRiverOpen) closeLampRiver(); else openLampRiver(); }

  /* ---------- 拾光集：划选书页里的一句话，带到手帐与终章 ---------- */
  function hideKeepPill() {
    if (keepHideTimer) { clearTimeout(keepHideTimer); keepHideTimer = null; }
    if (keepPill) { keepPill.hidden = true; keepPill.classList.remove('is-saved', 'is-below'); }
    activeKeep = null;
  }
  function showKeepPill(rect, data) {
    if (!keepPill) return;
    activeKeep = data;
    if (keepHideTimer) { clearTimeout(keepHideTimer); keepHideTimer = null; }
    keepPill.hidden = false;
    keepPill.classList.remove('is-saved', 'is-below');
    if (keepPillText) keepPillText.textContent = '拾起这一句';
    const below = rect.top < 110;
    if (below) keepPill.classList.add('is-below');
    const x = Math.max(104, Math.min(window.innerWidth - 104, rect.left + rect.width / 2));
    keepPill.style.left = x + 'px';
    keepPill.style.top = (below ? Math.min(window.innerHeight - 60, rect.bottom + 14) : Math.max(84, rect.top - 12)) + 'px';
  }
  function setupReveals() {
    const els = Array.prototype.slice.call(app.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-visible'); }); return; }
    revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); } });
    }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });
    els.forEach(function (el) { revealObserver.observe(el); });
    onPageCleanup(function () { if (revealObserver) revealObserver.disconnect(); });
  }
  function makeExpCtx(chapter, extra) {
    return Object.assign({
      state: state, chapter: chapter, name: state.profile.name, chapters: chapters,
      save: saveState, toast: toast, confirm: confirmDialog, audio: audio,
      burstAt: burstAt, celebrate: celebrate, setSound: function (on) { setSound(on, true); }
    }, extra || {});
  }

  /* ============================================================
     入场星券 / 改写星图
     ============================================================ */
  function renderThreshold(editMode) {
    document.body.classList.add('is-threshold');
    const p = state.profile, configured = !!p.configured;
    const nameVal = configured ? p.name : '', dateVal = configured && p.birthDate ? p.birthDate : todayISO(), dedVal = configured ? (p.dedicatedBy || '') : '';
    const info = birthdayInfo(dateVal);
    audio.setMode('home');
    app.innerHTML = [
      '<div class="page threshold-page">',
      '  <div class="threshold-bg" aria-hidden="true"></div>',
      '  <div class="threshold-orrery" aria-hidden="true"><div class="orrery-wrap"><canvas id="thresholdOrrery"></canvas></div></div>',
      '  <div class="threshold-layout">',
      '    <section class="threshold-intro reveal">',
      '      <a class="threshold-brand" href="#/home" aria-label="鎏金星穹">' + A.icon('sun', 'threshold-brand-mark') + '<span>鎏金星穹</span></a>',
      (editMode && configured ? '      <a class="threshold-back" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '返回星图</a>' : ''),
      '      <div class="eyebrow">ADMISSION · ' + (editMode ? '改写星图' : '入场星券') + '</div>',
      '      <h1>今夜，<br>宇宙为谁<span class="gold-text">加冕</span>？</h1>',
      '      <p class="threshold-lead">拾夜城的潮水已退到石阶以下。在城志上写下你的名字之前，请先把这一页当作一枚入场星券：名字会被写进每一夜的灯下批注、祝歌与最后的星冕；生日会被织成一条只属于你的星轨。</p>',
      '      <div class="threshold-preview">',
      '        <span class="preview-label">今夜的主角</span>',
      '        <strong id="previewName">' + esc(nameVal || '旅人') + '</strong>',
      '        <span class="preview-date" id="previewDate">' + esc(fmtDateCN(dateVal) + ' · ' + zodiacOf(dateVal) + ' · ' + info.label) + '</span>',
      '      </div>',
      '      <p class="threshold-privacy">' + A.icon('lock', 'inline-icon') + ' 一切只留在这台设备的浏览器里。没有账号，没有上传，也没有旁人的目光。</p>',
      '    </section>',
      '    <section class="threshold-card reveal">',
      '      <div class="threshold-card-top"><span class="eyebrow">PERSONALIZE</span><span class="threshold-ticket">NO. 001</span></div>',
      '      <h2>把名字，写到拾夜城的城志上</h2>',
      '      <form id="profileForm" novalidate>',
      '        <div class="field"><label for="profileName">寿星之名 <span>必填 · 最多 24 个字</span></label><input id="profileName" name="name" type="text" maxlength="24" placeholder="写下你愿意被呼唤的名字" autocomplete="off" value="' + esc(nameVal) + '" required><span class="field-error" id="profileNameErr"></span></div>',
      '        <div class="field"><label for="profileBirth">生日 <span>月与日会被写进星图</span></label><input id="profileBirth" name="birth" type="date" min="1900-01-01" max="2100-12-31" value="' + esc(dateVal) + '" required><span class="field-hint">若你愿意，生日不必是真实的日期——它只需是你愿意被庆祝的那一天。</span><span class="field-error" id="profileBirthErr"></span></div>',
      '        <div class="field"><label for="profileDed">赠礼人署名 <span>可选</span></label><input id="profileDed" name="dedicatedBy" type="text" maxlength="30" placeholder="' + esc(site.defaultDedication) + '" autocomplete="off" value="' + esc(dedVal) + '"></div>',
      '        <button class="btn btn--gold btn--lg threshold-submit" type="submit"><span>' + (editMode ? '点亮 · 改写我的星图' : '点亮 · 推门而入') + '</span>' + A.icon('arrow', 'btn-arrow') + '</button>',
      '      </form>',
      '      <div class="threshold-foot"><span>入场之后，可随时在右上角「改写星图」里修改。</span>' + (!configured ? '<button type="button" class="threshold-skip" id="thresholdSkip">先以「旅人」之名推门 →</button>' : '') + '</div>',
      '    </section>',
      '  </div>',
      '  <div class="threshold-footnote">MMXXVI · NOCTURNE CORONATION · 拾夜城 · 一份完全离线运行的生日礼物</div>',
      '</div>'
    ].join('');
    const canvas = document.getElementById('thresholdOrrery');
    if (canvas) {
      const orr = new A.Orrery(canvas, chapters.map(function (c) { return c.theme; }), {});
      activeOrrery = orr; orr.setReduced(!!state.settings.reducedMotion);
      onPageCleanup(function () { orr.destroy(); });
    }
    const form = document.getElementById('profileForm'), nameInput = document.getElementById('profileName'), birthInput = document.getElementById('profileBirth'), dedInput = document.getElementById('profileDed');
    const previewName = document.getElementById('previewName'), previewDate = document.getElementById('previewDate');
    const nameErr = document.getElementById('profileNameErr'), birthErr = document.getElementById('profileBirthErr');
    function refreshPreview() {
      const nm = nameInput.value.trim(); previewName.textContent = nm || '旅人';
      if (birthInput.value) { const inf = birthdayInfo(birthInput.value); previewDate.textContent = fmtDateCN(birthInput.value) + ' · ' + zodiacOf(birthInput.value) + ' · ' + inf.label; }
      else previewDate.textContent = '等待一个只属于你的日子';
      nameErr.textContent = ''; birthErr.textContent = '';
    }
    nameInput.addEventListener('input', refreshPreview); birthInput.addEventListener('input', refreshPreview);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const nm = nameInput.value.trim().replace(/\s+/g, ' '), bd = birthInput.value, ded = dedInput.value.trim();
      let bad = false;
      if (!nm) { nameErr.textContent = '请先告诉星辰，今夜的主角叫什么。'; bad = true; }
      if (!bd || !parseISODate(bd)) { birthErr.textContent = '请选择或填写一个有效的生日日期。'; bad = true; }
      if (bad) { (bad && !nm ? nameInput : birthInput).focus(); return; }
      state.profile = Object.assign({}, state.profile, { configured: true, name: nm, birthDate: bd, dedicatedBy: ded || site.defaultDedication, createdAt: state.profile.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
      saveState(); updateChrome();
      if (state.settings.sound) { audio.unlock().then(function () { audio.whoosh(); audio.sparkle(); }); }
      toast(editMode ? '星图已改写。新的名字，会被每一颗星重新念起。' : '欢迎，' + nm + '。这片星穹，从此为你亮起。');
      setTimeout(function () { go('#/home'); }, 240);
    });
    const skip = document.getElementById('thresholdSkip');
    if (skip) skip.addEventListener('click', function () {
      state.profile = Object.assign({}, state.profile, { configured: true, name: '旅人', birthDate: todayISO(), dedicatedBy: site.defaultDedication, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      saveState(); updateChrome(); toast('已以「旅人」之名进入。随时可在右上角改写星图。'); go('#/home');
    });
    refreshPreview();
    setupReveals();
  }

  /* ============================================================
     首页
     ============================================================ */
  function renderHome() {
    document.body.classList.remove('is-threshold'); audio.setMode('home');
    const p = state.profile, name = p.name, done = doneCount(), inf = birthdayInfo(p.birthDate);
    let next = null; for (let i = 1; i <= 10; i++) { if (!state.progress[String(i)].completed) { next = chapterById[i]; break; } }
    const allDone = !next; if (!next) next = chapterById[10];
    const started = Object.keys(state.progress).some(function (k) { return state.progress[k].visited; });
    const cta = allDone ? '回到加冕之夜' : (started ? '继续 · 第' + CN_NUMS[next.id] + '夜 · ' + next.title : '开启第一夜 · 太初之光');
    const ctaHref = allDone ? '#/night/10' : '#/night/' + next.id;
    const bdayLabel = fmtDateCN(p.birthDate) + ' · ' + (inf.label || '你的生日');
    function nightCard(c) {
      const pr = state.progress[String(c.id)] || {};
      const status = pr.completed ? '已礼成 ✦' : (pr.visited ? '正在游历' : '等待开启');
      const echo = pr.completed ? headlineEcho(c) : '';
      return [
        '<a class="night-card reveal' + (pr.completed ? ' is-done' : '') + '" href="#/night/' + c.id + '" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';--nbg:' + c.palette.bg + ';--ns:' + c.palette.soft + ';">',
        '  <span class="night-card-glow" aria-hidden="true"></span>',
        '  <span class="night-card-top"><span class="night-card-no">第' + CN_NUMS[c.id] + '夜 · ' + esc(c.tower) + '</span><span class="night-card-min">约 ' + c.minutes + ' 分钟</span></span>',
        '  <span class="night-card-emblem">' + A.icon(NIGHT_ICONS[c.id - 1], 'emblem-svg') + '</span>',
        '  <span class="night-card-body"><strong class="night-card-title">' + esc(c.title) + '</strong><span class="night-card-en">' + esc(c.en) + '</span><span class="night-card-q">' + esc(c.question) + '</span>' + (echo ? '<span class="night-card-echo">' + esc(echo) + '</span>' : '') + '</span>',
        A.constellationSvg(c.constellation, 'night-card-constellation'),
        '  <span class="night-card-foot"><span class="night-theme">' + esc(c.theme) + '</span><span class="night-status">' + status + '</span></span>',
        '</a>'
      ].join('');
    }
    const freeColors = ['#ffcc8d:#8d7bff', '#8fd8ff:#8766d9', '#ffb5d2:#ffb06a', '#a6e8c8:#7aa6ff'];
    function freeCard(f, i) {
      const cols = freeColors[i].split(':');
      return '<a class="free-card reveal" href="#/' + f.route + '" style="--fa:' + cols[0] + ';--fb:' + cols[1] + ';">' + '<span class="free-card-icon">' + A.icon(f.icon.replace(/^i-/, ''), 'emblem-svg') + '</span><span class="free-card-label">' + esc(f.label) + '</span><h3>' + esc(f.title) + '</h3><p>' + esc(f.desc) + '</p><span class="free-card-foot"><span>' + esc(f.meta) + '</span><span class="free-card-arrow">进入 →</span></span></a>';
    }
    const pro = site.prologue;
    const w = site.world;
    const totalLabel = fmtMinutes(site.totalMinutes);
    const kept = keptQuotes().length;
    const oil = oilCount();
    const whisper = heroWhisper();
    const echoCards = [];
    chapters.forEach(function (c) { if (state.progress[String(c.id)] && state.progress[String(c.id)].completed) echoCards.push({ c: c, lines: echoLinesFor(c) }); });
    const recentEchoes = echoCards.slice(-2).reverse();
    const hasEcho = !!echoCards.length || kept > 0 || totalJournalChars() > 0;
    app.innerHTML = [
      '<div class="page home-page">',
      '  <section class="home-hero" id="hero">',
      '    <div class="hero-bg" aria-hidden="true"></div>',
      '    <div class="hero-inner">',
      '      <div class="hero-copy reveal">',
      '        <div class="eyebrow hero-eyebrow">' + esc(bdayLabel) + ' · ' + esc(zodiacOf(p.birthDate)) + ' · <span>献给 ' + esc(name) + '</span></div>',
      '        <h1 class="hero-title"><span class="hero-line">今夜，</span><span class="hero-line">宇宙为你</span><span class="hero-line hero-title-accent">加冕</span></h1>',
      '        <p class="hero-lead">' + esc(site.hero.lead) + '</p>',
      '        <div class="hero-actions"><a class="btn btn--gold btn--lg" href="' + ctaHref + '"><span>' + esc(cta) + '</span>' + A.icon('arrow', 'btn-arrow') + '</a><button class="btn btn--ghost btn--lg" type="button" data-scroll="stars"><span>展开十日星图</span></button></div>',
      '        <div class="hero-meta"><span class="hero-chip"><span class="chip-dot"></span> 下一场生日：' + esc(fmtDateCN(p.birthDate)) + ' · ' + esc(inf.label || '') + '</span><span class="hero-chip">' + A.icon('hourglass', 'chip-icon') + '十座灯楼 · 约 ' + totalLabel + '</span><span class="hero-chip">' + A.icon('spark', 'chip-icon') + '已点亮 ' + done + ' / 10</span>' + (oil ? '<button class="hero-chip hero-chip--btn" type="button" data-scroll="stars">' + A.icon('sun', 'chip-icon') + '灯油 ' + oil + ' 滴</button>' : '') + (kept ? '<button class="hero-chip hero-chip--btn" type="button" data-scroll="stars">' + A.icon('quill', 'chip-icon') + '拾光 ' + kept + ' 句</button>' : '') + '</div>',
      '        <p class="hero-whisper"><span class="guide-seal guide-seal--mini" aria-hidden="true">灯</span><span class="hero-whisper-label">闻灯</span><span>「' + esc(whisper) + '」</span></p>',
      '      </div>',
      '      <div class="hero-orrery"><div class="orrery-wrap"><canvas id="heroOrrery" aria-label="一座缓慢旋转的金色星仪，轻触会有回声"></canvas></div><div class="orrery-caption">轻触星仪，听一颗星的回声</div></div>',
      '    </div>',
      '    <div class="hero-vertical" aria-hidden="true">十日生辰纪 · 鎏金星穹</div>',
      '    <button class="hero-scroll" type="button" data-scroll="prologue"><span>向下，收下第一封信</span><i></i></button>',
      '  </section>',
      '  <section class="section prologue-section" id="prologue">',
      '    <div class="container">',
      '      <div class="section-head reveal"><div><span class="eyebrow">PROLOGUE · 第一封信</span><h2>一封从潮线寄来的信</h2></div><p>在十座灯楼亮起之前，先收下这一封，只为你写的信。</p></div>',
      '      <div class="prologue-layout">',
      '        <aside class="prologue-aside reveal"><div class="prologue-seal" aria-hidden="true"><span class="seal-ring seal-ring-1"></span><span class="seal-ring seal-ring-2"></span><span class="seal-ring seal-ring-3"></span><span class="seal-star">✦</span><span class="seal-word">闻灯</span></div><p class="side-note">“' + esc(site.guide.quote) + '”</p><span class="side-caption">— ' + esc(site.guide.role) + ' · ' + esc(site.guide.name) + '</span></aside>',
      '        <div class="prologue-letter reveal">',
      '          <p class="letter-salutation">亲爱的 ' + esc(name) + '：</p>',
      pro.paragraphs.slice(1).map(function (t) { return '          <p>' + esc(t) + '</p>'; }).join(''),
      '          <div class="letter-sign"><span class="letter-signature">' + esc(pro.signature) + '</span><small>' + esc(pro.ps) + '</small></div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </section>',
      '  <section class="section world-section" id="world">',
      '    <div class="container">',
      '      <div class="world-layout">',
      '        <div class="world-copy reveal">',
      '          <span class="eyebrow">' + esc(w.kicker) + '</span>',
      '          <h2>' + w.title.split('，').map(esc).join('，<br>') + '</h2>',
      w.paragraphs.map(function (t, i) { return '          <p' + (i === 0 ? ' class="world-lead"' : '') + '>' + esc(t) + '</p>'; }).join(''),
      '          <div class="world-actions"><a class="btn btn--gold btn--sm" href="#/codex">' + A.icon('book', 'inline-icon') + esc(w.codexLabel) + A.icon('arrow', 'btn-arrow') + '</a><button class="btn btn--ghost btn--sm" type="button" data-scroll="stars">望一望十座灯楼</button></div>',
      '        </div>',
      '        <aside class="world-guide reveal">',
      '          <div class="world-guide-aura" aria-hidden="true"></div>',
      '          <span class="guide-seal guide-seal--lg" aria-hidden="true">灯</span>',
      '          <span class="eyebrow">KEEPER OF THE LAMPS</span>',
      '          <h3>闻灯</h3>',
      '          <span class="world-guide-role">拾夜城守灯人</span>',
      '          <blockquote>“' + esc(w.quote) + '”</blockquote>',
      '          <cite>' + esc(w.quoteBy) + '</cite>',
      '          <div class="world-guide-rule"><span>「不要替我点灯。」</span><small>—— 无咎，留在每一扇门后</small></div>',
      '        </aside>',
      '      </div>',
      '    </div>',
      '  </section>',
      '  <section class="section stars-section" id="stars">',
      '    <div class="container">',
      '      <div class="section-head reveal"><div><span class="eyebrow">THE TEN LAMPS · 十日星图</span><h2>十座灯楼，<span class="heading-break">十次更深的看见</span></h2></div><p>从「为何有物存在」到「此刻如何说『是』」。十座楼各自完整，却共同组成一条归来的夜航路。</p></div>',
      '      <div class="stars-toolbar reveal"><div class="stars-progress"><span>主旅程约 ' + totalLabel + '</span><span class="stars-progress-dot"></span><span>已点亮 ' + done + ' / 10 枚星火</span></div><a class="btn btn--ghost btn--sm" href="#/threshold/edit">' + A.icon('feather', 'inline-icon') + '改写名字与生日</a></div>',
      '      <div class="lamp-river-block reveal"><div class="lamp-river-label"><span class="eyebrow">YOUR LAMP RIVER · 你的灯河</span><span>点一盏灯，回到那一夜；未亮的灯，也随时可以推门</span></div><div class="lamp-river-inline" id="homeLampRiver" aria-label="灯河航程">' + lampRiverInlineHTML() + '</div></div>',
      '      <div class="night-grid">' + chapters.map(nightCard).join('') + '</div>',
      (hasEcho ? [
        '<div class="stars-echo reveal">',
        '  <div class="stars-echo-head"><div><span class="eyebrow">ECHOES · 夜航回声</span><h3>' + (echoCards.length ? '你已经在这座城里，留下了一些回声。' : '灯已亮起，回声还在路上。') + '</h3></div><span class="stars-echo-meta">' + (oil ? '灯油 ' + oil + ' 滴 · ' : '') + '拾光 ' + kept + ' 句 · 星笺 ' + totalJournalChars() + ' 字</span></div>',
        echoCards.length ? '<div class="stars-echo-list">' + recentEchoes.map(function (e) { return '<a class="stars-echo-item" href="#/night/' + e.c.id + '"><span class="stars-echo-night" style="--na:' + e.c.palette.a + ';">第' + CN_NUMS[e.c.id] + '夜 · ' + esc(e.c.tower) + '</span><p>' + esc(e.lines.slice(0, 2).join(' · ')) + '</p><span class="stars-echo-enter">回去看看 →</span></a>'; }).join('') + '</div>' : '<p class="stars-echo-empty">写下第一张星笺，或完成第一夜，这里就会长出属于你的回声。</p>',
        '  <a class="stars-echo-link" href="#/journal">在手帐里看全部 ' + A.icon('arrow', 'inline-icon') + '</a>',
        '</div>'
      ].join('') : ''),
      '      <div class="stars-legend reveal"><span><i class="legend-dot legend-dot--lit"></i>已礼成</span><span><i class="legend-dot"></i>等待开启</span><span>每夜均有：四卷阅读 · 一间星室 · 一场守灯 · 四张星笺 · 一封夜航笺</span></div>',
      '    </div>',
      '  </section>',
      '  <section class="section free-section" id="free">',
      '    <div class="container">',
      '      <div class="section-head reveal"><div><span class="eyebrow">THE ENDLESS CLOISTER · 无尽回廊</span><h2>在你不想赶路的时候</h2></div><p>十夜之后，星穹仍会为你亮着。四座自由星域没有终点，也没有必须完成的事。</p></div>',
      '      <div class="free-grid">' + site.freeFields.map(freeCard).join('') + '</div>',
      '    </div>',
      '  </section>',
      '  <section class="section howto-section" id="howto">',
      '    <div class="container">',
      '      <div class="section-head reveal"><div><span class="eyebrow">BEFORE YOU BEGIN · 旅者须知</span><h2>如何走进拾夜城</h2></div><p>这不是一份需要“刷完”的清单。你随时可以停下，也随时可以回来。</p></div>',
      '      <div class="howto-grid">' + site.howTo.map(function (h) { return '<div class="howto-card reveal"><span class="howto-no">' + h.no + '</span><h3>' + esc(h.title) + '</h3><p>' + esc(h.text) + '</p></div>'; }).join('') + '</div>',
      '      <div class="howto-cta reveal"><div><span class="eyebrow">YOUR JOURNAL</span><h3>所有写下的、收藏的、点亮的，都在你的手帐里。</h3></div><div class="howto-cta-actions"><a class="btn btn--gold btn--sm" href="#/journal">打开星穹手帐 ' + A.icon('arrow', 'btn-arrow') + '</a><button class="btn btn--ghost btn--sm js-open-drawer" type="button">声音与体验设置</button></div></div>',
      '    </div>',
      '  </section>',
      '  <footer class="site-footer"><div class="container footer-inner"><div class="footer-brand">' + A.icon('sun', 'footer-mark') + '<div><strong>鎏金星穹</strong><span>NOCTURNE CORONATION · 十日生辰纪</span></div></div><p>为 ' + esc(name) + ' 而作 · 一座只在你的浏览器里发光的拾夜城。<br>无账号 · 无上传 · 无追踪；所有文字、画面与声景皆在本机运行。</p><div class="footer-links"><a href="#/codex">星穹志</a><a href="#/journal">旅程手帐</a><a href="#/threshold/edit">改写星图</a><button type="button" class="js-open-drawer footer-link-btn">体验设置</button></div></div><div class="footer-bottom">MMXXVI · MADE OF LIGHT, CODE & TIME</div></footer>',
      '</div>'
    ].join('');
    const orrCanvas = document.getElementById('heroOrrery');
    if (orrCanvas) {
      const orr = new A.Orrery(orrCanvas, chapters.map(function (c) { return c.theme; }), {
        lit: chapters.map(function (c) { return !!(state.progress[String(c.id)] && state.progress[String(c.id)].completed); }),
        onPulse: function (ev) {
          if (state.settings.sound) audio.chime();
          if (ev && typeof ev.clientX === 'number') fx.burst(ev.clientX, ev.clientY, { count: 20, colors: ['#ffe5ad', '#ffb7a6', '#d8c7ff', '#a9e8ff'], speed: 4.2, ring: 80 });
        }
      });
      activeOrrery = orr; orr.setReduced(!!state.settings.reducedMotion);
      onPageCleanup(function () { orr.destroy(); });
    }
    setupReveals();
  }

  /* ============================================================
     夜晚页面
     ============================================================ */
  function readingHTML(c) {
    const readings = c.readings.map(function (r, i) {
      return [
        '<article class="reading-block reveal">',
        '  <div class="reading-label"><span>' + r.label + '</span><i></i></div>',
        '  <h3>' + esc(r.title) + '</h3>',
        '  <p class="reading-sub">' + esc(r.subtitle) + '</p>',
        '  <div class="reading-text">' + r.paragraphs.map(function (p, k) { return '<p' + (k === 0 ? ' class="dropcap"' : '') + '>' + esc(p) + '</p>'; }).join('') + '</div>',
        r.aside ? '<aside class="aside-note"><div class="aside-title">' + esc(r.aside.title) + '</div><p>' + esc(r.aside.text) + '</p><cite>' + esc(r.aside.cite) + '</cite></aside>' : '',
        '</article>',
        i < c.readings.length - 1 ? '<div class="ornament-divider reveal" aria-hidden="true"><span></span><i>✦</i><span></span></div>' : ''
      ].join('');
    }).join('');
    const deep = c.deepScroll ? '<aside class="deep-scroll deep-only reveal"><div class="deep-scroll-mark">秘</div><div><span class="eyebrow">深层密卷 · DEEPER STILL</span><h3>' + esc(c.deepScroll.title) + '</h3>' + c.deepScroll.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div></aside>' : '';
    const guide = c.guideNote ? [
      '<aside class="guide-note reveal">',
      '  <div class="guide-note-head"><span class="guide-seal" aria-hidden="true">灯</span><div><span class="eyebrow">KEEPER\'S MARGIN · 灯下批注</span><h3>' + esc(c.guideNote.title) + '</h3></div></div>',
      '  <div class="guide-note-body">' + c.guideNote.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>',
      '  <cite>— 闻灯，记于' + esc(c.tower) + '灯下</cite>',
      '</aside>'
    ].join('') : '';
    return readings + deep + guide;
  }
  /* ---------- 守灯添油：每夜一件很小的亲手仪式 ---------- */
  function riteHint(r) {
    if (r.mode === 'collect') return r.center === '冕' ? '轻触微光 · 把它们安进星冕' : '轻触光点 · 拢回灯心';
    if (r.mode === 'hold') return r.release ? '按住花苞 · 等它开满 · 再松开' : (r.center === '漏' ? '按住铜壶 · 让水落满' : '覆住琥珀 · 给它一点体温');
    if (r.mode === 'wipe') return '按住镜面 · 轻轻移指 · 也可按空格轻拭';
    if (r.mode === 'trace') return r.traceStyle === 'weave' ? '从第一粒梦星出发 · 依次牵起四粒星' : '从桥头第一粒星出发 · 依次走过四粒路星';
    if (r.mode === 'breathe') return '吸时潮来 · 呼时潮退 · 共三次';
    if (r.mode === 'send') return '轻触你的星 · 把光递向对面';
    return '';
  }
  function riteCollectHTML(r) {
    const total = Number(r.count) || 7;
    const motes = [];
    for (let i = 0; i < total; i++) {
      const ang = (-90 + (360 / total) * i) * Math.PI / 180;
      const x = 50 + Math.cos(ang) * 35;
      const y = 50 + Math.sin(ang) * 34;
      motes.push('<button type="button" class="rite-mote" data-rite-mote="' + i + '" aria-label="拢起第 ' + (i + 1) + ' 粒光" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;--mote-delay:' + (i * 0.37).toFixed(2) + 's;"><span>✦</span></button>');
    }
    return [
      '<div class="rite-collect" id="riteCollect" data-total="' + total + '">',
      '  <div class="rite-collect-aura" aria-hidden="true"></div>',
      '  <div class="rite-collect-ring" aria-hidden="true"></div>',
      '  <div class="rite-central" aria-hidden="true"><span class="rite-central-glyph">' + esc(r.center || '灯') + '</span><i class="rite-flame"></i></div>',
      '  <div class="rite-motes">' + motes.join('') + '</div>',
      '  <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
      '</div>'
    ].join('');
  }
  function riteInstrumentHTML(c, r) {
    if (r.mode === 'collect') return '<div class="rite-instrument is-collect">' + riteCollectHTML(r) + '</div>';
    if (r.mode === 'wipe') {
      return [
        '<div class="rite-instrument is-wipe">',
        '  <div class="rite-wipe">',
        '    <div class="rite-wipe-pad" id="riteWipePad" role="application" tabindex="0" aria-label="一面蒙着雾的镜子。按住并移动指尖拂开雾，也可以按空格轻拭。">',
        '      <canvas class="rite-wipe-base" id="riteWipeBase" aria-hidden="true"></canvas>',
        '      <canvas class="rite-wipe-mist" id="riteWipeMist" aria-hidden="true"></canvas>',
        '    </div>',
        '    <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }
    if (r.mode === 'hold') {
      return [
        '<div class="rite-instrument is-hold">',
        '  <div class="rite-hold" id="riteHold" role="button" tabindex="0" aria-label="' + esc(r.idle) + ' 按住，或按住空格键。">',
        '    <div class="rite-hold-halo" aria-hidden="true"></div>',
        '    <div class="rite-hold-ring" aria-hidden="true"></div>',
        '    <div class="rite-hold-core" aria-hidden="true"><i class="rite-hold-fill"></i><span class="rite-hold-sheen"></span><span class="rite-hold-glyph">' + esc(r.center || '灯') + '</span></div>',
        '  </div>',
        '  <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
        '</div>'
      ].join('');
    }
    if (r.mode === 'trace') {
      const pts = r.traceStyle === 'weave' ? [[10, 68], [34, 34], [62, 62], [90, 30]] : [[9, 64], [36, 45], [64, 45], [91, 64]];
      const ptsAttr = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
      const nodes = pts.map(function (p, i) {
        return '<button type="button" class="rite-trace-node' + (i === 0 ? ' is-current' : '') + '" data-rite-node="' + i + '" style="left:' + p[0] + '%;top:' + p[1] + '%;" aria-label="第 ' + (i + 1) + ' 粒星"><span>' + (i + 1) + '</span></button>';
      }).join('');
      return [
        '<div class="rite-instrument is-trace">',
        '  <div class="rite-trace" data-trace-style="' + esc(r.traceStyle || 'arc') + '">',
        '    <span class="rite-trace-caption">' + (r.traceStyle === 'weave' ? 'DREAM THREAD · 牵一缕梦线' : 'BRIDGE OF LIGHT · 提灯过桥') + '</span>',
        '    <svg class="rite-trace-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">',
        '      <polyline class="rite-trace-line" points="' + ptsAttr + '"></polyline>',
        '      <polyline class="rite-trace-glow" id="riteTraceGlow" points="' + ptsAttr + '"></polyline>',
        '    </svg>',
        '    ' + nodes,
        '    <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }
    if (r.mode === 'breathe') {
      const cycles = Number(r.cycles) || 3;
      let dots = '';
      for (let i = 0; i < cycles; i++) dots += '<i></i>';
      return [
        '<div class="rite-instrument is-breathe">',
        '  <div class="rite-breathe" id="riteBreathe">',
        '    <div class="rite-breathe-rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>',
        '    <div class="rite-breath-orb" id="riteBreathBtn" role="button" tabindex="0" aria-label="按住潮心，慢慢吸气；松开，让气慢慢呼尽。共三次。">',
        '      <span class="rite-breath-word" id="riteBreathWord">息</span><span class="rite-breath-sub" id="riteBreathSub">按住 · 吸气</span>',
        '    </div>',
        '    <div class="rite-breath-cycles" id="riteBreathCycles" aria-hidden="true">' + dots + '</div>',
        '    <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }
    if (r.mode === 'send') {
      const count = Number(r.count) || 3;
      let dots = '';
      for (let i = 0; i < count; i++) dots += '<i></i>';
      return [
        '<div class="rite-instrument is-send">',
        '  <div class="rite-send" id="riteSend">',
        '    <svg class="rite-send-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">',
        '      <path class="rite-send-arc" d="M 22 57 Q 50 8 78 57"></path>',
        '      <path class="rite-send-arc rite-send-arc--low" d="M 22 64 Q 50 28 78 64"></path>',
        '    </svg>',
        '    <button type="button" class="rite-twin rite-twin--you" id="riteSendBtn" aria-label="轻触你的星，把一次光递向对面的星"><span class="rite-twin-star" aria-hidden="true">✦</span><strong>' + esc(r.leftLabel || '你') + '</strong><small>轻触递光</small></button>',
        '    <div class="rite-twin rite-twin--other" id="riteOther" aria-hidden="true"><span class="rite-twin-star">✦</span><strong>' + esc(r.rightLabel || '彼') + '</strong><small>等它回应</small></div>',
        '    <div class="rite-send-dots" id="riteSendDots" aria-hidden="true">' + dots + '</div>',
        '    <span class="rite-send-pulse" id="ritePulse" aria-hidden="true"></span>',
        '    <span class="rite-instrument-hint">' + esc(riteHint(r)) + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }
    return '';
  }
  function riteHTML(c) {
    const r = c.rite; if (!r) return '';
    const oilDone = !!(state.relics[String(c.id)] && state.relics[String(c.id)].rite && state.relics[String(c.id)].rite.done);
    const steps = (r.steps || []).map(function (s, i) {
      return '<li><span>' + ['1', '2', '3'][i] + '</span><p>' + esc(s) + '</p></li>';
    }).join('');
    return [
      '<section class="night-section rite-section" id="night-ritual">',
      '  <div class="section-index"><span>03</span><em>守灯</em></div>',
      '  <div class="section-head rite-section-head reveal"><div><span class="eyebrow">LAMP RITE · 守灯添油</span><h2>守灯，把这一夜添进灯里</h2></div><p>不是十分钟的静坐，也不考你做得好不好。每座楼只留一件很小的事；亲手做完，你为它添一滴灯油。灯油会留在你的灯河、礼成回声、手帐与加冕证书里。</p></div>',
      '  <div class="rite-card reveal" data-mode="' + esc(r.mode) + '">',
      '    <div class="rite-copy">',
      '      <div class="rite-eyebrow-row"><span class="eyebrow">RITE ' + c.roman + ' · 第' + CN_NUMS[c.id] + '楼 · ' + esc(c.tower) + '</span><span class="rite-oil-tag">守灯礼 · 灯油 +1</span></div>',
      '      <h3 class="rite-title">' + esc(r.title) + '</h3>',
      '      <p class="rite-lead">' + esc(r.lead) + '</p>',
      '      <ol class="rite-steps" id="riteSteps">' + steps + '</ol>',
      '      <div class="rite-readout"><span class="rite-status" id="riteStatus" aria-live="polite">' + esc(oilDone ? r.doneTitle : r.idle) + '</span><span class="rite-count" id="riteCount">' + (oilDone ? '已添灯油' : '守灯进度 0%') + '</span></div>',
      '      <div class="rite-meter" id="riteMeter" role="progressbar" aria-label="守灯进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + (oilDone ? '100' : '0') + '"><i id="riteBar" style="width:' + (oilDone ? '100' : '0') + '%"></i></div>',
      '      <div class="rite-outcome" id="riteOutcome" role="status"' + (oilDone ? '' : ' hidden') + '>',
      '        <div class="rite-outcome-mark" aria-hidden="true">✦</div>',
      '        <div class="rite-outcome-copy"><h3 id="riteDoneTitle">' + esc(r.doneTitle) + '</h3><p id="riteDoneText">' + esc(r.doneText) + '</p></div>',
      '        <div class="rite-outcome-actions"><span class="rite-oil-badge" id="riteOilBadge">' + (oilDone ? '灯油已添 · 这盏灯记得你来过' : '添灯油 1 滴 · 记入灯河、手帐与证书') + '</span><button class="btn btn--text btn--sm" id="riteReplay" type="button">' + (oilDone ? '再守一次' : '重来') + '</button><button class="btn btn--ghost btn--sm" type="button" data-scroll="night-journal">带着灯油去写星笺 ' + A.icon('arrow', 'btn-arrow') + '</button></div>',
      '      </div>',
      '    </div>',
      '    ' + riteInstrumentHTML(c, r),
      '  </div>',
      '</section>'
    ].join('');
  }

  function setupRite(c) {
    const r = c.rite;
    const section = document.getElementById('night-ritual');
    if (!r || !section) return;
    const card = section.querySelector('.rite-card');
    const stage = section.querySelector('.rite-instrument');
    const statusEl = document.getElementById('riteStatus');
    const countEl = document.getElementById('riteCount');
    const barEl = document.getElementById('riteBar');
    const meterEl = document.getElementById('riteMeter');
    const outcomeEl = document.getElementById('riteOutcome');
    const oilBadge = document.getElementById('riteOilBadge');
    const replayBtn = document.getElementById('riteReplay');
    const stepEls = Array.prototype.slice.call(section.querySelectorAll('#riteSteps li'));
    const rkey = String(c.id);
    const TAU = Math.PI * 2;
    let finished = false;
    let raf = 0;
    let timers = [];
    const winListeners = [];
    let resetMode = function () {};
    let paintDoneVisual = function () {};
    function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
    function stopRaf() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function clearTimers() { timers.forEach(function (id) { clearTimeout(id); }); timers = []; stopRaf(); }
    function onWin(type, fn) { window.addEventListener(type, fn); winListeners.push([type, fn]); }
    function setStatus(text) {
      if (!statusEl || statusEl.textContent === text) return;
      statusEl.textContent = text;
      statusEl.classList.remove('is-pulse'); void statusEl.offsetWidth; statusEl.classList.add('is-pulse');
    }
    function setCount(text) { if (countEl) countEl.textContent = text; }
    function paintSteps(p) {
      const idx = p >= 1 ? stepEls.length : Math.min(stepEls.length - 1, Math.floor(p * stepEls.length));
      stepEls.forEach(function (li, i) {
        li.classList.toggle('is-done', p >= 1 || i < idx);
        li.classList.toggle('is-current', p < 1 && i === idx);
      });
    }
    function setProgress(p) {
      p = Math.max(0, Math.min(1, Number(p) || 0));
      card.style.setProperty('--rite-p', (p * 100).toFixed(2) + '%');
      card.style.setProperty('--rite-pf', p.toFixed(3));
      if (barEl) barEl.style.width = (p * 100).toFixed(2) + '%';
      if (meterEl) meterEl.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      paintSteps(p);
    }
    function finishRite(silent) {
      if (finished) return;
      finished = true; clearTimers();
      const firstTime = !(state.relics[rkey].rite && state.relics[rkey].rite.done);
      if (firstTime) {
        state.relics[rkey].rite = { done: true, at: new Date().toISOString(), oil: 1 };
        saveState(); updateChrome();
        /* 第十楼的星命书此刻已挂在本页：新添的灯油要马上写进证书，而不是等重进 */
        if (Number(c.id) === 10) { try { window.dispatchEvent(new CustomEvent('nocturne:refresh-certificate')); } catch (e) {} }
      }
      card.classList.add('is-done'); stage.classList.add('is-done');
      setProgress(1); setCount('已添灯油');
      if (statusEl) { statusEl.textContent = r.doneTitle; statusEl.classList.remove('is-pulse'); void statusEl.offsetWidth; statusEl.classList.add('is-pulse'); }
      if (outcomeEl) outcomeEl.hidden = false;
      if (oilBadge) oilBadge.textContent = firstTime ? '添灯油 1 滴 · 已记入灯河、手帐与证书' : '灯油已记过 · 这一盏只会亮，不会重复计数';
      if (replayBtn) replayBtn.textContent = '再守一次';
      try { paintDoneVisual(); } catch (e) {}
      if (!silent) {
        if (state.settings.sound) { try { audio.success(); } catch (e) {} }
        const box = stage.getBoundingClientRect();
        try { fx.burst(box.left + box.width / 2, box.top + Math.min(box.height / 2, window.innerHeight * 0.5), { count: 32, colors: [c.palette.a, c.palette.b, c.palette.soft, '#fff4dc'], speed: 4.2, ring: 120 }); } catch (e) {}
        toast(firstTime ? ('你为' + c.tower + '添了 1 滴灯油。它已记入灯河、手帐与证书。') : '灯芯又亮了一次。灯油已记过，不会重复计数。');
        /* 小屏上结果常落在屏外：让礼成小笺轻轻来到眼前，而不是把人晾在乐器旁 */
        if (outcomeEl) setTimeout(function () {
          try {
            const or = outcomeEl.getBoundingClientRect();
            if (or.top < 68 || or.bottom > window.innerHeight - 20) outcomeEl.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'center' });
          } catch (e) {}
        }, 190);
      }
    }
    function applyDoneState() {
      finished = true; card.classList.add('is-done'); stage.classList.add('is-done');
      setProgress(1); setCount('已添灯油');
      if (statusEl) statusEl.textContent = r.doneTitle;
      if (outcomeEl) outcomeEl.hidden = false;
      if (oilBadge) oilBadge.textContent = '灯油已添 · 这盏灯记得你来过';
      if (replayBtn) replayBtn.textContent = '再守一次';
      try { paintDoneVisual(); } catch (e) {}
    }

    /* ---------- 模式一：拢光 / 安放（点光点） ---------- */
    if (r.mode === 'collect') {
      let lit = 0;
      const total = Number(r.count) || 7;
      const motes = Array.prototype.slice.call(stage.querySelectorAll('.rite-mote'));
      motes.forEach(function (m) {
        m.addEventListener('click', function () {
          if (finished || m.classList.contains('is-gathered')) return;
          m.classList.add('is-gathered'); m.disabled = true; lit++;
          card.style.setProperty('--rite-lit', (lit / total).toFixed(3));
          setProgress(lit / total);
          setCount(r.progressLabel + ' ' + lit + ' / ' + total + ' ' + r.unit);
          if (state.settings.sound) { try { audio.chime(lit + 2); } catch (e) {} }
          const rr = m.getBoundingClientRect();
          try { fx.burst(rr.left + rr.width / 2, rr.top + rr.height / 2, { count: 11, colors: [c.palette.a, c.palette.soft, '#fff3dc'], speed: 2.4, ring: 46 }); } catch (e) {}
          if (lit >= total) { finishRite(); }
          else { setStatus((c.id === 10 ? '已有 ' + lit + ' 点微光安进星冕。' : '已有 ' + lit + ' 粒光回到灯心。') + (lit === total - 1 ? ' 只剩最后一粒。' : '')); }
        });
      });
      resetMode = function () {
        lit = 0; card.style.setProperty('--rite-lit', '0');
        motes.forEach(function (m) { m.classList.remove('is-gathered'); m.disabled = false; });
        setProgress(0); setCount('守灯进度 0%'); setStatus(r.idle);
      };
      paintDoneVisual = function () {
        motes.forEach(function (m) { m.classList.add('is-gathered'); m.disabled = true; });
        card.style.setProperty('--rite-lit', '1');
      };
    }

    /* ---------- 模式二：按住（注水 / 焙珀 / 开落） ---------- */
    else if (r.mode === 'hold') {
      const pad = document.getElementById('riteHold');
      let p = 0, holding = false, base = 0, startAt = 0, armed = false, falling = false;
      const holdMs = Number(r.holdMs) || 2600;
      function loopHold() {
        if (finished || !holding) return;
        p = Math.min(1, base + (performance.now() - startAt) / holdMs);
        setProgress(p); setCount('已蓄 ' + Math.round(p * 100) + '%');
        if (p >= 1) {
          holding = false; stopRaf(); pad.classList.remove('is-holding');
          if (r.release) {
            armed = true; pad.classList.add('is-armed'); setStatus(r.full); setCount('已开满 · 松开手');
            if (state.settings.sound) { try { audio.chime(3); } catch (e) {} }
          } else { finishRite(); }
          return;
        }
        raf = requestAnimationFrame(loopHold);
      }
      function beginHold() {
        if (finished || holding || falling || armed || p >= 1) return;
        holding = true; base = p; startAt = performance.now(); pad.classList.add('is-holding');
        setStatus(p > 0 ? (r.paused || r.holding) : r.holding);
        loopHold();
      }
      function releaseHold() {
        if (finished) return;
        if (armed) {
          armed = false; pad.classList.remove('is-armed');
          if (r.release) {
            falling = true; pad.classList.add('is-falling'); setStatus('花落下了。'); setCount('花已落 · 灯油正在落定');
            if (state.settings.sound) { try { audio.chime(0); } catch (e) {} }
            later(function () { falling = false; finishRite(); }, 760);
          }
          return;
        }
        if (!holding) return;
        holding = false; stopRaf(); pad.classList.remove('is-holding');
        if (p > 0) { setProgress(p); setCount('已蓄 ' + Math.round(p * 100) + '%'); setStatus(r.paused || r.idle); }
      }
      pad.addEventListener('pointerdown', function (e) { if (e.button != null && e.button !== 0) return; e.preventDefault(); try { pad.focus({ preventScroll: true }); } catch (err) {} beginHold(); });
      pad.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { if (e.repeat) return; e.preventDefault(); beginHold(); } });
      pad.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); releaseHold(); } });
      pad.addEventListener('blur', function () { if (holding || armed) releaseHold(); });
      onWin('pointerup', function (e) { if (e.button != null && e.button !== 0) return; releaseHold(); });
      onWin('pointercancel', function () { releaseHold(); });
      resetMode = function () {
        stopRaf(); p = 0; holding = false; armed = false; falling = false;
        pad.classList.remove('is-holding', 'is-armed', 'is-falling');
        setProgress(0); setStatus(r.idle); setCount('守灯进度 0%');
      };
      paintDoneVisual = function () {
        p = 1; holding = false; armed = false; falling = false;
        pad.classList.remove('is-holding', 'is-armed', 'is-falling');
      };
    }

    /* ---------- 模式三：拭镜（拂开镜面的雾） ---------- */
    else if (r.mode === 'wipe') {
      const pad = document.getElementById('riteWipePad');
      const baseCanvas = document.getElementById('riteWipeBase');
      const mistCanvas = document.getElementById('riteWipeMist');
      const bctx = baseCanvas.getContext('2d'), mctx = mistCanvas.getContext('2d');
      let dpr = 1, w = 0, h = 0, wiping = false, lastPt = null, moved = 0, need = 420, p = 0;
      const GLYPH = r.center || '我';
      function sizeCanvas() {
        const rect = pad.getBoundingClientRect();
        w = Math.max(220, Math.round(rect.width)); h = Math.max(220, Math.round(rect.height)); dpr = Math.min(2, window.devicePixelRatio || 1);
        [baseCanvas, mistCanvas].forEach(function (cv) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = '100%'; cv.style.height = '100%'; });
        need = Math.max(260, Math.min(480, w * 0.92));
      }
      function drawBase() {
        const ctx = bctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
        const g = ctx.createRadialGradient(w * .5, h * .44, 10, w * .5, h * .5, Math.max(w, h) * .7);
        g.addColorStop(0, '#2c2542'); g.addColorStop(.55, '#151122'); g.addColorStop(1, '#090811'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const cx = w * .5, cy = h * .47, R = Math.min(w, h) * .35;
        ctx.save(); ctx.translate(cx, cy);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, R * (1 - i * .14), R * (1.05 - i * .14), 0, 0, TAU); ctx.strokeStyle = 'rgba(231,198,128,' + (0.4 - i * 0.1) + ')'; ctx.lineWidth = i === 0 ? 1.6 : 1; ctx.stroke(); }
        for (let i = 0; i < 26; i++) { const a = (i * 137.5) * Math.PI / 180, rad = R * (0.25 + ((i * 37) % 70) / 100); const x = Math.cos(a) * rad, y = Math.sin(a) * rad; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * .55, 0, TAU); ctx.fillStyle = 'rgba(255,244,222,' + (0.3 + (i % 4) * .12) + ')'; ctx.fill(); }
        ctx.restore();
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 ' + Math.round(R * 1.08) + 'px "KaiTi","STKaiti","Kaiti SC","Noto Serif SC",serif';
        ctx.shadowColor = c.palette.a; ctx.shadowBlur = 38; ctx.fillStyle = '#fff3df'; ctx.fillText(GLYPH, cx, cy + R * .02); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 1; ctx.strokeText(GLYPH, cx, cy + R * .02); ctx.restore();
        ctx.save(); ctx.textAlign = 'center'; ctx.font = '500 10px Georgia,serif'; ctx.fillStyle = 'rgba(231,198,128,.55)'; ctx.fillText('SPECULUM · 鉴心楼之镜', cx, h - 54); ctx.restore();
      }
      function drawMist() {
        const ctx = mctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, w, h);
        const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(119,127,152,.98)'); g.addColorStop(.45, 'rgba(77,82,108,.97)'); g.addColorStop(1, 'rgba(42,44,65,.99)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) {
          const x = ((i * 97 + 31) % 100) / 100 * w, y = ((i * 53 + 17) % 100) / 100 * h, rad = w * (0.16 + (i % 4) * 0.05);
          const cg = ctx.createRadialGradient(x, y, 0, x, y, rad); cg.addColorStop(0, i % 2 ? 'rgba(214,219,232,.3)' : 'rgba(20,22,36,.28)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = cg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
        ctx.fillStyle = 'rgba(236,236,242,.36)';
        for (let i = 0; i < 34; i++) { const x = ((i * 73 + 19) % 100) / 100 * w, y = ((i * 41 + 11) % 100) / 100 * h; ctx.beginPath(); ctx.arc(x, y, 0.7 + (i % 3) * 0.4, 0, TAU); ctx.fill(); }
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 ' + Math.round(w * .25) + 'px "KaiTi","STKaiti","Kaiti SC","Noto Serif SC",serif'; ctx.fillStyle = 'rgba(225,228,238,.16)'; ctx.fillText('雾', w * .5, h * .48); ctx.restore();
        const vg = ctx.createRadialGradient(w * .5, h * .46, w * .18, w * .5, h * .5, w * .68); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,4,10,.42)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      }
      function eraseAt(x, y, radius) {
        const ctx = mctx; ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'destination-out';
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.58, 'rgba(0,0,0,.94)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.restore();
      }
      function localPoint(e) { const rect = pad.getBoundingClientRect(); return { x: e.clientX - rect.left, y: e.clientY - rect.top, rect: rect }; }
      function updateWipe(pct) {
        p = Math.max(0, Math.min(1, pct)); setProgress(p); setCount('已拂开 ' + Math.round(p * 100) + '%');
      }
      function wipeKeyboard() {
        if (finished) return;
        const rect = pad.getBoundingClientRect(); const bx = rect.width * .5, by = rect.height * .48, rad = Math.max(50, rect.width * .17);
        const ang = p * Math.PI * 2; const x = bx + Math.cos(ang) * rect.width * .09, y = by + Math.sin(ang) * rect.height * .07;
        eraseAt(x, y, rad); moved += need * 0.38; updateWipe(moved / need);
        if (moved >= need) { finishRite(); }
        else { setStatus(r.wiping); if (state.settings.sound) { try { audio.chime(2); } catch (e) {} } }
      }
      pad.addEventListener('pointerdown', function (e) {
        if (finished || (e.button != null && e.button !== 0)) return;
        e.preventDefault(); wiping = true; lastPt = localPoint(e);
        eraseAt(lastPt.x, lastPt.y, Math.max(30, lastPt.rect.width * .085)); setStatus(r.wiping);
        if (state.settings.sound) { try { audio.chime(1); } catch (e) {} }
        try { pad.focus({ preventScroll: true }); } catch (err) {}
      });
      onWin('pointermove', function (e) {
        if (!wiping || finished) return;
        const pt = localPoint(e);
        if (lastPt) {
          const dx = pt.x - lastPt.x, dy = pt.y - lastPt.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 0.8) return;
          moved += d;
          const steps = Math.max(1, Math.ceil(d / 10));
          for (let i = 1; i <= steps; i++) eraseAt(lastPt.x + dx * i / steps, lastPt.y + dy * i / steps, Math.max(34, pt.rect.width * .088));
        }
        lastPt = pt; updateWipe(moved / need); setStatus(r.wiping);
        if (moved >= need) { wiping = false; finishRite(); }
      });
      onWin('pointerup', function () { wiping = false; lastPt = null; });
      onWin('pointercancel', function () { wiping = false; lastPt = null; });
      pad.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) wipeKeyboard(); } });
      resetMode = function () {
        wiping = false; lastPt = null; moved = 0; p = 0; pad.classList.remove('is-done'); sizeCanvas(); drawBase(); drawMist(); setProgress(0); setCount('守灯进度 0%'); setStatus(r.idle);
      };
      paintDoneVisual = function () { wiping = false; pad.classList.add('is-done'); };
    }

    /* ---------- 模式四：牵线 / 过桥（点亮或拖过四粒星） ---------- */
    else if (r.mode === 'trace') {
      const nodes = Array.prototype.slice.call(stage.querySelectorAll('.rite-trace-node'));
      const glow = document.getElementById('riteTraceGlow');
      const total = nodes.length;
      let next = 0, dragging = false;
      /* 非缩放描边下，虚线长度按屏幕像素计；逐点量一遍光路，进度才能严丝合缝 */
      function traceScreenLength() {
        if (!glow || !glow.getTotalLength) return 0;
        const full = glow.getTotalLength(); if (!full) return 0;
        const ctm = glow.getScreenCTM ? glow.getScreenCTM() : null;
        let len = 0, prev = null;
        for (let i = 0; i <= 24; i++) {
          const pt = glow.getPointAtLength(full * i / 24);
          const x = ctm ? pt.x * ctm.a + pt.y * ctm.c + ctm.e : pt.x;
          const y = ctm ? pt.x * ctm.b + pt.y * ctm.d + ctm.f : pt.y;
          if (prev) len += Math.hypot(x - prev.x, y - prev.y);
          prev = { x: x, y: y };
        }
        return len;
      }
      function traceMid() { return r.traceStyle === 'weave' ? '梦线已牵起一段。接着连向下一粒梦星。' : '桥已走稳一段。接着迈向下一个路星。'; }
      function paintTrace() {
        nodes.forEach(function (n, i) { n.classList.toggle('is-lit', i < next); n.classList.toggle('is-current', i === next && !finished); });
        if (glow) {
          const frac = total > 1 ? Math.max(0, Math.min(1, (next - 1) / (total - 1))) : 0;
          const traceLen = traceScreenLength();
          if (traceLen) { glow.style.strokeDasharray = traceLen + ' ' + traceLen; glow.style.strokeDashoffset = String(traceLen * (1 - frac)); }
          else { glow.style.strokeDashoffset = String(1 - frac); }
        }
        if (next === 0) setCount('守灯进度 0%');
        else if (next >= total) setCount('已添灯油');
        else setCount(r.progressLabel + ' ' + Math.max(0, next - 1) + ' / ' + (total - 1) + ' ' + r.unit);
      }
      function advanceTrace() {
        if (finished || next >= total) return;
        next++;
        if (state.settings.sound) { try { audio.chime(next + 1); } catch (e) {} }
        const node = nodes[next - 1];
        if (node) { const rr = node.getBoundingClientRect(); try { fx.burst(rr.left + rr.width / 2, rr.top + rr.height / 2, { count: 10, colors: [c.palette.a, c.palette.soft, '#fff3dc'], speed: 2.5, ring: 50 }); } catch (e) {} }
        paintTrace(); setProgress(next / total);
        if (next >= total) { finishRite(); }
        else { setStatus(traceMid()); }
      }
      nodes.forEach(function (b, i) {
        b.addEventListener('pointerdown', function (e) {
          if (finished) return;
          if (i === 0) dragging = true;
          if (i === next) { e.preventDefault(); advanceTrace(); }
        });
        b.addEventListener('click', function () { if (finished) return; if (i === next) advanceTrace(); });
      });
      onWin('pointermove', function (e) {
        if (!dragging || finished) return;
        if (next >= total) { dragging = false; return; }
        const target = nodes[next]; if (!target) return;
        const rr = target.getBoundingClientRect(); const dx = e.clientX - (rr.left + rr.width / 2), dy = e.clientY - (rr.top + rr.height / 2);
        if (Math.sqrt(dx * dx + dy * dy) < Math.max(38, rr.width * 0.82)) advanceTrace();
      });
      onWin('pointerup', function () { dragging = false; });
      onWin('pointercancel', function () { dragging = false; });
      resetMode = function () {
        stopRaf(); next = 0; dragging = false; paintTrace(); setProgress(0); setCount('守灯进度 0%'); setStatus(r.idle);
      };
      paintDoneVisual = function () {
        next = total; dragging = false; nodes.forEach(function (n) { n.classList.add('is-lit'); n.classList.remove('is-current'); });
        if (glow) { const doneLen = traceScreenLength(); if (doneLen) glow.style.strokeDasharray = doneLen + ' ' + doneLen; glow.style.strokeDashoffset = '0'; }
      };
    }

    /* ---------- 模式五：三息（按放映吸，松手呼尽） ---------- */
    else if (r.mode === 'breathe') {
      const cycles = Number(r.cycles) || 3, inhaleMs = Number(r.inhaleMs) || 1600, exhaleMs = Number(r.exhaleMs) || 1700;
      const orb = document.getElementById('riteBreathBtn'), wordEl = document.getElementById('riteBreathWord'), subEl = document.getElementById('riteBreathSub');
      const dots = Array.prototype.slice.call(stage.querySelectorAll('#riteBreathCycles i'));
      let cycle = 0, phase = 'ready', holding = false, phaseStart = 0;
      function paintDots() { dots.forEach(function (d, i) { d.classList.toggle('is-lit', i < cycle); d.classList.toggle('is-current', i === cycle && cycle < cycles && !finished); }); }
      function setBreath(p) { card.style.setProperty('--breath', Math.max(0, Math.min(1, Number(p) || 0)).toFixed(3)); }
      function loopInhale() {
        if (finished || phase !== 'inhale' || !holding) return;
        const t = Math.min(1, (performance.now() - phaseStart) / inhaleMs);
        setBreath(t); setProgress((cycle + t * 0.5) / cycles);
        if (t >= 1) {
          holding = false; stopRaf(); orb.classList.remove('is-holding'); phase = 'exhaleReady';
          wordEl.textContent = '停'; subEl.textContent = '松开 · 呼'; setStatus(r.releaseText); setCount('第 ' + (cycle + 1) + ' / ' + cycles + ' 息');
        } else { raf = requestAnimationFrame(loopInhale); }
      }
      function loopExhale() {
        if (finished || phase !== 'exhale') return;
        const t = Math.min(1, (performance.now() - phaseStart) / exhaleMs);
        setBreath(1 - t); setProgress((cycle + 0.5 + t * 0.5) / cycles);
        if (t >= 1) {
          orb.classList.remove('is-exhaling'); cycle++; paintDots();
          if (cycle >= cycles) { finishRite(); }
          else { phase = 'ready'; wordEl.textContent = '息'; subEl.textContent = '再按一下 · 吸气'; setStatus(r.readyText); setProgress(cycle / cycles); setCount('第 ' + (cycle + 1) + ' / ' + cycles + ' 息'); }
        } else { raf = requestAnimationFrame(loopExhale); }
      }
      function beginInhale() {
        if (finished || phase !== 'ready') return;
        holding = true; phase = 'inhale'; phaseStart = performance.now(); orb.classList.add('is-holding');
        wordEl.textContent = '吸'; subEl.textContent = '慢慢吸气'; setStatus(r.inhaleText); setCount('第 ' + (cycle + 1) + ' / ' + cycles + ' 息');
        if (state.settings.sound) { try { audio.chime(cycle + 1); } catch (e) {} }
        loopInhale();
      }
      function startExhale() {
        holding = false; phase = 'exhale'; phaseStart = performance.now(); orb.classList.remove('is-holding'); orb.classList.add('is-exhaling');
        wordEl.textContent = '呼'; subEl.textContent = '慢慢呼尽'; setStatus(r.exhaleText);
        if (state.settings.sound) { try { audio.chime(2); } catch (e) {} }
        loopExhale();
      }
      function releaseBreath() {
        if (finished) return;
        if (phase === 'inhale') {
          holding = false; stopRaf(); orb.classList.remove('is-holding'); phase = 'ready';
          setBreath(0); setProgress(cycle / cycles); wordEl.textContent = '息'; subEl.textContent = '再来一次 · 吸气'; setStatus(r.resetText);
        } else if (phase === 'exhaleReady') { startExhale(); }
      }
      orb.addEventListener('pointerdown', function (e) { if (e.button != null && e.button !== 0) return; e.preventDefault(); try { orb.focus({ preventScroll: true }); } catch (err) {} beginInhale(); });
      onWin('pointerup', function (e) { if (e.button != null && e.button !== 0) return; releaseBreath(); });
      onWin('pointercancel', function () { releaseBreath(); });
      orb.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { if (e.repeat) return; e.preventDefault(); beginInhale(); } });
      orb.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); releaseBreath(); } });
      orb.addEventListener('blur', function () { releaseBreath(); });
      resetMode = function () {
        stopRaf(); cycle = 0; phase = 'ready'; holding = false;
        orb.classList.remove('is-holding', 'is-exhaling'); wordEl.textContent = '息'; subEl.textContent = '按住 · 吸气';
        setBreath(0); paintDots(); setProgress(0); setCount('第 1 / ' + cycles + ' 息'); setStatus(r.idle);
      };
      paintDoneVisual = function () {
        stopRaf(); holding = false; phase = 'done'; cycle = cycles;
        orb.classList.remove('is-holding', 'is-exhaling'); wordEl.textContent = '潮'; subEl.textContent = '三息已过';
        setBreath(1); paintDots();
      };
    }

    /* ---------- 模式六：递光（把光递向对面三次） ---------- */
    else if (r.mode === 'send') {
      const count = Number(r.count) || 3;
      const btn = document.getElementById('riteSendBtn'), other = document.getElementById('riteOther'), pulse = document.getElementById('ritePulse'), wrap = document.getElementById('riteSend');
      const dots = Array.prototype.slice.call(stage.querySelectorAll('#riteSendDots i'));
      let sent = 0, busy = false, doneVis = false;
      function paintDots() { dots.forEach(function (d, i) { d.classList.toggle('is-lit', i < sent); d.classList.toggle('is-current', i === sent && sent < count && !doneVis); }); }
      btn.addEventListener('click', function () {
        if (finished || busy || sent >= count) return;
        busy = true; sent++; paintDots(); setProgress((sent - 0.35) / count); setStatus(r.sending);
        setCount(r.progressLabel + ' ' + sent + ' / ' + count + ' ' + r.unit);
        if (state.settings.sound) { try { audio.chime(sent + 2); } catch (e) {} }
        const wr = wrap.getBoundingClientRect(), a = btn.getBoundingClientRect(), b = other.getBoundingClientRect();
        const x0 = a.left + a.width / 2 - wr.left, y0 = a.top + a.height / 2 - wr.top;
        const x1 = b.left + b.width / 2 - wr.left, y1 = b.top + b.height / 2 - wr.top;
        const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - Math.max(74, wr.height * 0.26);
        const start = performance.now(), dur = 680; let received = false;
        pulse.style.opacity = '1';
        function step(now) {
          if (finished) { pulse.style.opacity = '0'; return; }
          const t = Math.min(1, (now - start) / dur), mt = 1 - t;
          const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
          const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
          pulse.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (0.72 + 0.55 * Math.sin(Math.PI * t)).toFixed(2) + ')';
          if (t > 0.62 && !received) {
            received = true; other.classList.add('is-received');
            if (state.settings.sound) { try { audio.chime(sent + 5); } catch (e) {} }
            const rr = other.getBoundingClientRect();
            try { fx.burst(rr.left + rr.width / 2, rr.top + rr.height / 2, { count: 16, colors: [c.palette.a, c.palette.b, '#fff2dc'], speed: 2.9, ring: 70 }); } catch (e) {}
          }
          if (t < 1) { raf = requestAnimationFrame(step); return; }
          busy = false; pulse.style.opacity = '0';
          if (sent >= count) { finishRite(); }
          else {
            setProgress(sent / count); setStatus('光已抵达。再轻触你的星，递下一次。');
            later(function () { if (!finished) other.classList.remove('is-received'); }, 1500);
          }
        }
        raf = requestAnimationFrame(step);
      });
      resetMode = function () {
        stopRaf(); sent = 0; busy = false; doneVis = false; pulse.style.opacity = '0'; pulse.style.transform = 'translate(0,0)';
        other.classList.remove('is-received'); paintDots(); setProgress(0); setStatus(r.idle); setCount('守灯进度 0%');
      };
      paintDoneVisual = function () {
        stopRaf(); sent = count; busy = false; doneVis = true; pulse.style.opacity = '0'; other.classList.add('is-received'); paintDots();
      };
    }

    resetMode();
    const alreadyDone = !!(state.relics[rkey].rite && state.relics[rkey].rite.done);
    if (alreadyDone) applyDoneState();
    replayBtn.addEventListener('click', function () {
      if (!finished) return;
      clearTimers(); finished = false;
      card.classList.remove('is-done'); stage.classList.remove('is-done');
      if (outcomeEl) outcomeEl.hidden = true;
      if (oilBadge) oilBadge.textContent = '添灯油 1 滴 · 记入灯河、手帐与证书';
      if (replayBtn) replayBtn.textContent = '重来';
      resetMode();
      if (state.settings.sound) { try { audio.chime(0); } catch (e) {} }
    });
    onPageCleanup(function () {
      clearTimers();
      winListeners.forEach(function (p) { window.removeEventListener(p[0], p[1]); });
    });
  }

  function renderNight(id) {
    const c = chapterById[id];
    if (!c) { renderNotFound(); return; }
    document.body.classList.remove('is-threshold');
    audio.setMode(String(c.id));
    const pr = state.progress[String(c.id)];
    if (!pr.visited) { pr.visited = true; if (!pr.startedAt) pr.startedAt = new Date().toISOString(); saveState(); }
    updateChrome();
    const done = !!pr.completed, next = id < 10 ? chapterById[id + 1] : null, prev = id > 1 ? chapterById[id - 1] : null;
    const railItems = [['night-opening', '入夜'], ['night-reading', '阅读'], ['night-practice', '星室'], ['night-ritual', '守灯'], ['night-journal', '星笺'], ['night-finish', '礼成']];
    const journalHTML = c.journal.map(function (jp) {
      const key = c.id + ':' + jp.id, val = state.journals[key] || '';
      return [
        '<div class="journal-card reveal">',
        '  <div class="journal-card-head"><span class="journal-label">' + esc(jp.label) + '</span><span class="journal-count" data-count-for="' + key + '">' + (val.trim() ? '已存于本机 · ' + val.trim().length + ' 字' : '尚未落笔') + '</span></div>',
        '  <label class="journal-prompt" for="j-' + c.id + '-' + jp.id + '">' + esc(jp.prompt) + '</label>',
        '  <textarea class="journal-input" id="j-' + c.id + '-' + jp.id + '" data-key="' + key + '" rows="4" maxlength="1800" placeholder="' + esc(jp.placeholder) + '">' + esc(val) + '</textarea>',
        jp.deepPrompt ? '  <div class="journal-deep deep-prompt deep-only"><span>再往里走一步</span>' + esc(jp.deepPrompt) + '</div>' : '',
        '  <div class="journal-saved" data-badge-for="' + key + '"><span></span></div>',
        '</div>'
      ].join('');
    }).join('');
    app.innerHTML = [
      '<div class="page night-page" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';--nbg:' + c.palette.bg + ';--ns:' + c.palette.soft + ';">',
      '  <div class="night-curtain" aria-hidden="true"><div class="curtain-ring"></div><span class="curtain-floor">第' + CN_NUMS[c.id] + '夜</span><strong class="curtain-tower">' + esc(c.tower) + '</strong><span class="curtain-title">' + esc(c.title) + '</span></div>',
      '  <div class="reading-progress" aria-hidden="true"><i id="readingProgress"></i></div>',
      '  <div class="focus-ui"><button class="focus-exit" id="focusExit" type="button">' + A.icon('arrow-left', 'inline-icon') + '收起书页 · Esc</button><span class="focus-hint">沉浸阅读 · <kbd>F</kbd> 退出</span></div>',
      '  <aside class="night-rail" aria-label="本夜章节导航">' + railItems.map(function (r, i) { return '<button type="button" class="' + (i === 0 ? 'is-active' : '') + '" data-rail="' + r[0] + '"><i></i><span>' + r[1] + '</span></button>'; }).join('') + '</aside>',
      '  <section class="night-hero" id="night-hero">',
      '    <div class="night-hero-bg" aria-hidden="true"></div>',
      A.constellationSvg(c.constellation, 'night-hero-constellation'),
      '    <div class="night-hero-vertical" aria-hidden="true"><span>第' + CN_NUMS[c.id] + '夜</span><i></i><span>' + esc(c.tower) + '</span><i></i><span>拾夜城</span></div>',
      '    <div class="night-hero-top"><a class="night-back" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '返回星图</a><span class="night-hero-tools"><span class="night-hero-meta">第 ' + CN_NUMS[c.id] + ' 夜 / 共十夜 · ' + esc(c.tower) + ' · 约 ' + c.minutes + ' 分钟</span><button class="night-focus-btn" id="focusToggle" type="button" aria-pressed="false" title="沉浸阅读（F）">' + A.icon('feather', 'inline-icon') + '沉浸阅读</button></span></div>',
      '    <div class="night-hero-content">',
      '      <div class="night-hero-num" aria-hidden="true">' + c.roman + '</div>',
      '      <div class="night-hero-emblem" aria-hidden="true">' + A.icon(NIGHT_ICONS[c.id - 1], 'emblem-svg') + '</div>',
      '      <div class="eyebrow">NIGHT ' + c.roman + ' · ' + esc(c.en) + '</div>',
      '      <h1 class="night-hero-title">' + esc(c.title) + '</h1>',
      '      <div class="night-hero-theme"><span class="theme-dot"></span>' + esc(c.theme) + '<span class="theme-sep">/</span><em>' + esc(c.question) + '</em></div>',
      '      <div class="night-hero-foot"><span>' + A.icon('hourglass', 'inline-icon') + '约 ' + c.minutes + ' 分钟</span><span>四卷阅读 · 星室 · 守灯 · 四张星笺</span><button class="night-enter" type="button" data-scroll="night-opening">进入这一夜 ' + A.icon('arrow', 'btn-arrow') + '</button></div>',
      '    </div>',
      '  </section>',
      '  <article class="night-body">',
      '    <section class="night-section opening-section" id="night-opening">',
      '      <div class="section-index"><span>00</span><em>入夜</em></div>',
      prev && prev.bridge ? [
        '<details class="night-ferry-previous reveal">',
        '  <summary><span class="ferry-eyebrow">NIGHT FERRY NOTE · 夜航笺</span><span class="ferry-summary">' + esc(prev.tower) + '灯下，闻灯为你留了一封短笺</span><span class="ferry-toggle">展读</span></summary>',
        '  <div class="night-ferry-body">' + prev.bridge.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<cite>— 闻灯 · 第' + CN_NUMS[prev.id] + '夜灯下</cite></div>',
        '</details>'
      ].join('') : '',
      '      <div class="arrival-strip reveal">',
      '        <div class="arrival-rail"><span class="arrival-kicker">' + esc(c.arrival.kicker) + '</span><i></i><span class="arrival-tower">' + esc(c.tower) + '</span></div>',
      '        <h2 class="arrival-title">' + esc(c.arrival.title) + '</h2>',
      '        <div class="arrival-body">' + c.arrival.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>',
      '        <div class="guide-whisper"><span class="guide-seal" aria-hidden="true">灯</span><div><span class="eyebrow">守灯人 · 闻灯</span><p>' + esc(c.arrival.guide) + '</p></div></div>',
      '      </div>',
      '      <div class="opening-grid">',
      '        <div class="opening-copy reveal"><span class="eyebrow">OPENING · 入夜</span>' + c.opening.map(function (p, i) { return '<p' + (i === 0 ? ' class="dropcap"' : '') + '>' + esc(p) + '</p>'; }).join('') + '</div>',
      '        <div class="opening-verse">',
      '          <blockquote class="night-epigraph reveal"><span class="epigraph-mark">“</span><p>' + esc(c.epigraph.text) + '</p><cite>— ' + esc(c.epigraph.cite) + '</cite></blockquote>',
      '          <div class="night-poem reveal"><span class="eyebrow">NIGHT VERSE · 夜航引诗</span><h3>' + esc(c.poem.title) + '</h3><div class="poem-lines">' + c.poem.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div><cite>— ' + esc(c.poem.by) + '</cite></div>',
      '        </div>',
      '      </div>',
      '    </section>',
      '    <section class="night-section reading-section" id="night-reading">',
      '      <div class="section-index"><span>01</span><em>阅读</em></div>',
      '      <div class="section-head reveal"><div><span class="eyebrow">READING · 静读' + CN_NUMS[c.readings.length] + '卷</span><h2>在众声之中，听一听这些句子</h2></div><p>把每一卷读到让你想停下来的地方。停下来，也是阅读的一部分。</p></div>',
      '      <div class="readings">' + readingHTML(c) + '</div>',
      '    </section>',
      '    <section class="night-section practice-section" id="night-practice">',
      '      <div class="section-index"><span>02</span><em>星室</em></div>',
      '      <div class="section-head reveal"><div><span class="eyebrow">INTERACTIVE CHAMBER · 亲手触碰</span><h2>' + esc(PRACTICE_TITLES[c.id]) + '</h2></div><p>' + esc(c.practiceIntro) + '</p></div>',
      '      <div id="practiceMount"></div>',
      '      <div class="practice-echo reveal" id="practiceEcho" aria-live="polite"></div>',
      '    </section>',
      riteHTML(c),
      '    <section class="night-section journal-section" id="night-journal">',
      '      <div class="section-index"><span>04</span><em>星笺</em></div>',
      '      <div class="section-head reveal"><div><span class="eyebrow">YOUR WORDS · 只写给你自己</span><h2>把问题交还给纸页</h2></div><p>四张星笺，不必写得漂亮，也不必写得完整。落笔时，文字会自动保存在这台设备里。</p></div>',
      '      <div class="journal-list">' + journalHTML + '</div>',
      '    </section>',
      '    <section class="night-section finish-section" id="night-finish">',
      '      <div class="section-index"><span>05</span><em>礼成</em></div>',
      '      <div class="finish-card reveal">',
      '        <div class="finish-emblem" aria-hidden="true">' + A.icon(NIGHT_ICONS[c.id - 1], 'emblem-svg') + '</div>',
      '        <span class="eyebrow">' + (done ? 'NIGHT COMPLETE · 已礼成' : 'THE FINAL LIGHT · 星火归位') + '</span>',
      '        <h2>' + esc(c.finish.title) + '</h2>',
      '        <p class="finish-lead">' + esc(c.finish.text) + '</p>',
      '        <div class="finish-relic"><span class="finish-relic-sigil">' + esc(c.finish.relic) + '</span><p>“' + esc(c.finish.relicLine) + '”</p></div>',
      '        <div class="finish-actions"><button class="btn btn--gold btn--lg" id="finishBtn" type="button">' + (done ? '这一夜已礼成 ✦' : '将这一夜收进星图') + '</button>' + (done && next ? '<a class="btn btn--ghost btn--lg" href="#/night/' + next.id + '">继续 · 第' + CN_NUMS[next.id] + '夜 ' + esc(next.title) + ' →</a>' : '') + '<a class="btn btn--text" href="#/home">回到星图</a></div>',
      '        <p class="finish-note">' + esc(c.finish.journalBridge) + '</p>',
      '      </div>',
      '    </section>',
      '    <nav class="night-pager" aria-label="夜晚导航">' + (prev ? '<a href="#/night/' + prev.id + '">' + A.icon('arrow-left', 'inline-icon') + '<span><small>上一夜</small>第' + CN_NUMS[prev.id] + '夜 · ' + esc(prev.title) + '</span></a>' : '<a href="#/home">' + A.icon('arrow-left', 'inline-icon') + '<span><small>旅程</small>回到星图</span></a>') + '<a class="night-pager-home" href="#/home">星图</a>' + (next ? '<a class="night-pager-next" href="#/night/' + next.id + '"><span><small>下一夜</small>第' + CN_NUMS[next.id] + '夜 · ' + esc(next.title) + '</span>' + A.icon('arrow', 'inline-icon') + '</a>' : '<a href="#/free/oracle"><span><small>旅程之后</small>走进无尽回廊</span>' + A.icon('arrow', 'inline-icon') + '</a>') + '</nav>',
      '  </article>',
      '</div>'
    ].join('');

    // 星室
    N.mount(EXP_KEYS[c.id], document.getElementById('practiceMount'), makeExpCtx(c));

    setupRite(c);

    // 星笺自动保存
    (function setupJournals() {
      const timers = {};
      app.querySelectorAll('.journal-input').forEach(function (ta) {
        ta.addEventListener('input', function () {
          const key = ta.dataset.key, badge = app.querySelector('[data-badge-for="' + key + '"] span'), count = app.querySelector('[data-count-for="' + key + '"]');
          if (badge) { badge.textContent = '正在落笔…'; badge.parentNode.classList.add('is-saving'); }
          clearTimeout(timers[key]);
          timers[key] = setTimeout(function () {
            state.journals[key] = ta.value; saveState();
            const txt = ta.value.trim();
            if (badge) { badge.textContent = txt ? '已存于本机' : '尚未落笔'; badge.parentNode.classList.remove('is-saving'); }
            if (count) count.textContent = txt ? '已存于本机 · ' + txt.length + ' 字' : '尚未落笔';
          }, 420);
        });
      });
      onPageCleanup(function () {
        Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); });
        let dirty = false; app.querySelectorAll('.journal-input').forEach(function (ta) { const key = ta.dataset.key, v = ta.value; if ((state.journals[key] || '') !== v) { state.journals[key] = v; dirty = true; } });
        if (dirty) saveState();
      });
    })();

    // 完成按钮
    (function setupFinish() {
      const btn = document.getElementById('finishBtn');
      btn.addEventListener('click', function () {
        if (c.id === 10 && !state.relics['10'].crowned) {
          toast('先完成加冕，再把这一夜收进星图。星冕正在等你按住它。');
          const crownBtn = document.getElementById('crownBtn'); if (crownBtn) { crownBtn.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }); crownBtn.classList.add('is-prompt'); setTimeout(function () { crownBtn.classList.remove('is-prompt'); }, 2400); }
          return;
        }
        if (!state.progress[String(c.id)].completed) {
          state.progress[String(c.id)].completed = true; state.progress[String(c.id)].completedAt = new Date().toISOString(); saveState(); updateChrome();
          btn.textContent = '这一夜已礼成 ✦'; btn.classList.add('is-complete');
          if (next) {
            const actions = btn.parentNode; if (!actions.querySelector('.finish-next')) { const a = document.createElement('a'); a.className = 'btn btn--ghost btn--lg finish-next'; a.href = '#/night/' + next.id; a.textContent = '继续 · 第' + CN_NUMS[next.id] + '夜 ' + next.title + ' →'; actions.insertBefore(a, btn.nextSibling); }
            const eyebrow = app.querySelector('.finish-card .eyebrow'); if (eyebrow) eyebrow.textContent = 'NIGHT COMPLETE · 已礼成';
          }
          if (c.id === 10) {
            const chips = app.querySelectorAll('.relic-chip'); const lastChip = chips[chips.length - 1];
            if (lastChip) { lastChip.classList.add('is-lit'); const sm = lastChip.querySelector('small'); if (sm) sm.textContent = sm.textContent.replace('尚在星云中', '已点亮'); }
            const sc = document.getElementById('finaleStarCount'); if (sc) sc.textContent = doneCount() + ' / 10 枚星火已归位';
          }
          if (state.settings.sound) audio.success(); else audio.sparkle();
          fx.burst(window.innerWidth / 2, window.innerHeight * 0.45, { count: 46, colors: [c.palette.a, c.palette.b, c.palette.soft, '#fff6df'], speed: 5.2, ring: 170 });
          const r = btn.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 30, colors: [c.palette.a, c.palette.soft], speed: 4.2 });
          toast('第' + CN_NUMS[c.id] + '枚星火已归位：' + c.finish.relic);
          closeActiveModal(false); showCompletionModal(c, false);
        } else { showCompletionModal(c, true); }
      });
    })();

    // 章节导航
    (function setupRail() {
      const rail = app.querySelector('.night-rail');
      if (rail) {
        rail.querySelectorAll('[data-rail]').forEach(function (b) { b.addEventListener('click', function () { scrollToSection(b.dataset.rail); }); });
        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver(function (ents) {
            ents.forEach(function (en) { if (en.isIntersecting) { rail.querySelectorAll('[data-rail]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.rail === en.target.id); }); } });
          }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
          app.querySelectorAll('.night-section').forEach(function (s) { io.observe(s); });
          onPageCleanup(function () { io.disconnect(); });
        }
      }
    })();

    // 沉浸阅读与页顶阅读进度
    (function setupFocusAndProgress() {
      const toggle = document.getElementById('focusToggle'), exit = document.getElementById('focusExit'), bar = document.getElementById('readingProgress');
      function paintProgress() {
        if (!bar) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.width = (p * 100).toFixed(2) + '%';
      }
      if (toggle) toggle.addEventListener('click', function () { setFocusMode(!focusMode); });
      if (exit) exit.addEventListener('click', function () { setFocusMode(false, true); });
      window.addEventListener('scroll', paintProgress, { passive: true });
      window.addEventListener('resize', paintProgress);
      paintProgress();
      onPageCleanup(function () { window.removeEventListener('scroll', paintProgress); window.removeEventListener('resize', paintProgress); });
    })();

    // 星室灯下回声：把每一次动作即时映到页面下方，并接往守灯 / 星笺
    (function setupPracticeEcho() {
      const box = document.getElementById('practiceEcho'); if (!box) return;
      let last = '';
      function paint() {
        const lines = echoLinesFor(c), sig = lines.join('|');
        if (sig === last) return; last = sig;
        box.innerHTML = '<div class="practice-echo-head"><span class="eyebrow">LAMP-SIDE ECHO · 灯下回声</span><span class="practice-echo-live"><i></i>随你的动作显现</span></div><div class="practice-echo-list">' + lines.slice(0, 4).map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div><div class="practice-echo-actions"><button type="button" class="btn btn--ghost btn--sm" data-scroll="night-ritual">带进守灯 ' + A.icon('arrow', 'btn-arrow') + '</button><button type="button" class="btn btn--text btn--sm" data-scroll="night-journal">落笔成星笺</button></div>';
        box.classList.remove('is-fresh'); void box.offsetWidth; box.classList.add('is-fresh');
      }
      paint();
      const timer = setInterval(paint, 650);
      onPageCleanup(function () { clearInterval(timer); });
    })();

    // 拾光集：划选书页中的一句话，拾起后进入手帐与终章
    (function setupKeepsakes() {
      if (!keepPill) return;
      app.querySelectorAll('.arrival-body p, .guide-whisper p, .opening-copy p, .night-epigraph p, .poem-lines p, .reading-text p, .aside-note p, .deep-scroll p, .guide-note-body p').forEach(function (p) { p.classList.add('keepable'); });
      let timer = null;
      function sourceFor(el) {
        const aside = el.closest('.aside-note');
        if (aside) { const cite = aside.querySelector('cite'); return '哲思旁注' + (cite ? ' · ' + cite.textContent.trim() : ''); }
        const rb = el.closest('.reading-block');
        if (rb) { const lab = rb.querySelector('.reading-label'), h = rb.querySelector('h3'); return (lab ? lab.textContent.trim() : '') + (h ? ' · ' + h.textContent.trim() : ''); }
        if (el.closest('.arrival-body')) return '入楼 · ' + c.tower;
        if (el.closest('.guide-whisper')) return '守灯人 · 闻灯';
        if (el.closest('.opening-copy')) return '入夜';
        if (el.closest('.night-epigraph')) return '题记';
        if (el.closest('.night-poem')) { const h = el.closest('.night-poem').querySelector('h3'); return '夜航引诗' + (h ? ' · ' + h.textContent.trim() : ''); }
        if (el.closest('.deep-scroll')) return '深层密卷';
        if (el.closest('.guide-note')) return '灯下批注';
        return c.title;
      }
      function check() {
        if (keepPill.classList.contains('is-saved')) return;
        if (keepPressing) return;
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount || sel.isCollapsed) { hideKeepPill(); return; }
        const range = sel.getRangeAt(0), raw = sel.toString().replace(/\s+/g, ' ').trim();
        if (raw.length < 4 || raw.length > 220) { hideKeepPill(); return; }
        const sc = range.startContainer, ec = range.endContainer;
        const sp = sc.nodeType === 1 ? sc : sc.parentElement, ep = ec.nodeType === 1 ? ec : ec.parentElement;
        const a = sp && sp.closest ? sp.closest('.keepable') : null, b = ep && ep.closest ? ep.closest('.keepable') : null;
        if (!a || !b || a !== b || !app.contains(a)) { hideKeepPill(); return; }
        const rect = range.getBoundingClientRect(); if (!rect || rect.height === 0) { hideKeepPill(); return; }
        if (rect.bottom < 0 || rect.top > window.innerHeight) { hideKeepPill(); return; }
        showKeepPill(rect, { text: raw, nightId: c.id, nightTitle: c.title, tower: c.tower, source: sourceFor(a) });
      }
      function onSel() { clearTimeout(timer); timer = setTimeout(check, 160); }
      document.addEventListener('selectionchange', onSel);
      window.addEventListener('scroll', hideKeepPill, { passive: true });
      window.addEventListener('resize', hideKeepPill);
      onPageCleanup(function () { clearTimeout(timer); document.removeEventListener('selectionchange', onSel); window.removeEventListener('scroll', hideKeepPill); window.removeEventListener('resize', hideKeepPill); hideKeepPill(); });
    })();

    setupReveals();
    if (state.settings.sound && audio.ctx) { try { audio.bell(); } catch (e) {} }
    if (!storageOK && !storageWarned) { storageWarned = true; toast('浏览器没有开放本地存储。旅程仍可进行，但刷新后进度可能不会保存。'); }
  }

  /* ============================================================
     夜航电台
     ============================================================ */
  function renderFreeRadio() {
    const read = state.free.radioRead || [];
    const lastId = state.free.radioLast || 'r01';
    let curIdx = radioData.findIndex(function (r) { return r.id === lastId; }); if (curIdx < 0) curIdx = 0;
    const shell = document.getElementById('radioMount');
    if (!shell) return;
    shell.innerHTML = [
      '<div class="radio-shell">',
      '  <aside class="radio-side" aria-label="夜航电台 · 给夜行者的信"><div class="radio-side-head"><span class="eyebrow">LETTERS FOR THE NIGHT WALKER</span><span class="radio-progress-label" id="radioProgressLabel"></span></div><div class="radio-list" id="radioList"></div></aside>',
      '  <section class="radio-player" aria-live="polite">',
      '    <div class="radio-player-top"><div class="radio-onair"><span class="onair-dot"></span>ON AIR · 文字声景</div><div class="radio-wave" aria-hidden="true" id="radioWave"></div></div>',
      '    <div class="radio-player-body" id="radioBody"></div>',
      '    <div class="radio-player-foot"><button class="btn btn--ghost btn--sm" id="radioPrev" type="button">← 上一封</button><button class="btn btn--gold btn--sm" id="radioMark" type="button">把这一封收进今晚</button><button class="btn btn--ghost btn--sm" id="radioNext" type="button">下一封 →</button></div>',
      '  </section>',
      '</div>'
    ].join('');
    const listEl = document.getElementById('radioList'), bodyEl = document.getElementById('radioBody'), markBtn = document.getElementById('radioMark'), prevBtn = document.getElementById('radioPrev'), nextBtn = document.getElementById('radioNext'), progEl = document.getElementById('radioProgressLabel');
    const wave = document.getElementById('radioWave');
    for (let i = 0; i < 34; i++) { const s = document.createElement('span'); s.style.setProperty('--h', (18 + Math.round(Math.abs(Math.sin(i * 1.7)) * 34 + (i % 4) * 4)) + '%'); s.style.setProperty('--d', (0.8 + (i % 5) * 0.17).toFixed(2) + 's'); wave.appendChild(s); }
    function renderList() {
      listEl.innerHTML = '';
      radioData.forEach(function (r, i) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'radio-item' + (i === curIdx ? ' is-active' : '') + (read.indexOf(r.id) >= 0 ? ' is-read' : '');
        const no = document.createElement('span'); no.className = 'radio-item-no'; no.textContent = r.no;
        const tx = document.createElement('span'); tx.className = 'radio-item-text'; const st = document.createElement('strong'); st.textContent = r.title; const sm = document.createElement('small'); sm.textContent = r.subtitle; tx.append(st, sm);
        const mk = document.createElement('span'); mk.className = 'radio-item-mark'; mk.textContent = read.indexOf(r.id) >= 0 ? '✓' : '·';
        b.append(no, tx, mk); b.addEventListener('click', function () { select(i); }); listEl.append(b);
      });
      progEl.textContent = '已收进今晚 ' + read.length + ' / ' + radioData.length;
    }
    function renderBody() {
      const r = radioData[curIdx]; state.free.radioLast = r.id; saveState();
      bodyEl.innerHTML = '';
      const top = document.createElement('div'); top.className = 'radio-episode-top';
      top.append(Object.assign(document.createElement('span'), { className: 'radio-episode-no', textContent: '第 ' + r.no + ' 封' }));
      top.append(Object.assign(document.createElement('span'), { className: 'radio-duration', textContent: '约 ' + r.minutes + ' 分钟 · 细读' }));
      bodyEl.append(top);
      bodyEl.append(Object.assign(document.createElement('h2'), { className: 'radio-title', textContent: r.title }));
      bodyEl.append(Object.assign(document.createElement('p'), { className: 'radio-subtitle', textContent: r.subtitle }));
      const prose = document.createElement('div'); prose.className = 'radio-prose';
      r.paragraphs.forEach(function (p, i) { const el = document.createElement('p'); if (i === 0) el.className = 'dropcap'; el.textContent = p; prose.append(el); });
      bodyEl.append(prose);
      bodyEl.append(Object.assign(document.createElement('p'), { className: 'radio-closing', textContent: r.closing }));
      const isRead = read.indexOf(r.id) >= 0;
      markBtn.textContent = isRead ? '已收进今晚 ✓' : '把这一封收进今晚'; markBtn.disabled = isRead;
    }
    function select(i) { curIdx = (i + radioData.length) % radioData.length; renderList(); renderBody(); if (state.settings.sound) audio.chime(); bodyEl.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }); }
    markBtn.addEventListener('click', function () {
      const r = radioData[curIdx]; if (read.indexOf(r.id) >= 0) return;
      read.push(r.id); state.free.radioRead = read; saveState(); renderList(); renderBody();
      toast('「' + r.title + '」已收进今晚。'); if (state.settings.sound) audio.success();
      const rc = markBtn.getBoundingClientRect(); fx.burst(rc.left + rc.width / 2, rc.top, { count: 24, colors: ['#ffc0d8', '#ffe2a8', '#c7b4ff'], speed: 3.6 });
    });
    prevBtn.addEventListener('click', function () { select(curIdx - 1); }); nextBtn.addEventListener('click', function () { select(curIdx + 1); });
    renderList(); renderBody();
  }

  /* ============================================================
     自由星域
     ============================================================ */
  function renderFree(kind) {
    document.body.classList.remove('is-threshold');
    const defs = {
      oracle: { kicker: 'FREE FIELD · I', title: '星屑诗坊', sub: '抽一签，给此刻的问题换一种说法', desc: '诗签不预测未来，也不替你做决定。它只是把一个问题换一种说法，交还给你此刻的心。当你需要的时候，可以再回来抽一签。', mode: 'oracle', icon: 'i-quill', a: '#ffd08a', b: '#a998ff', bg: '#100c22', soft: '#fff0d0', mount: 'oracle', chapter: chapters[0] },
      breath: { kicker: 'FREE FIELD · II', title: '静海长息', sub: '没有需要抵达的地方，只有一呼一吸', desc: '更长的呼吸计时与三种生成式声景：潮汐、夜雨、松风。你可以只待三分钟，也可以把一整个夜晚交给这片海。', mode: 'breath', icon: 'i-wave', a: '#94dbea', b: '#7d96c6', bg: '#06101a', soft: '#d9f3f8', mount: 'breath-free', chapter: chapters[5] },
      radio: { kicker: 'FREE FIELD · III', title: '夜航电台', sub: '十六封写给不同时刻的你《给夜行者的信》', desc: '像深夜里一位不催促你的朋友。没有建议清单，只有一些被认真写下的话：关于疲惫、比较、告别、不敢停下，也关于仍愿意相信。', mode: 'radio', icon: 'i-radio', a: '#ffb5d2', b: '#ffd58e', bg: '#170e18', soft: '#ffe4ee' },
      canvas: { kicker: 'FREE FIELD · IV', title: '自由观星画布', sub: '在空白的夜空里，放下只属于你的星', desc: '点击夜空放下星星，它们会自己连成星座。你可以为它命名、封存，或者只是玩一会儿，什么也不留下。', mode: 'canvas', icon: 'i-compass', a: '#b1ead4', b: '#88b6ff', bg: '#07111f', soft: '#e1fff4', mount: 'canvas', chapter: chapters[4] }
    };
    const d = defs[kind];
    if (!d) { renderFree('oracle'); return; }
    audio.setMode(d.mode);
    const others = Object.keys(defs).filter(function (k) { return k !== kind; });
    const otherLinks = others.map(function (k) { return '<a href="#/free/' + k + '">' + A.icon(defs[k].icon.replace('i-', ''), 'inline-icon') + '<span><small>' + defs[k].kicker + '</small>' + defs[k].title + '</span></a>'; }).join('');
    app.innerHTML = [
      '<div class="page free-page" data-free="' + kind + '" style="--na:' + d.a + ';--nb:' + d.b + ';--nbg:' + d.bg + ';--ns:' + d.soft + ';">',
      '  <section class="free-hero"><div class="free-hero-bg" aria-hidden="true"></div><div class="container">',
      '    <a class="free-back" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '回到星图</a>',
      '    <div class="free-hero-icon">' + A.icon(d.icon.replace('i-', ''), 'emblem-svg') + '</div>',
      '    <div class="eyebrow">' + d.kicker + ' · 自由星域</div>',
      '    <h1>' + d.title + '</h1>',
      '    <p class="free-hero-sub">' + d.sub + '</p>',
      '    <p class="free-hero-desc">' + d.desc + '</p>',
      '  </div></section>',
      '  <section class="free-content"><div class="container">',
      kind === 'radio' ? '<div id="radioMount"></div>' : '<div id="freeMount"></div>',
      '  </div></section>',
      '  <section class="free-cross"><div class="container"><div class="free-cross-head"><span class="eyebrow">WANDER ON · 继续漫游</span><span>或回到 <a href="#/home">封面</a></span></div><div class="free-cross-grid">' + otherLinks + '</div></div></section>',
      '</div>'
    ].join('');
    if (kind === 'radio') renderFreeRadio();
    else N.mount(d.mount, document.getElementById('freeMount'), makeExpCtx(d.chapter, { free: true }));
    setupReveals();
  }

  /* ============================================================
     手帐
     ============================================================ */
  function buildJournalMarkdown() {
    const p = state.profile, lines = [];
    lines.push('# 鎏金星穹 · 十日生辰纪 · 旅程手帐'); lines.push('');
    lines.push('> 为 ' + p.name + ' 而作 · 生日 ' + fmtDateFull(p.birthDate) + ' · 赠礼人：' + (p.dedicatedBy || site.defaultDedication));
    lines.push('> 导出时间：' + new Date().toLocaleString('zh-CN')); lines.push('');
    lines.push('## 星图概览'); lines.push('');
    lines.push('- 已点亮星火：' + doneCount() + ' / 10');
    lines.push('- 已沉浸时间：' + formatActive(state.activeTimeSec) + '（主旅程设计时长约 ' + fmtMinutes(site.totalMinutes) + '）');
    lines.push('- 星笺字数：' + totalJournalChars());
    lines.push('- 拾光集：' + keptQuotes().length + ' 句'); lines.push('');
    lines.push('- 守灯灯油：' + oilCount() + ' / 10 滴'); lines.push('');
    lines.push('## 十夜的足迹'); lines.push('');
    chapters.forEach(function (c) {
      const pr = state.progress[String(c.id)] || {}; lines.push('### 第' + CN_NUMS[c.id] + '夜 · ' + c.title + '（' + c.theme + '）'); lines.push('');
      lines.push('- 状态：' + (pr.completed ? '已礼成' : (pr.visited ? '已到访，尚未礼成' : '尚未到访')) + (pr.completedAt ? ' · ' + new Date(pr.completedAt).toLocaleString('zh-CN') : ''));
      lines.push('- 星室回声：' + relicText(c.id)); lines.push('');
      lines.push('- 灯下回声：' + echoLinesFor(c).join(' · ')); lines.push('');
      lines.push('- 守灯添油：' + (state.relics[String(c.id)].rite && state.relics[String(c.id)].rite.done ? '已为' + c.tower + '添灯油 1 滴' : '尚未守灯')); lines.push('');
      let any = false;
      c.journal.forEach(function (jp) {
        const val = (state.journals[c.id + ':' + jp.id] || '').trim(); if (!val) return; any = true;
        lines.push('**' + jp.label + ' · ' + jp.prompt + '**'); lines.push(''); lines.push(val); lines.push('');
      });
      if (!any) { lines.push('*这一夜还没有写下星笺。*'); lines.push(''); }
    });
    const r3 = state.relics['3'], r4 = state.relics['4'], r5 = state.relics['5'], r7 = state.relics['7'];
    if (r3.completedAt) { lines.push('## 镜中尊名'); lines.push(''); lines.push('**' + r3.title + '**'); lines.push(''); (r3.poem || []).forEach(function (l) { lines.push('> ' + l); }); lines.push(''); }
    if ((r4.ambers || []).length) { lines.push('## 记忆琥珀'); lines.push(''); r4.ambers.forEach(function (a) { lines.push('### ' + a.title); lines.push(''); lines.push(a.text); lines.push(''); }); }
    if (Object.keys(r5.doors || {}).length) { lines.push('## 七扇门的回应'); lines.push(''); r5.doors && Object.keys(r5.doors).forEach(function (k) { const d = G.sevenDoors.find(function (x) { return x.id === k; }); if (d) lines.push('- ' + d.name + '：' + (r5.doors[k].label || '')); }); lines.push(''); }
    if (Object.keys(r7.dreams || {}).length) { lines.push('## 梦谱'); lines.push(''); Object.keys(r7.dreams).forEach(function (k) { const d = r7.dreams[k]; lines.push('### ' + d.title); lines.push(''); (d.lines || []).forEach(function (l) { lines.push('> ' + l); }); lines.push(''); lines.push(d.note || ''); lines.push(''); }); }
    const r10 = state.relics['10'];
    if ((r10.wishes || []).length) { lines.push('## 生日愿望'); lines.push(''); r10.wishes.forEach(function (w) { lines.push('- ' + w.text); }); lines.push(''); }
    if ((state.relics['8'].letters || []).length) { lines.push('## 星笺信箱'); lines.push(''); state.relics['8'].letters.forEach(function (l) { lines.push('### 致 ' + l.to); lines.push(''); lines.push(l.text); lines.push(''); }); }
    if ((r10.futureLetters || []).length) { lines.push('## 给未来的信'); lines.push(''); r10.futureLetters.forEach(function (l) { lines.push('### 写于 ' + new Date(l.at).toLocaleDateString('zh-CN')); lines.push(''); lines.push(l.text); lines.push(''); }); }
    const notes = state.free.notes || [];
    if (notes.length) { lines.push('## 抄下的星笺'); lines.push(''); notes.forEach(function (n) { lines.push('### ' + n.title); lines.push(''); (n.lines || []).forEach(function (l) { lines.push('> ' + l); }); lines.push(''); }); }
    const readRadio = state.free.radioRead || [];
    if (readRadio.length) { lines.push('## 已收进今晚的电台'); lines.push(''); readRadio.forEach(function (id) { const r = radioData.find(function (x) { return x.id === id; }); if (r) lines.push('- 第 ' + r.no + ' 封 · ' + r.title); }); lines.push(''); }
    const kept = keptQuotes();
    if (kept.length) { lines.push('## 拾光集'); lines.push(''); kept.forEach(function (q) { lines.push('> ' + q.text); lines.push(''); lines.push('— 第' + CN_NUMS[q.nightId] + '夜 · ' + (q.source || q.nightTitle || '') + ' · ' + new Date(q.at).toLocaleString('zh-CN')); lines.push(''); }); }
    lines.push('---'); lines.push(''); lines.push('*' + chapters[9].finish.relicLine + '*'); lines.push('');
    return lines.join('\n');
  }
  function exportBackup() { const payload = { format: 'nocturne-coronation-backup', version: 1, exportedAt: new Date().toISOString(), state: state }; A.downloadText(JSON.stringify(payload, null, 2), '鎏金星穹备份-' + safeFileName(state.profile.name) + '.json', 'application/json;charset=utf-8'); toast('星图备份已导出。'); }
  function exportJournalMd() { A.downloadText(buildJournalMarkdown(), '鎏金星穹手帐-' + safeFileName(state.profile.name) + '.md', 'text/markdown;charset=utf-8'); toast('手帐已导出为 Markdown 文件。'); }
  async function importFromFile(file) {
    try {
      if (!file) return false;
      const text = await file.text(); const parsed = JSON.parse(text); const incoming = parsed && parsed.state ? parsed.state : parsed;
      if (!incoming || typeof incoming !== 'object' || !incoming.profile || !incoming.relics) throw new Error('bad backup');
      const merged = mergeDeep(defaultState(), incoming);
      if (!merged.profile.name || !merged.profile.birthDate) throw new Error('missing profile');
      merged.profile.name = String(merged.profile.name).slice(0, 24); merged.profile.dedicatedBy = String(merged.profile.dedicatedBy || site.defaultDedication).slice(0, 30);
      if (!parseISODate(merged.profile.birthDate)) merged.profile.birthDate = todayISO(); merged.profile.configured = true;
      const ok = await confirmDialog({ title: '用这份备份覆盖当前星图？', text: '当前的进度、星笺与收藏会被这份备份替换。名字、生日与体验设置也会随之更新。', ok: '导入并继续', cancel: '先不导入' });
      if (!ok) return false;
      state = merged; saveState(); applySettings(); closeDrawer(); updateChrome();
      if (location.hash === '#/home' || location.hash === '' || !location.hash) handleRoute(true); else go('#/home');
      setTimeout(function () { toast('星图已从备份中重建。欢迎回来，' + state.profile.name + '。'); }, 300);
      return true;
    } catch (err) { toast('这份备份无法读取。请确认它是由本作品导出的 JSON 文件。'); return false; }
  }
  function resetProgressFlow() {
    confirmDialog({ title: '重置整段旅程？', text: '十夜的进度、星笺、收藏与已沉浸时间都会清空；名字、生日与设置会保留。这个动作无法撤回。', ok: '清空并重新开始', cancel: '保留我的星图' }).then(function (ok) {
      if (!ok) return;
      const fresh = defaultState(); fresh.profile = clone(state.profile); fresh.settings = clone(state.settings); fresh.visits = state.visits; fresh.lastVisit = state.lastVisit;
      state = fresh; saveState(); applySettings(); closeDrawer(); updateChrome(); handleRoute(true); setTimeout(function () { toast('旅程已重新开始。星穹仍是你的。'); }, 150);
    });
  }
  function renderJournal() {
    document.body.classList.remove('is-threshold'); audio.setMode('journal');
    const done = doneCount(), chars = totalJournalChars(), oil = oilCount();
    const kept = keptQuotes();
    const relicCount = state.relics['2'].memories.length + state.relics['4'].ambers.length + Object.keys(state.relics['7'].dreams || {}).length + (state.relics['8'].letters || []).length + Object.keys(state.relics['5'].doors || {}).length + kept.length;
    const entries = [];
    chapters.forEach(function (c) { c.journal.forEach(function (jp) { const v = (state.journals[c.id + ':' + jp.id] || '').trim(); if (v) entries.push({ c: c, jp: jp, text: v }); }); });
    const footprints = chapters.map(function (c) { const pr = state.progress[String(c.id)] || {}; return '<a class="footprint' + (pr.completed ? ' is-done' : '') + (pr.visited ? ' is-visited' : '') + '" href="#/night/' + c.id + '" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';"><span class="footprint-no">' + c.roman + '</span><span class="footprint-emblem">' + A.icon(NIGHT_ICONS[c.id - 1], 'emblem-svg') + '</span><strong>' + c.title + '</strong><small>' + (pr.completed ? '已礼成' : (pr.visited ? '已到访' : '等待开启')) + '</small></a>'; }).join('');
    const relicRows = chapters.map(function (c) { const pr = state.progress[String(c.id)] || {}; return '<a class="relic-row reveal" href="#/night/' + c.id + '"><span class="relic-row-icon" style="--na:' + c.palette.a + ';--nb:' + c.palette.b + ';">' + A.icon(NIGHT_ICONS[c.id - 1], 'emblem-svg') + '</span><span class="relic-row-main"><strong>' + c.finish.relic + '<em>第' + CN_NUMS[c.id] + '夜 · ' + c.theme + '</em></strong><small>' + esc(relicText(c.id)) + '</small></span><span class="relic-row-state' + (pr.completed ? ' is-lit' : '') + '">' + (pr.completed ? '✦ 已点亮' : '未礼成') + '</span></a>'; }).join('');
    const notes = state.free.notes || [], wishes = state.relics['10'].wishes || [], letters = state.relics['8'].letters || [], futures = state.relics['10'].futureLetters || [];
    function fold(title, count, body) { return '<details class="journal-fold reveal"><summary><span>' + title + '</span><span class="fold-count">' + count + '</span></summary><div class="fold-body">' + (body || '<p class="fold-empty">这里还空着。</p>') + '</div></details>'; }
    const notesBody = notes.map(function (n) { return '<div class="fold-note"><span class="eyebrow">' + esc(n.kicker || '星笺') + '</span><h4>' + esc(n.title) + '</h4>' + (n.lines || []).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>'; }).join('');
    const wishBody = wishes.map(function (w) { return '<p class="fold-line">✦ ' + esc(w.text) + '</p>'; }).join('');
    const letterBody = letters.map(function (l) { return '<div class="fold-note"><span class="eyebrow">致 ' + esc(l.to) + ' · ' + new Date(l.at).toLocaleDateString('zh-CN') + '</span><p>' + esc(l.text) + '</p></div>'; }).join('');
    const futureBody = futures.map(function (f) { return '<div class="fold-note"><span class="eyebrow">写于 ' + new Date(f.at).toLocaleDateString('zh-CN') + '</span><p>' + esc(f.text) + '</p></div>'; }).join('');
    const quoteCards = kept.map(function (q) {
      return '<figure class="kept-quote reveal"><blockquote>“' + esc(q.text) + '”</blockquote><figcaption><span class="kept-quote-src">第' + CN_NUMS[q.nightId] + '夜 · ' + esc(q.source || q.nightTitle || '书页') + '</span><a class="kept-quote-go" href="#/night/' + q.nightId + '">回到那一页</a><button type="button" class="kept-quote-remove" data-remove-quote="' + esc(q.id) + '">放回书页</button></figcaption></figure>';
    }).join('');
    app.innerHTML = [
      '<div class="page journal-page">',
      '  <header class="journal-hero"><div class="container">',
      '    <a class="free-back" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '回到星图</a>',
      '    <div class="eyebrow">TRAVEL JOURNAL · 星穹手帐</div><h1>你走过的光，<br><em>都在这里。</em></h1>',
      '    <p>这是 ' + esc(state.profile.name) + ' 的个人星图。所有星笺、遗物、愿望与信，只留在这台设备的浏览器中。你随时可以带走它们，或只是回来坐一会儿。</p>',
      '  </div></header>',
      '  <div class="container journal-container">',
      '    <section class="journal-stats">',
      '      <div class="stat-card reveal"><span class="stat-label">星火</span><strong class="stat-num">' + done + '<small> / 10</small></strong><div class="stat-bar"><i style="width:' + (done * 10) + '%"></i></div><small>十座灯楼 · 约 ' + fmtMinutes(site.totalMinutes) + (oil ? ' · 灯油 ' + oil + ' 滴' : '') + '</small></div>',
      '      <div class="stat-card reveal"><span class="stat-label">沉浸时间</span><strong class="stat-num stat-num--text">' + formatActive(state.activeTimeSec) + '</strong><small>只计算你真正打开这座星穹的时间</small></div>',
      '      <div class="stat-card reveal"><span class="stat-label">星笺</span><strong class="stat-num">' + chars + '<small> 字</small></strong><small>' + entries.length + ' 张写过的星笺</small></div>',
      '      <div class="stat-card reveal"><span class="stat-label">收藏与回声</span><strong class="stat-num">' + relicCount + '<small> 件</small></strong><small>记忆 · 琥珀 · 梦 · 门 · 信 · 拾光</small></div>',
      '    </section>',
      '    <section class="journal-block"><div class="journal-block-head reveal"><div><span class="eyebrow">FOOTPRINTS · 十夜足迹</span><h2>你的星图</h2></div><span class="journal-block-note">点击任意一夜，重新回去</span></div><div class="footprint-grid reveal">' + footprints + '</div></section>',
      '    <section class="journal-block"><div class="journal-block-head reveal"><div><span class="eyebrow">RELICS · 星火与遗物</span><h2>你带回来的光</h2></div></div><div class="relic-list">' + relicRows + '</div></section>',
      '    <section class="journal-block"><div class="journal-block-head reveal"><div><span class="eyebrow">WORDS · 星笺</span><h2>你写给自己的话</h2></div><span class="journal-block-note">' + entries.length + ' 张 · 共 ' + chars + ' 字</span></div>',
      entries.length ? entries.map(function (e) { return '<article class="journal-entry reveal"><div class="journal-entry-head"><span class="journal-entry-night" style="--na:' + e.c.palette.a + ';">第' + CN_NUMS[e.c.id] + '夜 · ' + e.c.title + '</span><span>' + e.jp.label + '</span></div><h3>' + esc(e.jp.prompt) + '</h3><p>' + esc(e.text) + '</p></article>'; }).join('') : '<div class="journal-empty reveal"><p>还没有写下的星笺。第一夜的那张纸，正在等你落下第一行字。</p><a class="btn btn--ghost btn--sm" href="#/night/1">前往第一夜 ' + A.icon('arrow', 'btn-arrow') + '</a></div>',
      '    </section>',
      '    <section class="journal-block journal-keepsakes"><div class="journal-block-head reveal"><div><span class="eyebrow">LENT LIGHT · 拾光集</span><h2>你从书页里带走的句子</h2></div><span class="journal-block-note">' + (kept.length ? kept.length + ' 句 · 在任意一夜划选书页即可收藏' : '在任意一夜划选书页里的句子，点「拾起这一句」') + '</span></div>',
      kept.length ? '<div class="kept-wall">' + quoteCards + '</div>' : '<div class="journal-empty reveal"><p>还没有拾起的句子。在任意一夜的阅读里，用鼠标或手指划选一句话，点「拾起这一句」，它就会来到这里，并一路陪你到第十夜。</p><a class="btn btn--ghost btn--sm" href="#/night/1">去第一夜的书页 ' + A.icon('arrow', 'btn-arrow') + '</a></div>',
      '    </section>',
      '    <section class="journal-block"><div class="journal-block-head reveal"><div><span class="eyebrow">KEEPSAKES · 愿望与信</span><h2>那些被认真说出口的心事</h2></div></div>',
      fold('抄下的星笺', notes.length, notesBody), fold('生日愿望', wishes.length, wishBody), fold('星笺信箱 · 不寄出的信', letters.length, letterBody), fold('写给未来的信', futures.length, futureBody),
      '    </section>',
      '    <section class="journal-block journal-backup"><div class="journal-block-head reveal"><div><span class="eyebrow">TAKE IT WITH YOU · 备份与带走</span><h2>你的星图，始终属于你</h2></div></div>',
      '      <div class="backup-actions reveal"><button class="btn btn--gold btn--sm" id="journalMd" type="button">导出手帐 Markdown</button><button class="btn btn--ghost btn--sm" id="journalJson" type="button">导出星图备份 JSON</button><label class="btn btn--ghost btn--sm file-btn">导入星图备份<input id="journalImport" type="file" accept="application/json,.json"></label><a class="btn btn--ghost btn--sm" href="#/threshold/edit">改写名字与生日</a><button class="btn btn--text btn--danger btn--sm" id="journalReset" type="button">重置旅程</button></div>',
      '      <p class="backup-note">导入备份会覆盖当前进度；导出的文件不包含任何账号或网络信息。你的故事不会被上传到任何地方。</p>',
      '    </section>',
      '  </div>',
      '  <div class="journal-footer">“' + esc(chapters[9].finish.relicLine) + '”<br><a href="#/home">回到星图</a> · <a href="#/codex">展读星穹志</a></div>',
      '</div>'
    ].join('');
    document.getElementById('journalMd').addEventListener('click', exportJournalMd);
    document.getElementById('journalJson').addEventListener('click', exportBackup);
    document.getElementById('journalImport').addEventListener('change', function (ev) { const f = ev.target.files && ev.target.files[0]; importFromFile(f); ev.target.value = ''; });
    document.getElementById('journalReset').addEventListener('click', resetProgressFlow);
    app.querySelectorAll('[data-remove-quote]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-remove-quote');
        const y = window.scrollY, x = window.scrollX;
        state.free.keptQuotes = keptQuotes().filter(function (q) { return q.id !== id; });
        saveState();
        renderJournal();
        try { window.scrollTo({ top: y, left: x, behavior: 'instant' }); } catch (e) { window.scrollTo(x, y); }
        toast('这一句已放回书页。');
      });
    });
    setupReveals();
  }

  /* ============================================================
     抽屉：导航与设置
     ============================================================ */
  function closeDrawer() {
    if (!drawerOpen) return; drawerOpen = false; drawerRoot.innerHTML = ''; menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('drawer-open');
    if (lastFocusBeforeDrawer && lastFocusBeforeDrawer.focus) { try { lastFocusBeforeDrawer.focus(); } catch (e) {} } lastFocusBeforeDrawer = null;
  }
  function openDrawer() {
    if (drawerOpen) return;
    closeLampRiver(true);
    hideKeepPill();
    lastFocusBeforeDrawer = document.activeElement;
    const done = doneCount();
    drawerRoot.innerHTML = [
      '<div class="drawer-backdrop" data-drawer-close></div>',
      '<aside class="drawer" role="dialog" aria-modal="true" aria-label="星图导航与体验设置">',
      '  <div class="drawer-head"><div><span class="eyebrow">ATLAS & SETTINGS</span><h2>星图导航</h2></div><button class="icon-btn drawer-close" id="drawerClose" type="button" aria-label="关闭导航">' + A.icon('close', 'icon') + '</button></div>',
      '  <div class="drawer-scroll">',
      '    <nav class="drawer-nav" aria-label="星图导航">',
      '      <button type="button" data-home-section="hero"><span>00</span><strong>封面</strong><small>回到那片为你亮起的夜空</small></button>',
      '      <button type="button" data-home-section="prologue"><span>01</span><strong>第一封信</strong><small>一封从潮线寄来的信</small></button>',
      '      <button type="button" data-home-section="world"><span>02</span><strong>世界缘起</strong><small>拾夜城、守灯人与十座灯楼</small></button>',
      '      <button type="button" data-home-section="stars"><span>03</span><strong>十日星图</strong><small>十座灯楼 · 已点亮 ' + done + ' / 10</small></button>',
      '      <button type="button" data-home-section="free"><span>04</span><strong>自由星域</strong><small>诗坊 · 静海 · 夜航电台 · 画布</small></button>',
      '      <button type="button" data-route="#/journal"><span>05</span><strong>星穹手帐</strong><small>星笺、遗物与备份</small></button>',
      '      <button type="button" data-route="#/codex"><span>06</span><strong>星穹志</strong><small>拾夜城的世界书与旧事</small></button>',
      '      <button type="button" data-route="#/threshold/edit"><span>07</span><strong>改写星图</strong><small>修改名字、生日与赠礼人</small></button>',
      '    </nav>',
      '    <section class="drawer-section"><h3>体验设置</h3>',
      '      <label class="switch-row"><span><strong>深度密卷</strong><small>为每一夜多打开一卷更深的文字</small></span><input type="checkbox" id="optDeep"' + (state.settings.deepMode ? ' checked' : '') + '><i class="switch"></i></label>',
      '      <label class="switch-row"><span><strong>减少动态效果</strong><small>让星海与页面过渡变得更安静</small></span><input type="checkbox" id="optMotion"' + (state.settings.reducedMotion ? ' checked' : '') + '><i class="switch"></i></label>',
      '      <label class="range-row"><span><strong>声景音量</strong><small id="volLabel">' + Math.round(state.settings.volume * 100) + '%</small></span><input type="range" id="optVolume" min="0" max="100" step="1" value="' + Math.round(state.settings.volume * 100) + '"></label>',
      '      <div class="drawer-fullscreen"><button class="btn btn--ghost btn--sm" id="optFocusMode" type="button">沉浸阅读模式</button><small>只在某一夜中可用；按 <kbd>F</kbd> 或 <kbd>Esc</kbd> 收起书页。</small></div>',
      '      <div class="drawer-fullscreen"><button class="btn btn--ghost btn--sm" id="optFullscreen" type="button">' + (document.fullscreenElement ? '退出全屏' : '进入全屏沉浸') + '</button><small>隐藏浏览器边框，只留星穹与你。</small></div>',
      '    </section>',
      '    <section class="drawer-section"><h3>数据与星图</h3>',
      '      <div class="drawer-data-actions"><button class="btn btn--ghost btn--sm" id="drawerExport" type="button">导出星图 JSON</button><label class="btn btn--ghost btn--sm file-btn">导入星图备份<input id="drawerImport" type="file" accept="application/json,.json"></label></div>',
      '      <button class="drawer-danger" id="drawerReset" type="button">重置旅程（保留名字与生日）</button>',
      '      <p class="drawer-note">你的名字是「' + esc(state.profile.name) + '」，生日是 ' + esc(fmtDateFull(state.profile.birthDate)) + '。所有内容只保存在这台设备的浏览器里。<br>键盘提示：按 <kbd>M</kbd> 开关声景，按 <kbd>F</kbd> 沉浸阅读，按 <kbd>Esc</kbd> 关闭面板。</p>',
      '    </section>',
      '  </div>',
      '</aside>'
    ].join('');
    drawerOpen = true; menuBtn.setAttribute('aria-expanded', 'true'); document.body.classList.add('drawer-open');
    const closeBtn = document.getElementById('drawerClose'); if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 40);
    drawerRoot.querySelector('[data-drawer-close]').addEventListener('click', closeDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    drawerRoot.querySelectorAll('[data-home-section]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sec = b.getAttribute('data-home-section'); closeDrawer();
        if (currentRoute.page === 'home') scrollToSection(sec); else { pendingScroll = sec; location.hash = '#/home'; }
      });
    });
    drawerRoot.querySelectorAll('[data-route]').forEach(function (b) { b.addEventListener('click', function () { const r = b.getAttribute('data-route'); closeDrawer(); go(r); }); });
    const deep = document.getElementById('optDeep'), motion = document.getElementById('optMotion'), vol = document.getElementById('optVolume'), volLabel = document.getElementById('volLabel');
    deep.addEventListener('change', function () { state.settings.deepMode = deep.checked; saveState(); applySettings(); toast(deep.checked ? '深层密卷已展开。愿意的话，往更深处再坐一会儿。' : '深层密卷已收起。四卷正文仍在这里。'); });
    motion.addEventListener('change', function () { state.settings.reducedMotion = motion.checked; saveState(); applySettings(); toast(motion.checked ? '动态效果已减少。星海会变得更安静。' : '动态效果已恢复。让星辰重新流动起来。'); });
    vol.addEventListener('input', function () { state.settings.volume = Number(vol.value) / 100; volLabel.textContent = vol.value + '%'; audio.volume = state.settings.volume; audio.setVolume(state.settings.volume); if (state.settings.sound) { audio.enabled = true; if (!audio.ctx) audio.unlock().catch(function () {}); } saveState(); });
    const fsBtn = document.getElementById('optFullscreen');
    if (fsBtn) fsBtn.addEventListener('click', async function () {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
        else throw new Error('unsupported');
        closeDrawer();
      } catch (e) { toast('这个浏览器暂时不允许进入全屏，可以按 F11 试试。'); }
    });
    const focusBtn = document.getElementById('optFocusMode');
    if (focusBtn) focusBtn.addEventListener('click', function () {
      if (currentRoute.page === 'night') { closeDrawer(); setFocusMode(true); }
      else toast('先进拾夜城，走进任意一夜，再打开沉浸阅读。');
    });
    document.getElementById('drawerExport').addEventListener('click', exportBackup);
    document.getElementById('drawerImport').addEventListener('change', function (ev) { const f = ev.target.files && ev.target.files[0]; importFromFile(f); ev.target.value = ''; });
    document.getElementById('drawerReset').addEventListener('click', function () { closeDrawer(); resetProgressFlow(); });
  }

  /* ============================================================
     星穹志 · 拾夜城世界书
     ============================================================ */
  function renderCodex() {
    document.body.classList.remove('is-threshold'); audio.setMode('journal');
    if (!X) { renderNotFound(); return; }
    const done = doneCount();
    function unlocked(id) { const p = state.progress[String(id)]; return !!(p && p.completed); }
    let selected = 1;
    for (let i = 1; i <= 10; i++) if (unlocked(i)) selected = i;
    function pathD() {
      const ns = X.map.nodes; let d = 'M ' + ns[0].x + ' ' + ns[0].y;
      for (let i = 1; i < ns.length; i++) {
        const a = ns[i - 1], b = ns[i], mid = ((a.y + b.y) / 2).toFixed(1);
        d += ' C ' + a.x + ' ' + mid + ', ' + b.x + ' ' + mid + ', ' + b.x + ' ' + b.y;
      }
      return d;
    }
    function towerDetailHTML(id) {
      const t = X.towers.find(function (x) { return x.id === id; }); if (!t) return '';
      const lit = unlocked(id);
      return [
        '<div class="codex-tower-top"><span class="eyebrow">TOWER ' + t.roman + ' · ' + esc(t.theme) + '</span><span class="codex-tower-state' + (lit ? ' is-lit' : '') + '">' + (lit ? '✦ 已点亮' : '门仍闭着') + '</span></div>',
        '<h3>' + esc(t.name) + '</h3>',
        '<p class="codex-tower-epi">' + esc(t.epigraph) + '</p>',
        lit ? '<div class="codex-tower-body">' + t.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' : '<p class="codex-tower-locked">这座楼的门仍闭着。完成第' + CN_NUMS[id] + '夜并礼成之后，楼志会在这里展开。</p>',
        '<div class="codex-tower-foot"><span class="codex-artifact-label">楼中一物</span><span class="codex-artifact">' + esc(lit ? t.artifact : '？？？') + '</span></div>',
        '<blockquote class="codex-whisper"><span>闻灯说</span><p>' + esc(t.whisper) + '</p></blockquote>'
      ].join('');
    }
    const mapNodes = X.map.nodes.map(function (n) {
      return '<button type="button" class="codex-node' + (unlocked(n.id) ? ' is-lit' : '') + (n.id === selected ? ' is-active' : '') + '" data-tower="' + n.id + '" style="left:' + n.x + '%;top:' + n.y + '%;" aria-label="' + esc(n.tower) + ' · ' + esc(n.theme) + ' · ' + (unlocked(n.id) ? '已点亮' : '尚未点亮') + '" aria-pressed="' + (n.id === selected ? 'true' : 'false') + '"><i>' + n.id + '</i><span>' + esc(n.tower) + '</span></button>';
    }).join('');
    const castHTML = X.cast.map(function (p) {
      return '<article class="codex-person reveal"><div class="codex-person-head"><span class="codex-person-sigil" style="--ca:' + p.tone + '">' + esc(p.sigil) + '</span><div><h3>' + esc(p.name) + '</h3><span>' + esc(p.role) + '</span></div></div>' + p.text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</article>';
    }).join('');
    const artifactHTML = X.artifacts.map(function (a) {
      return '<article class="codex-relic reveal"><span class="codex-relic-sigil" aria-hidden="true">' + esc(a.sigil) + '</span><h3>' + esc(a.name) + '</h3><p>' + esc(a.text) + '</p></article>';
    }).join('');
    const glossaryHTML = X.glossary.map(function (g) { return '<div><dt>' + esc(g.term) + '</dt><dd>' + esc(g.text) + '</dd></div>'; }).join('');
    let afterwordHTML;
    if (done === 10) {
      afterwordHTML = '<span class="eyebrow">' + esc(X.afterword.kicker) + '</span><h2>' + esc(X.afterword.title) + '</h2><div class="codex-afterword-body">' + X.afterword.paragraphs.map(function (p, i) { return '<p' + (i === 0 ? ' class="dropcap"' : '') + '>' + esc(p) + '</p>'; }).join('') + '</div>';
    } else {
      afterwordHTML = '<div class="codex-sealed"><span class="codex-sealed-mark" aria-hidden="true">' + A.icon('lock', 'emblem-svg') + '</span><span class="eyebrow">THE LAST LEAF · 封存的一页</span><h2>最后一页，仍封着</h2><p>当十座灯楼都亮过，潮退之后的字迹才会在这里显出。</p><div class="codex-sealed-bar"><i style="width:' + (done * 10) + '%"></i></div><small>已点亮 ' + done + ' / 10 座灯楼</small></div>';
    }
    app.innerHTML = [
      '<div class="page codex-page">',
      '  <header class="codex-hero"><div class="container">',
      '    <a class="free-back" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '回到星图</a>',
      '    <div class="eyebrow">' + esc(X.kicker) + '</div>',
      '    <h1>' + esc(X.title) + '</h1>',
      '    <p class="codex-hero-sub">' + esc(X.subtitle) + '</p>',
      '    <p class="codex-lead">' + esc(X.lead) + '</p>',
      '    <div class="codex-hero-meta"><span>' + A.icon('spark', 'inline-icon') + '已展读 ' + done + ' / 10 座灯楼</span><span>' + A.icon('feather', 'inline-icon') + '一卷退潮时才显字的城志</span><a href="#/journal">前往手帐 ' + A.icon('arrow', 'inline-icon') + '</a></div>',
      '  </div></header>',
      '  <div class="container codex-container">',
      '    <section class="codex-block codex-origin reveal">',
      '      <div class="codex-block-head"><span class="eyebrow">' + esc(X.origin.kicker) + '</span><h2>' + esc(X.origin.title) + '</h2></div>',
      '      <div class="codex-origin-body">' + X.origin.paragraphs.map(function (p, i) { return '<p' + (i === 0 ? ' class="dropcap"' : '') + '>' + esc(p) + '</p>'; }).join('') + '</div>',
      '    </section>',
      '    <section class="codex-block codex-map-section reveal">',
      '      <div class="codex-block-head"><span class="eyebrow">' + esc(X.map.kicker) + '</span><h2>' + esc(X.map.title) + '</h2><p>' + esc(X.map.intro) + '</p></div>',
      '      <div class="codex-atlas">',
      '        <div class="codex-map-wrap">',
      '          <div class="codex-map" id="codexMap">',
      '            <span class="codex-map-water">THE CITY OF GATHERED NIGHTS</span><span class="codex-map-compass" aria-hidden="true">N</span>',
      '            <svg class="codex-map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + pathD() + '" /></svg>',
      mapNodes,
      '          </div>',
      '          <p class="codex-map-caption">' + A.icon('compass', 'inline-icon') + '点一座楼，读它的旧事。暗着的楼，等你在对应的夜晚亲自点亮。</p>',
      '        </div>',
      '        <aside class="codex-tower-detail" id="codexTowerDetail" aria-live="polite">' + towerDetailHTML(selected) + '</aside>',
      '      </div>',
      '    </section>',
      '    <section class="codex-block reveal">',
      '      <div class="codex-block-head"><span class="eyebrow">CAST · 城中的故人</span><h2>守灯的人，造城的人，偷灯芯的鸟</h2></div>',
      '      <div class="codex-cast-grid">' + castHTML + '</div>',
      '    </section>',
      '    <section class="codex-block reveal">',
      '      <div class="codex-block-head"><span class="eyebrow">ARTIFACTS · 随身旧物</span><h2>每一夜，闻灯都会在你手里留点什么</h2></div>',
      '      <div class="codex-relic-grid">' + artifactHTML + '</div>',
      '    </section>',
      '    <section class="codex-block reveal">',
      '      <div class="codex-block-head"><span class="eyebrow">GLOSSARY · 拾夜小词典</span><h2>若你忘了某个词的意思</h2></div>',
      '      <dl class="codex-glossary">' + glossaryHTML + '</dl>',
      '    </section>',
      '    <section class="codex-block codex-afterword' + (done === 10 ? ' is-open' : '') + ' reveal">' + afterwordHTML + '</section>',
      '    <div class="codex-back-row"><a class="btn btn--gold btn--sm" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '回到星图</a><a class="btn btn--ghost btn--sm" href="#/night/1">从明曦楼重新走起</a><a class="btn btn--text btn--sm" href="#/threshold/edit">改写名字与生日</a></div>',
      '  </div>',
      '</div>'
    ].join('');
    const detail = document.getElementById('codexTowerDetail');
    function selectTower(id, silent) {
      selected = id;
      app.querySelectorAll('.codex-node').forEach(function (b) { const on = Number(b.dataset.tower) === id; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (detail) detail.innerHTML = towerDetailHTML(id);
      if (!silent && state.settings.sound) audio.chime();
    }
    app.querySelectorAll('.codex-node').forEach(function (b) {
      b.addEventListener('click', function () { selectTower(Number(b.dataset.tower), false); if (window.innerWidth < 900 && detail) detail.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }); });
    });
    setupReveals();
  }

  /* ============================================================
     迷途页
     ============================================================ */
  function renderNotFound() {
    document.body.classList.remove('is-threshold'); audio.setMode('home');
    app.innerHTML = [
      '<div class="page notfound-page"><div class="notfound-inner reveal"><span class="notfound-glyph">✦</span><div class="eyebrow">LOST IN THE FIRMAMENT</div><h1>这片星域，暂时不在星图上。</h1><p>也许是一颗迷路的流星，也许只是地址写错了一个字。没关系——星图仍在原处。</p><div class="exp-controls center-controls"><a class="btn btn--gold" href="#/home">' + A.icon('arrow-left', 'inline-icon') + '回到星图</a><a class="btn btn--ghost" href="#/free/oracle">去星屑诗坊坐一会儿</a></div></div></div>'
    ].join('');
    setupReveals();
  }

  /* ============================================================
     路由
     ============================================================ */
  let routeInitializing = true;
  function handleRoute(force) {
    if (!state.profile.configured) {
      currentRoute = { page: 'threshold', edit: false };
      if (focusMode) setFocusMode(false, true);
      cleanupPage(); closeDrawer();
      renderThreshold(false); updateChrome(); scrollTopInstant(); return;
    }
    let r = parseHash();
    if (r.page === 'threshold' && !r.edit) r = { page: 'home' };
    if (r.page === 'free' && ['oracle', 'breath', 'radio', 'canvas'].indexOf(r.kind) < 0) r = { page: 'free', kind: 'oracle' };
    currentRoute = r;
    if (focusMode) setFocusMode(false, true);
    closeLampRiver(true);
    hideKeepPill();
    cleanupPage(); if (activeModal) closeActiveModal(false); closeDrawer();
    document.body.classList.remove('is-threshold');
    let ok = true;
    try {
      if (r.page === 'home') renderHome();
      else if (r.page === 'threshold') renderThreshold(true);
      else if (r.page === 'night') renderNight(r.id);
      else if (r.page === 'journal') renderJournal();
      else if (r.page === 'codex') renderCodex();
      else if (r.page === 'free') renderFree(r.kind);
      else renderNotFound();
    } catch (err) {
      ok = false; console.error('[星穹路由错误]', err);
      app.innerHTML = '<div class="page error-page"><div class="error-inner"><span class="eyebrow">A SMALL ECLIPSE</span><h1>一颗流星暂时遮住了页面。</h1><p>请刷新或回到星图再试一次。你的星笺与进度仍在浏览器里。</p><pre>' + esc(String(err && err.message || err)) + '</pre><div class="exp-controls center-controls"><button class="btn btn--gold" type="button" onclick="location.reload()">重新点亮</button><a class="btn btn--ghost" href="#/home">回到星图</a></div></div></div>';
    }
    updateChrome();
    if (ok && !routeInitializing && state.settings.sound && audio.ready && r.page !== 'night') { try { audio.pageTurn(); } catch (e) {} }
    if (ok) {
      const target = pendingScroll; pendingScroll = null;
      if (target) { requestAnimationFrame(function () { setTimeout(function () { scrollToSection(target, true); }, 80); }); }
      else scrollTopInstant();
    }
    if (!routeInitializing) { try { app.focus({ preventScroll: true }); } catch (e) {} }
    routeInitializing = false;
  }

  /* ============================================================
     全局事件与启动
     ============================================================ */
  app.addEventListener('click', function (e) {
    const sc = e.target.closest('[data-scroll]'); if (sc && app.contains(sc)) { e.preventDefault(); scrollToSection(sc.getAttribute('data-scroll')); return; }
    if (e.target.closest('.js-open-drawer')) { openDrawer(); return; }
    if (e.target.closest('.brand') && currentRoute.page === 'home') { e.preventDefault(); window.scrollTo({ top: 0, behavior: scrollBehavior() }); }
  });
  soundBtn.addEventListener('click', function () { setSound(!state.settings.sound); });
  menuBtn.addEventListener('click', function () { if (drawerOpen) closeDrawer(); else openDrawer(); });
  if (starCountEl) starCountEl.addEventListener('click', function (e) { e.preventDefault(); toggleLampRiver(); });
  document.addEventListener('click', function (e) {
    if (!lampRiverOpen) return;
    const t = e.target;
    if (t && t.closest && (t.closest('#lampRiverRoot') || t.closest('#starCount'))) return;
    closeLampRiver();
  });
  if (keepPill) {
    keepPill.addEventListener('pointerdown', function () { keepPressing = true; });
    window.addEventListener('pointerup', function () { if (keepPressing) setTimeout(function () { keepPressing = false; }, 350); });
    window.addEventListener('pointercancel', function () { keepPressing = false; });
    keepPill.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!activeKeep) return;
      const k = activeKeep, list = state.free.keptQuotes || (state.free.keptQuotes = []);
      const dup = list.some(function (q) { return q.text === k.text && q.nightId === k.nightId && q.source === k.source; });
      if (!dup) {
        list.push({ id: 'q' + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36), text: k.text, nightId: k.nightId, nightTitle: k.nightTitle, tower: k.tower, source: k.source, at: new Date().toISOString() });
        saveState();
      }
      activeKeep = null;
      keepPill.classList.add('is-saved');
      if (keepPillText) keepPillText.textContent = dup ? '已在拾光集里 ✓' : '已收入拾光集 ✓';
      if (!dup) {
        if (state.settings.sound) audio.sparkle();
        toast('这一句已收入拾光集。它会陪你到最后一夜。');
      } else toast('这一句已经在你的拾光集里了。');
      try { window.getSelection().removeAllRanges(); } catch (err) {}
      if (keepHideTimer) clearTimeout(keepHideTimer);
      keepHideTimer = setTimeout(function () { if (keepPill) { keepPill.hidden = true; keepPill.classList.remove('is-saved', 'is-below'); } keepHideTimer = null; }, 1200);
    });
  }
  window.addEventListener('hashchange', function () { handleRoute(false); });
  window.addEventListener('keydown', onGlobalKeydown);
  document.addEventListener('pointerdown', onFirstGesture, { capture: true, once: true });
  document.addEventListener('keydown', onFirstGesture, { capture: true, once: true });
  window.addEventListener('scroll', function () { if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 28); }, { passive: true });
  window.addEventListener('pointermove', function (e) {
    if (!cursorGlow) return;
    cursorGlow.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    cursorGlow.classList.add('is-visible');
  }, { passive: true });
  document.addEventListener('pointerleave', function () { if (cursorGlow) cursorGlow.classList.remove('is-visible'); });

  // 只计算真正打开页面的时间；隐藏标签页后不计入
  let lastActiveAt = Date.now(), lastActiveSave = 0;
  function activeTick() {
    const now = Date.now(); const hidden = document.hidden || currentRoute.page === 'threshold' || !state.profile.configured;
    if (!hidden && now - lastActiveAt < 65000) { const add = Math.min(20, Math.round((now - lastActiveAt) / 1000)); if (add > 0) { state.activeTimeSec = (state.activeTimeSec || 0) + add; if (now - lastActiveSave > 60000) { saveState(); lastActiveSave = now; } } }
    lastActiveAt = now;
  }
  setInterval(activeTick, 15000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { activeTick(); saveState(); } lastActiveAt = Date.now(); });
  window.addEventListener('beforeunload', function () { activeTick(); saveState(); });

  // 首次启动
  if (reduceQuery && reduceQuery.matches && !safeGet(STORAGE_KEY)) { state.settings.reducedMotion = true; }
  audio.volume = state.settings.volume; audio.enabled = !!state.settings.sound; audio.setVolume(state.settings.volume);
  applySettings(); updateChrome();
  const rawHash = String(location.hash || '').replace(/^#\/?/, '');
  if (!state.profile.configured) {
    if (rawHash) { try { history.replaceState(null, '', '#/threshold'); } catch (e) { location.hash = '#/threshold'; } }
    handleRoute(true);
  } else if (!rawHash) {
    try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    handleRoute(true);
  } else {
    handleRoute(true);
  }

  window.__NOCTURNE__ = { get state() { return state; }, version: '1.0', toast: toast, go: go, handleRoute: handleRoute };
})();
