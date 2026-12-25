/* 鎏金星穹 · 互动体验（第六至第九夜） */
(function () {
  'use strict';
  const A = window.NArt, N = window.NExp, G = window.NGames;
  const $ = N.$, $$ = N.$$, el = N.el, fmtTime = N.fmtTime;
  const register = N.register, onCleanup = N.onCleanup;
  const TAU = A.TAU;

  /* ============================================================
     第六夜 · 静海听息
     ============================================================ */
  function mountSilentSea(root, ctx, free) {
    const pal = ctx.chapter.palette;
    const relic = ctx.state.relics['6'];
    const presets = free ? [10, 20, 30, 45] : [3, 5, 10, 20];
    let selectedMin = free ? 20 : 10;
    let kind = relic.lastKind && ['sea', 'rain', 'wind'].indexOf(relic.lastKind) >= 0 ? relic.lastKind : 'sea';
    const kindLabel = { sea: '潮汐', rain: '夜雨', wind: '松风' };
    const cues = [
      '把注意力放在呼吸上，不必控制它。',
      '让呼气比吸气更长一点，像潮水慢慢退回海里。',
      '如果走神了，只需要温柔地回来——回来一次，就是练习一次。',
      '听见潮水，也听见自己的心跳；它们都在证明，你正在这里。',
      '你不需要把念头赶走。让它们像远处的船，经过，再经过。',
      '吸气时，知道自己在吸气；呼气时，知道自己在呼气。',
      '此刻不必更好，也不必更坏。它只是此刻。'
    ];
    root.innerHTML = [
      '<div class="exp exp-sea" data-exp="silent-sea">',
      '  <div class="exp-top"><span class="eyebrow">' + (free ? '自由星域 · 静海长息' : '星室 · 静海听息') + '</span><span class="exp-top-note" id="seaTotal"></span></div>',
      '  <div class="sea-stage">',
      '    <canvas id="seaCanvas" aria-label="月光下的安静海面，波浪缓慢起伏"></canvas>',
      '    <div class="sea-ui">',
      '      <div class="breath-orb" id="breathOrb" data-phase="idle"><div class="breath-orb-core"><span id="breathPhase">准备</span><small id="breathCount">4 · 2 · 6</small></div></div>',
      '      <div class="sea-timer" id="seaTimer">10:00</div>',
      '      <div class="sea-cue" id="seaCue">把注意力放在呼吸上，不必控制它。</div>',
      '    </div>',
      '  </div>',
      '  <div class="sea-controls">',
      '    <div class="control-group"><span class="control-label">时长</span><div class="segmented" id="seaPresets"></div></div>',
      '    <div class="control-group"><span class="control-label">声景</span><div class="segmented" id="seaKinds"></div></div>',
      '    <div class="sea-buttons"><button class="btn btn--gold btn--sm" id="seaStart" type="button">开始聆听</button><button class="btn btn--ghost btn--sm" id="seaStop" type="button" disabled>结束</button><button class="btn btn--text btn--sm" id="seaSilence" type="button">听 33 秒寂静</button></div>',
      '  </div>',
      '  <p class="exp-caption">呼吸节奏为 4 秒吸气 · 2 秒停留 · 6 秒呼气。若感到不适，随时回到自然呼吸。声景只是陪伴，不是要求。</p>',
      '</div>'
    ].join('');
    const canvas = $('#seaCanvas', root), c2d = canvas.getContext('2d');
    const orb = $('#breathOrb', root), phaseEl = $('#breathPhase', root), countEl = $('#breathCount', root), timerEl = $('#seaTimer', root), cueEl = $('#seaCue', root);
    const startBtn = $('#seaStart', root), stopBtn = $('#seaStop', root), silenceBtn = $('#seaSilence', root), totalEl = $('#seaTotal', root);
    const presetsEl = $('#seaPresets', root), kindsEl = $('#seaKinds', root);
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false;
    let status = 'idle', elapsedBase = 0, runStart = 0, scape = null;
    let silenceEnd = 0, lastCueIdx = -1, lastPhase = '';
    const initialCue = cues[0];

    presets.forEach(function (m) {
      const b = el('button', '', m + ' 分钟'); b.type = 'button'; b.dataset.min = String(m); b.classList.toggle('is-active', m === selectedMin);
      b.addEventListener('click', function () {
        if (status !== 'idle') { ctx.toast('请先结束当前这一段，再选择新的时长。'); return; }
        selectedMin = m; $$('button', presetsEl).forEach(function (x) { x.classList.toggle('is-active', Number(x.dataset.min) === selectedMin); });
        resetIdle(); ctx.audio.tick();
      });
      presetsEl.append(b);
    });
    [['sea', '潮汐'], ['rain', '夜雨'], ['wind', '松风']].forEach(function (k) {
      const b = el('button', '', k[1]); b.type = 'button'; b.dataset.kind = k[0]; b.classList.toggle('is-active', k[0] === kind);
      b.addEventListener('click', function () {
        kind = k[0]; relic.lastKind = kind; ctx.save();
        $$('button', kindsEl).forEach(function (x) { x.classList.toggle('is-active', x.dataset.kind === kind); });
        if (status === 'running') startScape();
        ctx.audio.tick();
      });
      kindsEl.append(b);
    });

    function updateTotal() {
      totalEl.textContent = '累计静息 ' + Math.floor(relic.breathMinutes || 0) + ' 分钟 · ' + (relic.sessions || 0) + ' 段';
    }
    function setVisual(phase, scale, phaseText, countText) {
      orb.style.setProperty('--orb-scale', String(scale));
      if (orb.dataset.phase !== phase) orb.dataset.phase = phase;
      phaseEl.textContent = phaseText; countEl.textContent = countText;
    }
    function resetIdle() {
      timerEl.textContent = fmtTime(selectedMin * 60); setVisual('idle', 0.84, '准备', '4 · 2 · 6');
      cueEl.textContent = initialCue; lastCueIdx = 0; lastPhase = '';
      startBtn.textContent = '开始聆听'; startBtn.disabled = false; stopBtn.disabled = true; silenceBtn.disabled = false;
    }
    function stopScape() {
      if (scape) { try { ctx.audio.stopSoundscape(scape); } catch (e) {} scape = null; }
    }
    function startScape() {
      stopScape();
      if (!ctx.audio || !ctx.audio.ctx) return;
      try {
        Promise.resolve(ctx.audio.startSoundscape(kind)).then(function (h) {
          if (!h) return;
          if (destroyed || (status !== 'running' && status !== 'paused')) { ctx.audio.stopSoundscape(h); return; }
          scape = h;
        }).catch(function () {});
      } catch (e) {}
    }
    function credit(elapsedSec, natural) {
      const mins = natural ? selectedMin : (elapsedSec >= 30 ? Math.max(1, Math.round(elapsedSec / 60)) : 0);
      if (mins > 0) {
        relic.breathMinutes = Math.round(((relic.breathMinutes || 0) + mins) * 10) / 10;
        relic.sessions = (relic.sessions || 0) + 1; relic.lastSessionAt = new Date().toISOString(); ctx.save(); updateTotal();
      }
      return mins;
    }
    function pauseBreath() {
      if (status !== 'running') return;
      elapsedBase += (performance.now() - runStart) / 1000; status = 'paused'; stopScape();
      setVisual('paused', 0.86, '已暂停', '慢慢来'); startBtn.textContent = '继续聆听'; stopBtn.disabled = false;
      cueEl.textContent = '暂停不是中断。准备好时，再回到呼吸。'; ctx.audio.tick();
    }
    function resumeBreath() {
      if (status !== 'paused') return;
      status = 'running'; runStart = performance.now(); startBtn.textContent = '暂停'; stopBtn.disabled = false;
      startScape(); cueEl.textContent = '回来了。让下一次吸气自己开始。'; ctx.audio.chime();
    }
    function stopBreath() {
      if (status !== 'running' && status !== 'paused') return;
      const elapsed = status === 'running' ? elapsedBase + (performance.now() - runStart) / 1000 : elapsedBase;
      stopScape(); status = 'idle'; elapsedBase = 0; resetIdle();
      const mins = credit(elapsed, false);
      if (mins > 0) { ctx.audio.success(); ctx.toast('这 ' + mins + ' 分钟的停留，已汇入静海。'); } else { ctx.audio.whoosh(); ctx.toast('这一段很短，但也被认真度过了。'); }
    }
    function finishNatural() {
      stopScape(); status = 'idle'; elapsedBase = 0;
      const mins = credit(selectedMin * 60, true);
      timerEl.textContent = '00:00'; setVisual('done', 1, '完成', '愿这份安静跟着你');
      cueEl.textContent = '这一呼一吸，已经汇入静海。想再来时，随时回来。';
      startBtn.textContent = '再来一段'; startBtn.disabled = false; stopBtn.disabled = true; silenceBtn.disabled = false;
      ctx.audio.success(); ctx.burstAt(orb, { count: 22, colors: [pal.a, pal.b, '#ffffff'], speed: 3.6 });
      ctx.toast('这 ' + mins + ' 分钟的呼吸，已汇入静海。'); lastPhase = '';
    }
    function startOrToggle() {
      if (status === 'silence') return;
      if (status === 'running') { pauseBreath(); return; }
      if (status === 'paused') { resumeBreath(); return; }
      status = 'running'; elapsedBase = 0; runStart = performance.now(); lastCueIdx = -1; lastPhase = '';
      startBtn.textContent = '暂停'; stopBtn.disabled = false; silenceBtn.disabled = true;
      cueEl.textContent = cues[0]; lastCueIdx = 0; ctx.audio.whoosh();
      ctx.audio.unlock().then(function () { if (status === 'running') startScape(); }).catch(function () {});
    }
    function finishSilence() {
      status = 'idle'; resetIdle(); setVisual('done', 1, '此刻', '你听见了什么？');
      cueEl.textContent = '三十三秒结束了。不必回答，只需记得：你曾经这样认真地听过。';
      timerEl.textContent = fmtTime(selectedMin * 60); ctx.audio.chime(2); ctx.audio.sparkle(); ctx.toast('三十三秒的寂静，已经完成。');
    }
    function startSilence() {
      if (status !== 'idle') { ctx.toast('请先结束当前这一段，再开始聆听寂静。'); return; }
      stopScape(); status = 'silence'; silenceEnd = performance.now() + 33000;
      startBtn.disabled = true; stopBtn.disabled = true; silenceBtn.disabled = true;
      setVisual('listen', 1, '聆听', '33 秒');
      cueEl.textContent = '不要求世界安静。只听听此刻有什么声音——远的、近的、身体里的。';
      timerEl.textContent = '00:33'; ctx.audio.whoosh();
    }
    startBtn.addEventListener('click', startOrToggle);
    stopBtn.addEventListener('click', stopBreath);
    silenceBtn.addEventListener('click', startSilence);

    function tick() {
      if (destroyed) return;
      if (status === 'silence') {
        const left = Math.max(0, (silenceEnd - performance.now()) / 1000);
        timerEl.textContent = fmtTime(Math.ceil(left)); countEl.textContent = Math.ceil(left) + ' 秒';
        if (left <= 0) finishSilence();
        return;
      }
      if (status !== 'running') return;
      const total = selectedMin * 60;
      const elapsed = elapsedBase + (performance.now() - runStart) / 1000;
      timerEl.textContent = fmtTime(Math.max(0, total - elapsed));
      const cyc = elapsed % 12; let phase, frac, left, key;
      if (cyc < 4) { phase = '吸气'; frac = cyc / 4; left = 4 - cyc; key = 'inhale'; }
      else if (cyc < 6) { phase = '停留'; frac = 1; left = 6 - cyc; key = 'hold'; }
      else { phase = '呼气'; frac = 1 - (cyc - 6) / 6; left = 12 - cyc; key = 'exhale'; }
      const ease = frac < 0.5 ? 2 * frac * frac : 1 - Math.pow(-2 * frac + 2, 2) / 2;
      setVisual(key, (0.82 + 0.30 * ease).toFixed(3), phase, Math.max(1, Math.ceil(left)) + ' 秒');
      const ci = Math.floor(elapsed / 22) % cues.length;
      if (ci !== lastCueIdx) { lastCueIdx = ci; cueEl.textContent = cues[ci]; }
      if (elapsed >= total) finishNatural();
    }
    // 海面画面
    const sr = A.seededRandom('sea-stars');
    const stars = []; for (let i = 0; i < 80; i++) stars.push({ x: sr(), y: sr() * 0.55, r: 0.4 + sr() * 1.2, ph: sr() * 9, sp: 0.4 + sr() });
    const drops = []; for (let i = 0; i < 42; i++) drops.push({ u: (sr() - 0.5) * 0.55, s: sr(), sp: 0.05 + sr() * 0.13, len: 0.012 + sr() * 0.035, ph: sr() * 9 });
    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(300, Math.round(r.width)); H = Math.max(200, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function draw(now) {
      if (destroyed) return;
      const t = now / 1000, dt = Math.min(0.05, (now - (draw.last || now)) / 1000); draw.last = now;
      c2d.clearRect(0, 0, W, H);
      const bg = c2d.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07131f'); bg.addColorStop(0.5, '#0c2232'); bg.addColorStop(1, '#06101a');
      c2d.fillStyle = bg; c2d.fillRect(0, 0, W, H);
      // 星
      stars.forEach(function (s, i) {
        const a = 0.16 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        c2d.fillStyle = A.rgba(i % 4 === 0 ? '#ffe8bf' : '#d9edff', a);
        c2d.beginPath(); c2d.arc(s.x * W, s.y * H, s.r, 0, TAU); c2d.fill();
      });
      // 月
      const mx = W * 0.76, my = H * 0.25, mr = Math.max(18, Math.min(W, H) * 0.07);
      let mg = c2d.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 4.6);
      mg.addColorStop(0, 'rgba(214,240,255,0.36)'); mg.addColorStop(0.3, 'rgba(148,219,234,0.14)'); mg.addColorStop(1, 'rgba(148,219,234,0)');
      c2d.fillStyle = mg; c2d.beginPath(); c2d.arc(mx, my, mr * 4.6, 0, TAU); c2d.fill();
      const moonG = c2d.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, 0, mx, my, mr);
      moonG.addColorStop(0, '#fffdf2'); moonG.addColorStop(0.65, '#e7f3f5'); moonG.addColorStop(1, '#b4d2df');
      c2d.fillStyle = moonG; c2d.beginPath(); c2d.arc(mx, my, mr, 0, TAU); c2d.fill();
      c2d.fillStyle = 'rgba(60,90,110,0.13)'; c2d.beginPath(); c2d.arc(mx + mr * 0.28, my + mr * 0.15, mr * 0.17, 0, TAU); c2d.fill();
      c2d.beginPath(); c2d.arc(mx - mr * 0.22, my + mr * 0.32, mr * 0.1, 0, TAU); c2d.fill();
      // 月光倒影
      for (let i = 0; i < 30; i++) {
        const tt = i / 30, yy = H * (0.47 + tt * 0.5);
        const ww = mr * (0.5 + tt * 3.2) + Math.sin(t * 0.7 + i * 1.6) * mr * 0.35;
        c2d.fillStyle = 'rgba(228,246,255,' + (0.22 * (1 - tt) * (0.55 + 0.45 * Math.sin(t * 0.9 + i * 2.3))) + ')';
        A.roundRect(c2d, mx - ww / 2, yy, ww, 1.6 + tt * 1.4, 2); c2d.fill();
      }
      // 波浪层
      for (let layer = 4; layer >= 0; layer--) {
        const base = H * (0.52 + layer * 0.07), amp = H * (0.014 + layer * 0.007);
        const k = 0.008 + layer * 0.0028, speed = 0.34 + layer * 0.1;
        const path = function (dx, dy) {
          c2d.beginPath();
          for (let x = -12; x <= W + 12; x += 9) {
            const y = base + Math.sin(x * k + t * speed + layer * 1.25) * amp + Math.sin(x * k * 1.9 - t * speed * 0.6 + layer) * amp * 0.45 + Math.sin(x * k * 0.43 + t * 0.16) * amp * 0.7;
            if (x === -12) c2d.moveTo(x, y + dy); else c2d.lineTo(x, y + dy);
          }
        };
        path(0, 0); c2d.lineTo(W + 12, H + 12); c2d.lineTo(-12, H + 12); c2d.closePath();
        const wg = c2d.createLinearGradient(0, base - amp, 0, H);
        const topA = 0.10 + (4 - layer) * 0.035;
        wg.addColorStop(0, A.rgba(layer % 2 ? pal.b : pal.a, topA)); wg.addColorStop(0.4, 'rgba(9,27,40,0.5)'); wg.addColorStop(1, 'rgba(4,12,20,0.95)');
        c2d.fillStyle = wg; c2d.fill();
        path(0, 0); c2d.strokeStyle = A.rgba(layer % 2 ? pal.a : pal.b, 0.18 + (4 - layer) * 0.04); c2d.lineWidth = 1; c2d.stroke();
      }
      // 水面碎光
      c2d.globalCompositeOperation = 'lighter';
      drops.forEach(function (d) {
        const yy = H * (0.62 + d.s * 0.33) + Math.sin(t * 0.5 + d.ph) * 3;
        const xx = W * (0.5 + d.u) + Math.sin(t * 0.4 + d.ph) * 12;
        const a = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * d.sp * 20 + d.ph));
        const len = W * d.len;
        c2d.fillStyle = A.rgba(d.s > 0.5 ? pal.a : '#d9f1ff', a); A.roundRect(c2d, xx - len / 2, yy, len, 1.2, 1); c2d.fill();
      });
      c2d.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(draw);
    }
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 14 && Math.abs(r.height - H) < 14) return; resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () {
      destroyed = true; cancelAnimationFrame(raf); clearInterval(interval); window.removeEventListener('resize', onResize); stopScape();
      if (status === 'running' || status === 'paused') {
        const elapsed = status === 'running' ? elapsedBase + (performance.now() - runStart) / 1000 : elapsedBase;
        if (elapsed >= 30) { relic.breathMinutes = Math.round(((relic.breathMinutes || 0) + Math.max(1, Math.round(elapsed / 60))) * 10) / 10; relic.sessions = (relic.sessions || 0) + 1; relic.lastSessionAt = new Date().toISOString(); ctx.save(); }
      }
    });
    updateTotal(); resetIdle(); resize(); raf = requestAnimationFrame(draw);
    const interval = setInterval(tick, 150);
  }
  register('silent-sea', function (root, ctx) { mountSilentSea(root, ctx, false); });
  register('breath-free', function (root, ctx) { mountSilentSea(root, ctx, true); });

  /* ============================================================
     第七夜 · 梦境炼金炉
     ============================================================ */
  register('dream-forge', function (root, ctx) {
    const pal = ctx.chapter.palette;
    const relic = ctx.state.relics['7'];
    const ings = G.dreamIngredients;
    const ingMap = {}; ings.forEach(function (i) { ingMap[i.id] = i; });
    const recipeMap = {};
    G.dreamRecipes.forEach(function (r) { recipeMap[r.items.slice().sort().join('+')] = r; });
    const nouns = ['寓言', '回声', '信笺', '花园', '渡口', '潮汐', '星群', '清晨'];
    let selected = [], current = null, artCanvas = null, artDream = null, artW = 0, artH = 0, raf = 0, destroyed = false, last = 0;

    root.innerHTML = [
      '<div class="exp exp-dream" data-exp="dream-forge">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 梦境炼金炉</span><span class="exp-top-note" id="dreamCount"></span></div>',
      '  <div class="dream-layout">',
      '    <div class="dream-left">',
      '      <div class="dream-ingredients" id="dreamIngredients"></div>',
      '      <div class="dream-slots" id="dreamSlots"></div>',
      '      <div class="exp-controls dream-controls"><button class="btn btn--gold btn--sm" id="dreamForge" type="button">投入炼金炉</button><button class="btn btn--ghost btn--sm" id="dreamRandom" type="button">命运取材</button><button class="btn btn--text btn--sm" id="dreamClear" type="button">清空</button></div>',
      '      <p class="exp-caption">选三种意象，让它们发生反应。没有哪一种解释是标准答案；请把注意力放在那个让你心里轻轻一动的词上。</p>',
      '    </div>',
      '    <div class="dream-right" id="dreamResult"><div class="dream-empty"><span class="dream-empty-star">✦</span><p>选三种意象，<br>让它们发生反应。</p></div></div>',
      '  </div>',
      '  <div class="dream-album"><div class="album-head"><h3>你的《梦谱》</h3><span id="dreamAlbumCount"></span></div><div class="dream-album-grid" id="dreamAlbum"></div></div>',
      '</div>'
    ].join('');
    const ingEl = $('#dreamIngredients', root), slotsEl = $('#dreamSlots', root), resultEl = $('#dreamResult', root), albumEl = $('#dreamAlbum', root), countEl = $('#dreamCount', root), albumCountEl = $('#dreamAlbumCount', root);
    const forgeBtn = $('#dreamForge', root), clearBtn = $('#dreamClear', root), randomBtn = $('#dreamRandom', root);

    function renderIngredients() {
      ingEl.innerHTML = '';
      ings.forEach(function (i) {
        const idx = selected.indexOf(i.id);
        const b = el('button', 'ingredient' + (idx >= 0 ? ' is-selected' : '')); b.type = 'button'; b.dataset.id = i.id;
        b.style.setProperty('--ing', i.color); b.setAttribute('aria-pressed', idx >= 0 ? 'true' : 'false');
        b.append(el('span', 'ingredient-sigil', i.sigil)); b.append(el('span', 'ingredient-name', i.name)); b.append(el('span', 'ingredient-meaning', i.meaning));
        if (idx >= 0) b.append(el('span', 'ingredient-order', String(idx + 1)));
        ingEl.append(b);
      });
    }
    function updateSlots() {
      slotsEl.innerHTML = '';
      for (let i = 0; i < 3; i++) {
        const s = el('div', 'dream-slot' + (selected[i] ? ' is-filled' : ''));
        if (selected[i]) { const ing = ingMap[selected[i]]; s.style.setProperty('--ing', ing.color); s.append(el('span', 'dream-slot-sigil', ing.sigil)); s.append(el('span', 'dream-slot-name', ing.name)); }
        else s.append(el('span', 'dream-slot-empty', '？'));
        slotsEl.append(s);
        if (i < 2) slotsEl.append(el('span', 'dream-slot-plus', '+'));
      }
      forgeBtn.disabled = selected.length !== 3; clearBtn.disabled = selected.length === 0;
      forgeBtn.textContent = selected.length === 3 ? '投入炼金炉 ✦' : '还差 ' + (3 - selected.length) + ' 种意象';
      updateCounts();
    }
    function updateCounts() {
      const keys = Object.keys(relic.dreams);
      let curated = 0; keys.forEach(function (k) { if (relic.dreams[k].curated) curated++; });
      countEl.textContent = '梦谱 ' + keys.length + ' 篇 · 旧梦 ' + curated + ' / ' + window.NGames.dreamRecipes.length;
      albumCountEl.textContent = '已收录 ' + keys.length + ' 篇' + (curated ? ' · 其中 ' + curated + ' 篇是星辰写好的旧梦' : '');
    }
    function renderAlbum() {
      albumEl.innerHTML = '';
      const keys = Object.keys(relic.dreams).sort(function (a, b) { return String(relic.dreams[b].at).localeCompare(String(relic.dreams[a].at)); });
      if (!keys.length) {
        const empty = el('p', 'dream-album-empty', '炼成的梦会收在这里。第一次尝试时，不妨选“鲸、月、镜”。');
        albumEl.append(empty); return;
      }
      keys.forEach(function (k) {
        const d = relic.dreams[k];
        const b = el('button', 'dream-mini'); b.type = 'button';
        b.append(el('span', 'dream-mini-sigils', d.items.map(function (id) { return ingMap[id] ? ingMap[id].sigil : ''; }).join(' · ')));
        b.append(el('strong', 'dream-mini-title', d.title));
        b.append(el('span', 'dream-mini-meta', d.curated ? '星辰旧梦' : '夜风手记'));
        b.addEventListener('click', function () { selected = d.items.slice(); loadDream(d); ctx.audio.chime(); });
        albumEl.append(b);
      });
    }
    function recipeResult(ids) {
      const key = ids.slice().sort().join('+');
      const r = recipeMap[key];
      if (r) return { key: key, items: r.items.slice(), title: r.title, lines: r.lines.slice(), note: r.note, curated: true };
      const a = ingMap[ids[0]], b = ingMap[ids[1]], c = ingMap[ids[2]];
      const rnd = A.seededRandom('dream-' + key + '-' + ctx.name);
      const noun = nouns[Math.floor(rnd() * nouns.length)];
      return {
        key: key, items: ids.slice(), title: '《' + a.name + '与' + c.name + '的' + noun + '》', curated: false,
        lines: [a.line, b.line, c.sigil + '在' + a.sigil + '与' + b.sigil + '之间醒来，', '你以为是梦，其实是梦认出了你。'],
        note: '当「' + a.meaning + '」遇见「' + b.meaning + '」，' + c.name + '便不再是它自己。这组意象没有唯一答案——留意最让你心里一动的那一句，那往往不是解释，而是邀请。'
      };
    }
    function loadDream(d) {
      current = d; selected = d.items.slice(); renderIngredients(); updateSlots();
      renderResult(d); artDream = d; drawArtRef = d;
    }
    function renderResult(d) {
      resultEl.innerHTML = '';
      const card = el('article', 'dream-card');
      const artWrap = el('div', 'dream-art-wrap'); const cv = el('canvas', 'dream-art'); cv.setAttribute('aria-label', '为梦境《' + d.title + '》生成的意象画'); artWrap.append(cv);
      const info = el('div', 'dream-info');
      info.append(el('div', 'eyebrow', d.curated ? '梦谱新页 · 星辰旧梦' : '梦谱新页 · 夜风手记'));
      info.append(el('h3', 'dream-title', d.title));
      const poem = el('div', 'dream-poem'); d.lines.forEach(function (line) { poem.append(el('p', '', line)); }); info.append(poem);
      info.append(el('p', 'dream-note', d.note));
      const sigs = el('div', 'dream-sigs'); d.items.forEach(function (id) { const ing = ingMap[id]; const s = el('span', 'dream-sig'); s.style.setProperty('--ing', ing.color); s.append(el('b', '', ing.sigil)); s.append(el('small', '', ing.name)); sigs.append(s); }); info.append(sigs);
      card.append(artWrap, info); resultEl.append(card);
      artW = 0; artH = 0; artCanvas = cv; artDream = d;
    }
    function forge() {
      if (selected.length !== 3) { ctx.toast('还差一点。炼金炉需要恰好三种意象。'); return; }
      const ids = selected.slice(), key = ids.slice().sort().join('+');
      let d = relic.dreams[key]; let isNew = false;
      if (!d) { const r = recipeResult(ids); d = { key: key, items: r.items, title: r.title, lines: r.lines, note: r.note, curated: r.curated, at: new Date().toISOString() }; relic.dreams[key] = d; ctx.save(); isNew = true; }
      renderAlbum(); loadDream(d); updateCounts();
      ctx.audio.sparkle(); ctx.burstAt(resultEl, { count: isNew ? 26 : 12, colors: [pal.a, pal.b, '#fff1d8'] });
      if (isNew) ctx.toast('一段新的梦被炼成了：' + d.title);
      else ctx.toast('这组梦已经住在你的《梦谱》里了。');
    }
    ingEl.addEventListener('click', function (e) {
      const b = e.target.closest('.ingredient'); if (!b) return;
      const id = b.dataset.id, at = selected.indexOf(id);
      if (at >= 0) selected.splice(at, 1);
      else if (selected.length >= 3) { ctx.toast('炼金炉只容得下三种意象。先取出一枚，再放入新的。'); return; }
      else selected.push(id);
      renderIngredients(); updateSlots(); ctx.audio.tick();
    });
    forgeBtn.addEventListener('click', forge);
    clearBtn.addEventListener('click', function () { selected = []; renderIngredients(); updateSlots(); ctx.audio.whoosh(); });
    randomBtn.addEventListener('click', function () {
      const pool = ings.map(function (i) { return i.id; }); selected = [];
      while (selected.length < 3) { const x = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; selected.push(x); }
      renderIngredients(); updateSlots(); ctx.audio.whoosh(); forge();
    });

    function drawArt(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; const t = now / 1000;
      if (artCanvas && artCanvas.isConnected) {
        const r = artCanvas.getBoundingClientRect();
        const w = Math.max(160, Math.round(r.width)), h = Math.max(110, Math.round(r.height));
        if (Math.abs(w - artW) > 2 || Math.abs(h - artH) > 2) {
          artW = w; artH = h; const dpr = Math.min(window.devicePixelRatio || 1, 2);
          artCanvas.width = Math.round(w * dpr); artCanvas.height = Math.round(h * dpr);
          const c = artCanvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        const c = artCanvas.getContext('2d');
        const d = artDream || { items: selected.length === 3 ? selected : ['rain', 'whale', 'moon'] };
        const ids = (d.items && d.items.length === 3) ? d.items : ['rain', 'whale', 'moon'];
        const a = ingMap[ids[0]], b = ingMap[ids[1]], cc = ingMap[ids[2]];
        c.clearRect(0, 0, artW, artH);
        const bg = c.createLinearGradient(0, 0, artW, artH);
        bg.addColorStop(0, '#0b0a18'); bg.addColorStop(1, '#150d22'); c.fillStyle = bg; c.fillRect(0, 0, artW, artH);
        const blobs = [
          { x: artW * 0.25 + Math.sin(t * 0.21) * 16, y: artH * 0.3 + Math.cos(t * 0.18) * 12, col: a.color, r: artW * 0.42 },
          { x: artW * 0.76 + Math.cos(t * 0.17) * 14, y: artH * 0.32 + Math.sin(t * 0.23) * 10, col: b.color, r: artW * 0.4 },
          { x: artW * 0.5 + Math.sin(t * 0.15 + 1) * 20, y: artH * 0.82, col: cc.color, r: artW * 0.44 }
        ];
        blobs.forEach(function (bl) {
          const g = c.createRadialGradient(bl.x, bl.y, 0, bl.x, bl.y, bl.r);
          g.addColorStop(0, A.rgba(bl.col, 0.36)); g.addColorStop(0.4, A.rgba(bl.col, 0.13)); g.addColorStop(1, A.rgba(bl.col, 0));
          c.fillStyle = g; c.beginPath(); c.arc(bl.x, bl.y, bl.r, 0, TAU); c.fill();
        });
        const rs = A.seededRandom('art-' + ids.slice().sort().join('+'));
        for (let i = 0; i < 55; i++) {
          const x = rs() * artW, y = rs() * artH * 0.8, al = 0.15 + 0.4 * (0.5 + 0.5 * Math.sin(t * (0.5 + rs()) + rs() * 9));
          c.fillStyle = A.rgba(i % 4 === 0 ? '#ffe8c0' : '#e8e2ff', al); c.beginPath(); c.arc(x, y, 0.5 + rs() * 1.2, 0, TAU); c.fill();
        }
        // 三颗意象光球与连接线
        const pts = [
          { x: artW * (0.28 + 0.025 * Math.sin(t * 0.45)), y: artH * (0.36 + 0.03 * Math.cos(t * 0.38)), ing: a },
          { x: artW * (0.72 + 0.025 * Math.cos(t * 0.4)), y: artH * (0.34 + 0.03 * Math.sin(t * 0.52)), ing: b },
          { x: artW * 0.5, y: artH * (0.73 + 0.03 * Math.sin(t * 0.47 + 1.7)), ing: cc }
        ];
        c.lineWidth = 1; c.setLineDash([2, 7]);
        for (let i = 0; i < 3; i++) {
          const p = pts[i], q = pts[(i + 1) % 3];
          const lg = c.createLinearGradient(p.x, p.y, q.x, q.y);
          lg.addColorStop(0, A.rgba(p.ing.color, 0.55)); lg.addColorStop(1, A.rgba(q.ing.color, 0.4));
          c.strokeStyle = lg; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
        }
        c.setLineDash([]);
        // 中心环
        const cx = artW * 0.5, cy = artH * 0.47, rr = Math.min(artW, artH) * 0.2;
        c.save(); c.translate(cx, cy); c.rotate(t * 0.08);
        [1, 1.3, 1.62].forEach(function (k, i) { c.strokeStyle = A.rgba(i === 1 ? pal.a : pal.b, 0.22); c.lineWidth = i === 1 ? 1.1 : 0.8; c.setLineDash(i === 2 ? [2, 6] : []); c.beginPath(); c.arc(0, 0, rr * k, 0, TAU); c.stroke(); });
        c.setLineDash([]); c.restore();
        const star6 = function (x, y, r, col) {
          c.save(); c.translate(x, y); c.rotate(t * 0.11);
          c.fillStyle = A.rgba(col, 0.9); c.beginPath();
          for (let k = 0; k < 8; k++) { const r1 = k % 2 ? r * 0.32 : r; const a = k / 8 * TAU; if (k === 0) c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); else c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
          c.closePath(); c.fill(); c.restore();
        };
        pts.forEach(function (p, i) {
          const R = Math.min(artW, artH) * 0.165 + i * 2;
          const halo = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 1.6);
          halo.addColorStop(0, A.rgba(p.ing.color, 0.55)); halo.addColorStop(0.55, A.rgba(p.ing.color, 0.2)); halo.addColorStop(1, A.rgba(p.ing.color, 0));
          c.fillStyle = halo; c.beginPath(); c.arc(p.x, p.y, R * 1.6, 0, TAU); c.fill();
          c.fillStyle = 'rgba(8,7,20,0.72)'; c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill();
          c.strokeStyle = A.rgba(p.ing.color, 0.9); c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
          c.font = '600 ' + Math.round(R * 0.86) + 'px "KaiTi","STKaiti","Kaiti SC",serif';
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = A.rgba('#fff8ed', 0.96);
          c.shadowColor = A.rgba(p.ing.color, 0.9); c.shadowBlur = 14; c.fillText(p.ing.sigil, p.x, p.y + R * 0.05); c.shadowBlur = 0;
        });
        star6(cx, cy, Math.min(artW, artH) * 0.055, pal.a);
        // 漂浮符号
        for (let i = 0; i < 6; i++) {
          const an = t * 0.16 + i * 1.05; const x = cx + Math.cos(an) * artW * 0.24, y = cy + Math.sin(an * 1.3) * artH * 0.24;
          c.fillStyle = A.rgba(i % 2 ? pal.a : pal.b, 0.28 + 0.22 * Math.sin(t + i)); c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill();
        }
      }
      raf = requestAnimationFrame(drawArt);
    }
    let drawArtRef = null;
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); });
    renderIngredients(); updateSlots(); renderAlbum(); raf = requestAnimationFrame(drawArt);
    // 若之前有收藏，默认展示最近一篇，不覆盖当前选择
    const savedKeys = Object.keys(relic.dreams);
    if (savedKeys.length) {
      const latest = relic.dreams[savedKeys[savedKeys.length - 1]];
      if (latest) { selected = latest.items.slice(); renderIngredients(); updateSlots(); loadDream(latest); }
    }
  });

  /* ============================================================
     第八夜 · 双星共振 + 星笺信箱
     ============================================================ */
  register('twin-stars', function (root, ctx) {
    const pal = ctx.chapter.palette;
    const relic = ctx.state.relics['8'];
    const target = 12;
    root.innerHTML = [
      '<div class="exp exp-twin" data-exp="twin-stars">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 双星共振</span><span class="exp-top-note" id="twinStatus">尚未开始</span></div>',
      '  <div class="twin-stage"><canvas id="twinCanvas" aria-label="两颗相互绕行的星"></canvas>',
      '    <div class="twin-overlay">',
      '      <div class="twin-target" id="twinTarget">和鸣 0 / 12</div>',
      '      <div class="twin-call" id="twinCall">两颗星，各自旋转；你不控制 TA 的轨迹，只能选择如何回应。</div>',
      '      <div class="twin-actions"><button class="btn btn--gold btn--sm" id="twinStart" type="button">开始共舞</button><button class="btn btn--ghost btn--sm" id="twinRespond" type="button" disabled>回应 · 轻触 / 空格</button></div>',
      '    </div>',
      '  </div>',
      '  <p class="exp-caption">当 TA 的光环亮起，在它呼唤的那几秒里回应。没有惩罚，也不会失败——错过一次，下一次呼唤仍会到来。共十二次和鸣，双星便会共明。</p>',
      '  <div class="letter-block">',
      '    <div class="letter-head"><div><div class="eyebrow">星笺信箱</div><h3>写一封不一定要寄出的信</h3></div><p>它只保存在这台设备里，不会上传到任何地方。</p></div>',
      '    <div class="letter-form">',
      '      <div class="field"><label for="letterTo">写给</label><input id="letterTo" maxlength="24" placeholder="一个名字，或“曾经的你”" autocomplete="off"></div>',
      '      <div class="field"><label for="letterText">信的内容</label><textarea id="letterText" rows="4" maxlength="900" placeholder="你可以不解释、不辩白、不索取，只写下此刻真正想说的话。"></textarea></div>',
      '      <button class="btn btn--gold btn--sm" id="letterSave" type="button">放进星笺信箱</button>',
      '    </div>',
      '    <div class="letter-list" id="letterList"></div>',
      '  </div>',
      '</div>'
    ].join('');
    const canvas = $('#twinCanvas', root), c2d = canvas.getContext('2d');
    const statusEl = $('#twinStatus', root), callEl = $('#twinCall', root), targetEl = $('#twinTarget', root);
    const startBtn = $('#twinStart', root), respondBtn = $('#twinRespond', root);
    const letterTo = $('#letterTo', root), letterText = $('#letterText', root), letterList = $('#letterList', root);
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false, last = 0;
    let running = false, harmony = 0, phase = 'idle', nextCallAt = 0, callAt = 0, callWindowEnd = 0, replyFlash = 0, replyStart = 0, done = !!(relic.dance && relic.dance.completedAt);
    const sr = A.seededRandom('twin-stars'); const stardust = []; for (let i = 0; i < 100; i++) stardust.push({ x: sr(), y: sr(), r: 0.4 + sr() * 1.25, ph: sr() * 9, sp: 0.4 + sr() * 1.1, warm: sr() < 0.3 });

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(300, Math.round(r.width)); H = Math.max(220, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function updateHud() {
      targetEl.textContent = '和鸣 ' + harmony + ' / ' + target;
      if (running) statusEl.textContent = phase === 'calling' ? 'TA 正在呼唤你' : (phase === 'rest' ? '余音还在回荡' : '两颗星，正在靠近');
      else if (done && harmony >= target) statusEl.textContent = '双星共明 · ' + target + ' / ' + target;
      else if (done) statusEl.textContent = '共明已完成 · 可再次共舞';
      else statusEl.textContent = relic.dance && relic.dance.completedAt ? '上一次：十二次和鸣' : '尚未开始';
    }
    function startDance() {
      running = true; done = false; harmony = 0; phase = 'wait'; callAt = 0; replyFlash = 0; nextCallAt = performance.now() + 1800;
      startBtn.textContent = '重新开始'; respondBtn.disabled = true;
      callEl.textContent = '两颗星开始靠近。先只是看着它们，等 TA 先开口。';
      updateHud(); ctx.audio.whoosh(); ctx.audio.sparkle();
    }
    function finishDance() {
      running = false; done = true; phase = 'complete'; respondBtn.disabled = true; startBtn.textContent = '再共舞一曲';
      harmony = target;
      callEl.textContent = '双星共明。十二次回应，连成一条只属于此刻的轨道。你无法决定 TA 的轨迹，却可以决定自己如何回应。';
      relic.dance = { harmony: target, target: target, completedAt: new Date().toISOString() }; ctx.save();
      updateHud(); ctx.audio.success(); ctx.burstAt(canvas, { count: 46, colors: [pal.a, pal.b, '#fff1d8'], speed: 5.8, ring: 150 });
      ctx.toast('十二次回应，已汇成双星共明 ✦');
    }
    function respond() {
      if (!running) { ctx.toast('轻触“开始共舞”，再听 TA 的呼唤。'); return; }
      const now = performance.now();
      if (phase !== 'calling') {
        callEl.textContent = phase === 'rest' ? '刚刚听见了你的回应。让余音再走一会儿。' : '再听一会儿。先让 TA 开口，再把你的光送过去。';
        return;
      }
      harmony += 1; phase = 'rest'; nextCallAt = now + 1900 + Math.random() * 700; replyFlash = 1; replyStart = now; respondBtn.disabled = true;
      callEl.textContent = '「我听见了。」——你的星化作一束光，落向 TA。';
      updateHud(); ctx.audio.sparkle(); ctx.audio.success();
      ctx.burstAt(canvas, { count: 14, colors: [pal.a, pal.b, '#ffffff'], speed: 3.4 });
      if (harmony >= target) finishDance(); else ctx.toast('和鸣 +1 · ' + harmony + ' / ' + target);
    }
    function tick(now) {
      if (destroyed) return;
      const t = now / 1000, dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (running) {
        if (phase === 'wait' && now >= nextCallAt) {
          phase = 'calling'; callAt = now; callWindowEnd = now + 3000; respondBtn.disabled = false;
          callEl.textContent = 'TA 在呼唤。轻触星图、按下「回应」，或按空格键。'; updateHud(); ctx.audio.chime(2);
        } else if (phase === 'calling' && now > callWindowEnd) {
          phase = 'wait'; nextCallAt = now + 2200 + Math.random() * 900; respondBtn.disabled = true;
          callEl.textContent = '这一次你没有来得及回应。没关系，TA 的呼唤还会再来。'; updateHud();
        } else if (phase === 'rest' && now >= nextCallAt) {
          phase = 'wait'; nextCallAt = now + 700 + Math.random() * 600; callEl.textContent = '安静地听。下一次呼唤，正在路上。'; updateHud();
        }
      }
      if (replyFlash > 0) replyFlash = Math.max(0, replyFlash - dt * 0.85);
      c2d.clearRect(0, 0, W, H);
      const bg = c2d.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#190b15'); bg.addColorStop(0.55, '#22101b'); bg.addColorStop(1, '#0f0a17');
      c2d.fillStyle = bg; c2d.fillRect(0, 0, W, H);
      let glow = c2d.createRadialGradient(W * 0.28, H * 0.38, 0, W * 0.28, H * 0.38, W * 0.5);
      glow.addColorStop(0, 'rgba(255,179,166,0.16)'); glow.addColorStop(0.5, 'rgba(255,179,166,0.04)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      c2d.fillStyle = glow; c2d.fillRect(0, 0, W, H);
      glow = c2d.createRadialGradient(W * 0.74, H * 0.6, 0, W * 0.74, H * 0.6, W * 0.46);
      glow.addColorStop(0, 'rgba(255,217,146,0.14)'); glow.addColorStop(0.5, 'rgba(255,217,146,0.035)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      c2d.fillStyle = glow; c2d.fillRect(0, 0, W, H);
      stardust.forEach(function (s, i) {
        const a = 0.14 + 0.42 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        c2d.fillStyle = A.rgba(s.warm ? '#ffe4b4' : '#eadfff', a); c2d.beginPath(); c2d.arc(s.x * W, s.y * H, s.r, 0, TAU); c2d.fill();
      });
      const cx = W * 0.5, cy = H * 0.51, R = Math.min(W, H) * 0.5, rot = -0.26;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const orbit = function (px, py) { return { x: cx + px * cs - py * sn, y: cy + px * sn + py * cs }; };
      // 轨道
      [0.76, 0.96].forEach(function (k, i) {
        c2d.save(); c2d.translate(cx, cy); c2d.rotate(rot); c2d.strokeStyle = A.rgba(i ? pal.a : pal.b, 0.24); c2d.lineWidth = 1; c2d.setLineDash(i ? [2, 7] : []); c2d.beginPath(); c2d.ellipse(0, 0, R * k, R * k * 0.38, 0, 0, TAU); c2d.stroke(); c2d.restore();
      });
      c2d.setLineDash([]);
      const ax = R * 0.57 * Math.cos(t * 0.42 + 0.5), ay = R * 0.57 * 0.37 * Math.sin(t * 0.42 + 0.5);
      const bx = R * 0.79 * Math.cos(-t * 0.33 + 2.2), by = R * 0.79 * 0.37 * Math.sin(-t * 0.33 + 2.2);
      const pA = orbit(ax, ay), pB = orbit(bx, by);
      // 呼唤涟漪
      if (running && phase === 'calling') {
        const prog = Math.min(1, (performance.now() - callAt) / 3000);
        for (let k = 0; k < 3; k++) {
          const p = (prog + k / 3) % 1, rr = R * (0.09 + p * 0.62);
          c2d.strokeStyle = A.rgba(pal.b, (1 - p) * 0.56); c2d.lineWidth = 1.5;
          c2d.beginPath(); c2d.ellipse(pA.x, pA.y, rr, rr * 0.82, 0, 0, TAU); c2d.stroke();
        }
      }
      // 回应的光桥
      if (replyFlash > 0) {
        const lg = c2d.createLinearGradient(pB.x, pB.y, pA.x, pA.y);
        lg.addColorStop(0, A.rgba(pal.a, replyFlash)); lg.addColorStop(1, A.rgba(pal.b, replyFlash));
        c2d.strokeStyle = lg; c2d.lineWidth = 2.2; c2d.beginPath(); c2d.moveTo(pB.x, pB.y); c2d.lineTo(pA.x, pA.y); c2d.stroke();
        const q = 1 - replyFlash; c2d.fillStyle = 'rgba(255,250,240,' + replyFlash + ')'; c2d.beginPath(); c2d.arc(lerp(pB.x, pA.x, q), lerp(pB.y, pA.y, q), 3, 0, TAU); c2d.fill();
      }
      // 星体
      const drawStar = function (p, col, isA, size) {
        const pulse = isA && running && phase === 'calling' ? 1 + 0.18 * Math.sin(t * 12) : 1;
        const halo = c2d.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 7.2 * pulse);
        halo.addColorStop(0, A.rgba(col, 0.66)); halo.addColorStop(0.28, A.rgba(col, 0.26)); halo.addColorStop(1, A.rgba(col, 0));
        c2d.fillStyle = halo; c2d.beginPath(); c2d.arc(p.x, p.y, size * 7.2 * pulse, 0, TAU); c2d.fill();
        c2d.fillStyle = '#fff9ef'; c2d.beginPath(); c2d.arc(p.x, p.y, size, 0, TAU); c2d.fill();
        if (isA && running && phase === 'calling') {
          c2d.strokeStyle = A.rgba('#ffffff', 0.55 + 0.35 * Math.sin(t * 10)); c2d.lineWidth = 1.4; c2d.beginPath(); c2d.arc(p.x, p.y, size * 2.1, 0, TAU); c2d.stroke();
        }
      };
      drawStar(pA, pal.b, true, 4.6); drawStar(pB, pal.a, false, 5.2);
      // 名字标签
      c2d.font = '500 14px "KaiTi","STKaiti",serif'; c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
      c2d.fillStyle = A.rgba(pal.b, 0.9); c2d.fillText('TA', pA.x, pA.y + 26);
      c2d.fillStyle = A.rgba(pal.a, 0.92); c2d.fillText('你', pB.x, pB.y + 28);
      // 中央微光
      c2d.fillStyle = A.rgba('#fff0d0', 0.3 + 0.15 * Math.sin(t * 0.9)); c2d.beginPath(); c2d.arc(cx, cy, 1.6, 0, TAU); c2d.fill();
      raf = requestAnimationFrame(tick);
    }
    function lerp(a, b, t) { return a + (b - a) * t; }
    startBtn.addEventListener('click', startDance);
    respondBtn.addEventListener('click', respond);
    canvas.addEventListener('pointerdown', function () { if (running) respond(); });
    function onKey(e) {
      if (!root.isConnected) return;
      if (e.code === 'Space' || e.key === ' ') {
        const tag = (e.target && e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
        if (!running) return;
        e.preventDefault(); respond();
      }
    }
    window.addEventListener('keydown', onKey);

    /* ---- 星笺信箱 ---- */
    function renderLetters() {
      letterList.innerHTML = '';
      const arr = relic.letters || [];
      if (!arr.length) { letterList.append(el('p', 'letter-empty', '信箱还是空的。有些话不必寄出，但可以被认真地写下来。')); return; }
      arr.slice().reverse().forEach(function (l) {
        const card = el('div', 'letter-card');
        const head = el('div', 'letter-card-head'); head.append(el('span', 'letter-to', '致 ' + l.to)); head.append(el('span', 'letter-date', new Date(l.at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })));
        card.append(head); card.append(el('p', 'letter-body', l.text));
        const del = el('button', 'letter-delete', '取出这封信'); del.type = 'button';
        del.addEventListener('click', function () {
          ctx.confirm({ title: '取出这封信？', text: '它只会从这台设备的星笺信箱里消失，不会影响任何别的地方。', ok: '取出', cancel: '留下它' }).then(function (ok) {
            if (!ok) return; relic.letters = relic.letters.filter(function (x) { return x.id !== l.id; }); ctx.save(); renderLetters(); ctx.toast('信已取出。但写它时的那份真心，已经发生过。');
          });
        });
        card.append(del); letterList.append(card);
      });
    }
    $('#letterSave', root).addEventListener('click', function () {
      const text = letterText.value.trim();
      if (!text) { ctx.toast('先写下一点想说的话，再把它放进信箱。'); letterText.focus(); return; }
      if ((relic.letters || []).length >= 40) { ctx.toast('信箱已经很满了。取出几封旧信，才能放进新的。'); return; }
      relic.letters = relic.letters || [];
      relic.letters.push({ id: 'l-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), to: letterTo.value.trim() || '某个此刻不在场的人', text: text, at: new Date().toISOString() });
      ctx.save(); letterText.value = ''; renderLetters(); ctx.audio.chime(); ctx.audio.sparkle();
      ctx.burstAt(letterList, { count: 16, colors: [pal.a, pal.b, '#fff1d8'] });
      ctx.toast('信已经放进星笺信箱。它只属于你。');
    });
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 14 && Math.abs(r.height - H) < 14) return; resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); });
    // 初始提示：若曾完成，显示鼓励语
    if (relic.dance && relic.dance.completedAt) { callEl.textContent = '上一次，你们共明了十二次。现在，随时可以重新开始。'; startBtn.textContent = '再共舞一曲'; }
    renderLetters(); updateHud(); resize(); raf = requestAnimationFrame(tick);
  });

  /* ============================================================
     第九夜 · 落星花园（会消散的对称画）
     ============================================================ */
  register('impermanence', function (root, ctx) {
    const pal = ctx.chapter.palette;
    const relic = ctx.state.relics['9'];
    const colors = [pal.a, pal.b, '#ffe6b4', '#b7a4ff', '#a9e8ff'];
    root.innerHTML = [
      '<div class="exp exp-petal" data-exp="impermanence">',
      '  <div class="exp-top"><span class="eyebrow">星室 · 落星花园</span><span class="exp-top-note" id="petalHint">按住并拖动，画一朵会消散的花</span></div>',
      '  <div class="petal-stage" id="petalStage">',
      '    <canvas id="petalBg" aria-hidden="true"></canvas>',
      '    <canvas id="petalInk" aria-label="六重对称的会消散的花园画布，按住并拖动即可作画"></canvas>',
      '    <div class="petal-overlay" id="petalOverlay"><span>风来了。</span><span>看着它，不必挽留。</span></div>',
      '  </div>',
      '  <div class="exp-controls"><button class="btn btn--gold btn--sm" id="petalRelease" type="button" disabled>让风带走</button><button class="btn btn--ghost btn--sm" id="petalSave" type="button">封存此刻</button><button class="btn btn--text btn--sm" id="petalClear" type="button">重新落笔</button></div>',
      '  <div class="petal-message" id="petalMessage">你不必留住它。看见，就已经足够。</div>',
      '  <p class="exp-caption">抬起手，花不会立刻消失；它会像所有真实的事物一样，在时间里慢慢变淡。你可以在它盛开时封存一幅图，也可以只是看着它离开。</p>',
      '</div>'
    ].join('');
    const stage = $('#petalStage', root), bg = $('#petalBg', root), ink = $('#petalInk', root), bctx = bg.getContext('2d'), ictx = ink.getContext('2d');
    const hintEl = $('#petalHint', root), msgEl = $('#petalMessage', root), overlayEl = $('#petalOverlay', root), releaseBtn = $('#petalRelease', root), saveBtn = $('#petalSave', root), clearBtn = $('#petalClear', root);
    let W = 0, H = 0, DPR = 1, raf = 0, destroyed = false, drawing = false, prev = null, totalLen = 0, bloomed = false, fading = false, releasedThisMount = false;
    let pending = [], releaseToken = 0, releaseTimer = 0, lastFrame = 0;
    function resize() {
      const r = stage.getBoundingClientRect();
      W = Math.max(300, Math.round(r.width)); H = Math.max(230, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      [bg, ink].forEach(function (cv) { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); });
      bctx.setTransform(DPR, 0, 0, DPR, 0, 0); ictx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawBg(); ictx.clearRect(0, 0, W, H); pending = []; totalLen = 0; bloomed = false; releaseBtn.disabled = true;
    }
    function drawBg() {
      bctx.clearRect(0, 0, W, H);
      const bgG = bctx.createLinearGradient(0, 0, W, H);
      bgG.addColorStop(0, '#1a1020'); bgG.addColorStop(0.55, '#140e1b'); bgG.addColorStop(1, '#090710');
      bctx.fillStyle = bgG; bctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.5;
      let g = bctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
      g.addColorStop(0, 'rgba(255,182,199,0.13)'); g.addColorStop(0.4, 'rgba(203,216,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = g; bctx.fillRect(0, 0, W, H);
      const sr = A.seededRandom('petal-bg');
      for (let i = 0; i < 75; i++) {
        const x = sr() * W, y = sr() * H, a = 0.15 + sr() * 0.36;
        bctx.fillStyle = A.rgba(i % 5 === 0 ? '#ffe7be' : '#d9d5ff', a); bctx.beginPath(); bctx.arc(x, y, 0.5 + sr() * 1.3, 0, TAU); bctx.fill();
      }
      // 对称导引环
      bctx.save(); bctx.translate(cx, cy);
      [0.26, 0.38, 0.5].forEach(function (k, i) {
        bctx.strokeStyle = A.rgba(i === 1 ? pal.a : pal.b, 0.12); bctx.lineWidth = 0.9; bctx.setLineDash(i === 0 ? [2, 8] : []); bctx.beginPath(); bctx.arc(0, 0, Math.min(W, H) * k, 0, TAU); bctx.stroke();
      });
      bctx.setLineDash([]);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bctx.strokeStyle = A.rgba(pal.b, 0.045); bctx.lineWidth = 0.8; bctx.beginPath(); bctx.moveTo(Math.cos(a) * Math.min(W, H) * 0.08, Math.sin(a) * Math.min(W, H) * 0.08); bctx.lineTo(Math.cos(a) * Math.min(W, H) * 0.52, Math.sin(a) * Math.min(W, H) * 0.52); bctx.stroke(); }
      bctx.fillStyle = 'rgba(255,240,217,0.75)'; bctx.beginPath(); bctx.arc(0, 0, 2.2, 0, TAU); bctx.fill();
      bctx.restore();
    }
    function clearInk() { ictx.save(); ictx.setTransform(1, 0, 0, 1, 0, 0); ictx.clearRect(0, 0, ink.width, ink.height); ictx.restore(); }
    function resetFlower() {
      clearInk(); pending = []; prev = null; drawing = false; totalLen = 0; bloomed = false; fading = false; releasedThisMount = false; releaseToken++;
      clearTimeout(releaseTimer); overlayEl.classList.remove('is-show'); releaseBtn.disabled = true;
      msgEl.textContent = '你不必留住它。看见，就已经足够。'; hintEl.textContent = '按住并拖动，画一朵会消散的花';
    }
    function pt(ev) { const r = ink.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; }
    function onDown(ev) {
      if (fading) return; ev.preventDefault(); drawing = true;
      try { ink.setPointerCapture(ev.pointerId); } catch (e) {}
      prev = pt(ev);
      if (releasedThisMount) { releasedThisMount = false; totalLen = 0; bloomed = false; msgEl.textContent = '新的一朵花，开始了。'; releaseBtn.disabled = true; ctx.audio.chime(); }
      ctx.audio.chime();
    }
    function onMove(ev) {
      if (!drawing || fading) return; ev.preventDefault();
      const p = pt(ev); if (!prev) { prev = p; return; }
      const dx = p.x - prev.x, dy = p.y - prev.y, dist = Math.hypot(dx, dy);
      if (dist < 1.2) return;
      const col = colors[Math.min(colors.length - 1, Math.floor(totalLen / 130) % colors.length)];
      pending.push({ x1: prev.x - W / 2, y1: prev.y - H / 2, x2: p.x - W / 2, y2: p.y - H / 2, color: col, w: 1.3 + Math.min(1.7, dist * 0.055) });
      totalLen += dist; prev = p;
      if (!bloomed && totalLen > 300) {
        bloomed = true; hintEl.textContent = '花已盛开 · 现在，练习让它离开'; releaseBtn.disabled = false; msgEl.textContent = '它可以再开一会儿。等你想松手时，按下“让风带走”。'; ctx.audio.sparkle();
      }
    }
    function onUp() { drawing = false; prev = null; }
    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - (lastFrame || now)) / 1000); const norm = dt * 60; lastFrame = now;
      // 已画的花在时间里慢慢变淡
      ictx.save(); ictx.globalCompositeOperation = 'destination-out';
      ictx.fillStyle = 'rgba(0,0,0,' + (fading ? 0.014 * norm : 0.0085 * norm) + ')';
      ictx.fillRect(0, 0, W, H); ictx.restore();
      if (pending.length) {
        ictx.save(); ictx.globalCompositeOperation = 'lighter'; ictx.lineCap = 'round'; ictx.lineJoin = 'round';
        pending.forEach(function (s) {
          for (let mirror = 0; mirror < 2; mirror++) {
            for (let k = 0; k < 6; k++) {
              const ang = k * TAU / 6, c = Math.cos(ang), sn = Math.sin(ang);
              const f = function (x, y) { const xx = mirror ? x : x, yy = mirror ? -y : y; return { x: W / 2 + xx * c - yy * sn, y: H / 2 + xx * sn + yy * c }; };
              const a = f(s.x1, s.y1), b = f(s.x2, s.y2);
              ictx.strokeStyle = s.color; ictx.globalAlpha = 0.82; ictx.lineWidth = s.w; ictx.shadowColor = s.color; ictx.shadowBlur = 11;
              ictx.beginPath(); ictx.moveTo(a.x, a.y); ictx.lineTo(b.x, b.y); ictx.stroke();
            }
          }
        });
        ictx.restore(); pending = [];
      }
      raf = requestAnimationFrame(frame);
    }
    function releaseFlower() {
      if (fading) return;
      if (!bloomed || totalLen < 90) { msgEl.textContent = '这里还没有一朵盛开的花。先让手带着光，在画布上走一走吧。'; ctx.toast('再多画一点，让花先开起来。'); return; }
      fading = true; overlayEl.classList.add('is-show'); releaseBtn.disabled = true; hintEl.textContent = '风正在带走它……'; ctx.audio.whoosh(); ctx.audio.chime(3);
      const token = ++releaseToken;
      releaseTimer = setTimeout(function () {
        if (destroyed || token !== releaseToken) return;
        clearInk(); fading = false; drawing = false; pending = []; totalLen = 0; bloomed = false; releasedThisMount = true;
        overlayEl.classList.remove('is-show'); hintEl.textContent = '它已经归于风。想再画时，随时开始。';
        msgEl.textContent = '花已归于风。但它曾经盛开过——这件事，不会消失。';
        relic.releasedCount = (relic.releasedCount || 0) + 1; relic.savedAt = new Date().toISOString(); ctx.save();
        ctx.audio.sparkle(); ctx.toast('第 ' + relic.releasedCount + ' 朵花，已经归于风。');
      }, 4200);
    }
    function saveFlower() {
      const tmp = document.createElement('canvas'); tmp.width = ink.width; tmp.height = ink.height;
      const t = tmp.getContext('2d'); t.drawImage(bg, 0, 0); t.drawImage(ink, 0, 0);
      const ok = A.downloadCanvas(tmp, '落星花园-' + ctx.name + '.png');
      ctx.toast(ok ? '这一刻的花园，已封存在你的设备里。' : '浏览器暂时不允许下载，请稍后再试。');
      if (ok) { relic.savedAt = new Date().toISOString(); ctx.save(); }
    }
    function clearAll() { releaseToken++; clearTimeout(releaseTimer); resetFlower(); ctx.audio.whoosh(); ctx.toast('画布重新归于空白。'); }
    ink.addEventListener('pointerdown', onDown); ink.addEventListener('pointermove', onMove); ink.addEventListener('pointerup', onUp); ink.addEventListener('pointercancel', onUp); ink.addEventListener('pointerleave', onUp);
    releaseBtn.addEventListener('click', releaseFlower); saveBtn.addEventListener('click', saveFlower); clearBtn.addEventListener('click', clearAll);
    function onResize() { const r = stage.getBoundingClientRect(); if (Math.abs(r.width - W) < 14 && Math.abs(r.height - H) < 14) return; resetFlower(); resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); clearTimeout(releaseTimer); window.removeEventListener('resize', onResize); });
    resize(); raf = requestAnimationFrame(frame);
  });

})();
