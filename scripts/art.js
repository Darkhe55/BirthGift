/* 鎏金星穹 · 画布与生成艺术 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgba(hex, a) {
    const h = String(hex || '#ffffff').replace('#', '');
    const n = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h;
    const r = parseInt(n.slice(0, 2), 16) || 255;
    const g = parseInt(n.slice(2, 4), 16) || 255;
    const b = parseInt(n.slice(4, 6), 16) || 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seededRandom(seed) {
    let s = typeof seed === 'string' ? hashString(seed) : (seed >>> 0) || 1;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function icon(name, cls) {
    return '<svg class="' + (cls || 'icon') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }
  function constellationSvg(points, cls) {
    const pts = (points || []).map(function (p) { return [p[0] * 100, p[1] * 62]; });
    let lines = '';
    let circles = '';
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (i < pts.length - 1) lines += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>';
      if (i % 3 === 0) {
        const c = pts[(i + 4) % pts.length];
        lines += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + c[0].toFixed(1) + '" y2="' + c[1].toFixed(1) + '" opacity=".45"/>';
      }
    }
    pts.forEach(function (p, i) {
      const r = (i % 4 === 0) ? 1.55 : 1.0;
      circles += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r + '"/>';
    });
    return '<svg class="' + (cls || 'constellation') + '" viewBox="0 0 100 62" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="constellation-lines">' + lines + '</g><g class="constellation-stars">' + circles + '</g></svg>';
  }
  function fitCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function downloadUrl(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    downloadUrl(url, filename);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function downloadText(text, filename, mime) {
    downloadBlob(new Blob([text], { type: mime || 'text/plain;charset=utf-8' }), filename);
  }
  function downloadCanvas(canvas, filename) {
    try {
      const url = canvas.toDataURL('image/png');
      downloadUrl(url, filename);
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- 背景星海 ---------------- */
  class Starfield {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1;
      this.stars = [];
      this.shooting = [];
      this.nextShoot = 2800;
      this.lastShoot = 0;
      this.time = 0;
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      this.reduced = false;
      this.running = true;
      this.resize = this.resize.bind(this);
      this.frame = this.frame.bind(this);
      this.onPointer = function (e) {
        this.pointer.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        this.pointer.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      }.bind(this);
      window.addEventListener('resize', this.resize);
      window.addEventListener('pointermove', this.onPointer, { passive: true });
      this.resize();
      this.raf = requestAnimationFrame(this.frame);
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const count = Math.round(clamp(this.w * this.h / 7200, 90, 300));
      const rnd = seededRandom(20261217);
      this.stars = [];
      for (let i = 0; i < count; i++) {
        const big = rnd() < 0.09;
        this.stars.push({
          x: rnd() * this.w, y: rnd() * this.h,
          r: big ? 1.2 + rnd() * 1.1 : 0.35 + rnd() * 0.85,
          depth: 0.3 + rnd() * 0.9,
          base: 0.25 + rnd() * 0.55,
          phase: rnd() * TAU,
          speed: 0.35 + rnd() * 0.9,
          warm: rnd() < 0.24,
          big: big
        });
      }
    }
    setReduced(v) { this.reduced = !!v; }
    frame(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
      this.last = now;
      this.time += dt * (this.reduced ? 0.15 : 1);
      const p = this.pointer;
      p.x += (p.tx - p.x) * 0.035;
      p.y += (p.ty - p.y) * 0.035;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const tw = 0.72 + 0.28 * Math.sin(this.time * s.speed + s.phase);
        const x = s.x - p.x * s.depth * 12;
        const y = s.y - p.y * s.depth * 8;
        const a = s.base * tw;
        if (s.big) {
          const col = s.warm ? '#ffe2b3' : '#dfe8ff';
          const grad = ctx.createRadialGradient(x, y, 0, x, y, s.r * 7);
          grad.addColorStop(0, rgba(col, a * 0.55));
          grad.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(x, y, s.r * 7, 0, TAU); ctx.fill();
          ctx.fillStyle = rgba(col, Math.min(1, a + 0.16));
          ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(col, a * 0.55);
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(x - s.r * 3.4, y); ctx.lineTo(x + s.r * 3.4, y);
          ctx.moveTo(x, y - s.r * 3.4); ctx.lineTo(x, y + s.r * 3.4);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(s.warm ? '#ffe8c4' : '#e7edff', a);
          ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.fill();
        }
      }
      // 偶尔划过的一颗流星
      if (!this.reduced && now - this.lastShoot > this.nextShoot) {
        this.lastShoot = now;
        this.nextShoot = 4200 + Math.random() * 6500;
        const startX = this.w * (0.25 + Math.random() * 0.6);
        const startY = this.h * (0.05 + Math.random() * 0.35);
        this.shooting.push({ x: startX, y: startY, vx: -(220 + Math.random() * 180), vy: 115 + Math.random() * 80, life: 1, maxLife: 1 });
      }
      for (let i = this.shooting.length - 1; i >= 0; i--) {
        const m = this.shooting[i];
        m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt * 0.7;
        if (m.life <= 0) { this.shooting.splice(i, 1); continue; }
        const a = Math.sin(Math.min(1, m.life) * Math.PI) * 0.85;
        const tx = m.x - m.vx * 0.42, ty = m.y - m.vy * 0.42;
        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, 'rgba(255,244,218,' + a + ')');
        grad.addColorStop(1, 'rgba(255,244,218,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = 'rgba(255,250,235,' + a + ')';
        ctx.beginPath(); ctx.arc(m.x, m.y, 1.6, 0, TAU); ctx.fill();
      }
      this.raf = requestAnimationFrame(this.frame);
    }
    destroy() {
      this.running = false;
      cancelAnimationFrame(this.raf);
      window.removeEventListener('resize', this.resize);
      window.removeEventListener('pointermove', this.onPointer);
    }
  }

  /* ---------------- 顶层粒子与烟火 ---------------- */
  class FxLayer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1;
      this.parts = [];
      this.rings = [];
      this.running = false;
      this.last = 0;
      this.fireworksUntil = 0;
      this.lastLaunch = 0;
      this.resize = this.resize.bind(this);
      this.frame = this.frame.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    ensureRunning() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
    burst(x, y, opts) {
      opts = opts || {};
      const colors = opts.colors || ['#ffe6a8', '#ffb1a5', '#d4bcff', '#a8e5ff'];
      const n = opts.count || 26;
      const speed = opts.speed || 4.2;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        const v = speed * (0.35 + Math.random() * 0.85);
        this.parts.push({
          x: x, y: y, px: x, py: y,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opts.lift || 0.6),
          life: 1, decay: 0.012 + Math.random() * 0.018,
          size: 0.9 + Math.random() * 1.9,
          color: colors[Math.floor(Math.random() * colors.length)],
          gravity: opts.gravity == null ? 0.035 : opts.gravity,
          drag: 0.982, glitter: Math.random() < 0.24
        });
      }
      if (opts.ring) this.ring(x, y, colors[0], opts.ring);
      this.ensureRunning();
    }
    ring(x, y, color, maxR) {
      this.rings.push({ x: x, y: y, r: 4, maxR: maxR || 110, life: 1, color: color || '#e7c680' });
      this.ensureRunning();
    }
    fireworks(ms) {
      this.fireworksUntil = performance.now() + (ms || 5500);
      this.lastLaunch = 0;
      this.ensureRunning();
    }
    frame(now) {
      const dt = Math.max(0, Math.min(3, (now - this.last) / 1000 * 60));
      this.last = now;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (this.fireworksUntil && now < this.fireworksUntil && now - this.lastLaunch > 190) {
        this.lastLaunch = now;
        const fx = this.w * (0.12 + Math.random() * 0.76);
        const fy = this.h * (0.12 + Math.random() * 0.5);
        const sets = [
          ['#ffe3a1', '#ffb7a1', '#fff7dc'],
          ['#d7c1ff', '#ffb0d7', '#f5eaff'],
          ['#a7e4ff', '#b6ffe0', '#e8fbff'],
          ['#ffd27a', '#ff8d9d', '#fff0c0']
        ];
        const colors = sets[Math.floor(Math.random() * sets.length)];
        this.ring(fx, fy, colors[0], 130 + Math.random() * 120);
        this.burst(fx, fy, { colors: colors, count: 58, speed: 6.2, gravity: 0.045, lift: 0.2 });
        this.burst(fx, fy, { colors: ['#ffffff'].concat(colors), count: 18, speed: 2.4, gravity: 0.02, lift: 0.1 });
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.gravity * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        const a = Math.pow(Math.max(0, p.life), 1.4);
        if (p.glitter && Math.random() < 0.35) {
          ctx.fillStyle = rgba('#fff9e8', a);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, TAU); ctx.fill();
        } else {
          ctx.strokeStyle = rgba(p.color, a);
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.r += (r.maxR - r.r) * 0.07 * dt + 0.6 * dt;
        r.life -= 0.022 * dt;
        if (r.life <= 0) { this.rings.splice(i, 1); continue; }
        ctx.strokeStyle = rgba(r.color, r.life * 0.42);
        ctx.lineWidth = 1.2 * r.life + 0.3;
        ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(0.1, r.r), 0, TAU); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      if (this.parts.length || this.rings.length || (this.fireworksUntil && now < this.fireworksUntil)) {
        this.raf = requestAnimationFrame(this.frame);
      } else {
        this.running = false;
        ctx.clearRect(0, 0, this.w, this.h);
      }
    }
  }

  /* ---------------- 首页星仪 ---------------- */
  class Orrery {
    constructor(canvas, labels, opts) {
      this.canvas = canvas;
      this.wrap = canvas.parentElement;
      this.ctx = canvas.getContext('2d');
      this.labels = labels || [];
      this.opts = opts || {};
      this.lit = this.opts.lit || [];
      this.w = 0; this.h = 0; this.dpr = 1;
      this.t = 0; this.last = 0;
      this.rot = -0.24; this.rotTarget = -0.24; this.tilt = 0; this.tiltTarget = 0;
      this.pulseV = 1; this.reduced = false;
      this.running = true;
      this.destroyed = false;
      this.onMove = this.onMove.bind(this);
      this.onDown = this.onDown.bind(this);
      this.onResize = this.onResize.bind(this);
      this.frame = this.frame.bind(this);
      window.addEventListener('resize', this.onResize);
      this.wrap.addEventListener('pointermove', this.onMove, { passive: true });
      this.wrap.addEventListener('pointerleave', function () { this.rotTarget = -0.24; this.tiltTarget = 0; }.bind(this));
      this.wrap.addEventListener('pointerdown', this.onDown);
      this.resize();
      this.raf = requestAnimationFrame(this.frame);
    }
    resize() {
      const rect = this.wrap.getBoundingClientRect();
      this.w = Math.max(280, rect.width || 560);
      this.h = Math.max(320, rect.height || 560);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    onResize() { this.resize(); }
    onMove(e) {
      const r = this.wrap.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      const ny = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      this.rotTarget = -0.24 + nx * 0.20;
      this.tiltTarget = ny * 0.06;
    }
    onDown(e) {
      this.pulseV = 1;
      if (this.opts.onPulse) this.opts.onPulse(e);
    }
    setReduced(v) { this.reduced = !!v; }
    pulse() { this.pulseV = 1; }
    frame(now) {
      if (!this.running || this.destroyed) return;
      const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
      this.last = now;
      this.t += dt * (this.reduced ? 0.12 : 1);
      this.rot += (this.rotTarget - this.rot) * 0.035;
      this.tilt += (this.tiltTarget - this.tilt) * 0.035;
      this.pulseV += (0 - this.pulseV) * 0.035;
      this.draw();
      this.raf = requestAnimationFrame(this.frame);
    }
    draw() {
      const ctx = this.ctx, w = this.w, h = this.h, t = this.t;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.50;
      const R = Math.min(w, h) * 0.245;

      // 柔和星云色块
      const blobs = [
        { x: cx - R * 0.55 + Math.cos(t * 0.07) * R * 0.22, y: cy + R * 0.35 + Math.sin(t * 0.08) * R * 0.2, r: R * 1.25, c: '#7c5cff', a: 0.16 },
        { x: cx + R * 0.62 + Math.sin(t * 0.06) * R * 0.2, y: cy - R * 0.28 + Math.cos(t * 0.05) * R * 0.22, r: R * 1.1, c: '#ff8a8a', a: 0.13 },
        { x: cx + Math.cos(t * 0.1) * R * 0.2, y: cy + R * 0.9, r: R * 1.2, c: '#4bb6d9', a: 0.09 }
      ];
      blobs.forEach(function (b) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, rgba(b.c, b.a));
        g.addColorStop(1, rgba(b.c, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      });

      // 细碎背景星
      const rnd = seededRandom(9091);
      for (let i = 0; i < 70; i++) {
        const a = rnd() * TAU, d = R * (0.3 + rnd() * 1.9);
        const sx = cx + Math.cos(a) * d, sy = cy + Math.sin(a) * d * 0.82;
        const tw = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * (0.4 + rnd() * 1.3) + rnd() * 9));
        ctx.fillStyle = rgba(rnd() < 0.3 ? '#ffe6b7' : '#dfe8ff', tw);
        ctx.beginPath(); ctx.arc(sx, sy, 0.6 + rnd() * 1.0, 0, TAU); ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.rot);
      ctx.scale(1, 1 - Math.abs(this.tilt) * 0.4);

      // 外圈刻度仪
      ctx.save();
      ctx.rotate(-t * 0.018);
      ctx.strokeStyle = 'rgba(231,198,128,0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.66, 0, TAU); ctx.stroke();
      ctx.setLineDash([1.5, 8]);
      ctx.strokeStyle = 'rgba(231,198,128,0.28)';
      ctx.beginPath(); ctx.arc(0, 0, R * 1.53, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * TAU;
        const len = i % 6 === 0 ? R * 0.055 : R * 0.024;
        const rr = R * 1.6;
        ctx.strokeStyle = i % 6 === 0 ? 'rgba(231,198,128,0.46)' : 'rgba(231,198,128,0.2)';
        ctx.lineWidth = i % 6 === 0 ? 1.2 : 0.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        ctx.lineTo(Math.cos(a) * (rr + len), Math.sin(a) * (rr + len));
        ctx.stroke();
      }
      ctx.restore();

      // 三条倾斜轨道
      const orbits = [
        { r: 1.34, sq: 0.36, tilt: 0.42, speed: 0.13, color: '#cbd8ff', size: 2.5, phase: 0.8 },
        { r: 1.02, sq: 0.42, tilt: -0.52, speed: -0.20, color: '#ffd38c', size: 3.3, phase: 2.4 },
        { r: 0.73, sq: 0.4, tilt: 0.22, speed: 0.27, color: '#ffa7c5', size: 2.8, phase: 4.9 }
      ];
      orbits.forEach(function (o, idx) {
        ctx.save();
        ctx.rotate(o.tilt);
        ctx.strokeStyle = 'rgba(231,198,128,0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, R * o.r, R * o.r * o.sq, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(o.color, 0.14);
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 0, R * o.r, R * o.r * o.sq, 0, 0, TAU); ctx.stroke();
        const a = t * o.speed + o.phase;
        const px = Math.cos(a) * R * o.r;
        const py = Math.sin(a) * R * o.r * o.sq;
        const halo = ctx.createRadialGradient(px, py, 0, px, py, o.size * 9);
        halo.addColorStop(0, rgba(o.color, 0.6));
        halo.addColorStop(0.3, rgba(o.color, 0.24));
        halo.addColorStop(1, rgba(o.color, 0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(px, py, o.size * 9, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff8ea';
        ctx.beginPath(); ctx.arc(px, py, o.size, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(o.color, 0.9);
        ctx.beginPath(); ctx.arc(px, py, o.size * 0.55, 0, TAU); ctx.fill();
        // 星体旁的小卫星
        const sa = a * 3 + idx;
        ctx.fillStyle = rgba(o.color, 0.8);
        ctx.beginPath(); ctx.arc(px + Math.cos(sa) * 9, py + Math.sin(sa) * 9 * 0.5, 1.1, 0, TAU); ctx.fill();
        ctx.restore();
      });

      // 金色内环
      ctx.save();
      ctx.rotate(t * 0.04);
      ctx.strokeStyle = 'rgba(231,198,128,0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.55, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(231,198,128,0.15)';
      ctx.beginPath(); ctx.arc(0, 0, R * 0.64, 0, TAU); ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        ctx.fillStyle = 'rgba(255,236,196,' + (0.35 + 0.25 * Math.sin(t * 0.8 + i)) + ')';
        ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.64, Math.sin(a) * R * 0.64, 1.25, 0, TAU); ctx.fill();
      }
      ctx.restore();

      // 中心光源
      const pulse = 1 + Math.sin(t * 1.4) * 0.035 + this.pulseV * 0.22;
      const haloR = R * 0.72 * pulse;
      let g = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
      g.addColorStop(0, 'rgba(255,246,218,0.98)');
      g.addColorStop(0.14, 'rgba(255,224,157,0.92)');
      g.addColorStop(0.34, 'rgba(255,186,112,0.38)');
      g.addColorStop(0.62, 'rgba(244,130,127,0.10)');
      g.addColorStop(1, 'rgba(255,180,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, haloR, 0, TAU); ctx.fill();
      const coreR = R * 0.115 * pulse;
      g = ctx.createRadialGradient(-coreR * 0.25, -coreR * 0.25, 0, 0, 0, coreR);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#fff1cf');
      g.addColorStop(1, '#f2bf76');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, coreR, 0, TAU); ctx.fill();
      // 十字星芒
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.rotate(k * Math.PI / 2 + t * 0.02);
        const len = R * (k === 0 ? 0.52 : 0.34) * (1 + this.pulseV * 0.2);
        const lg = ctx.createLinearGradient(-len, 0, len, 0);
        lg.addColorStop(0, 'rgba(255,230,174,0)');
        lg.addColorStop(0.5, 'rgba(255,246,220,0.78)');
        lg.addColorStop(1, 'rgba(255,230,174,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, -1.5); ctx.lineTo(len, 0); ctx.lineTo(0, 1.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 点击涟漪
      if (this.pulseV > 0.02) {
        ctx.strokeStyle = 'rgba(255,236,190,' + (this.pulseV * 0.5) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, R * (0.25 + (1 - this.pulseV) * 1.1), 0, TAU); ctx.stroke();
      }
      ctx.restore();

      // 外圈十个主题字（陀螺仪式缓慢旋转）
      ctx.save();
      ctx.translate(cx, cy);
      const baseRot = this.rot * 0.55 + t * 0.008;
      for (let i = 0; i < this.labels.length; i++) {
        const a = -Math.PI / 2 + i / this.labels.length * TAU + baseRot;
        const rr = R * 1.91;
        const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr;
        const isLit = !!this.lit[i];
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(a + Math.PI / 2);
        ctx.font = '500 ' + Math.max(11, Math.round(Math.min(w, h) * 0.022)) + 'px "KaiTi","STKaiti","Kaiti SC",serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = isLit ? 'rgba(255,242,208,0.98)' : 'rgba(244,224,184,0.68)';
        ctx.shadowColor = isLit ? 'rgba(255,206,120,0.95)' : 'rgba(255,214,140,0.5)';
        ctx.shadowBlur = isLit ? 16 : 8;
        ctx.fillText(this.labels[i], 0, 0);
        if (isLit) {
          ctx.shadowBlur = 10; ctx.fillStyle = 'rgba(255,219,150,0.96)';
          ctx.beginPath(); ctx.arc(0, -17, 2, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    destroy() {
      this.destroyed = true; this.running = false;
      cancelAnimationFrame(this.raf);
      window.removeEventListener('resize', this.onResize);
      this.wrap.removeEventListener('pointermove', this.onMove);
      this.wrap.removeEventListener('pointerdown', this.onDown);
    }
  }

  window.NArt = {
    TAU: TAU, clamp: clamp, lerp: lerp, rgba: rgba, hashString: hashString, seededRandom: seededRandom,
    icon: icon, constellationSvg: constellationSvg, fitCanvas: fitCanvas, roundRect: roundRect,
    downloadUrl: downloadUrl, downloadBlob: downloadBlob, downloadText: downloadText, downloadCanvas: downloadCanvas,
    Starfield: Starfield, FxLayer: FxLayer, Orrery: Orrery
  };
})();
