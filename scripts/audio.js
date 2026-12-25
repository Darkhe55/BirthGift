/* 鎏金星穹 · 全程序化声景引擎（Web Audio，无外部音频文件） */
(function () {
  'use strict';

  const NOTE = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  const MOODS = {
    home:    { chord: [50, 57, 62, 66, 69, 74], scale: [62, 66, 69, 71, 74, 78, 81, 86], cutoff: 1500, gap: [4200, 8200] },
    '1':     { chord: [48, 55, 60, 64, 67, 72], scale: [60, 62, 64, 67, 69, 72, 76, 79], cutoff: 1650, gap: [3600, 7200] },
    '2':     { chord: [45, 52, 57, 60, 64, 69], scale: [57, 60, 62, 64, 67, 69, 72, 76], cutoff: 1350, gap: [4300, 8800] },
    '3':     { chord: [49, 56, 61, 64, 68, 73], scale: [61, 64, 66, 68, 71, 73, 76, 80], cutoff: 1480, gap: [4400, 8300] },
    '4':     { chord: [43, 50, 55, 58, 62, 67], scale: [55, 58, 60, 62, 65, 67, 70, 74], cutoff: 1220, gap: [4200, 8400] },
    '5':     { chord: [47, 54, 59, 62, 66, 71], scale: [59, 62, 64, 66, 69, 71, 74, 78], cutoff: 1520, gap: [3800, 7600] },
    '6':     { chord: [38, 45, 50, 53, 57, 62], scale: [50, 53, 55, 57, 60, 62, 65, 69], cutoff: 1040, gap: [5800, 11500] },
    '7':     { chord: [46, 53, 58, 61, 65, 70], scale: [58, 61, 63, 65, 68, 70, 73, 77], cutoff: 1650, gap: [3400, 7300] },
    '8':     { chord: [44, 51, 56, 59, 63, 68], scale: [56, 59, 61, 63, 66, 68, 71, 75], cutoff: 1500, gap: [3800, 8000] },
    '9':     { chord: [42, 49, 54, 57, 61, 66], scale: [54, 57, 59, 61, 64, 66, 69, 73], cutoff: 1250, gap: [5000, 9800] },
    '10':    { chord: [50, 57, 62, 66, 69, 74], scale: [62, 64, 66, 69, 71, 74, 78, 81], cutoff: 1720, gap: [3400, 6900] },
    finale:  { chord: [50, 57, 62, 66, 69, 74], scale: [62, 64, 66, 69, 71, 74, 78, 81], cutoff: 1750, gap: [3000, 6500] },
    oracle:  { chord: [52, 59, 64, 67, 71, 76], scale: [64, 67, 69, 71, 74, 76, 79, 83], cutoff: 1520, gap: [3600, 7600] },
    breath:  { chord: [40, 47, 52, 55, 59, 64], scale: [52, 55, 57, 59, 62, 64, 67, 71], cutoff: 1020, gap: [6500, 12500] },
    radio:   { chord: [41, 48, 53, 57, 60, 65], scale: [53, 57, 60, 62, 65, 69, 72, 77], cutoff: 1300, gap: [4300, 8000] },
    canvas:  { chord: [55, 62, 67, 71, 74, 79], scale: [62, 67, 71, 74, 76, 79, 83, 86], cutoff: 1520, gap: [3600, 7200] },
    journal: { chord: [48, 55, 60, 64, 67, 72], scale: [60, 64, 67, 69, 72, 76, 79, 84], cutoff: 1320, gap: [4300, 8200] }
  };

  const CHORD_TYPES = {
    D:   { root: 50, tones: [0, 7, 12, 16, 19, 24] },
    A:   { root: 45, tones: [0, 7, 12, 16, 19, 24] },
    Bm:  { root: 47, tones: [0, 7, 12, 15, 19, 24] },
    G:   { root: 43, tones: [0, 7, 12, 16, 19, 24] },
    Em:  { root: 40, tones: [0, 7, 12, 15, 19, 24] },
    'F#m': { root: 42, tones: [0, 7, 12, 15, 19, 24] }
  };

  // 《星夜加冕曲》——原创 32 小节祝歌，D 大调，80 bpm，约 96 秒。
  const SONG_CHORDS = ['D', 'A', 'Bm', 'G', 'D', 'G', 'A', 'D', 'Bm', 'G', 'D', 'A', 'G', 'D', 'Em', 'A', 'D', 'A', 'Bm', 'G', 'Em', 'A', 'D', 'D', 'G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D'];
  const SONG_MELODY = [
    [[78, 2], [81, 1], [78, 1]], [[76, 2], [73, 1], [76, 1]], [[74, 1], [78, 1], [83, 2]], [[81, 2], [78, 1], [76, 1]],
    [[74, 1], [76, 1], [78, 2]], [[83, 1], [81, 1], [79, 2]], [[76, 1], [78, 1], [76, 1], [73, 1]], [[74, 4]],
    [[78, 1], [81, 1], [83, 2]], [[81, 1], [79, 1], [78, 2]], [[74, 1], [78, 1], [81, 2]], [[79, 1], [78, 1], [76, 2]],
    [[83, 2], [81, 1], [79, 1]], [[78, 2], [76, 1], [74, 1]], [[76, 2], [79, 1], [78, 1]], [[76, 4]],
    [[78, 1], [81, 1], [86, 2]], [[85, 1], [83, 1], [81, 2]], [[83, 1], [81, 1], [78, 2]], [[79, 1], [81, 1], [83, 2]],
    [[83, 2], [79, 1], [78, 1]], [[76, 2], [73, 1], [76, 1]], [[78, 2], [81, 2]], [[86, 4]],
    [[83, 1], [83, 1], [81, 1], [79, 1]], [[81, 1], [83, 1], [85, 2]], [[86, 2], [85, 1], [81, 1]], [[83, 2], [78, 2]],
    [[79, 1], [81, 1], [83, 2]], [[81, 1], [79, 1], [76, 2]], [[78, 1], [76, 1], [74, 1], [69, 1]], [[74, 4]]
  ];

  class NocturneAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.65;
      this.mode = 'home';
      this.pendingMode = 'home';
      this.ready = false;
      this.pad = null;
      this.padStopTimer = null;
      this.chimeTimer = null;
      this.song = null;
      this.scapes = [];
      this.noiseBuffer = null;
      this.unlockPromise = null;
    }

    _midi(m) { return NOTE(m); }

    async unlock() {
      if (this.unlockPromise) {
        try {
          const ok = await this.unlockPromise;
          if (this.ctx) {
            if (this.ctx.state === 'suspended') { try { await this.ctx.resume(); } catch (e) {} }
            if (this.enabled && !this.pad) this._startPad(this.pendingMode);
            this.setMasterTarget();
          }
          return ok;
        } catch (e) { return false; }
      }
      this.unlockPromise = (async () => {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return false;
          try { this.ctx = new AC(); } catch (e) { return false; }
          this._buildGraph();
        }
        try { if (this.ctx.state === 'suspended') await this.ctx.resume(); } catch (e) {}
        this.ready = true;
        this.setMasterTarget();
        if (this.enabled) {
          if (!this.pad) this._startPad(this.pendingMode);
          else this.pad.bus.gain.setTargetAtTime(this.pad.baseGain || 0.38, this.ctx.currentTime, 1.2);
          this._scheduleChime(1800);
        }
        return true;
      })();
      return this.unlockPromise;
    }

    _buildGraph() {
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -20;
      this.comp.knee.value = 22;
      this.comp.ratio.value = 3;
      this.comp.attack.value = 0.02;
      this.comp.release.value = 0.45;
      this.master.connect(this.comp);
      this.comp.connect(ctx.destination);

      this.dryBus = ctx.createGain();
      this.dryBus.gain.value = 0.95;
      this.dryBus.connect(this.master);

      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this._makeImpulse(3.6, 2.6);
      this.wetIn = ctx.createGain();
      this.wetIn.gain.value = 0.42;
      this.wetIn.connect(this.convolver);
      this.convolver.connect(this.master);

      this.noiseBuffer = this._makeNoise(4.5);
    }

    _makeImpulse(duration, decay) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * duration);
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const white = Math.random() * 2 - 1;
          // 略微低通的噪声尾巴，听感更接近大厅而不是金属管
          last = last * 0.62 + white * 0.38;
          d[i] = last * Math.pow(1 - t, decay) * (i < rate * 0.012 ? i / (rate * 0.012) : 1);
        }
      }
      return buf;
    }

    _makeNoise(seconds) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(1, len, rate);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        // 近粉噪：比白噪更柔和，适合做海、雨、风的底层
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        d[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      }
      return buf;
    }

    setMasterTarget() {
      if (!this.ctx || !this.master) return;
      const target = this.enabled ? this.volume : 0.0001;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(target, t, 0.25);
    }

    setEnabled(on) {
      const next = !!on;
      if (next === this.enabled) return this.enabled;
      this.enabled = next;
      if (next) {
        this.unlock().then(() => {
          if (!this.ctx) return;
          if (!this.pad && this.enabled) this._startPad(this.pendingMode);
          this.setMasterTarget();
          this._scheduleChime(1200);
        });
      } else {
        if (this.ctx) {
          this.master.gain.cancelScheduledValues(this.ctx.currentTime);
          this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
          clearTimeout(this.chimeTimer);
        }
      }
      return this.enabled;
    }

    toggle() { return this.setEnabled(!this.enabled); }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, Number(v) || 0));
      this.setMasterTarget();
    }

    setMode(mode) {
      const next = MOODS[mode] ? String(mode) : 'home';
      this.pendingMode = next;
      if (!this.ctx || !this.ready) return;
      if (this.pad && this.pad.mode === next) return;
      this._stopPad();
      if (this.enabled) {
        this._startPad(next);
        this._scheduleChime(2200);
      } else {
        this.mode = next;
      }
    }

    _startPad(mode) {
      if (!this.ctx) return;
      const spec = MOODS[mode] || MOODS.home;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, now);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = spec.cutoff;
      filt.Q.value = 0.35;
      bus.connect(filt);
      filt.connect(this.dryBus);
      const send = ctx.createGain();
      send.gain.value = 0.30;
      filt.connect(send);
      send.connect(this.wetIn);

      const voices = [];
      spec.chord.forEach(function (midi, i) {
        const osc = ctx.createOscillator();
        osc.type = i < 2 ? 'sine' : (i % 2 ? 'triangle' : 'sine');
        osc.frequency.value = NOTE(midi);
        osc.detune.value = (Math.random() * 8 - 4);
        const g = ctx.createGain();
        const base = i === 0 ? 0.055 : (i < 3 ? 0.036 : 0.024);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(base, now + 2.4 + i * 0.28);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.035 + Math.random() * 0.055;
        const lfoG = ctx.createGain();
        lfoG.gain.value = base * 0.34;
        lfo.connect(lfoG);
        lfoG.connect(g.gain);
        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        lfo.start(now);
        voices.push({ osc: osc, lfo: lfo, g: g });
      });

      // 缓慢呼吸的滤波器，让长音不显得机械
      const fLfo = ctx.createOscillator();
      fLfo.frequency.value = 0.028;
      const fDepth = ctx.createGain();
      fDepth.gain.value = spec.cutoff * 0.23;
      fLfo.connect(fDepth);
      fDepth.connect(filt.frequency);
      fLfo.start(now);

      bus.gain.exponentialRampToValueAtTime(0.38, now + 3.2);
      this.pad = { mode: mode, bus: bus, filter: filt, voices: voices, fLfo: fLfo, baseGain: 0.38, startedAt: now };
      this.mode = mode;
    }

    _stopPad() {
      if (!this.pad || !this.ctx) return;
      const p = this.pad;
      this.pad = null;
      const now = this.ctx.currentTime;
      try {
        p.bus.gain.cancelScheduledValues(now);
        p.bus.gain.setTargetAtTime(0.0001, now, 0.45);
      } catch (e) {}
      clearTimeout(this.padStopTimer);
      this.padStopTimer = setTimeout(function () {
        p.voices.forEach(function (v) { try { v.osc.stop(); v.lfo.stop(); } catch (e) {} });
        try { p.fLfo.stop(); } catch (e) {}
        try { p.bus.disconnect(); } catch (e) {}
      }, 1800);
    }

    _scheduleChime(delay) {
      clearTimeout(this.chimeTimer);
      if (!this.ctx || !this.enabled) return;
      const spec = MOODS[this.pendingMode] || MOODS.home;
      const wait = typeof delay === 'number' ? delay : (spec.gap[0] + Math.random() * (spec.gap[1] - spec.gap[0]));
      const self = this;
      this.chimeTimer = setTimeout(function () {
        if (!self.ctx || !self.enabled) return;
        const s = MOODS[self.pendingMode] || MOODS.home;
        const n = s.scale[Math.floor(Math.random() * s.scale.length)] + (Math.random() < 0.35 ? 12 : 0);
        self._pluckAt(n, self.ctx.currentTime + 0.02, 0.032, 3.8);
        if (Math.random() < 0.35) {
          const n2 = s.scale[Math.floor(Math.random() * s.scale.length)] + 12;
          self._pluckAt(n2, self.ctx.currentTime + 0.34, 0.022, 4.2);
        }
        self._scheduleChime();
      }, wait);
    }

    _voice(midi, when, gain, dur, type) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const t = Math.max(when, ctx.currentTime + 0.005);
      const freq = NOTE(midi);
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.025);
      out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.1, dur));
      out.connect(this.dryBus);
      const send = ctx.createGain();
      send.gain.value = 0.32;
      out.connect(send);
      send.connect(this.wetIn);

      const osc = ctx.createOscillator();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.002;
      const g2 = ctx.createGain();
      g2.gain.value = 0.16;
      osc.connect(out);
      osc2.connect(g2);
      g2.connect(out);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.08);
      osc2.stop(t + dur + 0.08);
    }

    _pluckAt(midi, when, gain, dur) {
      this._voice(midi, when, gain || 0.05, dur || 3.2, 'sine');
      this._voice(midi + 12, when, (gain || 0.05) * 0.22, (dur || 3.2) * 0.8, 'triangle');
    }

    _bellAt(midi, when, gain) {
      if (!this.ctx) return;
      const t = Math.max(when || this.ctx.currentTime, this.ctx.currentTime + 0.01);
      const parts = [[1, 1, 5.2], [2.01, 0.34, 3.8], [2.98, 0.16, 2.8], [4.2, 0.08, 1.9]];
      parts.forEach(function (p, i) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = NOTE(midi) * p[0];
        g.gain.setValueAtTime(0.0001, t + i * 0.008);
        g.gain.exponentialRampToValueAtTime((gain || 0.08) * p[1], t + 0.02 + i * 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
        o.connect(g);
        g.connect(this.dryBus);
        const send = ctx.createGain(); send.gain.value = 0.4;
        g.connect(send); send.connect(this.wetIn);
        o.start(t + i * 0.008);
        o.stop(t + p[2] + 0.1);
      }, this);
    }

    chime(index) {
      if (!this.ctx) return;
      const s = MOODS[this.pendingMode] || MOODS.home;
      const i = typeof index === 'number' ? ((index % s.scale.length) + s.scale.length) % s.scale.length : Math.floor(Math.random() * s.scale.length);
      this._pluckAt(s.scale[i] + 12, this.ctx.currentTime + 0.01, 0.06, 4.0);
    }

    sparkle() {
      if (!this.ctx) return;
      const s = MOODS[this.pendingMode] || MOODS.home;
      const base = Math.floor(Math.random() * 3);
      for (let i = 0; i < 6; i++) {
        const n = s.scale[(base + i * 2) % s.scale.length] + 12 + (i > 3 ? 12 : 0);
        this._pluckAt(n, this.ctx.currentTime + i * 0.085, 0.05 - i * 0.004, 3.2);
      }
    }

    success() {
      if (!this.ctx) return;
      const s = MOODS[this.pendingMode] || MOODS.home;
      const now = this.ctx.currentTime + 0.02;
      [0, 2, 4].forEach(function (idx, k) {
        this._pluckAt(s.scale[Math.min(s.scale.length - 1, idx)] + 12, now + k * 0.13, 0.07, 4.4);
      }, this);
      this._bellAt(s.scale[0], now + 0.3, 0.05);
      this.sparkle();
    }

    whoosh() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 0.9;
      const g = ctx.createGain();
      const t = ctx.currentTime;
      filt.frequency.setValueAtTime(260, t);
      filt.frequency.exponentialRampToValueAtTime(2200, t + 0.55);
      filt.frequency.exponentialRampToValueAtTime(380, t + 1.25);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      src.connect(filt); filt.connect(g); g.connect(this.dryBus);
      src.start(t); src.stop(t + 1.8);
    }

    tick() {
      if (!this.ctx) return;
      this._pluckAt(86, this.ctx.currentTime + 0.005, 0.025, 0.5);
    }

    /* 入城、翻页与落印的轻提示：让跨页面的动作也有可以听见的“工笔” */
    bell() {
      if (!this.ctx) return;
      const s = MOODS[this.pendingMode] || MOODS.home;
      const t = this.ctx.currentTime + 0.02;
      this._bellAt(s.scale[2], t, 0.03);
      this._pluckAt(s.scale[4], t + 0.18, 0.016, 2.9);
    }

    stamp() {
      if (!this.ctx) return;
      const s = MOODS[this.pendingMode] || MOODS.home;
      const t = this.ctx.currentTime + 0.015;
      this._pluckAt(s.scale[0] - 12, t, 0.055, 1.25);
      this._bellAt(s.scale[0] + 7, t + 0.055, 0.028);
    }

    pageTurn() {
      if (!this.ctx || !this.noiseBuffer) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 1350; filt.Q.value = 0.62;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.017, t + 0.028);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      src.connect(filt); filt.connect(g); g.connect(this.dryBus);
      src.start(t); src.stop(t + 0.32);
    }

    /* ---------- 自由声景：潮汐 / 夜雨 / 松风 ---------- */
    startSoundscape(kind) {
      this.stopSoundscape();
      if (!this.ctx) return Promise.resolve(null);
      const ctx = this.ctx;
      const type = kind === 'rain' || kind === 'wind' ? kind : 'sea';
      const now = ctx.currentTime;
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.exponentialRampToValueAtTime(type === 'sea' ? 0.48 : 0.34, now + 2.5);
      bus.connect(this.dryBus);
      const send = ctx.createGain(); send.gain.value = 0.2;
      bus.connect(send); send.connect(this.wetIn);

      const nodes = [];
      function noiseLayer(gainVal, filterType, freq, q, lfoRate, lfoDepth, freqLfo) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = filterType;
        f.frequency.value = freq;
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = lfoRate;
        const lg = ctx.createGain();
        lg.gain.value = lfoDepth;
        lfo.connect(lg); lg.connect(g.gain);
        src.connect(f); f.connect(g); g.connect(bus);
        src.start(now); lfo.start(now);
        nodes.push(src, lfo);
        if (freqLfo) {
          const fl = ctx.createOscillator();
          fl.frequency.value = freqLfo.rate;
          const fg = ctx.createGain();
          fg.gain.value = freqLfo.depth;
          fl.connect(fg); fg.connect(f.frequency);
          fl.start(now);
          nodes.push(fl);
        }
      }
      if (type === 'sea') {
        noiseLayer.call(this, 0.55, 'lowpass', 480, 0.6, 0.085, 0.30, { rate: 0.045, depth: 180 });
        noiseLayer.call(this, 0.11, 'highpass', 1700, 0.3, 0.115, 0.06, null);
      } else if (type === 'rain') {
        noiseLayer.call(this, 0.36, 'highpass', 900, 0.35, 0.13, 0.09, { rate: 0.07, depth: 500 });
        noiseLayer.call(this, 0.18, 'bandpass', 2800, 0.5, 0.2, 0.06, null);
      } else {
        noiseLayer.call(this, 0.46, 'bandpass', 520, 1.2, 0.07, 0.18, { rate: 0.055, depth: 260 });
        noiseLayer.call(this, 0.18, 'bandpass', 1250, 0.8, 0.11, 0.12, { rate: 0.04, depth: 420 });
      }
      const handle = { type: type, bus: bus, nodes: nodes, stopped: false };
      this.scapes.push(handle);
      return Promise.resolve(handle);
    }

    stopSoundscape(handle) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const list = handle ? [handle] : this.scapes.slice();
      if (handle) this.scapes = this.scapes.filter(function (h) { return h !== handle; });
      else this.scapes = [];
      list.forEach(function (h) {
        if (!h || h.stopped) return;
        h.stopped = true;
        try {
          h.bus.gain.cancelScheduledValues(now);
          h.bus.gain.setTargetAtTime(0.0001, now, 0.3);
        } catch (e) {}
        setTimeout(function () {
          h.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
          try { h.bus.disconnect(); } catch (e) {}
        }, 1600);
      });
    }

    /* ---------- 《星夜加冕曲》 ---------- */
    playBirthdaySong(onTick, onEnd) {
      if (!this.ctx) return null;
      this.stopBirthdaySong(true);
      const ctx = this.ctx;
      const bpm = 80;
      const beat = 60 / bpm;
      const start = ctx.currentTime + 0.28;
      const totalBeats = 32 * 4;
      const duration = totalBeats * beat;
      const bus = ctx.createGain();
      bus.gain.value = 0.92;
      bus.connect(this.dryBus);
      const send = ctx.createGain(); send.gain.value = 0.3;
      bus.connect(send); send.connect(this.wetIn);

      const oldDry = this._voiceDry;
      // 临时将 _voice 的输出改到歌曲总线：用单独的迷你实现避免影响环境音
      const voiceTo = (target, midi, when, gain, dur, type) => {
        const t = Math.max(when, ctx.currentTime + 0.005);
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.022);
        out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, dur));
        out.connect(target);
        const o1 = ctx.createOscillator();
        o1.type = type || 'sine'; o1.frequency.value = NOTE(midi);
        const o2 = ctx.createOscillator();
        o2.type = 'triangle'; o2.frequency.value = NOTE(midi) * 2.001;
        const g2 = ctx.createGain(); g2.gain.value = 0.12;
        o1.connect(out); o2.connect(g2); g2.connect(out);
        o1.start(t); o2.start(t);
        o1.stop(t + dur + 0.08); o2.stop(t + dur + 0.08);
      };

      // 旋律
      SONG_MELODY.forEach(function (bar, bi) {
        let b = 0;
        bar.forEach(function (note) {
          const begin = start + (bi * 4 + b) * beat;
          voiceTo(bus, note[0], begin, 0.105, Math.max(beat * 1.1, note[1] * beat * 1.45), 'sine');
          if (note[1] >= 2) voiceTo(bus, note[0] - 12, begin, 0.032, note[1] * beat * 1.4, 'sine');
          b += note[1];
        });
      });

      // 和弦、低音与分解和弦
      SONG_CHORDS.forEach(function (name, bi) {
        const ch = CHORD_TYPES[name] || CHORD_TYPES.D;
        const barStart = start + bi * 4 * beat;
        voiceTo(bus, ch.root, barStart, 0.055, 4 * beat * 0.95, 'sine');
        [0, 2, 3, 4].forEach(function (toneIndex, k) {
          const at = barStart + k * beat;
          voiceTo(bus, ch.root + 12 + ch.tones[toneIndex], at, 0.027, beat * 2.6, 'sine');
        });
        voiceTo(bus, ch.root + 12 + ch.tones[5], barStart + 3.5 * beat, 0.018, beat * 2.2, 'sine');
      });

      // 钟琴式星点
      [4, 8, 16, 24, 28, 31].forEach(function (bi) {
        const ch = CHORD_TYPES[SONG_CHORDS[bi]] || CHORD_TYPES.D;
        voiceTo(bus, ch.root + 36, start + (bi * 4 + 3.25) * beat, 0.026, 2.4, 'sine');
      });

      if (this.pad) {
        try { this.pad.bus.gain.setTargetAtTime(0.10, ctx.currentTime, 0.7); } catch (e) {}
      }

      const state = {
        start: start, duration: duration, bus: bus, timer: null, onTick: onTick || null, onEnd: onEnd || null, ended: false, stopAt: null
      };
      this.song = state;
      const update = () => {
        if (!this.song || this.song !== state || state.ended) return;
        const elapsed = Math.max(0, ctx.currentTime - state.start);
        if (state.onTick) {
          try { state.onTick(Math.min(elapsed, duration), duration); } catch (e) {}
        }
        if (elapsed >= duration + 1.0) {
          state.ended = true;
          clearInterval(state.timer);
          if (this.pad) {
            try { this.pad.bus.gain.setTargetAtTime(0.38, ctx.currentTime, 1.2); } catch (e) {}
          }
          if (state.onEnd) { try { state.onEnd(); } catch (e) {} }
        }
      };
      state.timer = setInterval(update, 120);
      update();
      return { duration: duration, state: state };
    }

    stopBirthdaySong(silent) {
      const s = this.song;
      if (!s) return;
      this.song = null;
      clearInterval(s.timer);
      s.ended = true;
      if (this.ctx) {
        try {
          s.bus.gain.cancelScheduledValues(this.ctx.currentTime);
          s.bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
        } catch (e) {}
        if (this.pad) {
          try { this.pad.bus.gain.setTargetAtTime(0.38, this.ctx.currentTime, 1.0); } catch (e) {}
        }
      }
      setTimeout(function () { try { s.bus.disconnect(); } catch (e) {} }, 1100);
      if (!silent && s.onEnd) { /* 用户主动停止时不触发完成回调 */ }
    }

    songElapsed() {
      if (!this.ctx || !this.song) return 0;
      return Math.max(0, this.ctx.currentTime - this.song.start);
    }
  }

  window.NocturneAudio = new NocturneAudio();
})();
