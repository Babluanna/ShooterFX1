import { WeaponId } from '../types/game';

type ImpactSurface = 'concrete' | 'metal' | 'shield' | 'flesh';

const BPM = 118;
const STEP_SEC = 60 / BPM / 4;

const PROGRESSION_ROOTS = [55.0, 43.65, 65.41, 49.0];
const PROGRESSION_CHORDS = [
  [12, 15, 19, 24],
  [12, 16, 19, 24],
  [12, 16, 19, 24],
  [12, 15, 19, 24],
];
const ARP_PATTERN = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 1, 2];

function midiRatio(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

function makeSoftClipCurve(amount = 28): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sfxPunch: WaveShaperNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private intensity = 0.2;
  private targetIntensity = 0.2;
  private musicRunning = false;
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 10;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 900;
      this.musicFilter.Q.value = 1.4;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.92;

      this.sfxPunch = this.ctx.createWaveShaper();
      this.sfxPunch.curve = makeSoftClipCurve(20);
      this.sfxPunch.oversample = '2x';

      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(compressor);
      this.sfxPunch.connect(this.sfxGain);
      this.sfxGain.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
  }

  public setCombatIntensity(level: number): void {
    this.targetIntensity = Math.max(0.12, Math.min(1, level));
  }

  public startMusic(): void {
    this.unlock();
    if (!this.ctx || this.musicRunning) return;
    this.musicRunning = true;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.currentStep = 0;

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.musicRunning) return;
      if (this.ctx.state === 'suspended') return;

      this.intensity += (this.targetIntensity - this.intensity) * 0.14;
      if (this.musicFilter) {
        const targetCutoff = 520 + this.intensity * 3400;
        this.musicFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.08);
      }

      const lookahead = this.ctx.currentTime + 0.14;
      while (this.nextStepTime < lookahead) {
        this.scheduleStep(this.currentStep, this.nextStepTime);
        this.nextStepTime += STEP_SEC;
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, 35);
  }

  public stopMusic(): void {
    this.musicRunning = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.musicFilter) return;

    const bar = Math.floor(step / 16) % 4;
    const stepInBar = step % 16;
    const rootFreq = PROGRESSION_ROOTS[bar];
    const chord = PROGRESSION_CHORDS[bar];

    if (stepInBar === 0) {
      this.triggerPadChord(rootFreq, chord, time, STEP_SEC * 15.5);
    }

    const bassAccent =
      stepInBar % 4 === 0 ? 1.0 : stepInBar % 2 === 0 ? 0.72 : 0.45 + this.intensity * 0.35;
    if (this.intensity > 0.32 || stepInBar % 4 === 0) {
      const octaveBoost = stepInBar % 4 === 2 && this.intensity > 0.5 ? 2.0 : 1.0;
      this.triggerBassNote(rootFreq * octaveBoost, time, STEP_SEC * 0.85, bassAccent);
    }

    if (this.intensity > 0.42 && stepInBar % 2 === 0) {
      const degreeIdx = ARP_PATTERN[stepInBar];
      const semi = chord[degreeIdx] + 12;
      const arpFreq = rootFreq * midiRatio(semi);
      this.triggerArpNote(arpFreq, time, STEP_SEC * 1.4, (this.intensity - 0.35) * 0.45);
    }

    if (stepInBar % 4 === 0) {
      this.triggerKick(time, 0.35 + this.intensity * 0.45);
    }
    if ((stepInBar === 4 || stepInBar === 12) && this.intensity > 0.38) {
      this.triggerSnare(time, (this.intensity - 0.25) * 0.48);
    }
    if (stepInBar % 2 === 1 && this.intensity > 0.5) {
      this.triggerHat(time, (this.intensity - 0.4) * 0.26);
    }
  }

  private triggerPadChord(root: number, chord: number[], time: number, dur: number): void {
    if (!this.ctx || !this.musicFilter) return;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(root * midiRatio(chord[i]), time);
      osc.detune.setValueAtTime(i === 1 ? -7 : i === 2 ? 7 : 0, time);

      const level = 0.065 + (1 - this.intensity) * 0.035;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(level, time + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  private triggerBassNote(freq: number, time: number, dur: number, accent: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    const peakCut = 260 + this.intensity * 1150 * accent;
    filter.frequency.setValueAtTime(peakCut, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);

    const amp = (0.14 + this.intensity * 0.14) * accent;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerArpNote(freq: number, time: number, dur: number, level: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(Math.max(0.01, level * 0.16), time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerKick(time: number, level: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);

    g.gain.setValueAtTime(level * 0.42, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  private triggerSnare(time: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, time);
    bp.Q.value = 0.9;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(level * 0.24, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.13);
  }

  private triggerHat(time: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(level * 0.14, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  // --- Weapon-specific Gunfire Signatures ---

  public playWeaponShot(weaponId: WeaponId = 'ar7x'): void {
    if (!this.ctx || !this.sfxGain || !this.sfxPunch || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    const isShotgun = weaponId === 'valkyrie';
    const isHeavy = weaponId === 'havoc';
    const isSmg = weaponId === 'viper';

    // 1. Sub-chest punch
    const punch = this.ctx.createOscillator();
    const punchGain = this.ctx.createGain();
    punch.type = isShotgun || isHeavy ? 'sawtooth' : 'triangle';
    const startFreq = isShotgun ? 190 : isHeavy ? 235 : isSmg ? 310 : 275;
    const endFreq = isShotgun ? 34 : isHeavy ? 38 : 44;
    const punchDur = isShotgun ? 0.16 : isHeavy ? 0.1 : 0.075;
    punch.frequency.setValueAtTime(startFreq * jitter, t);
    punch.frequency.exponentialRampToValueAtTime(endFreq, t + punchDur);
    punchGain.gain.setValueAtTime(isShotgun ? 0.92 : isHeavy ? 0.82 : 0.72, t);
    punchGain.gain.exponentialRampToValueAtTime(0.001, t + punchDur + 0.02);
    punch.connect(punchGain);
    punchGain.connect(this.sfxPunch);
    punch.start(t);
    punch.stop(t + punchDur + 0.03);

    // 2. Gas discharge crack
    const gas = this.ctx.createBufferSource();
    gas.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((isShotgun ? 1600 : isSmg ? 2800 : 2300) * jitter, t);
    bp.frequency.exponentialRampToValueAtTime(isShotgun ? 420 : 680, t + (isShotgun ? 0.18 : 0.07));
    bp.Q.value = isShotgun ? 0.9 : 1.35;
    const gasGain = this.ctx.createGain();
    gasGain.gain.setValueAtTime(isShotgun ? 0.95 : 0.68, t);
    gasGain.gain.exponentialRampToValueAtTime(0.001, t + (isShotgun ? 0.22 : 0.09));
    gas.connect(bp);
    bp.connect(gasGain);
    gasGain.connect(this.sfxPunch);
    gas.start(t);
    gas.stop(t + (isShotgun ? 0.23 : 0.095));

    // 3. Air tail
    const air = this.ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(isShotgun ? 2400 : 3400, t);
    const airGain = this.ctx.createGain();
    airGain.gain.setValueAtTime(isShotgun ? 0.42 : 0.24, t);
    airGain.gain.exponentialRampToValueAtTime(0.001, t + (isShotgun ? 0.24 : 0.11));
    air.connect(hp);
    hp.connect(airGain);
    airGain.connect(this.sfxGain);
    air.start(t);
    air.stop(t + (isShotgun ? 0.25 : 0.12));

    // 4. Bolt / pump mechanical snap
    const bolt = this.ctx.createOscillator();
    const boltGain = this.ctx.createGain();
    bolt.type = 'square';
    bolt.frequency.setValueAtTime((isShotgun ? 2200 : 3800) * jitter, t + 0.012);
    bolt.frequency.exponentialRampToValueAtTime(950, t + 0.04);
    boltGain.gain.setValueAtTime(0.11, t + 0.012);
    boltGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    bolt.connect(boltGain);
    boltGain.connect(this.sfxGain);
    bolt.start(t + 0.012);
    bolt.stop(t + 0.05);

    // 5. Shell casing clink
    const clinkDelay = isShotgun ? 0.25 : 0.18 + Math.random() * 0.05;
    const clink = this.ctx.createOscillator();
    const clinkGain = this.ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime((isShotgun ? 3400 : 5100) + Math.random() * 700, t + clinkDelay);
    clinkGain.gain.setValueAtTime(0.045, t + clinkDelay);
    clinkGain.gain.exponentialRampToValueAtTime(0.001, t + clinkDelay + 0.048);
    clink.connect(clinkGain);
    clinkGain.connect(this.sfxGain);
    clink.start(t + clinkDelay);
    clink.stop(t + clinkDelay + 0.055);
  }

  public playReloadSequence(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    this.playMetallicClick(t, 1550, 0.25);
    this.playSlideFriction(t + 0.06, 0.18, 950);
    this.playMetallicClick(t + 0.58, 240, 0.4);
    this.playMetallicClick(t + 0.61, 1920, 0.24);
    this.playMetallicClick(t + 1.04, 2550, 0.26);
    this.playMetallicClick(t + 1.16, 2050, 0.32);
  }

  private playMetallicClick(time: number, freq: number, vol: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, time + 0.045);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.055);
  }

  private playSlideFriction(time: number, dur: number, freq: number): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, time);
    bp.frequency.linearRampToValueAtTime(freq * 0.6, time + dur);
    bp.Q.value = 3.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.16, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  public playHitMarker(isHeadshot: boolean, isKill: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = isHeadshot ? 2650 : 1850;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, t + 0.042);

    g.gain.setValueAtTime(isHeadshot ? 0.34 : 0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.056);

    if (isKill) {
      const kOsc = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kOsc.type = 'triangle';
      kOsc.frequency.setValueAtTime(1046, t + 0.045);
      kOsc.frequency.setValueAtTime(1568, t + 0.09);
      kGain.gain.setValueAtTime(0.24, t + 0.045);
      kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      kOsc.connect(kGain);
      kGain.connect(this.sfxGain);
      kOsc.start(t + 0.045);
      kOsc.stop(t + 0.18);
    }
  }

  public playImpact(surface: ImpactSurface, distance = 8): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const atten = Math.max(0.18, Math.min(1, 15 / (distance + 4)));

    if (surface === 'metal' || surface === 'shield') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = surface === 'shield' ? 'sawtooth' : 'sine';
      const f = surface === 'shield' ? 1550 + Math.random() * 600 : 2400 + Math.random() * 900;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.085);
      g.gain.setValueAtTime(0.2 * atten, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    } else {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(surface === 'flesh' ? 680 : 1950, t);
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24 * atten, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.065);
    }
  }

  public playEnemyShot(distance: number): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const atten = Math.max(0.08, Math.min(0.68, 12 / (distance + 6)));

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.065);
    g.gain.setValueAtTime(0.26 * atten, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playPlayerHit(shieldBroken: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);

    if (shieldBroken) {
      const sh = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sh.type = 'sawtooth';
      sh.frequency.setValueAtTime(960, t);
      sh.frequency.exponentialRampToValueAtTime(180, t + 0.28);
      sg.gain.setValueAtTime(0.24, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      sh.connect(sg);
      sg.connect(this.sfxGain);
      sh.start(t);
      sh.stop(t + 0.32);
    }
  }

  public playDoorToggle(opening: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    this.playMetallicClick(t, opening ? 1200 : 880, 0.24);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 130 : 210, t + 0.03);
    osc.frequency.exponentialRampToValueAtTime(opening ? 240 : 95, t + 0.24);
    g.gain.setValueAtTime(0.18, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t + 0.03);
    osc.stop(t + 0.28);
  }

  public playMedkitHeal(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.055);
      g.gain.setValueAtTime(0.001, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.18, t + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.22);
    });
  }

  public playStorePurchase(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    this.playMetallicClick(t, 1650, 0.22);
    this.playMetallicClick(t + 0.07, 2200, 0.24);
  }

  public playWaveCue(kind: 'start' | 'clear'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = kind === 'start' ? [440, 659.25] : [523.25, 659.25, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.09);
      g.gain.setValueAtTime(0.001, t + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.16, t + idx * 0.09 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + idx * 0.09);
      osc.stop(t + idx * 0.09 + 0.26);
    });
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
