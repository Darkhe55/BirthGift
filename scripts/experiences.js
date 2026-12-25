/* 鎏金星穹 · 互动体验（核心 + 第一至第五夜）
   每个星室都只依赖浏览器原生 API；所有文字与画面均在本机生成。 */
(function () {
  'use strict';
  const A = window.NArt;
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtDateCN(iso) {
    if (!iso) return '';
    const p = String(iso).split('-');
    if (p.length < 3) return iso;
    return Number(p[1]) + '月' + Number(p[2]) + '日';
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function relYear(dateStr) {
    if (!dateStr) return null;
    const m = String(dateStr).match(/^(\d{4})/);
    return m ? Number(m[1]) : null;
  }

  const cleanups = [];
  const registry = {};
  function onCleanup(fn) { cleanups.push(fn); }
  function cleanupAll() {
    while (cleanups.length) {
      const fn = cleanups.pop();
      try { fn(); } catch (e) { /* 清理永不打断旅程 */ }
    }
  }
  function register(id, fn) { registry[id] = fn; }
  function mount(id, root, ctx) {
    const fn = registry[id];
    if (!fn) { root.innerHTML = '<p class="exp-missing">这间星室暂时隐藏在星云之后。</p>'; return; }
    fn(root, ctx);
  }

  /* ============================================================
     第一夜 · 初光画布
     ============================================================ */
  register('first-light', function (root, ctx) {
    const pal = ctx.chapter.palette;
    root.innerHTML = [
      '<div class="exp exp-light" data-exp="first-light">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 初光画布</span><span class="exp-top-note" id="lightPct">已点亮 0%</span></div>',
      '  <div class="light-stage" id="lightStage">',
      '    <canvas id="lightCanvas" aria-label="一片等待被光点亮的黑暗画布，按住并拖动即可擦出光"></canvas>',
      '    <div class="stage-hint" id="lightHint"><span class="hint-dot"></span>按住并拖动，在黑暗里划出第一道光</div>',
      '  </div>',
      '  <div class="exp-controls">',
      '    <button class="btn btn--gold btn--sm" id="lightAuto" type="button">让光自行生长</button>',
      '    <button class="btn btn--ghost btn--sm" id="lightReset" type="button">回到太初</button>',
      '    <button class="btn btn--ghost btn--sm" id="lightSave" type="button">封存此帧</button>',
      '  </div>',
      '  <p class="exp-caption">光没有欠你一个解释。它只是先亮了，然后你看见了它。你划过的每一道痕迹，都会留在这片星云里。</p>',
      '</div>'
    ].join('');
    const canvas = $('#lightCanvas', root), stage = $('#lightStage', root);
    const pctEl = $('#lightPct', root), hint = $('#lightHint', root);
    const c2d = canvas.getContext('2d');
    const nebula = document.createElement('canvas'), veil = document.createElement('canvas');
    let nctx, vctx, W = 0, H = 0, DPR = 1;
    let particles = [], drawing = false, lastPt = null, auto = null, pct = 0, lastPctCheck = 0, lastSaved = -1, told = false;
    let raf = 0, destroyed = false;
    const rnd = A.seededRandom('firstlight-' + ctx.name);
    const colors = [pal.a, pal.b, '#ff6c9e', '#8c71ff', '#5bc8ff', '#fff1cf'];

    function buildNebula() {
      nctx.clearRect(0, 0, W, H);
      nctx.fillStyle = '#07050e'; nctx.fillRect(0, 0, W, H);
      nctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const cx = W * (0.1 + rnd() * 0.8), cy = H * (0.12 + rnd() * 0.76);
        const rad = Math.min(W, H) * (0.12 + rnd() * 0.26);
        const col = colors[Math.floor(rnd() * colors.length)];
        const g = nctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, A.rgba(col, 0.42)); g.addColorStop(0.4, A.rgba(col, 0.18)); g.addColorStop(1, A.rgba(col, 0));
        nctx.fillStyle = g; nctx.beginPath(); nctx.arc(cx, cy, rad, 0, A.TAU); nctx.fill();
      }
      for (let i = 0; i < 7; i++) {
        const cx = W * (0.28 + rnd() * 0.44), cy = H * (0.3 + rnd() * 0.4);
        const rad = Math.min(W, H) * (0.07 + rnd() * 0.15);
        const g = nctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, 'rgba(255,245,222,.72)'); g.addColorStop(0.25, A.rgba(pal.a, 0.42)); g.addColorStop(1, A.rgba(pal.b, 0));
        nctx.fillStyle = g; nctx.beginPath(); nctx.arc(cx, cy, rad, 0, A.TAU); nctx.fill();
      }
      // 星云尘埃带
      for (let k = 0; k < 7; k++) {
        const x0 = W * (rnd() * 0.4), y0 = H * (0.3 + rnd() * 0.5);
        nctx.beginPath();
        nctx.moveTo(x0, y0);
        nctx.bezierCurveTo(W * (0.3 + rnd() * 0.3), H * rnd(), W * (0.55 + rnd() * 0.3), H * rnd(), W * (0.75 + rnd() * 0.25), H * (rnd() * 0.8));
        nctx.strokeStyle = A.rgba(k % 2 ? pal.a : pal.b, 0.10);
        nctx.lineWidth = 0.8 + rnd() * 1.8;
        nctx.stroke();
      }
      nctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 300; i++) {
        const x = rnd() * W, y = rnd() * H, r = 0.35 + rnd() * 1.35;
        const a = 0.35 + rnd() * 0.6;
        nctx.fillStyle = A.rgba(rnd() < 0.3 ? '#ffe4b5' : '#e8eeff', a);
        nctx.beginPath(); nctx.arc(x, y, r, 0, A.TAU); nctx.fill();
        if (r > 1.3) {
          nctx.strokeStyle = A.rgba('#fff3d6', a * 0.6); nctx.lineWidth = 0.7;
          nctx.beginPath(); nctx.moveTo(x - 5, y); nctx.lineTo(x + 5, y); nctx.moveTo(x, y - 5); nctx.lineTo(x, y + 5); nctx.stroke();
        }
      }
    }
    function buildVeil() {
      vctx.clearRect(0, 0, W, H);
      vctx.globalCompositeOperation = 'source-over';
      const g = vctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#07050d'); g.addColorStop(0.5, '#0c0916'); g.addColorStop(1, '#05040a');
      vctx.fillStyle = g; vctx.fillRect(0, 0, W, H);
      const r2 = A.seededRandom('veil-' + W + '-' + H);
      for (let i = 0; i < 95; i++) {
        vctx.fillStyle = A.rgba(i % 5 === 0 ? '#ffe4b5' : '#dfe7ff', 0.15 + r2() * 0.4);
        vctx.beginPath(); vctx.arc(r2() * W, r2() * H, 0.4 + r2() * 1.0, 0, A.TAU); vctx.fill();
      }
      const vg = vctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      vg.addColorStop(0, 'rgba(25,18,42,0.12)'); vg.addColorStop(1, 'rgba(2,1,6,0.5)');
      vctx.fillStyle = vg; vctx.fillRect(0, 0, W, H);
    }
    function setupLayers(reset) {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(280, Math.round(rect.width)); H = Math.max(200, Math.round(rect.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
      nebula.width = W; nebula.height = H; veil.width = W; veil.height = H;
      nctx = nebula.getContext('2d'); vctx = veil.getContext('2d');
      buildNebula(); buildVeil();
      if (reset) { particles = []; pct = 0; auto = null; drawing = false; lastSaved = -1; told = false; hint.innerHTML = '<span class="hint-dot"></span>按住并拖动，在黑暗里划出第一道光'; hint.style.opacity = 1; pctEl.textContent = '已点亮 0%'; }
    }
    function eraseAt(x, y, big) {
      const rad = Math.min(W, H) * (big ? 0.105 : 0.085);
      vctx.save();
      vctx.globalCompositeOperation = 'destination-out';
      const g = vctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      vctx.fillStyle = g; vctx.beginPath(); vctx.arc(x, y, rad, 0, A.TAU); vctx.fill();
      vctx.restore();
    }
    function spawn(x, y, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * A.TAU, v = 0.3 + Math.random() * 1.8;
        particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.35, life: 1, decay: 0.012 + Math.random() * 0.02, size: 0.9 + Math.random() * 1.9, color: colors[Math.floor(Math.random() * colors.length)] });
      }
    }
    function measure(now) {
      if (now - lastPctCheck < 520) return;
      lastPctCheck = now;
      let clear = 0, total = 0;
      try {
        const d = vctx.getImageData(0, 0, W, H).data;
        for (let y = 4; y < H; y += 11) for (let x = 4; x < W; x += 11) { total++; if (d[(y * W + x) * 4 + 3] < 100) clear++; }
        pct = total ? clear / total : 0;
      } catch (e) { pct = Math.min(1, pct + 0.0005); }
      pctEl.textContent = '已点亮 ' + Math.round(pct * 100) + '%';
      hint.style.opacity = pct > 0.025 ? '0' : '1';
      const p = Math.round(pct * 100);
      if (Math.abs(p - lastSaved) >= 3) {
        lastSaved = p;
        ctx.state.relics['1'].lightPct = p; ctx.state.relics['1'].updatedAt = new Date().toISOString(); ctx.save();
      }
      if (pct > 0.6 && !told) {
        told = true; ctx.toast('光，已经足够亮了。剩下的，交给你的眼睛。'); ctx.audio.chime(1);
      }
    }
    function pt(ev) {
      const r = canvas.getBoundingClientRect();
      return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
    }
    function onDown(ev) {
      ev.preventDefault(); drawing = true; lastPt = pt(ev);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      eraseAt(lastPt.x, lastPt.y); spawn(lastPt.x, lastPt.y, 8);
      if (Math.random() < 0.4) ctx.audio.chime();
    }
    function onMove(ev) {
      if (!drawing) return; ev.preventDefault();
      const p = pt(ev);
      if (lastPt) {
        const dx = p.x - lastPt.x, dy = p.y - lastPt.y, len = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(len / 7));
        for (let i = 1; i <= steps; i++) {
          const x = lastPt.x + dx * i / steps, y = lastPt.y + dy * i / steps;
          eraseAt(x, y, false); spawn(x, y, 1);
        }
      }
      lastPt = p;
    }
    function onUp() {
      if (!drawing) return; drawing = false; lastPt = null;
      const p = Math.round(pct * 100);
      if (p > 0) { ctx.state.relics['1'].lightPct = p; ctx.state.relics['1'].updatedAt = new Date().toISOString(); ctx.save(); }
    }
    function startAuto() {
      auto = { start: performance.now(), lastT: 0 };
      hint.style.opacity = '0'; ctx.audio.whoosh(); ctx.toast('嘘——看，光正在自己寻找形状。');
    }
    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(3, (now - (frame.last || now)) / 1000 * 60); frame.last = now;
      if (auto) {
        const elapsed = (now - auto.start) / 1000;
        if (elapsed > 11.5) { auto = null; }
        else {
          const t = elapsed;
          for (let s = auto.lastT; s < t; s += 0.035) {
            const x = W * (0.5 + 0.33 * Math.sin(s * 0.95) + 0.11 * Math.sin(s * 2.3 + 0.4));
            const y = H * (0.5 + 0.31 * Math.sin(s * 1.28 + 0.6) + 0.07 * Math.cos(s * 2.75));
            eraseAt(x, y, true); spawn(x, y, 2);
          }
          auto.lastT = t;
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.012 * dt; p.vx *= 0.985; p.vy *= 0.985; p.life -= p.decay * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      c2d.clearRect(0, 0, W, H);
      c2d.fillStyle = '#05040b'; c2d.fillRect(0, 0, W, H);
      c2d.drawImage(nebula, 0, 0, W, H);
      c2d.drawImage(veil, 0, 0, W, H);
      c2d.globalCompositeOperation = 'lighter';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = Math.pow(Math.max(0, p.life), 1.3);
        const g = c2d.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 6);
        g.addColorStop(0, A.rgba(p.color, a)); g.addColorStop(1, A.rgba(p.color, 0));
        c2d.fillStyle = g; c2d.beginPath(); c2d.arc(p.x, p.y, p.size * 6, 0, A.TAU); c2d.fill();
        c2d.fillStyle = 'rgba(255,248,235,' + a + ')'; c2d.beginPath(); c2d.arc(p.x, p.y, p.size * 0.6, 0, A.TAU); c2d.fill();
      }
      c2d.globalCompositeOperation = 'source-over';
      measure(now);
      raf = requestAnimationFrame(frame);
    }
    function onResize() {
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - W) < 12 && Math.abs(r.height - H) < 12) return;
      setupLayers(true);
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onUp);
    window.addEventListener('resize', onResize);
    $('#lightAuto', root).addEventListener('click', startAuto);
    $('#lightReset', root).addEventListener('click', function () {
      buildVeil(); particles = []; pct = 0; auto = null; told = false; lastSaved = -1; hint.style.opacity = '1';
      hint.innerHTML = '<span class="hint-dot"></span>按住并拖动，在黑暗里划出第一道光';
      pctEl.textContent = '已点亮 0%'; ctx.state.relics['1'].lightPct = 0; ctx.save(); ctx.audio.whoosh();
    });
    $('#lightSave', root).addEventListener('click', function () {
      const tmp = document.createElement('canvas'); tmp.width = canvas.width; tmp.height = canvas.height;
      tmp.getContext('2d').drawImage(canvas, 0, 0);
      const ok = A.downloadCanvas(tmp, '初光-' + ctx.name + '.png');
      ctx.toast(ok ? '这一帧初光，已封存进你的设备。' : '浏览器暂时不允许下载，请稍后再试。');
    });
    setupLayers(true);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); });
    raf = requestAnimationFrame(frame);
  });

  /* ============================================================
     第二夜 · 时光织机
     ============================================================ */
  register('time-loom', function (root, ctx) {
    const pal = ctx.chapter.palette;
    const relic = ctx.state.relics['2'];
    root.innerHTML = [
      '<div class="exp exp-loom" data-exp="time-loom">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 时光织机</span><span class="exp-top-note">每一枚记忆，都会成为河上的一盏灯</span></div>',
      '  <div class="loom-stage"><canvas id="loomCanvas" aria-label="一条发光的时光之河，上面漂浮着记忆节点"></canvas><div class="loom-readout" id="loomReadout">点击河上的光点，回望一段时光；或在下方写下新的记忆。</div></div>',
      '  <div class="loom-form">',
      '    <div class="field field--sm"><label for="loomYear">年份（可选）</label><input id="loomYear" type="number" min="1900" max="2100" placeholder="如 2014" inputmode="numeric"></div>',
      '    <div class="field field--md"><label for="loomTitle">给这段记忆一个名字</label><input id="loomTitle" maxlength="24" placeholder="例如：第一次看见海" autocomplete="off"></div>',
      '    <div class="field field--full"><label for="loomText">把它写下来</label><textarea id="loomText" rows="2" maxlength="420" placeholder="那一刻，你记得什么？一个光线、一个声音、一句话……"></textarea></div>',
      '    <button class="btn btn--gold btn--sm" id="loomAdd" type="button">织入星河</button>',
      '  </div>',
      '  <div class="loom-list" id="loomList"></div>',
      '  <p class="exp-caption">“记住”不是把一切钉在墙上。有时，只是让一束曾经照亮你的光，在你需要的时候，还能被找到。</p>',
      '</div>'
    ].join('');
    const canvas = $('#loomCanvas', root), c2d = canvas.getContext('2d'), readout = $('#loomReadout', root), listEl = $('#loomList', root);
    const rnd = A.seededRandom('loom-' + ctx.name);
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false;
    let selectedId = null, hoverId = null, nodePos = [];
    const flows = [];
    for (let i = 0; i < 64; i++) flows.push({ s: rnd(), speed: 0.006 + rnd() * 0.022, off: rnd() - 0.5, size: 0.7 + rnd() * 1.8, warm: rnd() < 0.35, tw: rnd() * 10 });

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(280, Math.round(r.width)); H = Math.max(200, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function nowYear() { return new Date().getFullYear(); }
    function riverY(x, t) {
      return H * 0.63 + Math.sin(x * 0.006 + t * 0.3) * H * 0.045 + Math.sin(x * 0.013 - t * 0.19 + 1.2) * H * 0.025;
    }
    function allData() {
      const yNow = nowYear();
      const birthY = relYear(ctx.state.profile.birthDate);
      const list = [];
      list.push({ id: 'anchor-birth', title: '你来到世界', year: birthY || yNow, text: (birthY ? birthY + '年' + fmtDateCN(ctx.state.profile.birthDate) : fmtDateCN(ctx.state.profile.birthDate)) + '，一颗星开始发光。世界从此多了一种无法替代的可能。', anchor: true, kind: 'birth' });
      list.push({ id: 'anchor-now', title: '此刻', year: yNow, text: '你正在读这行字，正在把时光织进星河。这个瞬间，也值得被记住。', anchor: true, kind: 'now' });
      relic.memories.forEach(function (m) { list.push({ id: m.id, title: m.title, year: m.year, text: m.text, anchor: false, kind: 'memory' }); });
      return list;
    }
    function computeNodes(t) {
      const data = allData();
      const years = data.map(function (d) { return d.year; }).filter(function (y) { return typeof y === 'number' && isFinite(y); });
      const minY = Math.min.apply(null, years.concat([nowYear() - 2])) - 2;
      const maxY = Math.max.apply(null, years.concat([nowYear()])) + 2;
      const withIdx = data.map(function (d, i) {
        const frac = typeof d.year === 'number' ? (d.year - minY) / Math.max(1, maxY - minY) : (0.12 + (i / Math.max(1, data.length - 1)) * 0.76);
        return { data: d, xf: Math.max(0.05, Math.min(0.95, frac)), idx: i };
      });
      withIdx.sort(function (a, b) { return a.xf - b.xf || a.idx - b.idx; });
      const offsets = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6];
      return withIdx.map(function (n, i) {
        const x = 40 + n.xf * (W - 80);
        const base = riverY(x, t);
        const off = offsets[i % offsets.length] * Math.min(30, H * 0.064);
        return { id: n.data.id, title: n.data.title, text: n.data.text, year: n.data.year, anchor: n.data.anchor, x: x, y: base + off, riverY: base };
      });
    }
    function draw(now) {
      if (destroyed) return;
      const t = now / 1000;
      c2d.clearRect(0, 0, W, H);
      const bg = c2d.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#071223'); bg.addColorStop(0.55, '#0b1b2e'); bg.addColorStop(1, '#0e1430');
      c2d.fillStyle = bg; c2d.fillRect(0, 0, W, H);
      // 远处星云与星
      let aura = c2d.createRadialGradient(W * 0.78, H * 0.18, 0, W * 0.78, H * 0.18, W * 0.42);
      aura.addColorStop(0, 'rgba(142,220,255,0.15)'); aura.addColorStop(0.45, 'rgba(174,156,255,0.08)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
      c2d.fillStyle = aura; c2d.fillRect(0, 0, W, H);
      const sr = A.seededRandom('loom-stars');
      for (let i = 0; i < 85; i++) {
        const sx = sr() * W, sy = sr() * H * 0.55, a = 0.18 + 0.35 * (0.5 + 0.5 * Math.sin(t * (0.5 + sr()) + sr() * 9));
        c2d.fillStyle = A.rgba(i % 4 === 0 ? '#ffe6be' : '#d8e9ff', a);
        c2d.beginPath(); c2d.arc(sx, sy, 0.5 + sr() * 1.1, 0, A.TAU); c2d.fill();
      }
      // 三层光河
      const layers = [
        { base: 0.655, amp: 0.060, freq: 0.0047, sp: 0.21, ph: 0.2, col: pal.b, a: 0.12 },
        { base: 0.635, amp: 0.050, freq: 0.0062, sp: 0.30, ph: 1.4, col: pal.a, a: 0.14 },
        { base: 0.615, amp: 0.040, freq: 0.0085, sp: -0.24, ph: 2.7, col: '#9fe8ff', a: 0.08 }
      ];
      layers.forEach(function (L) {
        c2d.beginPath();
        for (let x = -10; x <= W + 10; x += 8) {
          const y = H * L.base + Math.sin(x * L.freq + t * L.sp + L.ph) * H * L.amp + Math.sin(x * L.freq * 0.47 - t * 0.16) * H * L.amp * 0.5;
          if (x === -10) c2d.moveTo(x, y); else c2d.lineTo(x, y);
        }
        for (let x = W + 10; x >= -10; x -= 8) {
          const y = H * L.base + Math.sin(x * L.freq + t * L.sp + L.ph) * H * L.amp + Math.sin(x * L.freq * 0.47 - t * 0.16) * H * L.amp * 0.5 + H * 0.26;
          c2d.lineTo(x, y);
        }
        c2d.closePath();
        const g = c2d.createLinearGradient(0, H * (L.base - L.amp), 0, H * (L.base + 0.3));
        g.addColorStop(0, A.rgba(L.col, L.a)); g.addColorStop(0.5, A.rgba(L.col, L.a * 0.38)); g.addColorStop(1, A.rgba(L.col, 0));
        c2d.fillStyle = g; c2d.fill();
        c2d.beginPath();
        for (let x = -10; x <= W + 10; x += 8) {
          const y = H * L.base + Math.sin(x * L.freq + t * L.sp + L.ph) * H * L.amp + Math.sin(x * L.freq * 0.47 - t * 0.16) * H * L.amp * 0.5;
          if (x === -10) c2d.moveTo(x, y); else c2d.lineTo(x, y);
        }
        c2d.strokeStyle = A.rgba(L.col, 0.32); c2d.lineWidth = 0.9; c2d.stroke();
      });
      // 流动的光粒
      c2d.globalCompositeOperation = 'lighter';
      flows.forEach(function (f) {
        const x = ((f.s + t * f.speed) % 1 + 1) % 1 * (W + 20) - 10;
        const y = H * 0.635 + Math.sin(x * 0.0062 + t * 0.3 + 1.4) * H * 0.05 + Math.sin(x * 0.003 + t * 0.1) * H * 0.039 + f.off * H * 0.11;
        const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.3 + f.tw));
        const col = f.warm ? pal.a : pal.b;
        const g = c2d.createRadialGradient(x, y, 0, x, y, f.size * 5);
        g.addColorStop(0, A.rgba(col, a)); g.addColorStop(1, A.rgba(col, 0));
        c2d.fillStyle = g; c2d.beginPath(); c2d.arc(x, y, f.size * 5, 0, A.TAU); c2d.fill();
        c2d.fillStyle = A.rgba('#ffffff', a * 0.75); c2d.beginPath(); c2d.arc(x, y, f.size * 0.55, 0, A.TAU); c2d.fill();
      });
      c2d.globalCompositeOperation = 'source-over';
      // 节点
      nodePos = computeNodes(t);
      nodePos.forEach(function (n, i) {
        const active = n.id === selectedId, hov = n.id === hoverId;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        // 从星河向上的光柱
        c2d.strokeStyle = A.rgba(active ? pal.a : '#c5e0ff', active ? 0.65 : 0.22);
        c2d.lineWidth = active ? 1.2 : 0.8;
        c2d.setLineDash([2, 5]);
        c2d.beginPath(); c2d.moveTo(n.x, n.riverY); c2d.lineTo(n.x, n.y + 6); c2d.stroke();
        c2d.setLineDash([]);
        const R = active ? 11 : (hov ? 9 : 7);
        const halo = c2d.createRadialGradient(n.x, n.y, 0, n.x, n.y, R * 3.4);
        const col = n.anchor ? (n.id === 'anchor-birth' ? pal.a : pal.soft) : (i % 2 ? pal.a : pal.b);
        halo.addColorStop(0, A.rgba(col, active ? 0.8 : 0.62)); halo.addColorStop(0.35, A.rgba(col, active ? 0.34 : 0.22)); halo.addColorStop(1, A.rgba(col, 0));
        c2d.fillStyle = halo; c2d.beginPath(); c2d.arc(n.x, n.y, R * 3.4, 0, A.TAU); c2d.fill();
        c2d.fillStyle = '#fff9ed'; c2d.beginPath(); c2d.arc(n.x, n.y, active ? 3.1 : 2.2, 0, A.TAU); c2d.fill();
        c2d.strokeStyle = A.rgba(col, active ? 0.95 : 0.5 + pulse * 0.2); c2d.lineWidth = active ? 1.7 : 1;
        c2d.beginPath(); c2d.arc(n.x, n.y, R + pulse * 1.8, 0, A.TAU); c2d.stroke();
        if (active) {
          c2d.strokeStyle = A.rgba(pal.a, 0.35 + pulse * 0.25); c2d.lineWidth = 1;
          c2d.beginPath(); c2d.arc(n.x, n.y, R * 1.7 + pulse * 3, 0, A.TAU); c2d.stroke();
        }
        // 标签（选中 / 悬停 / 光点不多时都显示）
        const showLabel = active || hov || nodePos.length <= 6;
        if (showLabel) {
          const label = n.title.length > 10 ? n.title.slice(0, 10) + '…' : n.title;
          c2d.font = (active ? '600 13px ' : '12px ') + '"Microsoft YaHei","PingFang SC",sans-serif';
          c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
          const tw = c2d.measureText(label).width;
          const lx = Math.max(tw / 2 + 14, Math.min(W - tw / 2 - 14, n.x));
          const ly = Math.max(26, n.y - 28);
          c2d.fillStyle = active ? 'rgba(15,24,42,0.86)' : 'rgba(7,13,26,0.64)';
          A.roundRect(c2d, lx - tw / 2 - 9, ly - 12, tw + 18, 25, 12); c2d.fill();
          c2d.strokeStyle = A.rgba(active ? pal.a : '#a9c8ee', active ? 0.5 : 0.2); c2d.lineWidth = 0.8; c2d.stroke();
          c2d.fillStyle = active ? '#fff5e3' : 'rgba(226,238,255,0.85)'; c2d.fillText(label, lx, ly + 0.5);
        }
      });
      raf = requestAnimationFrame(draw);
    }
    function selectById(id) {
      const data = allData();
      const d = data.find(function (x) { return x.id === id; });
      if (!d) return;
      selectedId = id;
      readout.innerHTML = '';
      const head = el('div', 'readout-head');
      head.append(el('span', 'readout-kicker', d.year ? String(d.year) + ' · 时光节点' : '未标年份 · 时光节点'));
      head.append(el('strong', 'readout-title', d.title));
      readout.append(head);
      readout.append(el('p', 'readout-text', d.text));
      if (!d.anchor) {
        readout.append(el('span', 'readout-hint', '这是你亲手织入星河的记忆。它会一直在这里，直到你决定取出它。'));
      } else if (d.kind === 'now') {
        readout.append(el('span', 'readout-hint', '此刻也会成为旧日。它值得被这样认真地看一眼。'));
      }
      wireList();
    }
    function onListClick(e) {
      const btn = e.target.closest('[data-loom-select]');
      if (btn) { selectById(btn.getAttribute('data-loom-select')); return; }
      const del = e.target.closest('[data-loom-delete]');
      if (del) {
        const id = del.getAttribute('data-loom-delete');
        const item = relic.memories.find(function (m) { return m.id === id; });
        if (!item) return;
        if (confirm('要取出「' + item.title + '」吗？\n它会从星河收藏中离开，但这个决定始终属于你。')) {
          relic.memories = relic.memories.filter(function (m) { return m.id !== id; });
          if (selectedId === id) selectedId = null;
          ctx.save(); renderList(); resetReadout(); ctx.audio.whoosh(); ctx.toast('这枚记忆已从星河中取出。');
        }
      }
    }
    function wireList() {
      $$('[data-loom-select]', listEl).forEach(function (b) {
        const active = b.getAttribute('data-loom-select') === selectedId;
        b.classList.toggle('is-active', active);
        const row = b.closest('.loom-item'); if (row) row.classList.toggle('is-active', active);
      });
    }
    function resetReadout() { readout.textContent = '点击河上的光点，回望一段时光；或在下方写下新的记忆。'; }
    function renderList() {
      listEl.innerHTML = '';
      const data = allData();
      const head = el('div', 'loom-list-head');
      head.append(el('span', 'eyebrow', '星河里的记忆'));
      head.append(el('span', 'loom-list-count', data.length + ' 枚光点'));
      listEl.append(head);
      data.forEach(function (d) {
        const row = el('div', 'loom-item' + (d.anchor ? ' is-anchor' : ''));
        const b = el('button', 'loom-item-main'); b.type = 'button'; b.setAttribute('data-loom-select', d.id);
        b.append(el('span', 'loom-item-title', d.title));
        b.append(el('span', 'loom-item-meta', (d.year ? d.year + ' · ' : '') + (d.text.length > 28 ? d.text.slice(0, 28) + '…' : d.text)));
        row.append(b);
        if (!d.anchor) {
          const rm = el('button', 'loom-item-remove', '取出'); rm.type = 'button'; rm.setAttribute('data-loom-delete', d.id);
          rm.setAttribute('aria-label', '取出记忆：' + d.title); row.append(rm);
        }
        listEl.append(row);
      });
      wireList();
    }
    function addMemory() {
      const yEl = $('#loomYear', root), tEl = $('#loomTitle', root), xEl = $('#loomText', root);
      const text = xEl.value.trim();
      if (!text) { ctx.toast('先写下一小段记忆吧，哪怕只有一句话。'); xEl.focus(); return; }
      let year = null;
      if (yEl.value.trim() !== '') {
        const y = Number(yEl.value);
        if (!Number.isInteger(y) || y < 1900 || y > 2100) { ctx.toast('年份请填写 1900 到 2100 之间的数字；也可以留空。'); yEl.focus(); return; }
        year = y;
      }
      if (relic.memories.length >= 24) { ctx.toast('星河已经相当丰盛了。先从旧记忆里取出一枚，再织入新的吧。'); return; }
      const id = 'm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const m = { id: id, year: year, title: tEl.value.trim() || '未命名的光', text: text, createdAt: new Date().toISOString() };
      relic.memories.push(m); ctx.save();
      yEl.value = ''; tEl.value = ''; xEl.value = '';
      renderList(); selectById(id);
      ctx.audio.sparkle(); ctx.burstAt(canvas, { count: 16, colors: [pal.a, pal.b, '#fff4da'] });
      ctx.toast('这段记忆，已经系在时间之河上。');
      canvas.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function hitTest(x, y) {
      let best = null, bd = 30 * 30;
      for (let i = 0; i < nodePos.length; i++) {
        const n = nodePos[i], d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    }
    canvas.addEventListener('pointermove', function (ev) {
      const r = canvas.getBoundingClientRect(); const p = hitTest((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H);
      hoverId = p ? p.id : null; canvas.style.cursor = p ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', function () { hoverId = null; });
    canvas.addEventListener('click', function (ev) {
      const r = canvas.getBoundingClientRect(); const p = hitTest((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H);
      if (p) { selectById(p.id); ctx.audio.chime(); }
    });
    $('#loomAdd', root).addEventListener('click', addMemory);
    $('#loomText', root).addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') addMemory(); });
    listEl.addEventListener('click', onListClick);
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 12 && Math.abs(r.height - H) < 12) return; resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); });
    renderList();
    if (ctx.state.relics['2'].memories.length) {
      const last = ctx.state.relics['2'].memories[ctx.state.relics['2'].memories.length - 1];
      selectedId = last.id; selectById(last.id);
    }
    resize(); raf = requestAnimationFrame(draw);
  });

  /* ============================================================
     第三夜 · 镜中回声
     ============================================================ */
  register('mirror-echo', function (root, ctx) {
    const pal = ctx.chapter.palette, G = window.NGames;
    const relic = ctx.state.relics['3'];
    root.innerHTML = [
      '<div class="exp exp-mirror" data-exp="mirror-echo">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 镜中回声</span><span class="exp-top-note">名字是一束会回应的光</span></div>',
      '  <div class="mirror-stage"><canvas id="mirrorCanvas" aria-label="写着你名字的万花筒镜像"></canvas>',
      '    <div class="mirror-caption" id="mirrorCaption"></div>',
      '    <button class="mirror-burst-btn" id="mirrorBurst" type="button">让名字碎裂成星</button>',
      '  </div>',
      '  <div class="mirror-dialogue" id="mirrorDialogue" aria-live="polite"></div>',
      '  <p class="exp-caption">镜子不会替你决定“我是谁”。它只是把你投向它的光，换一种角度还给你。这里的回答没有对错；它们只属于此刻的你。</p>',
      '</div>'
    ].join('');
    const canvas = $('#mirrorCanvas', root), c2d = canvas.getContext('2d'), dialogue = $('#mirrorDialogue', root), caption = $('#mirrorCaption', root);
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false, burstV = 0, dotT = 0, burstParticles = [], last = 0;
    let draft = { step: 0, answers: [] }, reply = null, retaking = !relic.completedAt, mounting = true;

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(280, Math.round(r.width)); H = Math.max(190, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function draw(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const t = now / 1000;
      burstV += (0 - burstV) * 0.04;
      c2d.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.43;
      const bg = c2d.createRadialGradient(cx, cy, 8, cx, cy, Math.max(W, H) * 0.75);
      bg.addColorStop(0, '#23143a'); bg.addColorStop(0.45, '#120a24'); bg.addColorStop(1, '#070510');
      c2d.fillStyle = bg; c2d.fillRect(0, 0, W, H);
      // 星屑
      const sr = A.seededRandom('mirror-stars');
      for (let i = 0; i < 65; i++) {
        const x = sr() * W, y = sr() * H, a = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * (0.4 + sr() * 1.1) + sr() * 9));
        c2d.fillStyle = A.rgba(i % 4 === 0 ? '#ffe8bf' : '#e7dcff', a);
        c2d.beginPath(); c2d.arc(x, y, 0.5 + sr() * 1.1, 0, A.TAU); c2d.fill();
      }
      c2d.save(); c2d.translate(cx, cy);
      // 旋转的镜环
      c2d.save(); c2d.rotate(t * 0.05 + burstV * 0.4);
      [1.28, 1.05, 0.82].forEach(function (k, i) {
        c2d.strokeStyle = A.rgba(i === 1 ? pal.a : pal.b, i === 1 ? 0.34 : 0.18);
        c2d.lineWidth = i === 1 ? 1.2 : 0.9;
        c2d.setLineDash(i === 2 ? [2, 7] : []);
        c2d.beginPath(); c2d.arc(0, 0, R * k, 0, A.TAU); c2d.stroke();
      });
      c2d.setLineDash([]);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * A.TAU;
        const rr = R * 1.28;
        c2d.fillStyle = A.rgba(pal.a, 0.45 + 0.3 * Math.sin(t + i));
        c2d.beginPath(); c2d.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.5, 0, A.TAU); c2d.fill();
      }
      c2d.restore();
      // 名字的环形回声
      const name = ctx.name || '旅人';
      const copies = W < 540 ? 8 : 12;
      for (let i = 0; i < copies; i++) {
        const a = i / copies * A.TAU + t * 0.085;
        const rr = R * (0.80 + burstV * 0.65 + 0.025 * Math.sin(t * 0.6 + i));
        c2d.save();
        c2d.translate(Math.cos(a) * rr, Math.sin(a) * rr);
        c2d.rotate(a + Math.PI / 2);
        const alpha = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.3));
        c2d.font = '500 ' + Math.max(12, Math.round(Math.min(W * 0.022, H * 0.048))) + 'px "KaiTi","STKaiti","Kaiti SC",serif';
        c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
        c2d.fillStyle = A.rgba(i % 2 ? pal.a : pal.soft, alpha + burstV * 0.15);
        c2d.fillText(name, 0, 0);
        c2d.restore();
      }
      // 中央名字
      let fs = Math.min(W * 0.115, H * 0.30, 92);
      c2d.font = '600 ' + fs + 'px "KaiTi","STKaiti","Kaiti SC",serif';
      const tw = c2d.measureText(name).width;
      if (tw > R * 1.64) { fs = fs * (R * 1.64 / tw); c2d.font = '600 ' + fs + 'px "KaiTi","STKaiti","Kaiti SC",serif'; }
      c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
      const grad = c2d.createLinearGradient(-R * 0.65, -R * 0.2, R * 0.65, R * 0.2);
      grad.addColorStop(0, pal.soft); grad.addColorStop(0.45, '#fff9ee'); grad.addColorStop(0.75, pal.a); grad.addColorStop(1, pal.b);
      c2d.save();
      c2d.shadowColor = A.rgba(pal.a, 0.8); c2d.shadowBlur = 26 + burstV * 28;
      c2d.fillStyle = grad; c2d.fillText(name, 0, 0);
      c2d.restore();
      // 倒影
      c2d.save(); c2d.scale(1, -0.62); c2d.globalAlpha = 0.12 + burstV * 0.08;
      c2d.fillStyle = pal.soft; c2d.fillText(name, 0, -fs * 0.95); c2d.restore();
      // 爆发粒子
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i]; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.vx *= 0.985; p.vy *= 0.985; p.life -= dt * 0.8;
        if (p.life <= 0) { burstParticles.splice(i, 1); continue; }
        const g = c2d.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4);
        g.addColorStop(0, A.rgba(p.color, p.life)); g.addColorStop(1, A.rgba(p.color, 0));
        c2d.fillStyle = g; c2d.beginPath(); c2d.arc(p.x, p.y, p.size * 4, 0, A.TAU); c2d.fill();
      }
      c2d.restore();
      raf = requestAnimationFrame(draw);
    }
    function burst() {
      burstV = 1; burstParticles = [];
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * A.TAU, v = 1 + Math.random() * 4.2;
        burstParticles.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.012 + Math.random() * 0.014, size: 1 + Math.random() * 2.2, color: [pal.a, pal.b, pal.soft, '#ffffff'][Math.floor(Math.random() * 4)] });
      }
      ctx.burstAt(canvas, { count: 30, colors: [pal.a, pal.b, pal.soft], speed: 4.8 });
      ctx.audio.sparkle(); ctx.toast('名字散开成星，又落回你的身上。');
    }
    function makePlaque() {
      dialogue.innerHTML = '';
      const plaque = el('div', 'mirror-plaque');
      plaque.append(el('div', 'eyebrow', '镜中尊名 · 此刻的回答'));
      plaque.append(el('div', 'mirror-title', relic.title || ''));
      const poem = el('div', 'mirror-poem');
      (relic.poem || []).forEach(function (line) { poem.append(el('p', '', line)); });
      plaque.append(poem);
      plaque.append(el('p', 'mirror-note', '这不是终身的判决。它只是此刻的你，在光里留下的一个轮廓。'));
      const again = el('button', 'btn btn--ghost btn--sm', '重听镜灵三问'); again.type = 'button';
      again.addEventListener('click', function () { draft = { step: 0, answers: [] }; reply = null; retaking = true; renderDialogue(); ctx.audio.whoosh(); });
      plaque.append(again);
      dialogue.append(plaque);
      caption.textContent = '镜中人是「' + ctx.name + '」——也是此刻正在回答的人。';
    }
    function finishMirror() {
      const ids = draft.answers;
      const prefix = G.mirrorAxes.q1[ids[0]], middle = G.mirrorAxes.q2[ids[1]], last = G.mirrorAxes.q3[ids[2]];
      const title = prefix + ' · ' + middle + ' · ' + last;
      const poem = [
        '我以「' + ctx.name + '」之名，站在众镜之间。',
        '我不再追问哪一面才是真的——',
        '每一道裂痕，都替我接住了不同的月光。',
        '我是' + prefix + last + '，',
        '是问题本身，也是正在回答的自己。'
      ];
      relic.title = title; relic.poem = poem; relic.answers = ids.slice(); relic.completedAt = new Date().toISOString();
      ctx.save(); retaking = false; reply = null;
      makePlaque();
      ctx.audio.success(); ctx.burstAt(canvas, { count: 36, colors: [pal.a, pal.b, pal.soft], speed: 5.2 });
      ctx.toast('镜灵记住了你此刻的名字：' + last);
    }
    function renderDialogue() {
      dialogue.innerHTML = '';
      if (!retaking && relic.completedAt) { makePlaque(); return; }
      const q = G.mirrorQuestions[draft.step];
      const progress = el('div', 'mirror-progress');
      for (let i = 0; i < 3; i++) progress.append(el('span', 'mirror-dot' + (i === draft.step ? ' is-current' : (i < draft.step ? ' is-done' : '')), String(i + 1)));
      progress.append(el('span', 'mirror-step-text', '镜灵之问 ' + (draft.step + 1) + ' / 3'));
      dialogue.append(progress);
      const qBox = el('div', 'mirror-q');
      qBox.append(el('span', 'mirror-avatar', '✦'));
      qBox.append(el('p', '', q.prompt));
      dialogue.append(qBox);
      if (reply) {
        const rBox = el('div', 'mirror-reply');
        rBox.append(el('span', 'mirror-reply-label', '你的回答'));
        rBox.append(el('p', 'mirror-reply-choice', '“' + reply.label + '”'));
        const rBox2 = el('div', 'mirror-reply mirror-reply--spirit');
        rBox2.append(el('span', 'mirror-reply-label', '镜灵'));
        rBox2.append(el('p', '', reply.response));
        dialogue.append(rBox, rBox2);
        const next = el('button', 'btn btn--gold btn--sm', draft.step < 2 ? '听下一问' : '听一听镜中的回答'); next.type = 'button';
        next.addEventListener('click', function () {
          if (draft.step < 2) { draft.step += 1; reply = null; renderDialogue(); ctx.audio.whoosh(); }
          else finishMirror();
        });
        const row = el('div', 'mirror-actions'); row.append(next); dialogue.append(row);
      } else {
        const opts = el('div', 'mirror-options');
        q.options.forEach(function (o) {
          const b = el('button', 'mirror-option'); b.type = 'button';
          b.append(el('span', 'mirror-option-mark', ['A', 'B', 'C'][['a', 'b', 'c'].indexOf(o.id)] || '·'));
          b.append(el('span', '', o.label));
          b.addEventListener('click', function () {
            draft.answers[draft.step] = o.id; reply = { label: o.label, response: o.reply };
            ctx.audio.chime(); renderDialogue();
          });
          opts.append(b);
        });
        dialogue.append(opts);
      }
    }
    $('#mirrorBurst', root).addEventListener('click', burst);
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 12 && Math.abs(r.height - H) < 12) return; resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); });
    caption.textContent = '镜中人是「' + ctx.name + '」——也是此刻正在回答的人。';
    renderDialogue(); resize(); raf = requestAnimationFrame(draw);
  });

  /* ============================================================
     第四夜 · 记忆琥珀 + 星屑配对
     ============================================================ */
  register('memory-amber', function (root, ctx) {
    const pal = ctx.chapter.palette, G = window.NGames;
    const relic = ctx.state.relics['4'];
    const hues = G.amberHues;
    let hueId = hues[0].id;
    root.innerHTML = [
      '<div class="exp exp-amber" data-exp="memory-amber">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 记忆琥珀</span><span class="exp-top-note">把一段记忆，轻轻凝结成光</span></div>',
      '  <div class="amber-layout">',
      '    <div class="amber-studio">',
      '      <div class="field"><label for="amberTitle">给这枚琥珀一个名字</label><input id="amberTitle" maxlength="22" placeholder="例如：某个有风的下午" autocomplete="off"></div>',
      '      <div class="field"><span class="field-label">选择它的光色</span><div class="swatches" id="amberSwatches"></div></div>',
      '      <div class="field"><label for="amberText">琥珀里封存的记忆</label><textarea id="amberText" rows="5" maxlength="380" placeholder="只写你真正记得的：光线、声音、一个人说话的样子……"></textarea></div>',
      '      <button class="btn btn--gold btn--sm" id="amberMake" type="button">凝结成一枚琥珀</button>',
      '      <p class="exp-caption">每一枚琥珀都会留在本机。点击琥珀，就能再次把它捧在掌心。</p>',
      '    </div>',
      '    <div class="amber-shelf" id="amberShelf" aria-live="polite"></div>',
      '  </div>',
      '  <div class="match-block">',
      '    <div class="match-head">',
      '      <div><div class="eyebrow">星室游戏 · 星屑配对</div><h3>让散落的旧日意象，找到它的回声</h3></div>',
      '      <div class="match-status"><span>步数 <b id="matchMoves">0</b></span><span>配对 <b id="matchFound">0 / 8</b></span><span>用时 <b id="matchTime">00:00</b></span><button class="btn btn--ghost btn--xs" id="matchReset" type="button">重新洗牌</button></div>',
      '    </div>',
      '    <div class="match-grid" id="matchGrid"></div>',
      '    <div class="match-foot"><p class="match-message" id="matchMessage">翻开两张牌，看看哪一个词与它的回声属于同一段记忆。</p><span class="match-best" id="matchBest"></span></div>',
      '  </div>',
      '</div>'
    ].join('');
    const swatches = $('#amberSwatches', root), shelf = $('#amberShelf', root), titleEl = $('#amberTitle', root), textEl = $('#amberText', root);
    hues.forEach(function (h) {
      const b = el('button', 'swatch' + (h.id === hueId ? ' is-active' : '')); b.type = 'button'; b.dataset.hue = h.id;
      b.style.setProperty('--ha', h.a); b.style.setProperty('--hb', h.b); b.style.setProperty('--hbg', h.bg);
      b.setAttribute('aria-label', '选择琥珀光色：' + h.name); b.append(el('span', 'swatch-dot')); b.append(el('span', '', h.name));
      b.addEventListener('click', function () { hueId = h.id; $$('.swatch', swatches).forEach(function (x) { x.classList.toggle('is-active', x === b); }); ctx.audio.tick(); });
      swatches.append(b);
    });

    function renderShelf() {
      shelf.innerHTML = '';
      const head = el('div', 'shelf-head');
      head.append(el('span', 'eyebrow', '你的琥珀收藏'));
      head.append(el('span', 'shelf-count', relic.ambers.length + ' 枚'));
      shelf.append(head);
      if (!relic.ambers.length) {
        const empty = el('div', 'amber-empty');
        empty.innerHTML = '<span class="amber-empty-orb"></span><p>这里还空着。<br>等一段真正想留下的记忆，慢慢凝结。</p>';
        shelf.append(empty); return;
      }
      relic.ambers.forEach(function (a) {
        const h = hues.find(function (x) { return x.id === a.hue; }) || hues[0];
        const card = el('article', 'amber-card'); card.style.setProperty('--ha', h.a); card.style.setProperty('--hb', h.b); card.style.setProperty('--hbg', h.bg);
        const orb = el('button', 'amber-orb'); orb.type = 'button'; orb.setAttribute('aria-expanded', 'false'); orb.setAttribute('aria-label', '打开琥珀：' + a.title);
        const rnd = A.seededRandom(a.id);
        for (let i = 0; i < 7; i++) {
          const mote = el('span', 'amber-mote'); mote.style.left = (24 + rnd() * 52) + '%'; mote.style.top = (22 + rnd() * 56) + '%'; mote.style.setProperty('--d', (rnd() * 3).toFixed(2) + 's'); mote.style.setProperty('--s', (0.6 + rnd() * 1.4).toFixed(2)); orb.append(mote);
        }
        orb.append(el('span', 'amber-shine'));
        const info = el('div', 'amber-info');
        info.append(el('h4', '', a.title)); info.append(el('span', 'amber-date', new Date(a.createdAt).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }) + ' 封存'));
        const excerpt = el('p', 'amber-excerpt', a.text.length > 56 ? a.text.slice(0, 56) + '…' : a.text);
        info.append(excerpt);
        const full = el('div', 'amber-full'); full.append(el('p', '', a.text));
        const melt = el('button', 'amber-melt', '让这枚琥珀融化'); melt.type = 'button';
        melt.addEventListener('click', function (ev) {
          ev.stopPropagation();
          ctx.confirm({ title: '让这枚琥珀融化？', text: '这段文字会从收藏中消失。但它在你的记忆里，仍然可以继续存在。', ok: '让它融化', cancel: '留下它' }).then(function (ok) {
            if (!ok) return;
            relic.ambers = relic.ambers.filter(function (x) { return x.id !== a.id; }); ctx.save(); renderShelf(); ctx.audio.whoosh(); ctx.toast('琥珀化成了光，回到了它来的地方。');
          });
        });
        full.append(melt); card.append(orb, info, full);
        orb.addEventListener('click', function () { const open = card.classList.toggle('is-open'); orb.setAttribute('aria-expanded', String(open)); ctx.audio.chime(); });
        shelf.append(card);
      });
    }
    function makeAmber() {
      const text = textEl.value.trim();
      if (!text) { ctx.toast('先写下一点记忆，再把它凝结成琥珀。'); textEl.focus(); return; }
      if (relic.ambers.length >= 30) { ctx.toast('琥珀匣已经满了。让一枚旧琥珀融化，才能放进新的光。'); return; }
      const a = { id: 'a-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: titleEl.value.trim() || '未命名的光', text: text, hue: hueId, createdAt: new Date().toISOString() };
      relic.ambers.push(a); ctx.save(); titleEl.value = ''; textEl.value = '';
      renderShelf(); ctx.audio.sparkle(); ctx.burstAt(shelf, { count: 20, colors: [pal.a, pal.b, '#fff3d6'] });
      ctx.toast('这段记忆，已经凝成一枚琥珀。'); const cards = $$('.amber-card', shelf); if (cards.length) cards[cards.length - 1].classList.add('is-new');
    }
    $('#amberMake', root).addEventListener('click', makeAmber);

    /* ---- 星屑配对 ---- */
    const grid = $('#matchGrid', root), movesEl = $('#matchMoves', root), foundEl = $('#matchFound', root), timeEl = $('#matchTime', root), bestEl = $('#matchBest', root), msgEl = $('#matchMessage', root);
    let deck = [], flipped = [], matched = {}, moves = 0, found = 0, lock = false, startedAt = null, timer = null, done = false;
    function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
    function fmtElapsed(sec) { sec = Math.max(0, Math.floor(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
    function updateBest() {
      const b = relic.matchBest;
      bestEl.textContent = b ? '最佳：' + b.moves + ' 步 · ' + fmtElapsed(b.timeSec) : '';
    }
    function updateStats() {
      movesEl.textContent = String(moves); foundEl.textContent = found + ' / 8';
      if (startedAt) timeEl.textContent = fmtElapsed((Date.now() - startedAt) / 1000);
    }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
    function startTimer() { if (startedAt) return; startedAt = Date.now(); timer = setInterval(updateStats, 500); }
    function buildDeck() {
      deck = [];
      G.matchPairs.forEach(function (p) {
        deck.push({ pairId: p.id, kind: 'term', sigil: p.sigil, text: p.term, term: p.term });
        deck.push({ pairId: p.id, kind: 'echo', sigil: p.sigil, text: p.echo, term: p.term });
      });
      shuffle(deck);
    }
    function renderDeck() {
      grid.innerHTML = '';
      deck.forEach(function (c, idx) {
        const b = el('button', 'match-card'); b.type = 'button'; b.dataset.index = String(idx);
        b.setAttribute('aria-label', '第 ' + (idx + 1) + ' 张星屑牌，未翻开');
        const inner = el('span', 'match-card-inner');
        const back = el('span', 'match-face match-back'); back.innerHTML = '<span class="match-back-star">✦</span><span class="match-back-glyph">N</span>';
        const front = el('span', 'match-face match-front' + (c.kind === 'echo' ? ' match-front--echo' : ''));
        if (c.kind === 'term') { front.append(el('span', 'match-sigil', c.sigil)); front.append(el('span', 'match-term', c.text)); }
        else { front.append(el('span', 'match-echo', c.text)); }
        inner.append(back, front); b.append(inner);
        b.addEventListener('click', function () { onCard(idx); });
        grid.append(b);
      });
    }
    function finishGame() {
      done = true; lock = true; stopTimer();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const prev = relic.matchBest;
      if (!prev || moves < prev.moves || (moves === prev.moves && elapsed < prev.timeSec)) {
        relic.matchBest = { moves: moves, timeSec: elapsed, at: new Date().toISOString() }; ctx.save();
      }
      updateBest(); updateStats();
      msgEl.textContent = '八对星屑都已归位。你没有赢过谁，只是让散落的光认出了彼此。';
      ctx.audio.success(); ctx.burstAt(grid, { count: 38, colors: [pal.a, pal.b, '#fff2d2'], speed: 5 });
      ctx.toast('星屑配对完成 ✦');
    }
    function onCard(idx) {
      if (lock || done) return;
      const c = deck[idx], btn = grid.children[idx];
      if (!btn || matched[String(idx)] || flipped.indexOf(idx) >= 0) return;
      startTimer();
      flipped.push(idx); btn.classList.add('is-flipped');
      btn.setAttribute('aria-label', '第 ' + (idx + 1) + ' 张星屑牌：' + c.text);
      ctx.audio.tick();
      if (flipped.length === 2) {
        moves += 1; updateStats(); lock = true;
        const a = flipped[0], b = flipped[1];
        if (deck[a].pairId === deck[b].pairId) {
          matched[String(a)] = true; matched[String(b)] = true; found += 1; updateStats();
          const ba = grid.children[a], bb = grid.children[b];
          setTimeout(function () { ba.classList.add('is-matched'); bb.classList.add('is-matched'); }, 320);
          msgEl.textContent = '配上了：『' + deck[a].term + '』找到了它的回声。';
          ctx.audio.chime();
          setTimeout(function () { flipped = []; lock = false; if (found === 8) finishGame(); }, 640);
        } else {
          msgEl.textContent = '还差一点。记住那个让你心动的意象。';
          setTimeout(function () {
            const ba = grid.children[a], bb = grid.children[b];
            if (ba) { ba.classList.remove('is-flipped'); ba.setAttribute('aria-label', '第 ' + (a + 1) + ' 张星屑牌，未翻开'); }
            if (bb) { bb.classList.remove('is-flipped'); bb.setAttribute('aria-label', '第 ' + (b + 1) + ' 张星屑牌，未翻开'); }
            flipped = []; lock = false;
          }, 1000);
        }
      }
    }
    function resetMatch() {
      stopTimer(); deck = []; flipped = []; matched = {}; moves = 0; found = 0; lock = false; done = false; startedAt = null;
      buildDeck(); renderDeck(); updateStats(); timeEl.textContent = '00:00'; updateBest();
      msgEl.textContent = '牌已重新洗过。翻出两张，看看哪一个词与它的回声属于同一段记忆。';
    }
    $('#matchReset', root).addEventListener('click', function () { resetMatch(); ctx.audio.whoosh(); });
    onCleanup(stopTimer);
    renderShelf(); resetMatch();
  });

  /* ============================================================
     第五夜 · 七扇门 + 选择花园
     ============================================================ */
  register('seven-doors', function (root, ctx) {
    const pal = ctx.chapter.palette, G = window.NGames;
    const relic = ctx.state.relics['5'];
    root.innerHTML = [
      '<div class="exp exp-doors" data-exp="seven-doors">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 七扇门</span><span class="exp-top-note" id="doorProgress"></span></div>',
      '  <div class="door-hall" id="doorHall"></div>',
      '  <div class="door-summary" id="doorSummary" hidden></div>',
      '  <div class="garden-wrap"><canvas id="gardenCanvas" aria-label="一座会随着你的选择而生长的花园"></canvas><div class="garden-caption" id="gardenCaption"></div></div>',
      '  <p class="exp-caption">你不必推开每一扇门；不过，如果七扇门都曾为你打开，你会看见一座只属于你的花园。每次重新选择，枝条都会记得你新的回答。</p>',
      '</div>'
    ].join('');
    const hall = $('#doorHall', root), summaryEl = $('#doorSummary', root), progressEl = $('#doorProgress', root), gardenCaption = $('#gardenCaption', root);
    const canvas = $('#gardenCanvas', root), c2d = canvas.getContext('2d');
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false, gardenTarget = 0.12, gardenP = 0.12, last = 0;
    let tree = null, tips = [], blossoms = [], slider = 0;

    function buildTree() {
      const rnd = A.seededRandom('garden-' + ctx.name);
      const list = [], allTips = [];
      const baseX = W * 0.5, baseY = H * 0.96;
      const trunkLen = H * 0.215;
      function grow(x, y, ang, len, depth, order) {
        if (depth > 5 || len < 6) return;
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        list.push({ x1: x, y1: y, x2: x2, y2: y2, depth: depth, order: order, w: Math.max(0.8, (1 - depth / 7) * Math.min(W, H) * 0.014) });
        if (depth >= 3) allTips.push({ x: x2, y: y2, ang: ang, depth: depth, order: order });
        const nextOrder = order + (depth === 0 ? 1 : 0.55 + rnd() * 0.28);
        if (depth === 5) return;
        const spread = 0.34 + rnd() * 0.22;
        const scale = 0.65 + rnd() * 0.12;
        grow(x2, y2, ang - spread, len * scale, depth + 1, nextOrder + 0.3);
        grow(x2, y2, ang + spread * (0.85 + rnd() * 0.25), len * (scale - 0.02 + rnd() * 0.07), depth + 1, nextOrder + 0.4);
        if (depth < 4 && rnd() < 0.5) grow(x2, y2, ang + (rnd() - 0.5) * 0.35, len * 0.6, depth + 1, nextOrder + 0.36);
      }
      grow(baseX, baseY, -Math.PI / 2, trunkLen, 0, 0);
      tree = list;
      // 在整棵树的树冠上均匀挑选七个枝端，对应七扇门，让花分布在整个枝头而不是挤在一侧。
      allTips.sort(function (a, b) { return a.x - b.x; });
      const chosen = [];
      for (let k = 0; k < 7 && allTips.length; k++) {
        const ti = Math.min(allTips.length - 1, Math.round((k + 0.5) / 7 * (allTips.length - 1)));
        if (chosen.indexOf(allTips[ti]) < 0) chosen.push(allTips[ti]);
      }
      tips = chosen.slice().sort(function (a, b) { return a.x - b.x; });
      // 叶片：给整棵树冠铺上细碎的绿意
      blossoms = [];
      allTips.forEach(function (t) {
        if (tips.indexOf(t) >= 0 || blossoms.length >= 60) return;
        blossoms.push({ x: t.x + (rnd() - 0.5) * 14, y: t.y + (rnd() - 0.5) * 14, r: 2.1 + rnd() * 2.6, kind: 'leaf', doorId: null, order: t.order });
      });
      G.sevenDoors.forEach(function (d, i) {
        const tip = tips[i];
        if (!tip) return;
        const color = { '入': '#ffd27a', '坐': '#a7e6b7', '行': '#ffaeca' };
        blossoms.push({ x: tip.x + (rnd() - 0.5) * 12, y: tip.y + (rnd() - 0.5) * 12, r: 5 + rnd() * 4, kind: 'door', doorId: d.id, idx: i, baseColor: color, tip: tip });
      });
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(300, Math.round(r.width)); H = Math.max(240, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildTree();
    }
    function draw(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const t = now / 1000;
      gardenP += (gardenTarget - gardenP) * Math.min(1, dt * 2.2);
      c2d.clearRect(0, 0, W, H);
      const bg = c2d.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#071611'); bg.addColorStop(0.55, '#0a1f1c'); bg.addColorStop(1, '#07110f');
      c2d.fillStyle = bg; c2d.fillRect(0, 0, W, H);
      let mg = c2d.createRadialGradient(W * 0.72, H * 0.22, 0, W * 0.72, H * 0.25, W * 0.5);
      mg.addColorStop(0, 'rgba(255,225,160,0.16)'); mg.addColorStop(0.35, 'rgba(155,232,176,0.08)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      c2d.fillStyle = mg; c2d.fillRect(0, 0, W, H);
      const sr = A.seededRandom('garden-stars');
      for (let i = 0; i < 68; i++) {
        const x = sr() * W, y = sr() * H * 0.72, a = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * (0.4 + sr()) + sr() * 9));
        c2d.fillStyle = A.rgba(i % 4 === 0 ? '#ffe8b8' : '#d5f1e1', a); c2d.beginPath(); c2d.arc(x, y, 0.5 + sr() * 1.2, 0, A.TAU); c2d.fill();
      }
      // 月亮
      c2d.save(); c2d.shadowColor = 'rgba(255,231,177,0.7)'; c2d.shadowBlur = 24;
      c2d.fillStyle = '#f6e6bd'; c2d.beginPath(); c2d.arc(W * 0.82, H * 0.2, Math.min(W, H) * 0.052, 0, A.TAU); c2d.fill(); c2d.restore();
      // 地面微光
      const gg = c2d.createLinearGradient(0, H * 0.8, 0, H);
      gg.addColorStop(0, 'rgba(70,139,111,0.04)'); gg.addColorStop(1, 'rgba(17,48,38,0.6)');
      c2d.fillStyle = gg; c2d.fillRect(0, H * 0.76, W, H * 0.24);
      // 地面光点
      for (let i = 0; i < 22; i++) {
        const x = W * (0.1 + 0.8 * ((i * 0.618) % 1)), y = H * (0.83 + 0.13 * ((i * 0.377) % 1));
        c2d.fillStyle = 'rgba(255,223,155,' + (0.12 + 0.14 * Math.sin(t + i)) + ')'; c2d.beginPath(); c2d.arc(x, y, 1, 0, A.TAU); c2d.fill();
      }
      if (tree) {
        // 枝条的 order 会随深度增长到 5 以上；进度满时让整棵树完全显现。
        const reveal = Math.min(6.5, gardenP * 6.2);
        // 枝条
        tree.forEach(function (b) {
          if (b.order > reveal) return;
          c2d.strokeStyle = b.depth < 2 ? 'rgba(210,174,110,0.86)' : 'rgba(177,171,122,0.74)';
          c2d.lineWidth = b.w; c2d.lineCap = 'round';
          c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
        });
        // 叶片
        blossoms.forEach(function (b) {
          if (b.kind !== 'leaf' || b.order > reveal) return;
          c2d.fillStyle = A.rgba(b.x < W * 0.5 ? '#9bd8b1' : (b.r > 3.4 ? pal.a : '#a6dfbd'), 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.1 + b.x)));
          c2d.beginPath(); c2d.ellipse(b.x, b.y, b.r * 1.7, b.r * 0.72, b.x * 0.01, 0, A.TAU); c2d.fill();
        });
        // 七扇门对应的花
        blossoms.forEach(function (b) {
          if (b.kind !== 'door') return;
          const dChoice = relic.doors[b.doorId];
          const open = !!dChoice;
          const orderThreshold = (b.idx + 1) / 7;
          if (!open || orderThreshold > gardenP + 0.14) return;
          const grow = A.clamp((gardenP + 0.14 - orderThreshold) / 0.3, 0, 1) * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.9 + b.idx)));
          const col = b.baseColor[dChoice.tag] || pal.a;
          const rr = b.r * (0.7 + grow * 0.6);
          c2d.save(); c2d.translate(b.x, b.y + Math.sin(t * 0.8 + b.idx) * 2); c2d.rotate(t * 0.05 + b.idx);
          const halo = c2d.createRadialGradient(0, 0, 0, 0, 0, rr * 3.4);
          halo.addColorStop(0, A.rgba(col, 0.45 * grow)); halo.addColorStop(1, A.rgba(col, 0));
          c2d.fillStyle = halo; c2d.beginPath(); c2d.arc(0, 0, rr * 3.4, 0, A.TAU); c2d.fill();
          for (let k = 0; k < 5; k++) {
            c2d.save(); c2d.rotate(k / 5 * A.TAU);
            c2d.fillStyle = A.rgba(col, 0.42 + 0.38 * grow); c2d.beginPath(); c2d.ellipse(0, -rr * 0.65, rr * 0.45, rr * 0.82, 0, 0, A.TAU); c2d.fill(); c2d.restore();
          }
          c2d.fillStyle = 'rgba(255,246,220,' + (0.55 + 0.4 * grow) + ')'; c2d.beginPath(); c2d.arc(0, 0, rr * 0.24, 0, A.TAU); c2d.fill();
          c2d.restore();
        });
      }
      // 萤火
      for (let i = 0; i < 14; i++) {
        const x = W * (0.12 + 0.76 * ((i * 0.37 + 0.08 * Math.sin(t * 0.35 + i)) % 1));
        const y = H * (0.42 + 0.42 * ((i * 0.53 + 0.05 * Math.sin(t * 0.5 + i * 2)) % 1));
        const a = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 1.9));
        c2d.fillStyle = A.rgba('#ffe5a4', a); c2d.beginPath(); c2d.arc(x, y, 1.3, 0, A.TAU); c2d.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    function reflectionText() {
      const chosen = Object.keys(relic.doors).map(function (k) { return G.sevenDoors.find(function (d) { return d.id === k; }); }).filter(Boolean);
      const counts = { '入': 0, '坐': 0, '行': 0 };
      chosen.forEach(function (d) { counts[relic.doors[d.id].tag] += 1; });
      const total = chosen.length;
      if (total === 0) return '花园还在等你的第一扇门。每一扇门都不会替你决定什么，它们只是让你听见自己。';
      let dom = null, max = -1, tie = false;
      ['入', '坐', '行'].forEach(function (k) { if (counts[k] > max) { max = counts[k]; dom = k; tie = false; } else if (counts[k] === max) tie = true; });
      const intro = total === 7 ? G.doorSummary.allOpen + ' ' : '';
      const line = (tie || max === 0) ? G.doorSummary.balanced : G.doorSummary.dominant[dom];
      return intro + line + '（你已推开 ' + total + ' / 7 扇门：走进 ' + counts['入'] + ' 次，停留 ' + counts['坐'] + ' 次，转身 ' + counts['行'] + ' 次。）';
    }
    function updateSummary() {
      const total = Object.keys(relic.doors).length;
      progressEl.textContent = '已推开 ' + total + ' / 7 扇';
      gardenTarget = 0.12 + total / 7 * 0.88;
      gardenCaption.textContent = total === 7 ? '七扇门都已走过。你带着自己的名字，回到了花园。' : (total === 0 ? '花园还在等你的第一扇门。' : '已推开 ' + total + ' / 7 扇门 · 花园记得你的每一次回应。');
      if (total === 7) {
        summaryEl.hidden = false; summaryEl.innerHTML = '';
        summaryEl.append(el('span', 'eyebrow', '七门已过 · 花园回响'));
        summaryEl.append(el('h4', '', '你带着自己的名字，回到了花园。'));
        summaryEl.append(el('p', '', reflectionText()));
        if (!relic.completedAt) { relic.completedAt = new Date().toISOString(); ctx.save(); ctx.audio.success(); ctx.burstAt(canvas, { count: 40, colors: [pal.a, pal.b, '#ffe7ab'], speed: 5.4 }); ctx.toast('七扇门都曾为你打开。花园记得你的每一次回应。'); }
      } else { summaryEl.hidden = true; }
    }
    function renderHall() {
      hall.innerHTML = '';
      const gridWrap = el('div', 'door-grid');
      G.sevenDoors.forEach(function (d, idx) {
        const saved = relic.doors[d.id];
        const chosen = saved ? d.choices.find(function (c) { return c.tag === saved.tag; }) : null;
        const card = el('button', 'door-card' + (saved ? ' is-opened' : '')); card.type = 'button'; card.style.setProperty('--door-color', d.color);
        card.append(el('span', 'door-card-sigil', d.sigil));
        card.append(el('span', 'door-card-no', '门 · ' + ['一', '二', '三', '四', '五', '六', '七'][idx]));
        card.append(el('strong', 'door-card-name', d.name));
        card.append(el('span', 'door-card-whisper', d.whisper));
        card.append(el('span', 'door-card-status', saved ? '你曾选择：' + saved.label : '尚未推开 · 点击走近'));
        card.addEventListener('click', function () { openDoor(d.id); });
        gridWrap.append(card);
      });
      hall.append(gridWrap);
      updateSummary();
    }
    function renderDoorStage(door, chosenIdx) {
      hall.innerHTML = '';
      const stage = el('div', 'door-stage'); stage.style.setProperty('--door-color', door.color);
      const back = el('button', 'btn btn--text btn--sm door-back', '← 回到门廊'); back.type = 'button'; back.addEventListener('click', function () { renderHall(); ctx.audio.whoosh(); });
      stage.append(back);
      if (chosenIdx == null) {
        stage.append(el('div', 'eyebrow', '七扇门 · ' + door.name));
        stage.append(el('h3', '', door.name + '：' + door.whisper));
        door.intro.forEach(function (p) { stage.append(el('p', 'door-intro', p)); });
        const opts = el('div', 'door-choices');
        door.choices.forEach(function (c, idx) {
          const b = el('button', 'door-choice'); b.type = 'button';
          b.append(el('span', 'door-choice-tag', c.tag)); b.append(el('span', '', c.label));
          b.addEventListener('click', function () { chooseDoor(door, idx); });
          opts.append(b);
        });
        stage.append(opts);
        stage.append(el('p', 'door-note', '没有哪一种回应更高级。你只是选择此刻更愿意承担的那一种。'));
      } else {
        const c = door.choices[chosenIdx];
        stage.append(el('div', 'eyebrow', '七扇门 · ' + door.name));
        stage.append(el('h3', '', '你选择了：「' + c.label + '」'));
        stage.append(el('p', 'door-epilogue', c.text));
        if (door.guide) {
          const g = el('div', 'door-guide');
          g.append(el('span', 'door-guide-label', '闻灯在门外 · 灯下批注'));
          g.append(el('p', '', door.guide));
          stage.append(g);
        }
        const again = el('button', 'btn btn--ghost btn--sm', '在门口再选一次'); again.type = 'button'; again.addEventListener('click', function () { renderDoorStage(door, null); ctx.audio.whoosh(); });
        const ret = el('button', 'btn btn--gold btn--sm', '带着这个回应，回到门廊'); ret.type = 'button'; ret.addEventListener('click', function () { renderHall(); ctx.audio.sparkle(); });
        const row = el('div', 'door-actions'); row.append(ret, again); stage.append(row);
      }
      hall.append(stage);
      hall.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function openDoor(id) { const d = G.sevenDoors.find(function (x) { return x.id === id; }); if (d) { renderDoorStage(d, null); ctx.audio.whoosh(); } }
    function chooseDoor(door, idx) {
      const c = door.choices[idx];
      relic.doors[door.id] = { tag: c.tag, label: c.label, choiceIndex: idx, at: new Date().toISOString() };
      ctx.save(); updateSummary(); renderDoorStage(door, idx);
      ctx.burstAt(hall, { count: 20, colors: [door.color, pal.a, '#fff2d2'] }); ctx.audio.sparkle();
      ctx.toast('「' + door.name + '」记住了你的回应：' + c.tag);
    }
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 14 && Math.abs(r.height - H) < 14) return; resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); });
    resize(); raf = requestAnimationFrame(draw);
    renderHall();
  });

  window.NExp = {
    $: $, $$: $$, el: el, fmtTime: fmtTime, fmtDateCN: fmtDateCN,
    register: register, mount: mount, cleanupAll: cleanupAll, onCleanup: onCleanup,
    _internal: { cleanups: cleanups, registry: registry }
  };
})();
