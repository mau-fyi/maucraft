import type { WipeDirection } from '../transitions/blockWipe';

export type AudioSceneMode = 'none' | 'home' | 'gaia' | 'helios';
export type SampleKey = 'chestOpen' | 'chestClose' | 'pageTurn' | 'mapOpen';

const MUTE_STORAGE_KEY = 'maucraft.audio.muted';
const MASTER_VOLUME = 0.85;
const BG_MUSIC_VOLUME = 0.24;
const BG_MUSIC_URL = '/sounds/bg.webm';

const SAMPLE_URLS: Record<SampleKey, string> = {
  chestOpen: '/sounds/chest_open.ogg',
  chestClose: '/sounds/chest_close.ogg',
  pageTurn: '/sounds/page.ogg',
  mapOpen: '/sounds/map.ogg',
};

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function readPersistedMute(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writePersistedMute(muted: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage failures in private browsing or restricted contexts
  }
}

interface AmbientNodes {
  gaiaGain: GainNode;
  gaiaPan: StereoPannerNode | null;
  heliosGain: GainNode;
  heliosPan: StereoPannerNode | null;
  sources: AudioScheduledSourceNode[];
}

/**
 * Hybrid Web Audio soundscape & Minecraft SFX engine:
 * - Real OGG samples (`/sounds/{chest_open,chest_close,page,map}.ogg`) for chest, book, and map
 * - Streaming quiet background music (`/sounds/bg.mp3`)
 * - Procedural spatial ambience (subtle Gaia breeze + woodland birds vs warm Helios brass clockwork)
 * - Procedural dirt-block wipe cascades, crisp Minecraft UI clicks, and chimes
 * Strictly gesture-gated (never creates/resumes AudioContext or plays media before `unlock()`).
 */
export class MinecraftSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private ambient: AmbientNodes | null = null;

  private sampleBuffers = new Map<SampleKey, AudioBuffer>();
  private samplesRequested = false;
  private bgMusic: HTMLAudioElement | null = null;

  private unlocked = false;
  private muted: boolean;
  private sceneMode: AudioSceneMode = 'none';
  private spatialBalance = 0.5; // 0 = Gaia (left), 1 = Helios (right)

  private birdTimer: number | null = null;
  private streamTimer: number | null = null;
  private heliosEventTimer: number | null = null;
  private trainTrackTimer: number | null = null;
  private sfxTimers = new Set<number>();
  private disposed = false;

  constructor(initialMuted?: boolean) {
    this.muted = initialMuted ?? readPersistedMute();
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  isMuted(): boolean {
    return this.muted;
  }

  getSceneMode(): AudioSceneMode {
    return this.sceneMode;
  }

  /**
   * Re-activates an engine instance after a React StrictMode simulated unmount/remount.
   */
  revive(): void {
    this.disposed = false;
  }

  /**
   * Must be invoked inside a user gesture handler (`pointerdown` / `keydown` / `click`).
   */
  unlock(): boolean {
    if (this.disposed) return false;
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      this.syncBackgroundMusic();
      return true;
    }

    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      return false;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.muted ? 0 : MASTER_VOLUME, ctx.currentTime);
      masterGain.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.pinkNoiseBuffer = this.createPinkNoiseBuffer(ctx);
      this.whiteNoiseBuffer = this.createWhiteNoiseBuffer(ctx);
      this.unlocked = true;

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }

      this.initAmbientGraph();
      this.applyAmbientMix();
      this.syncSchedulers();
      this.preloadSamples();
      this.syncBackgroundMusic();
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    writePersistedMute(muted);

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, now, 0.04);
    }

    this.syncSchedulers();
    this.syncBackgroundMusic();
  }

  toggleMute(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    if (!next) {
      this.unlock();
    }
    return next;
  }

  setSceneMode(mode: AudioSceneMode): void {
    if (this.sceneMode === mode) return;
    this.sceneMode = mode;
    this.applyAmbientMix();
    this.syncSchedulers();
  }

  /**
   * Sets horizontal cursor balance on the split Home screen (0 = Gaia left, 1 = Helios right).
   */
  setSpatialBalance(normalizedX: number): void {
    const clamped = Math.max(0, Math.min(1, normalizedX));
    this.spatialBalance = clamped;
    if (this.sceneMode === 'home') {
      this.applyAmbientMix();
    }
  }

  private canPlaySfx(): boolean {
    return !this.disposed && this.unlocked && !this.muted && Boolean(this.ctx && this.masterGain);
  }

  private preloadSamples(): void {
    if (this.samplesRequested || !this.ctx || typeof fetch !== 'function') return;
    if (typeof this.ctx.decodeAudioData !== 'function') return;
    this.samplesRequested = true;

    const ctx = this.ctx;
    (Object.entries(SAMPLE_URLS) as Array<[SampleKey, string]>).forEach(([key, url]) => {
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && !this.disposed ? ctx.decodeAudioData(buf.slice(0)) : null))
        .then((decoded) => {
          if (decoded && !this.disposed) {
            this.sampleBuffers.set(key, decoded);
          }
        })
        .catch(() => {
          // Graceful fallback to HTML5 Audio or procedural synth if fetch/decode fails
        });
    });
  }

  private syncBackgroundMusic(): void {
    if (this.disposed || !this.unlocked) return;
    if (typeof window === 'undefined' || typeof window.Audio !== 'function') return;

    if (this.muted) {
      if (this.bgMusic) {
        this.bgMusic.muted = true;
        this.bgMusic.pause();
      }
      return;
    }

    try {
      if (!this.bgMusic) {
        const music = new window.Audio(BG_MUSIC_URL);
        music.loop = true;
        music.preload = 'none';
        music.volume = BG_MUSIC_VOLUME;
        this.bgMusic = music;
      }
      this.bgMusic.muted = false;
      this.bgMusic.volume = BG_MUSIC_VOLUME;
      const playPromise = this.bgMusic.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => undefined);
      }
    } catch {
      // Ignore environments where HTMLMediaElement playback is unsupported
    }
  }

  private playSample(key: SampleKey, volume: number, fallback: () => void): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;

    const decoded = this.sampleBuffers.get(key);
    if (decoded) {
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = decoded;
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(this.ctx.currentTime);
      return;
    }

    // Before Web Audio buffer finishes decoding, play the real OGG immediately via HTMLAudioElement
    if (typeof window !== 'undefined' && typeof window.Audio === 'function') {
      try {
        const el = new window.Audio(SAMPLE_URLS[key]);
        el.volume = Math.max(0, Math.min(1, volume * MASTER_VOLUME));
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          void p.catch(() => fallback());
        }
        return;
      } catch {
        // Fall through to procedural fallback
      }
    }

    fallback();
  }

  private createPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.6));
    }
    return buffer;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createOptionalPanner(ctx: AudioContext, pan: number): StereoPannerNode | null {
    if (typeof ctx.createStereoPanner !== 'function') {
      return null;
    }
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    return panner;
  }

  private initAmbientGraph(): void {
    if (!this.ctx || !this.masterGain || !this.pinkNoiseBuffer || this.ambient) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const sources: AudioScheduledSourceNode[] = [];

    // 1. Gaia Nature Bus (ultra-gentle trickling stream flow bed; bubble plips layer on top)
    const gaiaGain = ctx.createGain();
    gaiaGain.gain.setValueAtTime(0, now);
    const gaiaPan = this.createOptionalPanner(ctx, -0.35);
    if (gaiaPan) {
      gaiaGain.connect(gaiaPan);
      gaiaPan.connect(this.masterGain);
    } else {
      gaiaGain.connect(this.masterGain);
    }

    const streamNoise = ctx.createBufferSource();
    streamNoise.buffer = this.pinkNoiseBuffer;
    streamNoise.loop = true;

    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.setValueAtTime(520, now);
    streamFilter.Q.setValueAtTime(1.5, now);

    const streamLfo = ctx.createOscillator();
    const streamLfoGain = ctx.createGain();
    streamLfo.frequency.setValueAtTime(0.32, now);
    streamLfoGain.gain.setValueAtTime(130, now);
    streamLfo.connect(streamLfoGain);
    streamLfoGain.connect(streamFilter.frequency);

    streamNoise.connect(streamFilter);
    streamFilter.connect(gaiaGain);
    streamNoise.start(now);
    streamLfo.start(now);
    sources.push(streamNoise, streamLfo);

    // 2. Helios Industrial Bus (subtle warm low rail rumble — zero static noise)
    const heliosGain = ctx.createGain();
    heliosGain.gain.setValueAtTime(0, now);
    const heliosPan = this.createOptionalPanner(ctx, 0.35);
    if (heliosPan) {
      heliosGain.connect(heliosPan);
      heliosPan.connect(this.masterGain);
    } else {
      heliosGain.connect(this.masterGain);
    }

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(115, now);
    humFilter.connect(heliosGain);

    const humBase = ctx.createOscillator();
    humBase.type = 'triangle';
    humBase.frequency.setValueAtTime(55, now);
    const humBaseGain = ctx.createGain();
    humBaseGain.gain.setValueAtTime(0.24, now);
    humBase.connect(humBaseGain);
    humBaseGain.connect(humFilter);

    const humFifth = ctx.createOscillator();
    humFifth.type = 'sine';
    humFifth.frequency.setValueAtTime(82.41, now);
    const humFifthGain = ctx.createGain();
    humFifthGain.gain.setValueAtTime(0.14, now);
    humFifth.connect(humFifthGain);
    humFifthGain.connect(humFilter);

    humBase.start(now);
    humFifth.start(now);
    sources.push(humBase, humFifth);

    this.ambient = { gaiaGain, gaiaPan, heliosGain, heliosPan, sources };
  }

  private applyAmbientMix(): void {
    if (!this.ctx || !this.ambient) return;
    const now = this.ctx.currentTime;
    const { gaiaGain, gaiaPan, heliosGain, heliosPan } = this.ambient;

    let targetGaia = 0;
    let targetHelios = 0;
    let panGaia = 0;
    let panHelios = 0;

    if (this.sceneMode === 'home') {
      // Gentle continuous beds so stream bubbles, birds, train tracks, and steampunk events lead
      targetGaia = 0.02 + (1 - this.spatialBalance) * 0.032;
      targetHelios = 0.018 + this.spatialBalance * 0.034;
      panGaia = -0.45;
      panHelios = 0.45;
    } else if (this.sceneMode === 'gaia') {
      targetGaia = 0.048;
      targetHelios = 0;
      panGaia = 0;
    } else if (this.sceneMode === 'helios') {
      targetGaia = 0;
      targetHelios = 0.05;
      panHelios = 0;
    }

    gaiaGain.gain.setTargetAtTime(targetGaia, now, 0.2);
    heliosGain.gain.setTargetAtTime(targetHelios, now, 0.2);
    if (gaiaPan) gaiaPan.pan.setTargetAtTime(panGaia, now, 0.2);
    if (heliosPan) heliosPan.pan.setTargetAtTime(panHelios, now, 0.2);
  }

  private clearAmbientTimers(): void {
    if (this.birdTimer !== null) {
      window.clearTimeout(this.birdTimer);
      this.birdTimer = null;
    }
    if (this.streamTimer !== null) {
      window.clearTimeout(this.streamTimer);
      this.streamTimer = null;
    }
    if (this.heliosEventTimer !== null) {
      window.clearTimeout(this.heliosEventTimer);
      this.heliosEventTimer = null;
    }
    if (this.trainTrackTimer !== null) {
      window.clearInterval(this.trainTrackTimer);
      this.trainTrackTimer = null;
    }
  }

  private syncSchedulers(): void {
    this.clearAmbientTimers();
    if (this.disposed || !this.unlocked || this.muted) return;

    const wantsGaia = this.sceneMode === 'gaia' || this.sceneMode === 'home';
    if (wantsGaia && typeof window !== 'undefined') {
      // Randomized woodland birds (2 common + 1 rare)
      const scheduleNextChirp = (initialDelay?: number) => {
        const delayMs = initialDelay ?? 2200 + Math.floor(Math.random() * 3200);
        this.birdTimer = window.setTimeout(() => {
          this.birdTimer = null;
          if (!this.canPlaySfx()) return;
          if (this.sceneMode !== 'gaia' && this.sceneMode !== 'home') return;
          this.playBirdChirp();
          scheduleNextChirp();
        }, delayMs);
      };
      scheduleNextChirp(1100);

      // Delicate trickling stream bubble/water droplets
      const scheduleNextDroplet = (initialDelay?: number) => {
        const delayMs = initialDelay ?? 150 + Math.floor(Math.random() * 260);
        this.streamTimer = window.setTimeout(() => {
          this.streamTimer = null;
          if (!this.canPlaySfx()) return;
          if (this.sceneMode !== 'gaia' && this.sceneMode !== 'home') return;
          this.playStreamTrickleDrop();
          scheduleNextDroplet();
        }, delayMs);
      };
      scheduleNextDroplet(240);
    }

    const wantsHelios = this.sceneMode === 'helios' || this.sceneMode === 'home';
    if (wantsHelios && typeof window !== 'undefined') {
      // Gentle constant distant train-on-rails cadence (da-dum, da-dum)
      this.trainTrackTimer = window.setInterval(() => {
        if (!this.canPlaySfx()) return;
        if (this.sceneMode !== 'helios' && this.sceneMode !== 'home') return;
        this.playTrainTrackCadence();
      }, 1450);

      // Randomized Helios steampunk events (3 common: piston/press/bell + 1 rare: steam train whistle)
      const scheduleNextHeliosEvent = (initialDelay?: number) => {
        const delayMs = initialDelay ?? 2500 + Math.floor(Math.random() * 3300);
        this.heliosEventTimer = window.setTimeout(() => {
          this.heliosEventTimer = null;
          if (!this.canPlaySfx()) return;
          if (this.sceneMode !== 'helios' && this.sceneMode !== 'home') return;
          this.playHeliosAmbientEvent();
          scheduleNextHeliosEvent();
        }, delayMs);
      };
      scheduleNextHeliosEvent(1600);
    }
  }

  /**
   * Delicate Minnaert water-bubble plip creating an organic trickling woodland stream texture.
   */
  private playStreamTrickleDrop(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const isHome = this.sceneMode === 'home';
    const pan = isHome ? -0.7 + Math.random() * 0.45 : -0.65 + Math.random() * 1.3;
    const loudness = isHome ? 0.018 + (1 - this.spatialBalance) * 0.028 : 0.044;

    const out = this.createOptionalPanner(ctx, pan);
    if (out) out.connect(this.masterGain);
    const dest: AudioNode = out ?? this.masterGain;

    const baseFreq = 580 + Math.random() * 780;
    const dur = 0.028 + Math.random() * 0.024;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(loudness, now + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  /**
   * Synthesizes melodic woodland songbird chirps (2 common: robin & warbler ~85%, 1 rare: whistle ~15%).
   */
  playBirdChirp(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const isHome = this.sceneMode === 'home';
    const pan = isHome ? -0.75 + Math.random() * 0.55 : -0.7 + Math.random() * 1.4;
    const loudness = isHome ? 0.11 + (1 - this.spatialBalance) * 0.095 : 0.18;

    const out = this.createOptionalPanner(ctx, pan);
    if (out) {
      out.connect(this.masterGain);
    }
    const destination: AudioNode = out ?? this.masterGain;

    const roll = Math.random();
    const notes =
      roll < 0.43
        ? [
            { offset: 0, f0: 2700, f1: 3700, dur: 0.09 },
            { offset: 0.13, f0: 3100, f1: 4200, dur: 0.11 },
          ]
        : roll < 0.85
          ? [
              { offset: 0, f0: 3600, f1: 2800, dur: 0.075 },
              { offset: 0.09, f0: 3900, f1: 3100, dur: 0.075 },
              { offset: 0.18, f0: 4100, f1: 3300, dur: 0.09 },
            ]
          : [
              { offset: 0, f0: 2450, f1: 3250, dur: 0.14 },
              { offset: 0.19, f0: 3250, f1: 2550, dur: 0.15 },
            ];

    for (const note of notes) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.f0, start);
      osc.frequency.exponentialRampToValueAtTime(note.f1, start + note.dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(loudness, start + note.dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur);

      osc.connect(gain);
      gain.connect(destination);
      osc.start(start);
      osc.stop(start + note.dur + 0.02);
    }
  }

  /**
   * Gentle distant train-on-rails bogie cadence (`da-dum, da-dum`) mirroring Gaia's trickling stream.
   */
  private playTrainTrackCadence(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isHome = this.sceneMode === 'home';
    const loudness = isHome ? 0.028 + this.spatialBalance * 0.055 : 0.072;

    const panner = this.createOptionalPanner(ctx, isHome ? 0.52 : 0);
    if (panner) panner.connect(this.masterGain);
    const dest: AudioNode = panner ?? this.masterGain;

    // Iconic 4-tap distant bogie rail joint rhythm: da-dum ... da-dum
    const beats = [
      { offset: 0, freq: 94, amp: 1.0 },
      { offset: 0.16, freq: 82, amp: 0.78 },
      { offset: 0.44, freq: 90, amp: 0.9 },
      { offset: 0.6, freq: 78, amp: 0.7 },
    ];

    for (const beat of beats) {
      const start = now + beat.offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(beat.freq, start);
      osc.frequency.exponentialRampToValueAtTime(42, start + 0.065);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(loudness * beat.amp, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.09);
    }
  }

  /**
   * Randomized Helios steampunk ambient events mirroring Gaia's weighted bird pool:
   * - Common (~85%): Piston cycle (32%), Mechanical Press (32%), Distant Brass Bell (21%)
   * - Rare (~15%): Distant Steam Train Whistle
   */
  playHeliosAmbientEvent(forcedVariant?: 'piston' | 'press' | 'bell' | 'whistle'): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const isHome = this.sceneMode === 'home';
    const pan = isHome ? 0.25 + Math.random() * 0.5 : -0.65 + Math.random() * 1.3;
    const scale = isHome ? 0.55 + this.spatialBalance * 0.65 : 1.0;

    const out = this.createOptionalPanner(ctx, pan);
    if (out) out.connect(this.masterGain);
    const dest: AudioNode = out ?? this.masterGain;

    const roll = Math.random();
    const variant =
      forcedVariant ??
      (roll < 0.32 ? 'piston' : roll < 0.64 ? 'press' : roll < 0.85 ? 'bell' : 'whistle');

    if (variant === 'piston') {
      // Piston extend clunk -> tight pneumatic puff -> retract click
      const extendOsc = ctx.createOscillator();
      const extendGain = ctx.createGain();
      extendOsc.type = 'triangle';
      extendOsc.frequency.setValueAtTime(165, now);
      extendOsc.frequency.exponentialRampToValueAtTime(72, now + 0.07);
      extendGain.gain.setValueAtTime(0.0001, now);
      extendGain.gain.linearRampToValueAtTime(0.11 * scale, now + 0.006);
      extendGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      extendOsc.connect(extendGain);
      extendGain.connect(dest);
      extendOsc.start(now);
      extendOsc.stop(now + 0.095);

      if (this.whiteNoiseBuffer) {
        const puff = ctx.createBufferSource();
        puff.buffer = this.whiteNoiseBuffer;
        const pFilter = ctx.createBiquadFilter();
        pFilter.type = 'bandpass';
        pFilter.frequency.setValueAtTime(1350, now + 0.045);
        pFilter.Q.setValueAtTime(2.6, now + 0.045);
        const pGain = ctx.createGain();
        pGain.gain.setValueAtTime(0.0001, now + 0.045);
        pGain.gain.linearRampToValueAtTime(0.075 * scale, now + 0.06);
        pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
        puff.connect(pFilter);
        pFilter.connect(pGain);
        pGain.connect(dest);
        puff.start(now + 0.045, Math.random() * 0.8, 0.1);
      }

      const retractOsc = ctx.createOscillator();
      const retractGain = ctx.createGain();
      retractOsc.type = 'triangle';
      retractOsc.frequency.setValueAtTime(210, now + 0.19);
      retractOsc.frequency.exponentialRampToValueAtTime(98, now + 0.24);
      retractGain.gain.setValueAtTime(0.0001, now + 0.19);
      retractGain.gain.linearRampToValueAtTime(0.085 * scale, now + 0.196);
      retractGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      retractOsc.connect(retractGain);
      retractGain.connect(dest);
      retractOsc.start(now + 0.19);
      retractOsc.stop(now + 0.27);
      return;
    }

    if (variant === 'press') {
      // Create Mechanical Press: descending kinetic press thump + subtle brass plate ring
      const thud = ctx.createOscillator();
      const tGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(140, now);
      thud.frequency.exponentialRampToValueAtTime(46, now + 0.12);
      tGain.gain.setValueAtTime(0.0001, now);
      tGain.gain.linearRampToValueAtTime(0.15 * scale, now + 0.008);
      tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      thud.connect(tGain);
      tGain.connect(dest);
      thud.start(now);
      thud.stop(now + 0.16);

      // Brief metallic stamp clang overtones
      for (const [freq, amp] of [
        [740, 0.055],
        [1490, 0.032],
      ] as const) {
        const ring = ctx.createOscillator();
        const rGain = ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(freq, now + 0.01);
        rGain.gain.setValueAtTime(0.0001, now + 0.01);
        rGain.gain.linearRampToValueAtTime(amp * scale, now + 0.018);
        rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        ring.connect(rGain);
        rGain.connect(dest);
        ring.start(now + 0.01);
        ring.stop(now + 0.22);
      }
      return;
    }

    if (variant === 'bell') {
      // Warm distant brass workshop bell
      const partials = [
        { freq: 587.33, amp: 0.075, dur: 0.95 }, // D5 fundamental
        { freq: 1174.66, amp: 0.035, dur: 0.6 }, // D6 octave
        { freq: 1479.98, amp: 0.02, dur: 0.4 }, // F#6 warm shimmer
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(p.amp * scale, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + p.dur + 0.04);
      }
      return;
    }

    // Rare (~15%): Distant dreamy two-tone steam train whistle (short toot -> longer echo toot)
    const chordFreqs = [349.23, 440.0]; // Warm F4 + A4 brass whistle chord
    const toots = [
      { offset: 0, dur: 0.36 },
      { offset: 0.48, dur: 0.72 },
    ];
    const whistleFilter = ctx.createBiquadFilter();
    whistleFilter.type = 'lowpass';
    whistleFilter.frequency.setValueAtTime(920, now);
    whistleFilter.connect(dest);

    for (const toot of toots) {
      const start = now + toot.offset;
      for (const freq of chordFreqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.985, start);
        osc.frequency.linearRampToValueAtTime(freq, start + 0.07);
        osc.frequency.linearRampToValueAtTime(freq * 0.992, start + toot.dur);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.065 * scale, start + 0.07);
        gain.gain.linearRampToValueAtTime(0.055 * scale, start + toot.dur * 0.75);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + toot.dur);

        osc.connect(gain);
        gain.connect(whistleFilter);
        osc.start(start);
        osc.stop(start + toot.dur + 0.04);
      }
    }
  }

  /** Crystalline Minecraft XP/completion chime */
  playLoadChime(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];

    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Single earthy Minecraft dirt-block placement crunch */
  playDirtBlockStep(kind: 'place' | 'break', pan = 0): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain || !this.whiteNoiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pitchJitter = 0.88 + Math.random() * 0.24;

    const out = this.createOptionalPanner(ctx, pan);
    if (out) out.connect(this.masterGain);
    const destination: AudioNode = out ?? this.masterGain;

    const noise = ctx.createBufferSource();
    noise.buffer = this.whiteNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((kind === 'place' ? 480 : 760) * pitchJitter, now);
    filter.Q.setValueAtTime(0.95, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(kind === 'place' ? 0.42 : 0.32, now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(destination);
    noise.start(now, Math.random() * 1.2, 0.11);

    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime((kind === 'place' ? 135 : 185) * pitchJitter, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.08);

    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(kind === 'place' ? 0.36 : 0.24, now + 0.005);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    thump.connect(tGain);
    tGain.connect(destination);
    thump.start(now);
    thump.stop(now + 0.095);
  }

  /** Synchronized staggered dirt-block placement or clear cascade sweeping across stereo field */
  playBlockWipeCascade(kind: 'place' | 'break', direction: WipeDirection, sweepMs = 240): void {
    if (!this.canPlaySfx()) return;
    const steps = kind === 'place' ? 5 : 4;
    const stepDelay = Math.max(28, Math.floor(sweepMs / steps));

    for (let i = 0; i < steps; i += 1) {
      const progress = i / (steps - 1);
      const pan = direction === 'left-to-right' ? -0.65 + progress * 1.3 : 0.65 - progress * 1.3;
      if (i === 0) {
        this.playDirtBlockStep(kind, pan);
      } else if (typeof window !== 'undefined') {
        const timerId = window.setTimeout(() => {
          this.sfxTimers.delete(timerId);
          this.playDirtBlockStep(kind, pan);
        }, i * stepDelay);
        this.sfxTimers.add(timerId);
      }
    }
  }

  /** Plays real `/sounds/chest_open.ogg` sample (with procedural fallback) */
  playChestOpen(): void {
    this.playSample('chestOpen', 0.65, () => this.playChestOpenSynth());
  }

  /** Plays real `/sounds/chest_close.ogg` sample (with procedural fallback) */
  playChestClose(): void {
    this.playSample('chestClose', 0.65, () => this.playChestCloseSynth());
  }

  /** Plays real `/sounds/page.ogg` sample (with procedural fallback) */
  playPageTurn(): void {
    this.playSample('pageTurn', 0.7, () => this.playPaperSynth());
  }

  /** Plays real `/sounds/map.ogg` sample (with procedural fallback) */
  playMapOpen(): void {
    this.playSample('mapOpen', 0.7, () => this.playPaperSynth());
  }

  private playChestOpenSynth(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(290, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playChestCloseSynth(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playPaperSynth(): void {
    if (!this.ctx || !this.masterGain || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.whiteNoiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now, 0, 0.14);
  }

  /** Crisp, consistent Minecraft-style UI button click */
  playUiClick(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Punchy woody-stone click pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1060, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);

    // Subtle crisp attack transient for tactile consistency
    if (this.whiteNoiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.whiteNoiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, now);
      filter.Q.setValueAtTime(1.5, now);

      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

      snap.connect(filter);
      filter.connect(sGain);
      sGain.connect(this.masterGain);
      snap.start(now, 0, 0.018);
    }
  }

  /** Soft positive ping on address copy or .mrpack export */
  playCopyChime(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [880, 1318.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  dispose(): void {
    this.disposed = true;
    this.clearAmbientTimers();
    for (const id of this.sfxTimers) {
      window.clearTimeout(id);
    }
    this.sfxTimers.clear();

    if (this.bgMusic) {
      try {
        this.bgMusic.pause();
        this.bgMusic.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.bgMusic = null;
    }

    if (this.ambient) {
      for (const src of this.ambient.sources) {
        try {
          src.stop();
        } catch {
          // Ignore already stopped sources
        }
      }
      this.ambient = null;
    }

    if (this.ctx && typeof this.ctx.close === 'function') {
      void this.ctx.close().catch(() => undefined);
    }
    this.ctx = null;
    this.masterGain = null;
    this.sampleBuffers.clear();
    this.samplesRequested = false;
    this.unlocked = false;
  }
}
