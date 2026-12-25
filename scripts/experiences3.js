/* 鎏金星穹 · 第十夜加冕典礼 + 自由星域（诗坊、观星画布） */
(function () {
  'use strict';
  const A = window.NArt, N = window.NExp, G = window.NGames, C = window.NContent;
  const $ = N.$, $$ = N.$$, el = N.el, fmtTime = N.fmtTime;
  const register = N.register, onCleanup = N.onCleanup;
  const TAU = A.TAU;

  function safeFileName(s) { return String(s || '旅人').replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 36) || '旅人'; }
  function prepCanvas(cv, minW, minH) {
    const r = cv.getBoundingClientRect();
    const w = Math.max(minW || 100, Math.round(r.width)), h = Math.max(minH || 80, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, w: w, h: h };
  }

  /* ============================================================
     第十夜 · 加冕之夜
     ============================================================ */
  register('finale', function (root, ctx) {
    const site = C.site, chapters = ctx.chapters || C.chapters;
    const st = ctx.state, p = st.profile, relics = st.relics;
    const pal = ctx.chapter.palette;
    const now = new Date();

    root.innerHTML = [
      '<div class="exp exp-finale" id="finaleRoot">',
      '  <div class="finale-reliquary">',
      '    <div class="finale-reliquary-head"><span class="eyebrow">RELiquarium · 群星归位</span><span class="finale-star-count" id="finaleStarCount"></span></div>',
      '    <div class="relic-grid" id="finaleRelics"></div>',
      '  </div>',
      '  <div class="finale-crown">',
      '    <div class="crown-copy"><div class="eyebrow">RITUAL · 为自己加冕</div><h3>把手放在星冕上，按久一点</h3><p>这顶星冕不是别人赐给你的奖赏，也不是用来压过谁的荣耀。它只是你亲手为自己戴上的确认：我走过来了，我愿意继续成为我自己。</p></div>',
      '    <div class="crown-stage"><canvas id="crownCanvas" aria-hidden="true"></canvas>',
      '      <div class="crown-ui"><div class="crown-status" id="crownStatus"></div><button class="crown-btn" id="crownBtn" type="button"><span class="crown-btn-aura"></span><span class="crown-btn-text" id="crownBtnText">按住 · 为自己加冕</span></button><div class="crown-tip">按住约三秒，直到星冕落定。键盘：聚焦按钮后按住空格或回车。</div></div>',
      '    </div>',
      '  </div>',
      '  <div class="finale-two">',
      '    <section class="finale-card finale-wish"><div class="finale-card-head"><div><div class="eyebrow">WISH · 愿望升空</div><h3>把愿望交给夜风</h3></div><span class="finale-card-side" id="wishCount"></span></div>',
      '      <div class="finale-inline"><input id="wishInput" maxlength="120" placeholder="今夜，你真正想要的是什么？" aria-label="写下你的生日愿望"><button class="btn btn--gold btn--sm" id="wishAdd" type="button">让灯升空</button></div>',
      '      <div class="wish-lights" id="wishLights"></div>',
      '      <p class="exp-caption">愿望不必宏大，也不必“正确”。写下它，只是允许自己承认：我仍然希望一些美好的事发生。</p>',
      '    </section>',
      '    <section class="finale-card finale-letter"><div class="finale-card-head"><div><div class="eyebrow">LETTER · 寄往未来</div><h3>写给明年今日的你</h3></div></div>',
      '      <textarea id="futureLetter" rows="4" maxlength="1200" placeholder="不要预测未来。只告诉那个人：今晚的你看见了什么，决定了什么，愿意带着什么继续走。" aria-label="写给未来自己的信"></textarea>',
      '      <div class="exp-controls"><button class="btn btn--gold btn--sm" id="futureSeal" type="button">封存给未来的信</button><span class="finale-hint">这封信会留在本机，随时可以回来拆阅。</span></div>',
      '      <div class="future-letters" id="futureLetters"></div>',
      '    </section>',
      '  </div>',
      '  <section class="finale-card finale-song">',
      '    <div class="finale-card-head"><div><div class="eyebrow">ODE · 星夜加冕曲 · 原创程序化祝歌</div><h3>今夜，整座星穹只唱给你听</h3></div><button class="btn btn--gold btn--sm" id="songBtn" type="button"><span id="songBtnText">播放祝歌</span></button></div>',
      '    <canvas id="songCanvas" aria-hidden="true"></canvas>',
      '    <div class="song-lyrics" id="songLyrics"></div>',
      '    <div class="song-progress"><div class="song-progress-bar" id="songBar"></div></div>',
      '    <div class="song-note" id="songNote">全长约 1 分 36 秒 · 80 bpm · D 大调 · 旋律、和声与音色全部由浏览器实时合成。</div>',
      '  </section>',
      '  <section class="finale-card finale-cert">',
      '    <div class="finale-card-head"><div><div class="eyebrow">CERTIFICATE · 星命书</div><h3>把今夜的加冕，留给时间作证</h3></div></div>',
      '    <div class="certificate-frame"><canvas id="certCanvas" width="1600" height="1120" aria-label="你的星穹加冕证书"></canvas></div>',
      '    <div class="exp-controls cert-controls"><button class="btn btn--gold btn--sm" id="certSave" type="button">下载星命书 PNG</button><button class="btn btn--text btn--sm" id="certRefresh" type="button">重绘星命书</button><span class="finale-hint">你的名字与生日，已被写进这张只属于你的证书。</span></div>',
      '  </section>',
      '</div>'
    ].join('');

    const finaleRoot = $('#finaleRoot', root);
    const starCountEl = $('#finaleStarCount', root), relicsEl = $('#finaleRelics', root);

    /* ---------- 群星归位 ---------- */
    (function renderRelics() {
      let lit = 0;
      chapters.forEach(function (ch) {
        const done = !!(st.progress[String(ch.id)] && st.progress[String(ch.id)].completed);
        if (done) lit++;
        const chip = el('div', 'relic-chip' + (done ? ' is-lit' : '')); chip.style.setProperty('--chip', ch.palette.a);
        chip.append(el('span', 'relic-chip-sigil', ch.theme.slice(0, 1)));
        const txt = el('span', 'relic-chip-text'); txt.append(el('strong', '', ch.relic)); txt.append(el('small', '', (done ? '已点亮 · ' : '尚在星云中 · ') + '第' + ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][ch.id - 1] + '夜'));
        chip.append(txt); relicsEl.append(chip);
      });
      starCountEl.textContent = lit + ' / 10 枚星火已归位';
    })();

    /* ---------- 星冕画布 + 长按 ---------- */
    const crownCanvas = $('#crownCanvas', root), crownBtn = $('#crownBtn', root), crownBtnText = $('#crownBtnText', root), crownStatus = $('#crownStatus', root);
    let crowned = !!relics['10'].crowned, crownP = crowned ? 1 : 0, holding = false, crownParts = [], crownFlash = 0;
    function setCrownUI() {
      crownBtnText.textContent = crowned ? '星冕已落定 ✦' : '按住 · 为自己加冕';
      crownBtn.classList.toggle('is-crowned', crowned);
      crownBtn.style.setProperty('--hold', crownP.toFixed(3));
      crownStatus.textContent = crowned ? '星冕已落定。它记得你为自己按下的那几秒，也记得你此刻愿意继续。' : '星冕在等待它的主人。它不会评判你，只等你愿意。';
      crownBtn.setAttribute('aria-label', crowned ? '星冕已落定' : '按住为……；按住此按钮约三秒完成加冕');
    }
    function completeCrown() {
      if (crowned) return;
      crowned = true; holding = false; crownP = 1; crownFlash = 1;
      relics['10'].crowned = true; relics['10'].crownedAt = new Date().toISOString(); ctx.save();
      crownBtn.classList.remove('is-holding'); setCrownUI();
      const r = crownCanvas.getBoundingClientRect();
      for (let i = 0; i < 48; i++) {
        const a = Math.random() * TAU, v = 1.2 + Math.random() * 4.6;
        crownParts.push({ x: r.width / 2, y: r.height * 0.46, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.01 + Math.random() * 0.014, size: 1 + Math.random() * 2.6, color: [pal.a, pal.b, '#fff1c4', '#ffe8f0'][Math.floor(Math.random() * 4)] });
      }
      ctx.audio.success(); ctx.celebrate(4200); ctx.burstAt(crownCanvas, { count: 42, colors: [pal.a, pal.b, '#fff3cf'], speed: 6.2, ring: 160 });
      ctx.toast('星冕已落定。此刻，你被自己加冕 ✦');
      // 星冕落定的这一刻，让下方的星命书立即把第十夜也计入“已点亮”。
      try { drawCertificate(); } catch (e) {}
    }
    function holdStart(ev) {
      if (crowned) return;
      if (ev) { try { ev.preventDefault(); } catch (e) {} }
      holding = true; crownBtn.classList.add('is-holding'); ctx.audio.chime(0);
    }
    function holdEnd() { holding = false; crownBtn.classList.remove('is-holding'); }
    crownBtn.addEventListener('pointerdown', function (ev) { holdStart(ev); try { crownBtn.setPointerCapture(ev.pointerId); } catch (e) {} });
    crownBtn.addEventListener('pointerup', holdEnd); crownBtn.addEventListener('pointercancel', holdEnd); crownBtn.addEventListener('lostpointercapture', holdEnd);
    crownBtn.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) holdStart(); } });
    crownBtn.addEventListener('keyup', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') holdEnd(); });
    crownBtn.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    crownBtn.addEventListener('click', function (ev) { ev.preventDefault(); });

    function drawCrown(now) {
      const o = prepCanvas(crownCanvas, 240, 200), c = o.c, w = o.w, h = o.h, t = now / 1000;
      c.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.46, R = Math.min(w * 0.125, h * 0.25);
      const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d0917'); bg.addColorStop(0.6, '#160f1f'); bg.addColorStop(1, '#090711');
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      const glow = c.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.62);
      glow.addColorStop(0, 'rgba(255,220,150,' + (0.10 + 0.18 * crownP) + ')'); glow.addColorStop(0.35, 'rgba(255,170,140,' + (0.05 + 0.07 * crownP) + ')'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = glow; c.fillRect(0, 0, w, h);
      const sr = A.seededRandom('crown-hall');
      for (let i = 0; i < 70; i++) {
        const x = sr() * w, y = sr() * h, a = 0.15 + 0.36 * (0.5 + 0.5 * Math.sin(t * (0.4 + sr()) + sr() * 9));
        c.fillStyle = A.rgba(i % 4 === 0 ? '#ffe8be' : '#e7ddff', a); c.beginPath(); c.arc(x, y, 0.5 + sr() * 1.3, 0, TAU); c.fill();
      }
      // 光轮
      c.save(); c.translate(cx, cy); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 36; i++) {
        if (i % 3 === 1) continue;
        const a = i / 36 * TAU + t * 0.035;
        const len = R * (1.7 + 0.55 * Math.sin(t * 0.55 + i * 1.3));
        const al = (0.035 + 0.09 * crownP) * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
        c.strokeStyle = A.rgba(pal.a, al); c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(Math.cos(a) * R * 1.28, Math.sin(a) * R * 1.28 * 0.82); c.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.82); c.stroke();
      }
      c.restore();
      // 环形光轨
      c.save(); c.translate(cx, cy); c.rotate(t * 0.04);
      [1.55, 1.95, 2.35].forEach(function (k, i) {
        c.strokeStyle = A.rgba(i === 1 ? pal.a : pal.b, 0.12 + 0.10 * crownP); c.lineWidth = i === 1 ? 1.2 : 0.8; c.setLineDash(i === 2 ? [2, 9] : []);
        c.beginPath(); c.ellipse(0, 0, R * k, R * k * 0.42, -0.12, 0, TAU); c.stroke();
      });
      c.setLineDash([]); c.restore();
      // 星冕
      c.save(); c.translate(cx, cy);
      const pulse = 1 + Math.sin(t * 1.15) * 0.012 + crownFlash * 0.03;
      c.scale(pulse, pulse);
      const path = function () {
        c.beginPath();
        c.moveTo(-R * 1.3, R * 0.55);
        c.lineTo(-R * 1.48, -R * 0.42);
        c.quadraticCurveTo(-R * 1.1, -R * 0.2, -R * 0.72, R * 0.05);
        c.lineTo(0, -R * 0.92);
        c.lineTo(R * 0.72, R * 0.05);
        c.quadraticCurveTo(R * 1.1, -R * 0.2, R * 1.48, -R * 0.42);
        c.lineTo(R * 1.3, R * 0.55);
        c.closePath();
      };
      path();
      const cg = c.createLinearGradient(0, -R, 0, R * 0.7);
      cg.addColorStop(0, 'rgba(255,238,190,' + (0.12 + 0.4 * crownP) + ')'); cg.addColorStop(0.55, 'rgba(244,197,107,' + (0.1 + 0.3 * crownP) + ')'); cg.addColorStop(1, 'rgba(231,160,102,' + (0.05 + 0.18 * crownP) + ')');
      c.fillStyle = cg; c.fill();
      c.save(); c.shadowColor = A.rgba(pal.a, 0.4 + 0.5 * crownP); c.shadowBlur = 12 + 26 * crownP; c.strokeStyle = A.rgba(pal.a, 0.42 + 0.58 * crownP); c.lineWidth = 2.3; path(); c.stroke(); c.restore();
      // 底箍
      c.strokeStyle = A.rgba(pal.a, 0.35 + 0.55 * crownP); c.lineWidth = 3.2; c.beginPath(); c.moveTo(-R * 1.3, R * 0.56); c.quadraticCurveTo(0, R * 0.72, R * 1.3, R * 0.56); c.stroke();
      c.strokeStyle = A.rgba(pal.b, 0.25 + 0.45 * crownP); c.lineWidth = 1; c.beginPath(); c.moveTo(-R * 1.18, R * 0.74); c.quadraticCurveTo(0, R * 0.88, R * 1.18, R * 0.74); c.stroke();
      // 宝石
      const gems = [[-R * 1.3, R * 0.56, pal.b], [0, R * 0.62, '#fff6df'], [R * 1.3, R * 0.56, pal.b], [-R * 1.48, -R * 0.42, pal.a], [0, -R * 0.92, '#fff7e3'], [R * 1.48, -R * 0.42, pal.a]];
      gems.forEach(function (g, i) {
        c.fillStyle = A.rgba(g[2], 0.45 + 0.55 * crownP); c.shadowColor = A.rgba(g[2], 0.7); c.shadowBlur = 8 + 8 * crownP;
        c.beginPath(); c.arc(g[0], g[1], i === 4 ? R * 0.105 : R * 0.072, 0, TAU); c.fill();
      });
      c.shadowBlur = 0;
      // 小星芒
      for (let i = 0; i < 5; i++) {
        const a = t * 0.2 + i * 1.3, rr = R * 2.05;
        c.fillStyle = A.rgba(i % 2 ? pal.a : pal.b, 0.25 + 0.4 * crownP); c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.54, 1.5, 0, TAU); c.fill();
      }
      c.restore();
      // 完成时的爆发粒子
      if (crownFlash > 0) crownFlash = Math.max(0, crownFlash - 0.016);
      for (let i = crownParts.length - 1; i >= 0; i--) {
        const pt = crownParts[i]; pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.984; pt.vy = pt.vy * 0.984 + 0.018; pt.life -= pt.decay;
        if (pt.life <= 0) { crownParts.splice(i, 1); continue; }
        const g = c.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 4);
        g.addColorStop(0, A.rgba(pt.color, pt.life)); g.addColorStop(1, A.rgba(pt.color, 0));
        c.fillStyle = g; c.beginPath(); c.arc(pt.x, pt.y, pt.size * 4, 0, TAU); c.fill();
      }
      // 名字由舞台下方的按钮与证书承载；画布本身保持干净的光轮，避免遮挡操作区。
    }

    /* ---------- 愿望 ---------- */
    const wishInput = $('#wishInput', root), wishLights = $('#wishLights', root), wishCount = $('#wishCount', root), wishAdd = $('#wishAdd', root);
    function renderWishes() {
      const arr = relics['10'].wishes || [];
      wishCount.textContent = arr.length + ' 盏灯'; wishLights.innerHTML = '';
      if (!arr.length) { wishLights.append(el('p', 'wish-empty', '夜空里还没有灯。第一盏，可以从一句很小的心愿开始。')); return; }
      arr.forEach(function (wish, i) {
        const s = el('span', 'wish-light'); s.style.setProperty('--i', String(i % 7)); s.textContent = wish.text; s.title = new Date(wish.at).toLocaleString('zh-CN'); wishLights.append(s);
      });
    }
    function addWish() {
      const text = wishInput.value.trim();
      if (!text) { ctx.toast('先写下一个愿望，再让它升空。'); wishInput.focus(); return; }
      if ((relics['10'].wishes || []).length >= 60) { ctx.toast('夜空里已经有很多灯了。它们都被好好收着。'); return; }
      relics['10'].wishes = relics['10'].wishes || [];
      relics['10'].wishes.push({ id: 'w-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: text, at: new Date().toISOString() });
      ctx.save(); wishInput.value = ''; renderWishes(); ctx.audio.sparkle(); ctx.burstAt(wishLights, { count: 18, colors: [pal.a, pal.b, '#fff1cd'], lift: 1.6 });
      ctx.toast('愿望已经升空。夜风会记得，你曾这样真诚地期待过。');
    }
    wishAdd.addEventListener('click', addWish);
    wishInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addWish(); } });

    /* ---------- 给未来的信 ---------- */
    const futureInput = $('#futureLetter', root), futureSeal = $('#futureSeal', root), futureList = $('#futureLetters', root);
    function renderFutureLetters() {
      const arr = relics['10'].futureLetters || [];
      futureList.innerHTML = '';
      if (!arr.length) { futureList.append(el('p', 'future-empty', '还没有封存的信。等你想对未来的自己说些什么时，它会在这里。')); return; }
      arr.slice().reverse().forEach(function (f) {
        const d = el('details', 'future-item'); const sum = el('summary', '', '写于 ' + new Date(f.at).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) + ' 的信');
        d.append(sum); const body = el('p', 'future-body', f.text); d.append(body);
        const del = el('button', 'future-delete', '取出这封未来的信'); del.type = 'button';
        del.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          ctx.confirm({ title: '取出这封写给未来的信？', text: '它会从封存中消失。若你仍想保留那些话，可以先把它抄下来。', ok: '取出', cancel: '留下它' }).then(function (ok) {
            if (!ok) return; relics['10'].futureLetters = relics['10'].futureLetters.filter(function (x) { return x.id !== f.id; }); ctx.save(); renderFutureLetters();
          });
        });
        d.append(del); futureList.append(d);
      });
    }
    futureSeal.addEventListener('click', function () {
      const text = futureInput.value.trim();
      if (!text) { ctx.toast('先写一点给未来的话，再把信封存起来。'); futureInput.focus(); return; }
      if ((relics['10'].futureLetters || []).length >= 20) { ctx.toast('星穹里已经封存了许多信。先取出几封旧的，才能放进新的。'); return; }
      relics['10'].futureLetters = relics['10'].futureLetters || [];
      relics['10'].futureLetters.push({ id: 'f-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: text, at: new Date().toISOString() });
      ctx.save(); futureInput.value = ''; renderFutureLetters(); ctx.audio.chime(2); ctx.audio.sparkle();
      ctx.burstAt(futureList, { count: 16, colors: [pal.a, pal.b, '#fff1d2'] });
      ctx.toast('信已经封存在星穹里。愿你明年读到它时，能认得出今晚的自己。');
    });

    /* ---------- 祝歌 ---------- */
    const songBtn = $('#songBtn', root), songBtnText = $('#songBtnText', root), songBar = $('#songBar', root), songNote = $('#songNote', root), songCanvas = $('#songCanvas', root), songLyrics = $('#songLyrics', root);
    const lyricLines = [
      '当夜色把世界轻轻合上，', '有一束光，只以你为名。', '星辰走过亿万年的路，', '才在人海之中认出你。',
      '愿你走过的每一段路，', '都有人在身旁，有灯在前方。', '今夜宇宙为你加冕——', '亲爱的{name}，生日快乐。'
    ];
    const lyricEls = [];
    lyricLines.forEach(function (line, i) {
      const s = el('p', 'lyric-line'); s.dataset.index = String(i);
      s.textContent = line.replace(/\{name\}/g, ctx.name); songLyrics.append(s); lyricEls.push(s);
    });
    let songPlaying = false, songEnded = !!(relics['10'].songPlayed && false), songPct = 0, songElapsed = 0, activeLyric = -1;
    function setLyric(idx) {
      if (idx === activeLyric) return; activeLyric = idx;
      lyricEls.forEach(function (li, i) { li.classList.toggle('is-active', i === idx); li.classList.toggle('is-past', idx >= 0 && i < idx); });
    }
    function setSongButton(label) { songBtnText.textContent = label; }
    async function toggleSong() {
      if (songPlaying) {
        ctx.audio.stopBirthdaySong(true); songPlaying = false; setSongButton('重新播放祝歌');
        songNote.textContent = '祝歌停在这里。想听的时候，再从第一句开始。'; return;
      }
      try {
        if (!ctx.state.settings.sound) ctx.setSound(true);
        const ok = await ctx.audio.unlock();
        if (!ok || !ctx.audio.ctx) { ctx.toast('这个浏览器暂时无法播放声景。请检查音量或换一个浏览器。'); return; }
        const handle = ctx.audio.playBirthdaySong(function (elapsed, duration) {
          songElapsed = elapsed; songPct = A.clamp(elapsed / duration, 0, 1); songBar.style.width = (songPct * 100).toFixed(2) + '%';
          const idx = Math.min(7, Math.floor(songPct * 8)); setLyric(idx);
        }, function () {
          songPlaying = false; songPct = 1; songBar.style.width = '100%'; songElapsed = 98; setLyric(7); setSongButton('再听一遍');
          songNote.textContent = '愿这首歌，成为你今夜的一小块永恒。';
          relics['10'].songPlayed = true; ctx.save(); ctx.toast('《星夜加冕曲》已为你奏完。生日快乐，' + ctx.name + '。');
        });
        if (!handle) { ctx.toast('声景尚未准备好。请轻触页面任意处，再试一次。'); return; }
        songPlaying = true; setSongButton('暂停祝歌'); songNote.textContent = '正在为你演奏 · 《星夜加冕曲》 · 请把这一刻，完整地听完。';
        ctx.audio.whoosh(); songLyrics.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (e) { songPlaying = false; setSongButton('播放祝歌'); ctx.toast('声景暂时没有回应。请稍后再试一次。'); }
    }
    songBtn.addEventListener('click', toggleSong);
    function drawSong(now) {
      const o = prepCanvas(songCanvas, 240, 90), c = o.c, w = o.w, h = o.h, t = now / 1000;
      c.clearRect(0, 0, w, h);
      const bg = c.createLinearGradient(0, 0, w, 0); bg.addColorStop(0, 'rgba(255,214,140,0.025)'); bg.addColorStop(0.5, 'rgba(255,155,195,0.07)'); bg.addColorStop(1, 'rgba(156,140,255,0.025)');
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(231,198,128,0.1)'; c.lineWidth = 1;
      for (let gy = 1; gy < 4; gy++) { const y = h * gy / 4; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      const n = 64, center = h * 0.5, bw = Math.max(2, w / n * 0.34);
      const energ = songPlaying ? 1 : 0.36;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const env = Math.sin(u * Math.PI);
        const wave = 0.24 + 0.42 * Math.abs(Math.sin(t * 1.35 + i * 0.37)) + 0.18 * Math.abs(Math.sin(t * 2.1 + i * 0.19));
        const base = 0.10 + 0.36 * env * wave * energ;
        const hh = Math.max(2, base * h * (songPlaying ? 1 : 0.65));
        const x = (i + 0.5) * w / n - bw / 2;
        const col = i % 3 === 0 ? pal.b : (i % 3 === 1 ? pal.a : '#fff1cf');
        const alpha = (songPlaying ? 0.35 + 0.35 * env : 0.2 + 0.12 * env);
        c.fillStyle = A.rgba(col, alpha); A.roundRect(c, x, center - hh, bw, hh * 2, bw / 2); c.fill();
      }
      if (songPct > 0) {
        const px = songPct * w;
        c.strokeStyle = 'rgba(255,246,220,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, h); c.stroke();
        const g = c.createRadialGradient(px, center, 0, px, center, 22); g.addColorStop(0, 'rgba(255,239,196,0.45)'); g.addColorStop(1, 'rgba(255,239,196,0)');
        c.fillStyle = g; c.beginPath(); c.arc(px, center, 22, 0, TAU); c.fill();
      }
    }

    /* ---------- 星命书证书 ---------- */
    const certCanvas = $('#certCanvas', root);
    function spaced(c, text, cx, y, spacing) { let total = 0; for (let i = 0; i < text.length; i++) total += c.measureText(text[i]).width + spacing; total -= spacing; let x = cx - total / 2; c.textAlign = 'left'; for (let i = 0; i < text.length; i++) { c.fillText(text[i], x, y); x += c.measureText(text[i]).width + spacing; } c.textAlign = 'center'; }
    function fitCentered(c, text, cx, y, maxW, baseSize, weight, family, fill) {
      let size = baseSize; c.font = weight + ' ' + size + 'px ' + family;
      while (c.measureText(text).width > maxW && size > 15) { size -= 1; c.font = weight + ' ' + size + 'px ' + family; }
      c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cx, y);
    }
    function starPath(c, cx, cy, outer, inner, n, rot) {
      c.beginPath();
      for (let i = 0; i < n * 2; i++) { const r = i % 2 === 0 ? outer : inner; const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / n; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.closePath();
    }
    function drawCertificate() {
      const c = certCanvas.getContext('2d'), W = 1600, H = 1120;
      c.clearRect(0, 0, W, H);
      const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#080612'); bg.addColorStop(0.48, '#18101f'); bg.addColorStop(1, '#0a0815'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      [[pal.a, 0.14, 300, 170, 760], [pal.b, 0.10, 1340, 870, 720], ['#9e8cff', 0.10, 1450, 190, 600], ['#ff8e9d', 0.06, 260, 980, 600]].forEach(function (b) {
        const g = c.createRadialGradient(b[2], b[3], 0, b[2], b[3], b[4]); g.addColorStop(0, A.rgba(b[0], b[1])); g.addColorStop(1, A.rgba(b[0], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      });
      const sr = A.seededRandom('cert-' + ctx.name + '-' + (p.birthDate || ''));
      for (let i = 0; i < 160; i++) {
        const x = 72 + sr() * (W - 144), y = 72 + sr() * (H - 144), r = 0.5 + sr() * 1.6, al = 0.18 + sr() * 0.5;
        c.fillStyle = A.rgba(i % 4 === 0 ? pal.a : '#e9e0ff', al); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        if (r > 1.8) { c.strokeStyle = A.rgba(pal.a, al * 0.5); c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.stroke(); }
      }
      // 背景星座
      const cons = (chapters[9] && chapters[9].constellation) || [];
      if (cons.length) {
        c.save(); c.globalAlpha = 0.18; c.strokeStyle = pal.a; c.lineWidth = 1.2;
        c.beginPath(); cons.forEach(function (pt, i) { const x = 170 + pt[0] * 420, y = 120 + pt[1] * 380; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke();
        c.fillStyle = pal.a; cons.forEach(function (pt) { c.beginPath(); c.arc(170 + pt[0] * 420, 120 + pt[1] * 380, 2.2, 0, TAU); c.fill(); }); c.restore();
      }
      // 双线画框
      c.strokeStyle = 'rgba(231,198,128,0.62)'; c.lineWidth = 2.2; A.roundRect(c, 46, 46, W - 92, H - 92, 3); c.stroke();
      c.strokeStyle = 'rgba(231,198,128,0.25)'; c.lineWidth = 1; A.roundRect(c, 63, 63, W - 126, H - 126, 2); c.stroke();
      [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]].forEach(function (q) {
        c.fillStyle = A.rgba(pal.a, 0.9); starPath(c, q[0], q[1], 9, 3, 4, Math.PI / 4); c.fill();
        c.strokeStyle = A.rgba(pal.a, 0.45); c.lineWidth = 1; c.beginPath(); c.arc(q[0], q[1], 17, 0, TAU); c.stroke();
      });
      // 顶部徽记
      c.save(); c.shadowColor = A.rgba(pal.a, 0.7); c.shadowBlur = 20; c.fillStyle = pal.a; starPath(c, 800, 124, 19, 5, 8, 0); c.fill(); c.restore();
      c.strokeStyle = A.rgba(pal.a, 0.45); c.lineWidth = 1; c.beginPath(); c.arc(800, 124, 30, 0, TAU); c.stroke();
      c.font = '500 21px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(231,198,128,0.82)'; c.textBaseline = 'middle'; spaced(c, 'CERTIFICATUM CORONATIONIS · 十日生辰纪', 800, 178, 2.6);
      // 标题
      let tg = c.createLinearGradient(500, 0, 1100, 0); tg.addColorStop(0, '#fff0c8'); tg.addColorStop(0.45, '#f9dfa8'); tg.addColorStop(0.75, '#e8bd75'); tg.addColorStop(1, '#ffe6c1');
      c.save(); c.shadowColor = 'rgba(255,203,125,0.35)'; c.shadowBlur = 26; c.font = '600 72px "KaiTi","STKaiti","SimSun",serif'; c.fillStyle = tg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('星穹加冕证书', 800, 262); c.restore();
      // 分隔线
      c.strokeStyle = A.rgba(pal.a, 0.45); c.lineWidth = 1; c.beginPath(); c.moveTo(420, 312); c.lineTo(706, 312); c.moveTo(894, 312); c.lineTo(1180, 312); c.stroke();
      c.fillStyle = pal.a; starPath(c, 800, 312, 8, 2.5, 4, Math.PI / 4); c.fill();
      c.font = 'italic 27px Georgia,"KaiTi","STKaiti",serif'; c.fillStyle = 'rgba(240,226,203,0.7)'; c.textAlign = 'center'; c.fillText('兹郑重赠与', 800, 364);
      // 名字
      let fs = 110; c.font = '600 ' + fs + 'px "KaiTi","STKaiti","Kaiti SC","SimSun",serif';
      while (c.measureText(ctx.name).width > 1160 && fs > 48) { fs -= 4; c.font = '600 ' + fs + 'px "KaiTi","STKaiti","Kaiti SC","SimSun",serif'; }
      let ng = c.createLinearGradient(800 - 500, 0, 800 + 500, 0); ng.addColorStop(0, '#ffe9c1'); ng.addColorStop(0.35, '#fff9eb'); ng.addColorStop(0.62, '#f7d999'); ng.addColorStop(1, '#ffcfb9');
      c.save(); c.shadowColor = 'rgba(255,207,130,0.35)'; c.shadowBlur = 28; c.fillStyle = ng; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ctx.name, 800, 470); c.restore();
      const month = Number(String(p.birthDate || '').slice(5, 7)) || now.getMonth() + 1, day = Number(String(p.birthDate || '').slice(8, 10)) || now.getDate();
      fitCentered(c, '于 ' + month + ' 月 ' + day + ' 日 · 你的生辰 · 在这颗星球上被郑重加冕', 800, 538, 1200, 28, '500', '"KaiTi","STKaiti","SimSun",serif', 'rgba(244,231,208,0.86)');
      const ul = c.createLinearGradient(360, 0, 1240, 0); ul.addColorStop(0, 'rgba(231,198,128,0)'); ul.addColorStop(0.5, 'rgba(231,198,128,0.55)'); ul.addColorStop(1, 'rgba(231,198,128,0)');
      c.strokeStyle = ul; c.lineWidth = 1.2; c.beginPath(); c.moveTo(360, 576); c.lineTo(1240, 576); c.stroke();
      // 第三夜带回的镜中尊名，也在这张证书上留下一个小小的回声
      const mirrorName = relics['3'] && relics['3'].title ? String(relics['3'].title) : '';
      if (mirrorName) fitCentered(c, '镜中尊名 · ' + mirrorName, 800, 608, 1040, 23, '500', '"KaiTi","STKaiti","SimSun",serif', 'rgba(247,214,151,0.86)');
      // 正文
      const ambers = relics['4'] && relics['4'].ambers ? relics['4'].ambers.length : 0;
      const dreams = relics['7'] && relics['7'].dreams ? Object.keys(relics['7'].dreams).length : 0;
      let lit = Object.keys(st.progress).filter(function (k) { return st.progress[k] && st.progress[k].completed; }).length;
      if (relics['10'] && relics['10'].crowned && !(st.progress['10'] && st.progress['10'].completed)) lit += 1;
      const body = [
        ctx.name + '，你带着宇宙漫长的积累，来到此时此刻。',
        '你在十个夜晚里，向存在、时间、自我、记忆、选择、寂静、想象、爱、无常与永恒提问；',
        '又在自己的回答里，认领了一顶不必向任何人借来的星冕。',
        '愿你不必借光而行——你本身就是光；愿你继续，成为祝福。'
      ];
      body.forEach(function (line, i) {
        fitCentered(c, line, 800, 650 + i * 54, 1180, 31, '500', '"KaiTi","STKaiti","SimSun",serif', i === 3 ? 'rgba(255,232,190,0.95)' : 'rgba(240,231,216,0.9)');
      });
      // 统计
      c.font = '500 19px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(231,198,128,0.7)'; c.textAlign = 'center';
      const keptCount = st.free && st.free.keptQuotes ? st.free.keptQuotes.length : 0;
      const riteOil = Object.keys(relics).filter(function (k) { return relics[k] && relics[k].rite && relics[k].rite.done; }).length;
      const statLine = '星火 ' + lit + ' / 10   ·   记忆琥珀 ' + ambers + ' 枚   ·   梦谱 ' + dreams + ' 篇   ·   双星和鸣 ' + (relics['8'] && relics['8'].dance ? relics['8'].dance.harmony : 0) + ' 次' + (riteOil ? '   ·   灯油 ' + riteOil + ' 滴' : '') + (keptCount ? '   ·   拾光 ' + keptCount + ' 句' : '');
      certCanvas.dataset.oil = String(riteOil); certCanvas.dataset.kept = String(keptCount); certCanvas.dataset.statline = statLine;
      fitCentered(c, statLine, 800, 882, 1120, 19, '500', '"Microsoft YaHei","PingFang SC",sans-serif', 'rgba(231,198,128,0.7)');
      // 左侧签名
      c.textAlign = 'left'; c.font = '500 21px "KaiTi","STKaiti","SimSun",serif'; c.fillStyle = 'rgba(231,198,128,0.64)'; c.fillText('赠礼人', 128, 908);
      c.font = 'italic 33px Georgia,"KaiTi","STKaiti",serif'; c.fillStyle = 'rgba(255,236,204,0.94)'; c.fillText(p.dedicatedBy || site.defaultDedication, 128, 950);
      c.font = '500 20px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(200,192,214,0.7)';
      c.fillText('记录于 ' + now.getFullYear() + ' 年 ' + (now.getMonth() + 1) + ' 月 ' + now.getDate() + ' 日 · 此刻', 128, 990);
      // 印章
      c.save(); c.translate(1286, 934); c.rotate(-0.13); c.strokeStyle = 'rgba(244,197,107,0.78)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 68, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(244,197,107,0.86)'; starPath(c, 0, -34, 8, 2.5, 4, Math.PI / 4); c.fill();
      c.font = '600 27px "KaiTi","STKaiti","SimSun",serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(244,197,107,0.92)'; c.fillText('星穹之印', 0, 8);
      c.font = '500 12px Georgia,serif'; c.fillStyle = 'rgba(244,197,107,0.7)'; c.fillText('AETERNA · MMXXVI', 0, 34); c.restore();
      // 底部
      c.textAlign = 'center'; c.font = 'italic 22px Georgia,"KaiTi","SimSun",serif'; c.fillStyle = 'rgba(231,198,128,0.64)'; c.fillText('“永恒不是没有尽头的以后，而是此刻被完整地活过。”', 800, 1018);
      c.textAlign = 'right'; c.font = '500 16px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(200,192,214,0.46)';
      const serial = String((A.hashString(ctx.name + '|' + (p.birthDate || '') + '|' + now.getFullYear()) % 900000) + 100000);
      c.fillText('NO. ' + serial + '  ·  NOCTURNE CORONATION', 1540, 1046);
    }
    $('#certRefresh', root).addEventListener('click', function () { drawCertificate(); ctx.audio.sparkle(); ctx.toast('星命书已重新绘制。'); });
    $('#certSave', root).addEventListener('click', function () {
      drawCertificate();
      const ok = A.downloadCanvas(certCanvas, '星命书-' + safeFileName(ctx.name) + '.png');
      if (ok) { relics['10'].certificateAt = new Date().toISOString(); ctx.save(); ctx.audio.success(); ctx.toast('星命书已下载。愿它替今夜作证。'); }
      else ctx.toast('浏览器暂时不允许下载，请稍后再试。');
    });

    /* ---------- 主循环 ---------- */
    let raf = 0, destroyed = false, last = 0;
    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!crowned) {
        if (holding) {
          crownP = Math.min(1, crownP + dt / 2.7);
          crownBtn.style.setProperty('--hold', crownP.toFixed(3));
          if (crownP >= 1) completeCrown();
        } else if (crownP > 0) {
          crownP = Math.max(0, crownP - dt / 1.25); crownBtn.style.setProperty('--hold', crownP.toFixed(3));
        }
      }
      drawCrown(now); drawSong(now);
      raf = requestAnimationFrame(frame);
    }
    const refreshCertificate = function () { if (!destroyed) { try { drawCertificate(); } catch (e) {} } };
    window.addEventListener('nocturne:refresh-certificate', refreshCertificate);
    onCleanup(function () {
      destroyed = true; cancelAnimationFrame(raf); holding = false;
      window.removeEventListener('nocturne:refresh-certificate', refreshCertificate);
      try { ctx.audio.stopBirthdaySong(true); } catch (e) {}
    });

    setCrownUI(); renderWishes(); renderFutureLetters(); drawCertificate(); raf = requestAnimationFrame(frame);
  });

  /* ============================================================
     自由星域 I · 星屑诗坊
     ============================================================ */
  register('oracle', function (root, ctx) {
    const themes = C.oracleThemes, bank = C.poemBank;
    const st = ctx.state; st.free = st.free || {}; st.free.notes = st.free.notes || []; st.free.weaveCount = st.free.weaveCount || 0;
    const themeColors = { courage: '#ffb47a', tender: '#ffb8d3', time: '#9bdfff', freedom: '#a8e8be', weave: '#ffe0a3' };
    let themeId = themes[0].id, current = null, savedCurrent = false, mode = 'draw', lastTitle = '';
    let drawCurrent = null, drawSaved = false, weaveCurrent = null, weaveSaved = false;
    root.innerHTML = [
      '<div class="exp exp-oracle">',
      '  <div class="oracle-tabs"><button type="button" data-mode="draw" class="is-active">命运诗签</button><button type="button" data-mode="weave">夜风织诗</button></div>',
      '  <div id="oracleDrawPane">',
      '    <div class="theme-pills" id="oracleThemes"></div>',
      '    <div class="oracle-stage" id="oracleDrawStage"></div>',
      '    <div class="exp-controls"><button class="btn btn--gold btn--sm" id="oracleDrawBtn" type="button">抽取一签</button><button class="btn btn--ghost btn--sm" id="oracleSaveBtn" type="button" disabled>抄入星笺</button></div>',
      '  </div>',
      '  <div id="oracleWeavePane" hidden>',
      '    <div class="oracle-stage" id="oracleWeaveStage"></div>',
      '    <div class="exp-controls"><button class="btn btn--gold btn--sm" id="oracleWeaveBtn" type="button">再织一首</button><button class="btn btn--ghost btn--sm" id="oracleWeaveSave" type="button" disabled>抄入星笺</button></div>',
      '  </div>',
      '  <p class="exp-caption">诗签不预测未来，也不替你做决定。它只是把一个问题换一种说法，交还给你此刻的心。</p>',
      '  <div class="saved-notes"><div class="saved-notes-head"><h3>你抄下的星笺</h3><span id="oracleNoteCount"></span></div><div class="saved-notes-list" id="oracleNotes"></div></div>',
      '</div>'
    ].join('');
    const tabs = $$('.oracle-tabs button', root), drawPane = $('#oracleDrawPane', root), weavePane = $('#oracleWeavePane', root), themeEl = $('#oracleThemes', root), drawStage = $('#oracleDrawStage', root), weaveStage = $('#oracleWeaveStage', root);
    const drawBtn = $('#oracleDrawBtn', root), saveBtn = $('#oracleSaveBtn', root), weaveBtn = $('#oracleWeaveBtn', root), weaveSave = $('#oracleWeaveSave', root), notesEl = $('#oracleNotes', root), noteCount = $('#oracleNoteCount', root);

    themes.forEach(function (t, i) {
      const b = el('button', 'theme-pill' + (i === 0 ? ' is-active' : ''), t.name); b.type = 'button'; b.dataset.theme = t.id; b.style.setProperty('--tc', themeColors[t.id]);
      b.addEventListener('click', function () { themeId = t.id; $$('.theme-pill', themeEl).forEach(function (x) { x.classList.toggle('is-active', x === b); }); ctx.audio.tick(); });
      themeEl.append(b);
    });
    function makeCard(source) {
      const card = el('article', 'oracle-card');
      card.style.setProperty('--oc', themeColors[source.themeId] || themeColors.weave);
      card.dataset.kind = source.kind || 'oracle';
      for (let i = 0; i < 4; i++) { const s = el('span', 'oracle-corner oracle-corner-' + i, '✦'); card.append(s); }
      card.append(el('div', 'oracle-kicker', source.kicker || '星屑诗坊'));
      const sigil = el('div', 'oracle-sigil', source.sigil || '签'); card.append(sigil);
      card.append(el('h3', 'oracle-title', source.title));
      const lines = el('div', 'oracle-lines'); source.lines.forEach(function (line) { lines.append(el('p', '', line)); }); card.append(lines);
      if (source.note) card.append(el('p', 'oracle-note', source.note));
      card.append(el('div', 'oracle-foot', '鎏金星穹 · ' + (source.kind === 'weave' ? '夜风织诗' : '星屑诗坊')));
      return card;
    }
    function showIn(stage, source, animate) {
      stage.innerHTML = ''; const card = makeCard(source); stage.append(card);
      if (animate) { card.classList.add('is-arriving'); requestAnimationFrame(function () { card.classList.remove('is-arriving'); }); }
    }
    function refreshSaveButtons() {
      saveBtn.disabled = !(current && current.kind === 'oracle') || savedCurrent;
      saveBtn.textContent = current && current.kind === 'oracle' && savedCurrent ? '已抄入星笺 ✓' : '抄入星笺';
      weaveSave.disabled = !(current && current.kind === 'weave') || savedCurrent;
      weaveSave.textContent = current && current.kind === 'weave' && savedCurrent ? '已抄入星笺 ✓' : '抄入星笺';
    }
    function drawOracle() {
      const th = themes.find(function (t) { return t.id === themeId; }) || themes[0];
      let pool = th.cards.filter(function (c) { return c.title !== lastTitle; }); if (!pool.length) pool = th.cards;
      const card = pool[Math.floor(Math.random() * pool.length)]; lastTitle = card.title;
      current = { kind: 'oracle', themeId: th.id, sigil: th.glyph, kicker: th.name + ' · 今日签', title: card.title, lines: card.lines.slice(), note: card.note }; savedCurrent = false;
      drawCurrent = current; drawSaved = false;
      showIn(drawStage, current, true); refreshSaveButtons(); ctx.audio.sparkle(); ctx.audio.chime(1);
    }
    function makeWeave() {
      st.free.weaveCount = (st.free.weaveCount || 0) + 1; ctx.save();
      const seed = [ctx.name, ctx.state.profile.birthDate, Date.now(), st.free.weaveCount].join('|');
      const rnd = A.seededRandom(seed);
      const pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
      const month = Number(String(ctx.state.profile.birthDate || '').slice(5, 7)) || new Date().getMonth() + 1;
      const fill = function (s) { return s.replace(/\{name\}/g, ctx.name).replace(/\{month\}/g, String(month)); };
      const opening = fill(pick(bank.openings));
      const imgs = bank.images.slice(); const picked = []; for (let i = 0; i < 2; i++) { picked.push(imgs.splice(Math.floor(rnd() * imgs.length), 1)[0]); }
      current = { kind: 'weave', themeId: 'weave', sigil: '风', kicker: '自由星域 · 夜风织诗 · 第 ' + st.free.weaveCount + ' 首', title: '夜风织成的一页', lines: [opening].concat(picked, [pick(bank.blessings)]), note: '这是夜风用你名字里的音节，从星屑中随手织成的一页。它不预测未来，只陪你在此刻停一停。' };
      savedCurrent = false; weaveCurrent = current; weaveSaved = false; showIn(weaveStage, current, true); refreshSaveButtons();
    }
    function saveCurrent() {
      if (!current || savedCurrent) return;
      st.free.notes = st.free.notes || [];
      st.free.notes.push({ id: 'note-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: current.kind, title: current.title, lines: current.lines.slice(), note: current.note, kicker: current.kicker, at: new Date().toISOString() });
      ctx.save(); savedCurrent = true; if (current.kind === 'oracle') drawSaved = true; if (current.kind === 'weave') weaveSaved = true; refreshSaveButtons(); renderNotes(); ctx.audio.sparkle(); ctx.audio.success();
      ctx.toast('这一页已经被抄进你的星笺。');
    }
    function renderNotes() {
      notesEl.innerHTML = ''; const arr = st.free.notes || []; noteCount.textContent = arr.length + ' 页';
      if (!arr.length) { notesEl.append(el('p', 'saved-empty', '还没有抄下的诗。遇见喜欢的一签时，把它留在这里。')); return; }
      arr.slice().reverse().forEach(function (n) {
        const d = el('details', 'saved-note'); const sum = el('summary', '', ''); sum.append(el('span', 'saved-note-title', n.title)); sum.append(el('span', 'saved-note-date', new Date(n.at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }))); d.append(sum);
        const body = el('div', 'saved-note-body'); body.append(el('div', 'eyebrow', n.kicker || '星笺')); const lines = el('div', 'saved-note-lines'); n.lines.forEach(function (l) { lines.append(el('p', '', l)); }); body.append(lines); if (n.note) body.append(el('p', 'saved-note-comment', n.note));
        const del = el('button', 'saved-note-delete', '收起这一页'); del.type = 'button';
        del.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          ctx.confirm({ title: '收起这一页星笺？', text: '它会被从抄写收藏中移除。', ok: '收起', cancel: '留下它' }).then(function (ok) { if (!ok) return; st.free.notes = st.free.notes.filter(function (x) { return x.id !== n.id; }); ctx.save(); renderNotes(); });
        });
        body.append(del); d.append(body); notesEl.append(d);
      });
    }
    function setMode(m) {
      if (current) {
        if (current.kind === 'oracle') { drawCurrent = current; drawSaved = savedCurrent; }
        else { weaveCurrent = current; weaveSaved = savedCurrent; }
      }
      mode = m; tabs.forEach(function (b) { b.classList.toggle('is-active', b.dataset.mode === m); });
      drawPane.hidden = m !== 'draw'; weavePane.hidden = m !== 'weave';
      if (m === 'draw') {
        current = drawCurrent; savedCurrent = drawSaved;
        if (current) showIn(drawStage, current, false); ctx.audio.whoosh();
      } else {
        if (!weaveCurrent) { makeWeave(); ctx.audio.chime(); }
        else { current = weaveCurrent; savedCurrent = weaveSaved; showIn(weaveStage, current, false); ctx.audio.whoosh(); }
      }
      refreshSaveButtons();
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
    drawBtn.addEventListener('click', function () { drawOracle(); });
    saveBtn.addEventListener('click', saveCurrent); weaveBtn.addEventListener('click', function () { makeWeave(); ctx.audio.sparkle(); }); weaveSave.addEventListener('click', saveCurrent);
    // 初始诗签背面
    drawStage.innerHTML = '<div class="oracle-back"><span class="oracle-back-star">✦</span><span>静心，抽一签</span><small>让一个问题，换一种方式来到你面前</small></div>';
    renderNotes(); refreshSaveButtons();
  });

  /* ============================================================
     自由星域 IV · 星穹画布
     ============================================================ */
  register('canvas', function (root, ctx) {
    root.innerHTML = [
      '<div class="exp exp-star-canvas">',
      '  <div class="exp-top"><span class="eyebrow">自由星域 · 星穹画布</span><span class="exp-top-note" id="canvasStarCount">0 颗星</span></div>',
      '  <div class="star-stage" id="starStage"><canvas id="starCanvas" aria-label="一片空白的夜空，点击可以放下星星并连线"></canvas><div class="star-hint" id="starHint">点击夜空，放下一颗只属于你的星。它们会自己连成星座。</div></div>',
      '  <div class="exp-controls"><button class="btn btn--ghost btn--sm" id="starConnect" type="button">连线：开</button><button class="btn btn--ghost btn--sm" id="starUndo" type="button">撤销</button><button class="btn btn--text btn--sm" id="starClear" type="button">清空</button><button class="btn btn--gold btn--sm" id="starSave" type="button">保存星图 PNG</button></div>',
      '  <p class="exp-caption">这里没有规则，也没有正确星座。你只需要把一颗星，放在此刻想放的地方；连不连线，由你决定。</p>',
      '</div>'
    ].join('');
    const stage = $('#starStage', root), canvas = $('#starCanvas', root), c2d = canvas.getContext('2d'), countEl = $('#canvasStarCount', root), hintEl = $('#starHint', root), connectBtn = $('#starConnect', root);
    const hues = ['#ffe3a1', '#b9d9ff', '#ffb5cf', '#c7b4ff', '#a8ead0'];
    let stars = [], connect = true, W = 0, H = 0, DPR = 1, raf = 0, destroyed = false, hover = { x: 0.5, y: 0.5, on: false };
    const sr = A.seededRandom('free-canvas-bg'); const bgStars = []; for (let i = 0; i < 150; i++) bgStars.push({ x: sr(), y: sr(), r: 0.35 + sr() * 1.3, ph: sr() * 9, sp: 0.35 + sr() * 1.1, warm: sr() < 0.28 });
    function resize() {
      const r = canvas.getBoundingClientRect(); W = Math.max(300, Math.round(r.width)); H = Math.max(240, Math.round(r.height)); DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR); c2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function drawScene(c, w, h, t, forExport) {
      const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#06081a'); bg.addColorStop(0.5, '#0b0f28'); bg.addColorStop(1, '#120b22'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      [[0.25, 0.32, 0.5, '#7266ff', 0.16], [0.78, 0.3, 0.46, '#ff7fa8', 0.12], [0.55, 0.8, 0.55, '#5ec9ff', 0.08], [0.12, 0.8, 0.35, '#ffd27a', 0.08]].forEach(function (b) {
        const g = c.createRadialGradient(w * b[0], h * b[1], 0, w * b[0], h * b[1], w * b[2]); g.addColorStop(0, A.rgba(b[3], b[4])); g.addColorStop(1, A.rgba(b[3], 0)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
      bgStars.forEach(function (s, i) {
        const a = 0.14 + 0.42 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        c.fillStyle = A.rgba(s.warm ? '#ffe5b6' : '#dfe7ff', forExport ? a * 0.85 + 0.1 : a); c.beginPath(); c.arc(s.x * w, s.y * h, s.r * (w / 900), 0, TAU); c.fill();
      });
      if (connect && stars.length > 1) {
        for (let i = 1; i < stars.length; i++) {
          const a = stars[i - 1], b = stars[i];
          const lg = c.createLinearGradient(a.x * w, a.y * h, b.x * w, b.y * h);
          lg.addColorStop(0, A.rgba(a.hue, 0.42)); lg.addColorStop(1, A.rgba(b.hue, 0.42));
          c.strokeStyle = lg; c.lineWidth = Math.max(0.8, w / 1200); c.beginPath(); c.moveTo(a.x * w, a.y * h); c.lineTo(b.x * w, b.y * h); c.stroke();
        }
      }
      stars.forEach(function (s, i) {
        const x = s.x * w, y = s.y * h, R = s.size * (w / 900);
        const halo = c.createRadialGradient(x, y, 0, x, y, R * 5.4);
        halo.addColorStop(0, A.rgba(s.hue, 0.55)); halo.addColorStop(0.35, A.rgba(s.hue, 0.18)); halo.addColorStop(1, A.rgba(s.hue, 0));
        c.fillStyle = halo; c.beginPath(); c.arc(x, y, R * 5.4, 0, TAU); c.fill();
        c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
        c.strokeStyle = A.rgba(s.hue, 0.55); c.lineWidth = Math.max(0.8, w / 1300); c.beginPath(); c.arc(x, y, R * 1.9, 0, TAU); c.stroke();
        if (i === stars.length - 1) { c.strokeStyle = A.rgba(s.hue, 0.25 + 0.2 * Math.sin(t * 2 + i)); c.lineWidth = 1; c.beginPath(); c.arc(x, y, R * 3.2 + Math.sin(t * 2) * 2, 0, TAU); c.stroke(); }
      });
      if (forExport) {
        c.save();
        c.strokeStyle = 'rgba(231,198,128,0.45)'; c.lineWidth = 2; A.roundRect(c, 28, 28, w - 56, h - 56, 2); c.stroke();
        c.fillStyle = 'rgba(255,244,220,0.95)'; c.font = 'italic 46px Georgia,"KaiTi","STKaiti",serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('给「' + ctx.name + '」的星图', 72, 100);
        c.font = '500 21px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(231,198,128,0.82)'; c.fillText('NOCTURNE CORONATION · 自由观星画布', 74, 148);
        c.textAlign = 'right'; c.font = '500 20px "Microsoft YaHei","PingFang SC",sans-serif'; c.fillStyle = 'rgba(220,214,235,0.62)';
        c.fillText(new Date().getFullYear() + ' 年 ' + (new Date().getMonth() + 1) + ' 月 ' + new Date().getDate() + ' 日 · ' + stars.length + ' 颗星', w - 74, h - 76);
        c.restore();
      } else if (hover.on) {
        const hx = hover.x * w, hy = hover.y * h; c.strokeStyle = 'rgba(255,242,214,0.5)'; c.lineWidth = 1; c.beginPath(); c.arc(hx, hy, 9, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(hx - 15, hy); c.lineTo(hx - 5, hy); c.moveTo(hx + 5, hy); c.lineTo(hx + 15, hy); c.moveTo(hx, hy - 15); c.lineTo(hx, hy - 5); c.moveTo(hx, hy + 5); c.lineTo(hx, hy + 15); c.stroke();
      }
    }
    function draw(now) {
      if (destroyed) return;
      const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 2) resize();
      drawScene(c2d, W, H, now / 1000, false); raf = requestAnimationFrame(draw);
    }
    function updateCount() { countEl.textContent = stars.length + ' 颗星'; connectBtn.textContent = '连线：' + (connect ? '开' : '关'); hintEl.style.opacity = stars.length ? '0' : '1'; }
    function addStar(ev) {
      if (stars.length >= 220) { ctx.toast('这片夜空已经盛下了许多星。先撤销几颗，或保存它吧。'); return; }
      const r = canvas.getBoundingClientRect(); const x = A.clamp((ev.clientX - r.left) / r.width, 0.025, 0.975), y = A.clamp((ev.clientY - r.top) / r.height, 0.04, 0.96);
      if (stars.some(function (s) { return Math.abs(s.x - x) < 0.012 && Math.abs(s.y - y) < 0.02; })) return;
      stars.push({ x: x, y: y, hue: hues[stars.length % hues.length], size: 2.4 + (stars.length % 4) * 0.4 }); updateCount();
      ctx.audio.chime(stars.length); ctx.burstAt(canvas, { count: 10, colors: [hues[(stars.length - 1) % hues.length], '#fff4de'], speed: 2.6 });
    }
    function pos(ev) { const r = canvas.getBoundingClientRect(); return { x: A.clamp((ev.clientX - r.left) / r.width, 0, 1), y: A.clamp((ev.clientY - r.top) / r.height, 0, 1) }; }
    canvas.addEventListener('pointermove', function (ev) { const p = pos(ev); hover.x = p.x; hover.y = p.y; hover.on = true; });
    canvas.addEventListener('pointerleave', function () { hover.on = false; });
    canvas.addEventListener('click', addStar);
    connectBtn.addEventListener('click', function () { connect = !connect; updateCount(); ctx.audio.tick(); });
    $('#starUndo', root).addEventListener('click', function () { if (!stars.length) return; stars.pop(); updateCount(); ctx.audio.whoosh(); });
    $('#starClear', root).addEventListener('click', function () {
      if (!stars.length) return;
      ctx.confirm({ title: '让这片星空重新归于空白？', text: '你可以先保存一幅星图，再开始新的宇宙。', ok: '清空', cancel: '再留一会儿' }).then(function (ok) { if (!ok) return; stars = []; updateCount(); ctx.audio.whoosh(); ctx.toast('夜空重新归于空白。下一次落星，仍会发光。'); });
    });
    $('#starSave', root).addEventListener('click', function () {
      const tmp = document.createElement('canvas'); const tw = 1600, th = 1000; tmp.width = tw; tmp.height = th;
      drawScene(tmp.getContext('2d'), tw, th, 3.2, true);
      const ok = A.downloadCanvas(tmp, '星穹画布-' + safeFileName(ctx.name) + '.png');
      ctx.toast(ok ? '这片只属于你的星空，已保存为 PNG。' : '浏览器暂时不允许下载，请稍后再试。');
      if (ok) ctx.audio.success();
    });
    function onResize() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > 14 || Math.abs(r.height - H) > 14) resize(); }
    window.addEventListener('resize', onResize);
    onCleanup(function () { destroyed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); });
    resize(); updateCount(); raf = requestAnimationFrame(draw);
  });

})();
