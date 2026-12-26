/**
 * Procedural Web Audio API Sound & Dynamic Music Synthesizer — Director's Cut
 * Zero external audio assets:
 * - Dynamic Stealth Jazz BGM (pizzicato upright bass + Rhodes stabs + brushed hi-hat)
 *   that seamlessly shifts into frantic slapstick chase music when alerted!
 * - Comedic Animal-Crossing-style voice chirps ("惊叫", "疑惑", "客房保洁", "嚎哭", "偷笑")
 * - Full SFX suite (footsteps, waxed floor squeaks, rubber duck, porcelain shatter,
 *   camera shutter + flash charge, banana slip slide-whistle, thunder, drone buzz, etc.)
 */
export type VoiceChirpKind = 'gasp' | 'huh' | 'housekeeping' | 'angry' | 'delivery' | 'giggle';

class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private bgmTimer = 0;
  private bgmStep = 0;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = this.ctx.sampleRate * 1.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (m) this.stopDroneLoop();
  }

  isMuted(): boolean {
    return this.muted;
  }

  /**
   * Comedic formant-modulated cartoon voice chirps!
   */
  playVoiceChirp(kind: VoiceChirpKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const patterns: Record<VoiceChirpKind, number[][]> = {
      gasp: [
        [440, 790, 0.11],
        [680, 960, 0.14],
      ],
      huh: [[310, 520, 0.16]],
      housekeeping: [
        [420, 480, 0.09],
        [460, 540, 0.09],
        [520, 620, 0.11],
        [490, 440, 0.12],
      ],
      angry: [
        [360, 260, 0.09],
        [320, 210, 0.1],
        [390, 240, 0.13],
      ],
      delivery: [
        [480, 580, 0.09],
        [560, 660, 0.1],
        [640, 740, 0.13],
      ],
      giggle: [
        [620, 720, 0.07],
        [680, 780, 0.07],
        [640, 740, 0.09],
      ],
    };

    let offset = 0;
    for (const [f0, f1, dur] of patterns[kind]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = kind === 'angry' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f0, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f1, now + offset + dur);

      filter.type = 'bandpass';
      filter.frequency.value = kind === 'angry' ? 900 : 1450;
      filter.Q.value = 2.6;

      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.12, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
      offset += dur * 0.92;
    }
  }

  playFootstep(crouching: boolean, waxed: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = crouching ? 320 : 540 + Math.random() * 140;
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    const vol = crouching ? 0.032 : 0.088;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.085);

    if (waxed && !crouching && Math.random() < 0.45) {
      const osc = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1450 + Math.random() * 420, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.07);
      g2.gain.setValueAtTime(0.03, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g2);
      g2.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  playDuckSqueak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.2);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playPropCrash(fragile = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(155, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    thudGain.gain.setValueAtTime(0.22, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.16);

    if (fragile) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2100;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.36);

      const clinkFreqs = [2600, 3450, 4120, 2980, 3850];
      clinkFreqs.forEach((f, i) => {
        const t = now + i * 0.03 + Math.random() * 0.015;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + Math.random() * 200, t);
        g.gain.setValueAtTime(0.075, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }
  }

  playShutter(silent: boolean, strongFlash: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    if (silent) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1850, now);
      osc.frequency.exponentialRampToValueAtTime(1100, now + 0.035);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
      return;
    }

    [0, 0.048].forEach((offset, idx) => {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 3200 : 2100;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(strongFlash ? 0.3 : 0.2, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      n.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      n.start(now + offset);
      n.stop(now + offset + 0.05);
    });

    const whine = ctx.createOscillator();
    const wGain = ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(strongFlash ? 1600 : 2400, now + 0.06);
    whine.frequency.exponentialRampToValueAtTime(strongFlash ? 6200 : 5400, now + (strongFlash ? 0.75 : 0.4));
    wGain.gain.setValueAtTime(0.001, now + 0.06);
    wGain.gain.linearRampToValueAtTime(strongFlash ? 0.07 : 0.03, now + 0.14);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + (strongFlash ? 0.8 : 0.45));
    whine.connect(wGain);
    wGain.connect(ctx.destination);
    whine.start(now + 0.06);
    whine.stop(now + (strongFlash ? 0.85 : 0.48));

    if (strongFlash) {
      const pop = ctx.createOscillator();
      const pGain = ctx.createGain();
      pop.type = 'square';
      pop.frequency.setValueAtTime(220, now);
      pop.frequency.exponentialRampToValueAtTime(55, now + 0.18);
      pGain.gain.setValueAtTime(0.24, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      pop.connect(pGain);
      pGain.connect(ctx.destination);
      pop.start(now);
      pop.stop(now + 0.22);
    }
  }

  playAlert(level: 'suspicious' | 'chase'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (level === 'suspicious') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
      this.playVoiceChirp('huh');
      return;
    }

    const notes = [523.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
    this.playVoiceChirp('angry');
  }

  playBananaSlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const slide = ctx.createOscillator();
    const sGain = ctx.createGain();
    slide.type = 'sine';
    slide.frequency.setValueAtTime(340, now);
    slide.frequency.exponentialRampToValueAtTime(2050, now + 0.22);
    slide.frequency.exponentialRampToValueAtTime(260, now + 0.44);
    sGain.gain.setValueAtTime(0.22, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    slide.connect(sGain);
    sGain.connect(ctx.destination);
    slide.start(now);
    slide.stop(now + 0.5);

    const boing = ctx.createOscillator();
    const bGain = ctx.createGain();
    boing.type = 'triangle';
    boing.frequency.setValueAtTime(160, now + 0.34);
    boing.frequency.exponentialRampToValueAtTime(440, now + 0.44);
    boing.frequency.exponentialRampToValueAtTime(140, now + 0.62);
    bGain.gain.setValueAtTime(0.16, now + 0.34);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.66);
    boing.connect(bGain);
    bGain.connect(ctx.destination);
    boing.start(now + 0.34);
    boing.stop(now + 0.68);
  }

  playBonk(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.16);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playDoorbell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.22;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  playKnock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14, 0.28].forEach((offset) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now + offset);
      osc.frequency.exponentialRampToValueAtTime(75, now + offset + 0.06);
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  }

  playThunder(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 1.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.5);
  }

  playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playEscapeSuccess(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  playCaughtFail(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 369.99, 349.23, 329.63];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 950;
      const t = now + i * 0.24;
      const dur = i === 3 ? 0.55 : 0.2;
      osc.frequency.setValueAtTime(f, t);
      if (i === 3) osc.frequency.linearRampToValueAtTime(f - 28, t + dur);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  playCrySob(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.22].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, now + off);
      osc.frequency.exponentialRampToValueAtTime(420, now + off + 0.18);
      g.gain.setValueAtTime(0.11, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.21);
    });
  }

  /**
   * High-voltage cartoon electrocution BZZZT-ZAP!
   */
  playElectricZap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110 + (i % 2) * 170 + Math.random() * 80, t);
      osc.frequency.linearRampToValueAtTime(920, t + 0.045);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    }
    this.playVoiceChirp('gasp');
  }

  /**
   * Giant booming KER-SPLASH into the swimming pool + bubbly droplets!
   */
  playPoolSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(180, now);
    boom.frequency.exponentialRampToValueAtTime(48, now + 0.28);
    bg.gain.setValueAtTime(0.26, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.32);

    const spray = ctx.createBufferSource();
    spray.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.55);
    bp.Q.value = 1.1;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    spray.connect(bp);
    bp.connect(sg);
    sg.connect(ctx.destination);
    spray.start(now);
    spray.stop(now + 0.65);

    [420, 620, 880, 1140].forEach((f, idx) => {
      const t = now + 0.08 + idx * 0.055;
      const b = ctx.createOscillator();
      const g = ctx.createGain();
      b.type = 'sine';
      b.frequency.setValueAtTime(f, t);
      b.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      b.connect(g);
      g.connect(ctx.destination);
      b.start(t);
      b.stop(t + 0.085);
    });
  }

  /**
   * Wet squishy cartoon cream-pie SPLAT!
   */
  playPieSplat(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    n.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    n.start(now);
    n.stop(now + 0.26);

    const squish = ctx.createOscillator();
    const sg = ctx.createGain();
    squish.type = 'triangle';
    squish.frequency.setValueAtTime(260, now);
    squish.frequency.exponentialRampToValueAtTime(85, now + 0.16);
    sg.gain.setValueAtTime(0.22, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    squish.connect(sg);
    sg.connect(ctx.destination);
    squish.start(now);
    squish.stop(now + 0.19);
  }

  /**
   * Bouncy cartoon spring coil BOIOIOING!
   */
  playSpringBoing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.42);
    lfo.frequency.value = 26;
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.5);
    lfo.stop(now + 0.5);
  }

  /**
   * Cinematic Bullet-Time Focus bass drop whoosh!
   */
  playBulletTimeEnter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.26);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /**
   * Sitcom hype chime + sparkling crowd burst on Combo / Golden Shot!
   */
  playComboChime(comboLevel: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 440 * Math.pow(1.12, Math.min(8, comboLevel));
    [base, base * 1.25, base * 1.5].forEach((f, idx) => {
      const t = now + idx * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.24);
    });
  }

  /**
   * Dynamic Adaptive Music Engine:
   * - Stealth mode: sneaky Pink-Panther pizzicato walking bass + Rhodes jazz stabs + soft brush hats
   * - Disco mode: funky octave slap-bass + upbeat shimmering disco synth chords!
   * - Chase mode: frantic slapstick double-time detective groove + snappy rim clicks + tense leads!
   */
  tickDynamicBgm(dt: number, mode: 'stealth' | 'suspicious' | 'chase' | 'disco'): void {
    if (this.muted) return;
    this.bgmTimer -= dt;
    if (this.bgmTimer > 0) return;

    const stepDur =
      mode === 'disco' ? 0.145 : mode === 'chase' ? 0.18 : mode === 'suspicious' ? 0.27 : 0.34;
    // Slight jazz swing on odd steps in stealth mode!
    const swing = mode !== 'chase' && mode !== 'disco' && this.bgmStep % 2 === 1 ? 0.04 : 0;
    this.bgmTimer = stepDur + swing;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = this.bgmStep % 16;
    this.bgmStep++;

    if (mode === 'disco') {
      // Groovy Saturday-Night-Fever octave disco slap-bass + funky synth chords!
      const discoBass = [
        110, 220, 110, 220, 130.81, 261.63, 146.83, 293.66,
        110, 220, 164.81, 329.63, 146.83, 293.66, 130.81, 261.63,
      ];
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, now);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.11);
      bOsc.frequency.setValueAtTime(discoBass[idx], now);
      bGain.gain.setValueAtTime(0.085, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      bOsc.connect(lp);
      lp.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.13);

      // Four-on-the-floor disco kick on 0, 4, 8, 12
      if (idx % 4 === 0) {
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(145, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.1);
        kg.gain.setValueAtTime(0.14, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        kick.connect(kg);
        kg.connect(ctx.destination);
        kick.start(now);
        kick.stop(now + 0.12);
      }

      // Shimmering funky disco chord stab on offbeats 2, 6, 10, 14
      if (idx % 4 === 2) {
        [440, 523.25, 659.25, 783.99].forEach((f) => {
          const s = ctx.createOscillator();
          const sg = ctx.createGain();
          s.type = 'triangle';
          s.frequency.value = f;
          sg.gain.setValueAtTime(0.025, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          s.connect(sg);
          sg.connect(ctx.destination);
          s.start(now);
          s.stop(now + 0.13);
        });
      }
      return;
    }

    if (mode === 'chase') {
      const chaseBass = [146.83, 174.61, 164.81, 196.0, 146.83, 220.0, 196.0, 174.61];
      const freq = chaseBass[idx % chaseBass.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Quirky offbeat brass stabs
      if (idx % 4 === 2) {
        const stab = ctx.createOscillator();
        const sg = ctx.createGain();
        stab.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1200;
        stab.frequency.setValueAtTime(idx % 8 === 2 ? 440 : 466.16, now);
        sg.gain.setValueAtTime(0.042, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        stab.connect(lp);
        lp.connect(sg);
        sg.connect(ctx.destination);
        stab.start(now);
        stab.stop(now + 0.13);
      }

      // Snappy woodblock click
      if (idx % 2 === 0) {
        const click = ctx.createOscillator();
        const cg = ctx.createGain();
        click.type = 'sine';
        click.frequency.setValueAtTime(960, now);
        click.frequency.exponentialRampToValueAtTime(520, now + 0.03);
        cg.gain.setValueAtTime(0.038, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        click.connect(cg);
        cg.connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.04);
      }
      return;
    }

    // Sneaky Stealth Jazz (E minor chromatic detective walk!)
    const sneakyWalk = [
      82.41, 0, 92.5, 98.0, 0, 110.0, 116.54, 123.47,
      82.41, 0, 98.0, 110.0, 0, 98.0, 92.5, 73.42,
    ];
    const bassFreq = sneakyWalk[idx];
    if (bassFreq > 0) {
      const bass = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const bg = ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(bassFreq * 1.5, now);
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      bg.gain.setValueAtTime(0.068, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      bass.connect(lp);
      lp.connect(bg);
      bg.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.26);
    }

    // Soft smoky jazz chord stab every 8 steps
    if (idx === 0 || idx === 10) {
      const chord = idx === 0 ? [329.63, 392.0, 493.88] : [349.23, 440.0, 523.25];
      chord.forEach((f) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.015, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.44);
      });
    }

    // Soft brushed jazz ride/hi-hat tick
    if (this.noiseBuffer && idx % 2 === 0) {
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(mode === 'suspicious' ? 0.022 : 0.014, now);
      hg.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
      hat.connect(hp);
      hp.connect(hg);
      hg.connect(ctx.destination);
      hat.start(now);
      hat.stop(now + 0.05);
    }
  }

  updateDroneLoop(active: boolean): void {
    if (!active || this.muted) {
      this.stopDroneLoop();
      return;
    }
    if (this.droneOsc) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 168;
    filter.type = 'bandpass';
    filter.frequency.value = 540;
    filter.Q.value = 2.5;
    gain.gain.value = 0.024;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    this.droneOsc = osc;
    this.droneGain = gain;
  }

  stopDroneLoop(): void {
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
        this.droneOsc.disconnect();
      } catch {
        // ignore
      }
      this.droneOsc = null;
    }
    if (this.droneGain) {
      try {
        this.droneGain.disconnect();
      } catch {
        // ignore
      }
      this.droneGain = null;
    }
  }

  /**
   * Iconic nasal, cheeky Untitled-Goose-Game HONK! (Dual detuned formant oscillators)
   */
  playGooseHonk(pitchJitter = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 365 + pitchJitter * 42 + (Math.random() - 0.5) * 28;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(base * 0.94, now);
    osc1.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.045);
    osc1.frequency.exponentialRampToValueAtTime(base * 0.88, now + 0.21);

    osc2.frequency.setValueAtTime(base * 1.98, now);
    osc2.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(base * 1.72, now + 0.21);

    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(1180, now);
    formant1.frequency.exponentialRampToValueAtTime(860, now + 0.2);
    formant1.Q.value = 3.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.018);
    g.gain.setValueAtTime(0.22, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc1.connect(formant1);
    osc2.connect(formant1);
    formant1.connect(g);
    g.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  }

  playWaterTap(on: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 380 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 680 : 320, now + 0.09);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playGateClack(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.075);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBellDing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1567.98, 3135.96].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(idx === 0 ? 0.14 : 0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (idx === 0 ? 0.85 : 0.42));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  /**
   * Reactive Debussy-inspired solo piano (Untitled Goose Game signature!)
   * Plays delicate light staccato notes only during motion/mischief/chase!
   */
  private pianoCooldown = 0;
  private pianoStep = 0;
  tickGoosePiano(dt: number, mood: 'calm' | 'sneak' | 'mischief' | 'chase'): void {
    if (this.muted || mood === 'calm') return;
    this.pianoCooldown -= dt;
    if (this.pianoCooldown > 0) return;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Debussy-style playful F-major / Lydian & chromatic staccato motifs
    const notes =
      mood === 'chase'
        ? [523.25, 587.33, 659.25, 698.46, 783.99, 698.46, 659.25, 587.33, 622.25, 587.33, 523.25, 440]
        : mood === 'mischief'
          ? [440, 523.25, 587.33, 659.25, 523.25, 698.46, 659.25, 587.33]
          : [349.23, 440, 523.25, 493.88, 392, 440, 329.63, 349.23];

    const freq = notes[this.pianoStep % notes.length];
    this.pianoStep++;

    this.pianoCooldown =
      mood === 'chase'
        ? 0.145 + (this.pianoStep % 3 === 0 ? 0.04 : 0)
        : mood === 'mischief'
          ? 0.24 + Math.random() * 0.08
          : 0.42 + Math.random() * 0.22;

    // Warm hammer-piano envelope (fundamental + soft 2nd harmonic)
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 2;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(mood === 'chase' ? 2800 : 1900, now);
    lp.frequency.exponentialRampToValueAtTime(750, now + 0.24);

    const amp = mood === 'chase' ? 0.075 : mood === 'mischief' ? 0.055 : 0.04;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (mood === 'chase' ? 0.22 : 0.36));

    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.4);
    osc2.stop(now + 0.4);
  }

  /**
   * Cute storybook voice SFX for all 15 racing animals!
   */
  playAnimalVoice(species: string): void {
    if (species === 'goose') {
      this.playGooseHonk(0.15);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (species === 'corgi') {
      // Bright playful double "Arf-arf!"
      [0, 0.11].forEach((off, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 480 : 540, now + off);
        osc.frequency.exponentialRampToValueAtTime(760, now + off + 0.04);
        osc.frequency.exponentialRampToValueAtTime(360, now + off + 0.09);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(0.18, now + off + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.1);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.11);
      });
    } else if (species === 'bunny') {
      // Tiny springy squeak!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.13);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (species === 'pig') {
      // Snorty double "Oink-oink!"
      [0, 0.12].forEach((off) => {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(170, now + off);
        osc.frequency.exponentialRampToValueAtTime(260, now + off + 0.06);
        osc.frequency.exponentialRampToValueAtTime(150, now + off + 0.1);
        flt.type = 'bandpass';
        flt.frequency.value = 620;
        flt.Q.value = 3.5;
        g.gain.setValueAtTime(0.18, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.12);
      });
    } else if (species === 'sheep') {
      // Vibrato "Baaaa!"
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(295, now + 0.28);
      lfo.frequency.value = 18;
      lfoG.gain.value = 18;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      flt.type = 'bandpass';
      flt.frequency.value = 980;
      flt.Q.value = 2.4;
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.31);
      osc.stop(now + 0.31);
    } else if (species === 'cat') {
      // Sassy rising-falling "Meeeow!"
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.27);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1250, now);
      flt.frequency.linearRampToValueAtTime(1950, now + 0.12);
      flt.Q.value = 2.8;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (species === 'duck') {
      // Bright nasal double "Quack-quack!"
      [0, 0.12].forEach((off) => {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340, now + off);
        osc.frequency.exponentialRampToValueAtTime(450, now + off + 0.045);
        osc.frequency.exponentialRampToValueAtTime(290, now + off + 0.095);
        flt.type = 'bandpass';
        flt.frequency.value = 1150;
        flt.Q.value = 4.2;
        g.gain.setValueAtTime(0.17, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.12);
      });
    } else if (species === 'fox') {
      // Cheeky high fox yip-yip!
      [0, 0.095].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i === 0 ? 640 : 720, now + off);
        osc.frequency.exponentialRampToValueAtTime(1280, now + off + 0.045);
        osc.frequency.exponentialRampToValueAtTime(580, now + off + 0.085);
        g.gain.setValueAtTime(0.15, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.1);
      });
    } else if (species === 'panda') {
      // Playful martial-arts "Hwa-ha!" bear grunt!
      [0, 0.11].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i === 0 ? 150 : 210, now + off);
        osc.frequency.exponentialRampToValueAtTime(i === 0 ? 195 : 130, now + off + 0.1);
        flt.type = 'lowpass';
        flt.frequency.value = 540;
        g.gain.setValueAtTime(0.2, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.13);
      });
    } else if (species === 'penguin') {
      // Happy arctic chirp-trill!
      [0, 0.07, 0.14].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(760 + i * 160, now + off);
        osc.frequency.exponentialRampToValueAtTime(1180 + i * 140, now + off + 0.05);
        g.gain.setValueAtTime(0.14, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.065);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.07);
      });
    } else if (species === 'frog') {
      // Classic bouncy "Rib-bit!"
      [0, 0.1].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i === 0 ? 220 : 290, now + off);
        osc.frequency.exponentialRampToValueAtTime(i === 0 ? 480 : 620, now + off + 0.07);
        flt.type = 'bandpass';
        flt.frequency.value = 780;
        flt.Q.value = 3.6;
        g.gain.setValueAtTime(0.17, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.1);
      });
    } else if (species === 'hamster') {
      // Rapid tiny triple squeak-squeak-squeak!
      [0, 0.055, 0.11].forEach((off) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1320, now + off);
        osc.frequency.exponentialRampToValueAtTime(1950, now + off + 0.035);
        g.gain.setValueAtTime(0.12, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.05);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.055);
      });
    } else if (species === 'shiba') {
      // Confident sporty "Woof!"
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.13);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (species === 'owl') {
      // Wise smooth "Hoo-hooo!"
      [
        [0, 0.09, 520, 480],
        [0.12, 0.22, 460, 390],
      ].forEach(([off, dur, f0, f1]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, now + off);
        osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(0.16, now + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + dur + 0.02);
      });
    } else if (species === 'capybara') {
      // Chill warm resonant "Hummm-purr" zen hum!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(255, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.34);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (species === 'kangaroo') {
      // Punchy springy "Boing-haa!" boxing grunt!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.18);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    } else if (species === 'hedgehog') {
      // Zappy sonic double chirp-whizz!
      [0, 0.065].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980 + i * 260, now + off);
        osc.frequency.exponentialRampToValueAtTime(1880 + i * 240, now + off + 0.055);
        g.gain.setValueAtTime(0.13, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.06);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.065);
      });
    } else if (species === 'alpaca') {
      // Sassy nasal "Hmmp-Ptooey!"
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.22);
      flt.type = 'bandpass';
      flt.frequency.value = 1100;
      flt.Q.value = 3.2;
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (species === 'koala') {
      // Sleepy cozy grumble-snort!
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(112, now + 0.28);
      flt.type = 'lowpass';
      flt.frequency.value = 460;
      g.gain.setValueAtTime(0.17, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (species === 'raccoon') {
      // Mischievous chitter-chatter trill!
      [0, 0.06, 0.12].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(720 + i * 110, now + off);
        osc.frequency.exponentialRampToValueAtTime(1120 - i * 80, now + off + 0.045);
        g.gain.setValueAtTime(0.13, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.055);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.06);
      });
    } else if (species === 'flamingo') {
      // Elegant trumpet-honk!
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.24);
      flt.type = 'bandpass';
      flt.frequency.value = 1380;
      flt.Q.value = 3.0;
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (species === 'polarbear') {
      // Deep icy arctic roar!
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(168, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(84, now + 0.36);
      flt.type = 'lowpass';
      flt.frequency.value = 480;
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (species === 'squirrel') {
      // Hyperactive high-pitched "Chirp-chirp-chirp!"
      [0, 0.05, 0.1].forEach((off, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1480 + i * 140, now + off);
        osc.frequency.exponentialRampToValueAtTime(2150, now + off + 0.032);
        g.gain.setValueAtTime(0.11, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.045);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.05);
      });
    } else if (species === 'hippo') {
      // Giant booming underwater tuba-bellow!
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(124, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.4);
      flt.type = 'lowpass';
      flt.frequency.value = 340;
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    } else {
      // Bull deep brassy "MOOOO-SNORT!"
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.34);
      flt.type = 'lowpass';
      flt.frequency.value = 420;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  playCountdownTone(go: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(go ? 880 : 440, now);
    if (go) osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.38 : 0.18));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (go ? 0.4 : 0.2));
  }

  playBoostChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now + i * 0.035);
      g.gain.linearRampToValueAtTime(0.11, now + i * 0.035 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.22);
    });
  }

  /**
   * 7-Biome Signature Multi-Track Procedural Race Music!
   * Lead melody + chord arpeggio + rhythmic bass + brushed percussion,
   * shifting +18% tempo & +1 semitone key on Final Lap!
   */
  private raceBgmTimer = 0;
  private raceBgmStep = 0;
  private driftScreechTimer = 0;
  tickRaceBgm(dt: number, fast: boolean, themeId = 'village', finalLap = false): void {
    if (this.muted) return;
    this.raceBgmTimer -= dt;
    if (this.raceBgmTimer > 0) return;

    const baseTempo =
      themeId === 'akina_pass'
        ? 0.132
        : themeId === 'desert_canyon'
          ? 0.158
          : themeId === 'seaside_harbor'
            ? 0.168
            : themeId === 'snow_onsen'
              ? 0.188
              : 0.172;
    this.raceBgmTimer = baseTempo * (finalLap ? 0.84 : fast ? 0.91 : 1.0);

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = this.raceBgmStep % 32;
    this.raceBgmStep++;
    const pitchShift = finalLap ? 1.05946 : 1.0; // Mario Kart +1 semitone Final Lap key raise!

    type TrackScore = {
      leadType: OscillatorType;
      bassType: OscillatorType;
      melody: number[];
      harmony: number[];
      bass: number[];
      hatEvery: number;
    };

    const SCORES: Record<string, TrackScore> = {
      // Sunlit G-major Ghibli countryside ragtime
      village: {
        leadType: 'triangle',
        bassType: 'sine',
        melody: [
          392, 493.88, 587.33, 659.25, 587.33, 493.88, 440, 493.88,
          523.25, 659.25, 783.99, 659.25, 587.33, 493.88, 440, 392,
          392, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33,
          523.25, 587.33, 659.25, 587.33, 493.88, 440, 392, 0,
        ],
        harmony: [293.66, 0, 392, 0, 293.66, 0, 329.63, 0, 329.63, 0, 392, 0, 293.66, 0, 246.94, 0],
        bass: [196, 0, 293.66, 0, 196, 0, 293.66, 0, 261.63, 0, 196, 0, 293.66, 0, 220, 0],
        hatEvery: 2,
      },
      // Bright C-major Caribbean steel-drum harbor calypso
      seaside_harbor: {
        leadType: 'sine',
        bassType: 'triangle',
        melody: [
          523.25, 0, 659.25, 783.99, 0, 659.25, 880, 783.99,
          698.46, 0, 880, 783.99, 659.25, 0, 587.33, 523.25,
          523.25, 659.25, 783.99, 1046.5, 0, 880, 783.99, 659.25,
          587.33, 698.46, 783.99, 659.25, 523.25, 0, 392, 0,
        ],
        harmony: [392, 0, 0, 523.25, 0, 440, 0, 392, 349.23, 0, 0, 440, 392, 0, 329.63, 0],
        bass: [130.81, 0, 0, 196, 0, 164.81, 196, 0, 174.61, 0, 0, 220, 196, 0, 146.83, 0],
        hatEvery: 2,
      },
      // Lively D-major harvest banjo hoedown
      autumn_farm: {
        leadType: 'triangle',
        bassType: 'triangle',
        melody: [
          587.33, 659.25, 739.99, 880, 739.99, 659.25, 587.33, 440,
          493.88, 587.33, 659.25, 739.99, 659.25, 587.33, 493.88, 440,
          587.33, 739.99, 880, 987.77, 880, 739.99, 659.25, 587.33,
          659.25, 739.99, 880, 739.99, 587.33, 493.88, 587.33, 0,
        ],
        harmony: [369.99, 0, 440, 0, 369.99, 0, 293.66, 0, 329.63, 0, 440, 0, 369.99, 0, 293.66, 0],
        bass: [146.83, 0, 220, 0, 146.83, 0, 220, 0, 196, 0, 220, 0, 146.83, 0, 220, 0],
        hatEvery: 2,
      },
      // Sparkling F-major winter glockenspiel & cozy onsen bells
      snow_onsen: {
        leadType: 'sine',
        bassType: 'sine',
        melody: [
          698.46, 0, 880, 1046.5, 932.33, 880, 783.99, 0,
          698.46, 783.99, 880, 1046.5, 1174.66, 1046.5, 880, 0,
          1046.5, 0, 932.33, 880, 783.99, 698.46, 587.33, 698.46,
          783.99, 880, 783.99, 698.46, 587.33, 0, 523.25, 0,
        ],
        harmony: [349.23, 440, 523.25, 0, 466.16, 440, 392, 0, 349.23, 440, 523.25, 0, 587.33, 523.25, 440, 0],
        bass: [174.61, 0, 261.63, 0, 233.08, 0, 196, 0, 174.61, 0, 261.63, 0, 196, 0, 261.63, 0],
        hatEvery: 4,
      },
      // Energetic E-Phrygian canyon western gallop
      desert_canyon: {
        leadType: 'sawtooth',
        bassType: 'triangle',
        melody: [
          329.63, 349.23, 415.3, 493.88, 0, 493.88, 415.3, 349.23,
          329.63, 0, 415.3, 493.88, 523.25, 493.88, 415.3, 329.63,
          493.88, 523.25, 659.25, 523.25, 493.88, 415.3, 349.23, 329.63,
          349.23, 415.3, 493.88, 415.3, 349.23, 329.63, 246.94, 0,
        ],
        harmony: [246.94, 0, 261.63, 0, 246.94, 0, 207.65, 0, 246.94, 0, 329.63, 0, 261.63, 0, 246.94, 0],
        bass: [164.81, 164.81, 0, 174.61, 164.81, 0, 123.47, 164.81, 164.81, 164.81, 0, 196, 174.61, 0, 164.81, 0],
        hatEvery: 2,
      },
      // Airy D-pentatonic Japanese koto & sky wind-chimes
      sakura_sky: {
        leadType: 'sine',
        bassType: 'sine',
        melody: [
          587.33, 659.25, 880, 987.77, 1174.66, 0, 987.77, 880,
          739.99, 659.25, 587.33, 0, 659.25, 739.99, 880, 0,
          1174.66, 987.77, 880, 739.99, 880, 987.77, 1174.66, 1318.5,
          1174.66, 987.77, 880, 739.99, 659.25, 587.33, 0, 0,
        ],
        harmony: [440, 0, 587.33, 0, 493.88, 0, 440, 0, 369.99, 0, 440, 0, 493.88, 0, 587.33, 0],
        bass: [146.83, 0, 220, 0, 196, 0, 220, 0, 146.83, 0, 220, 0, 164.81, 0, 220, 0],
        hatEvery: 4,
      },
      // High-octane Akina Pass Eurobeat Synth Touge!
      akina_pass: {
        leadType: 'sawtooth',
        bassType: 'sawtooth',
        melody: [
          440, 523.25, 659.25, 523.25, 440, 659.25, 783.99, 659.25,
          698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 0,
          880, 783.99, 659.25, 783.99, 880, 1046.5, 987.77, 783.99,
          698.46, 783.99, 880, 783.99, 659.25, 587.33, 659.25, 440,
        ],
        harmony: [329.63, 0, 440, 0, 349.23, 0, 440, 0, 392, 0, 493.88, 0, 329.63, 0, 392, 0],
        bass: [110, 220, 110, 220, 87.31, 174.61, 87.31, 174.61, 98, 196, 98, 196, 110, 220, 130.81, 196],
        hatEvery: 1,
      },
    };

    const sc = SCORES[themeId] ?? SCORES.village;
    const m = sc.melody[idx] * pitchShift;
    if (m > 0) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = sc.leadType;
      osc.frequency.value = m;
      flt.type = 'lowpass';
      flt.frequency.value = sc.leadType === 'sawtooth' ? (finalLap ? 2400 : 1750) : 3400;
      const peak = sc.leadType === 'sawtooth' ? 0.032 : 0.044;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (themeId === 'snow_onsen' || themeId === 'sakura_sky' ? 0.24 : 0.15));
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    // Soft harmony shimmer layer
    const h = sc.harmony[idx % sc.harmony.length] * pitchShift;
    if (h > 0) {
      const hOsc = ctx.createOscillator();
      const hG = ctx.createGain();
      hOsc.type = 'sine';
      hOsc.frequency.value = h;
      hG.gain.setValueAtTime(0.001, now);
      hG.gain.linearRampToValueAtTime(0.02, now + 0.012);
      hG.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      hOsc.connect(hG);
      hG.connect(ctx.destination);
      hOsc.start(now);
      hOsc.stop(now + 0.2);
    }

    // Rhythmic driving bass
    const b = sc.bass[idx % sc.bass.length] * pitchShift;
    if (b > 0) {
      const bOsc = ctx.createOscillator();
      const bFlt = ctx.createBiquadFilter();
      const bG = ctx.createGain();
      bOsc.type = sc.bassType;
      bOsc.frequency.value = b;
      bFlt.type = 'lowpass';
      bFlt.frequency.value = sc.bassType === 'sawtooth' ? 520 : 420;
      bG.gain.setValueAtTime(sc.bassType === 'sawtooth' ? 0.045 : 0.056, now);
      bG.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      bOsc.connect(bFlt);
      bFlt.connect(bG);
      bG.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.14);
    }

    // Punchy Kick on beats 0, 4, 8, 12 (stronger on Akina / Final Lap)
    if (idx % 4 === 0) {
      const kick = ctx.createOscillator();
      const kG = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(themeId === 'akina_pass' ? 140 : 112, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      kG.gain.setValueAtTime(themeId === 'akina_pass' || finalLap ? 0.068 : 0.042, now);
      kG.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      kick.connect(kG);
      kG.connect(ctx.destination);
      kick.start(now);
      kick.stop(now + 0.1);
    }

    // Crisp hi-hat tick for forward racing groove
    if (this.noiseBuffer && idx % sc.hatEvery === 1) {
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const hG = ctx.createGain();
      hG.gain.setValueAtTime(finalLap || themeId === 'akina_pass' ? 0.024 : 0.015, now);
      hG.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      hat.connect(hp);
      hp.connect(hG);
      hG.connect(ctx.destination);
      hat.start(now);
      hat.stop(now + 0.04);
    }
  }

  /** Dramatic Mario-Kart Final Lap Brass Fanfare + Cymbal Wash! */
  playFinalLapFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      [523.25, 0.0, 0.11],
      [659.25, 0.09, 0.11],
      [783.99, 0.18, 0.11],
      [1046.5, 0.28, 0.36],
      [1318.5, 0.36, 0.42],
    ];
    for (const [f, off, dur] of notes) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + off);
      flt.type = 'lowpass';
      flt.frequency.value = 2600;
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.11, now + off + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.02);
    }
    if (this.noiseBuffer) {
      const cym = ctx.createBufferSource();
      cym.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, now + 0.28);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      cym.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      cym.start(now + 0.28);
      cym.stop(now + 0.75);
    }
  }

  /** Celebratory Podium Finish Fanfare + Cheering Crowd Wash! */
  playFinishFanfare(rank: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isPodium = rank <= 3;
    const notes = isPodium
      ? [
          [523.25, 0.0, 0.12],
          [659.25, 0.1, 0.12],
          [783.99, 0.2, 0.14],
          [1046.5, 0.34, 0.24],
          [987.77, 0.56, 0.12],
          [1046.5, 0.68, 0.48],
        ]
      : [
          [440, 0.0, 0.14],
          [392, 0.14, 0.14],
          [349.23, 0.28, 0.16],
          [329.63, 0.44, 0.32],
        ];
    for (const [f, off, dur] of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isPodium ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + off);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.14, now + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.03);
    }
    if (isPodium && this.noiseBuffer) {
      const cheer = ctx.createBufferSource();
      cheer.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now + 0.2);
      bp.frequency.linearRampToValueAtTime(2100, now + 0.85);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.18);
      g.gain.linearRampToValueAtTime(0.095, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      cheer.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      cheer.start(now + 0.18);
      cheer.stop(now + 1.35);
    }
  }

  /** Soft rubbery Party-Animals style elastic splat-boing on knock-up impacts! */
  playSoftImpact(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135 + intensity * 35, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.22);
    g.gain.setValueAtTime(Math.min(0.24, 0.14 + intensity * 0.08), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** Subtle tactile drift friction scrub while carving hard around corners! */
  tickDriftScreech(dt: number, tier: number, surface: 'asphalt' | 'dirt' | 'snow'): void {
    if (this.muted) return;
    this.driftScreechTimer -= dt;
    if (this.driftScreechTimer > 0) return;
    this.driftScreechTimer = 0.095;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value =
      (surface === 'asphalt' ? 1900 : surface === 'snow' ? 2400 : 880) + tier * 240;
    bp.Q.value = surface === 'asphalt' ? 4.2 : 1.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.022 + tier * 0.008, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.09);
  }

  /** Playful comedy emote chirp tailored to each quick-chat sticker! */
  playEmoteChirp(emoteId: string): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const map: Record<string, number[][]> = {
      laugh: [[620, 780, 0.06], [700, 880, 0.06], [640, 820, 0.08]],
      taunt: [[340, 260, 0.09], [390, 290, 0.11]],
      crown: [[784, 1046.5, 0.08], [1046.5, 1318.5, 0.14]],
      panic: [[480, 940, 0.12], [720, 1120, 0.12]],
      fire: [[440, 660, 0.07], [660, 990, 0.12]],
      clap: [[587, 740, 0.06], [740, 880, 0.09]],
    };
    const seq = map[emoteId] ?? map.laugh;
    let off = 0;
    for (const [f0, f1, dur] of seq) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = emoteId === 'taunt' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f0, now + off);
      osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.11, now + off + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.015);
      off += dur * 0.88;
    }
  }

  playApplePickup(combo = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playBubblePop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.075);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBeeBuzz(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(245, now + 0.22);
    osc.frequency.linearRampToValueAtTime(185, now + 0.44);
    flt.type = 'bandpass';
    flt.frequency.value = 680;
    flt.Q.value = 3;
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  playFeverFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, now + i * 0.055);
      g.gain.linearRampToValueAtTime(0.15, now + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.3);
    });
  }

  playWingFlap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(520, now);
    flt.frequency.exponentialRampToValueAtTime(260, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.13);
  }

  playPantBreath(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    [0, 0.18].forEach((off) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1100;
      flt.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.075, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.13);
      src.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      src.start(now + off);
      src.stop(now + off + 0.14);
    });
  }

  playSkillWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(940, now + 0.16);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playBellyDive(slippery = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Playful forward lunge pitch pop
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.24);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);

    // Slick belly-slide whoosh noise!
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(slippery ? 1650 : 980, now + 0.05);
      flt.frequency.exponentialRampToValueAtTime(slippery ? 680 : 380, now + (slippery ? 0.52 : 0.36));
      flt.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.11, now + 0.05);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (slippery ? 0.54 : 0.38));
      src.connect(flt);
      flt.connect(ng);
      ng.connect(ctx.destination);
      src.start(now + 0.05);
      src.stop(now + (slippery ? 0.56 : 0.4));
    }
  }

  /** Crunchy wooden crate smash explosion for Heavyweight Shortcuts! */
  playCrateSmash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    // Heavy woody bass punch
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    // 3 staggered wood-plank cracking noises
    [0, 0.035, 0.075].forEach((off, i) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900 + i * 480;
      bp.Q.value = 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.22 - i * 0.04, now + off);
      ng.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now + off);
      src.stop(now + off + 0.15);
    });
  }

  /** Sparkling airborne chime when flying through a golden Sky Boost Ring! */
  playSkyRingChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66, 1567.98].forEach((f, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Solid tactile rubber-bonk / wood-thud when bumping a solid wall, building, or racer! */
  playWallThud(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.26, 0.11 + intensity * 0.1);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + intensity * 40, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Hilarious cartoonish Whoopee-Cushion BRRRAP-BOING sound! */
  playWhoopeeFart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.34);
    lfo.frequency.value = 34;
    lfoG.gain.value = 38;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(680, now);
    flt.frequency.exponentialRampToValueAtTime(240, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.4);
    osc.stop(now + 0.4);
  }

  /** Bright arcade Mystery Roulette ding-ding-DING! */
  playRouletteDing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  /** Playful cartoon hand-pat / butt-slap "SLAP-WHOOSH!" escalating in pitch with combo tier (1..6)! */
  playAnimalSlap(combo = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tier = Math.max(1, Math.min(6, combo));
    const pitchMult = 1 + (tier - 1) * 0.14;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1500 * pitchMult, now);
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.22 + tier * 0.015, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.075);
    }
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = tier >= 5 ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(270 * pitchMult, now + 0.015);
    osc.frequency.exponentialRampToValueAtTime(680 * pitchMult, now + 0.14);
    g.gain.setValueAtTime(0.15 + tier * 0.012, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 0.015);
    osc.stop(now + 0.18);
  }

  /** Crisp 3-Tier Mario Kart Drift-Spark Tier Lock Chime (Blue -> Orange -> Ultra Purple!) */
  playDriftTierChime(tier: 1 | 2 | 3): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      tier === 3 ? [783.99, 1046.5, 1318.5, 1567.98] : tier === 2 ? [659.25, 880, 1174.66] : [523.25, 659.25];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.036;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tier === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11 + tier * 0.02, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  /** Punchy celebratory Perfect-Start Rocket Launch chord! */
  playPerfectStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t = now + idx * 0.03;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.26);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Comedic over-rev engine sputter-cough when holding gas too early on 3-2-1! */
  playOverRevStall(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14, 0.28].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140 - i * 24, now + off);
      osc.frequency.exponentialRampToValueAtTime(64, now + off + 0.11);
      g.gain.setValueAtTime(0.12, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.13);
    });
  }

  /** Tactile jump-landing soft thump + terrain-distinct acoustic footstep! */
  playTerrainStep(surface: 'stone' | 'dirt' | 'water' | 'snow' | 'wood' | 'mud', volume = 0.065): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = surface === 'water' || surface === 'snow' ? 'bandpass' : 'lowpass';
    const freqMap: Record<typeof surface, number> = {
      stone: 820,
      wood: 620,
      dirt: 440,
      mud: 300,
      snow: 1850,
      water: 1350,
    };
    flt.frequency.value = freqMap[surface] * (0.9 + Math.random() * 0.2);
    flt.Q.value = surface === 'water' ? 2.4 : surface === 'snow' ? 1.8 : 1.1;
    const g = ctx.createGain();
    const dur = surface === 'water' ? 0.11 : surface === 'mud' ? 0.095 : 0.06;
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }
}

export const audio = new ProceduralAudio();
