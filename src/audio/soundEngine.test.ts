import { MinecraftSoundEngine } from './soundEngine';

class FakeAudioParam {
  value = 0;
  setValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  linearRampToValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  exponentialRampToValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  setTargetAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  cancelScheduledValues = vi.fn();
}

class FakeAudioNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeGainNode extends FakeAudioNode {
  gain = new FakeAudioParam();
}

class FakePannerNode extends FakeAudioNode {
  pan = new FakeAudioParam();
}

class FakeBiquadFilterNode extends FakeAudioNode {
  type = 'lowpass';
  frequency = new FakeAudioParam();
  Q = new FakeAudioParam();
}

class FakeOscillatorNode extends FakeAudioNode {
  type = 'sine';
  frequency = new FakeAudioParam();
  start = vi.fn();
  stop = vi.fn();
}

class FakeBufferSourceNode extends FakeAudioNode {
  buffer: AudioBuffer | null = null;
  loop = false;
  start = vi.fn();
  stop = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: AudioContextState = 'running';
  currentTime = 1.0;
  sampleRate = 44100;
  destination = new FakeAudioNode();

  gains: FakeGainNode[] = [];
  oscillators: FakeOscillatorNode[] = [];
  bufferSources: FakeBufferSourceNode[] = [];
  panners: FakePannerNode[] = [];

  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createGain() {
    const node = new FakeGainNode();
    this.gains.push(node);
    return node as unknown as GainNode;
  }

  createOscillator() {
    const node = new FakeOscillatorNode();
    this.oscillators.push(node);
    return node as unknown as OscillatorNode;
  }

  createBiquadFilter() {
    return new FakeBiquadFilterNode() as unknown as BiquadFilterNode;
  }

  createStereoPanner() {
    const node = new FakePannerNode();
    this.panners.push(node);
    return node as unknown as StereoPannerNode;
  }

  createBuffer(_channels: number, length: number, sampleRate: number) {
    const channelData = new Float32Array(length);
    return {
      sampleRate,
      length,
      getChannelData: () => channelData,
    } as unknown as AudioBuffer;
  }

  createBufferSource() {
    const node = new FakeBufferSourceNode();
    this.bufferSources.push(node);
    return node as unknown as AudioBufferSourceNode;
  }
}

describe('MinecraftSoundEngine', () => {
  const originalAudioContext = window.AudioContext;
  const originalAudio = window.Audio;
  const playedMediaUrls: string[] = [];
  const bgPauseSpy = vi.fn();

  beforeEach(() => {
    FakeAudioContext.instances = [];
    playedMediaUrls.length = 0;
    bgPauseSpy.mockClear();
    window.localStorage.clear();
    Object.defineProperty(window, 'AudioContext', {
      value: FakeAudioContext,
      configurable: true,
      writable: true,
    });
    class FakeHtmlAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      muted = false;
      constructor(url: string) {
        this.src = url;
      }
      play = vi.fn(() => {
        playedMediaUrls.push(this.src);
        return Promise.resolve();
      });
      pause = bgPauseSpy;
    }
    Object.defineProperty(window, 'Audio', {
      value: FakeHtmlAudio,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'AudioContext', {
      value: originalAudioContext,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, 'Audio', {
      value: originalAudio,
      configurable: true,
      writable: true,
    });
  });

  it('never instantiates AudioContext before unlock() (strict browser autoplay guard)', () => {
    const engine = new MinecraftSoundEngine(false);
    engine.setSceneMode('home');
    engine.playChestOpen();
    engine.playPageTurn();
    engine.playBlockWipeCascade('place', 'left-to-right', 200);

    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(engine.isUnlocked()).toBe(false);

    expect(engine.unlock()).toBe(true);
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(engine.isUnlocked()).toBe(true);
    engine.dispose();
  });

  it('plays real OGG samples for chest/page/map, quiet bg.mp3 music, and procedural dirt-block wipes + UI clicks', () => {
    vi.useFakeTimers();
    const engine = new MinecraftSoundEngine(false);
    engine.setSceneMode('gaia');
    engine.unlock();

    const ctx = FakeAudioContext.instances[0]!;
    expect(playedMediaUrls).toContain('/sounds/bg.webm');

    engine.playChestOpen();
    engine.playChestClose();
    engine.playPageTurn();
    engine.playMapOpen();
    expect(playedMediaUrls).toContain('/sounds/chest_open.ogg');
    expect(playedMediaUrls).toContain('/sounds/chest_close.ogg');
    expect(playedMediaUrls).toContain('/sounds/page.ogg');
    expect(playedMediaUrls).toContain('/sounds/map.ogg');

    const beforeWipeBuf = ctx.bufferSources.length;
    engine.playBlockWipeCascade('place', 'left-to-right', 200);
    vi.advanceTimersByTime(300);
    expect(ctx.bufferSources.length - beforeWipeBuf).toBe(5);

    const beforeBreakBuf = ctx.bufferSources.length;
    engine.playBlockWipeCascade('break', 'right-to-left', 200);
    vi.advanceTimersByTime(300);
    expect(ctx.bufferSources.length - beforeBreakBuf).toBe(4);

    const beforeClickOsc = ctx.oscillators.length;
    engine.playUiClick();
    expect(ctx.oscillators.length).toBeGreaterThan(beforeClickOsc);

    engine.playLoadChime();
    engine.playCopyChime();
    engine.dispose();
  });

  it('schedules trickling stream droplets & birds on Gaia, train tracks & steampunk events on Helios, and silences all playback when muted', () => {
    vi.useFakeTimers();
    const engine = new MinecraftSoundEngine(false);
    engine.setSceneMode('gaia');
    engine.unlock();

    const ctx = FakeAudioContext.instances[0]!;
    const oscBeforeGaia = ctx.oscillators.length;
    vi.advanceTimersByTime(1300); // Stream droplet at 240ms + initial bird chirp at 1100ms
    expect(ctx.oscillators.length).toBeGreaterThan(oscBeforeGaia);

    // Switch to Helios -> train track cadence (1450ms) + steampunk random events (1600ms) + all 4 event voices
    engine.setSceneMode('helios');
    const oscBeforeHelios = ctx.oscillators.length;
    vi.advanceTimersByTime(1800);
    expect(ctx.oscillators.length).toBeGreaterThan(oscBeforeHelios);

    const oscBeforeVariants = ctx.oscillators.length;
    engine.playHeliosAmbientEvent('piston');
    engine.playHeliosAmbientEvent('press');
    engine.playHeliosAmbientEvent('bell');
    engine.playHeliosAmbientEvent('whistle');
    expect(ctx.oscillators.length).toBeGreaterThan(oscBeforeVariants + 6);

    // Muting persists to localStorage, pauses bg music, silences master gain, and suppresses SFX + ambient schedulers
    engine.setMuted(true);
    expect(window.localStorage.getItem('maucraft.audio.muted')).toBe('true');
    expect(bgPauseSpy).toHaveBeenCalled();
    expect(ctx.gains[0]!.gain.value).toBe(0);

    const oscWhileMuted = ctx.oscillators.length;
    const bufWhileMuted = ctx.bufferSources.length;
    engine.playChestOpen();
    engine.playPageTurn();
    engine.playBlockWipeCascade('place', 'left-to-right', 200);
    vi.advanceTimersByTime(6000);
    expect(ctx.oscillators.length).toBe(oscWhileMuted);
    expect(ctx.bufferSources.length).toBe(bufWhileMuted);
    engine.dispose();
  });

  it('adjusts Gaia vs Helios spatial ambience mix on Home when cursor balance shifts', () => {
    const engine = new MinecraftSoundEngine(false);
    engine.setSceneMode('home');
    engine.unlock();

    const ctx = FakeAudioContext.instances[0]!;
    // gains[0] = master, gains[1] = gaiaGain, gains[2] = windLfoGain, gains[3] = heliosGain
    const gaiaGain = ctx.gains[1]!;
    const heliosGain = ctx.gains[3]!;

    engine.setSpatialBalance(0); // Far left (Gaia)
    expect(gaiaGain.gain.value).toBeGreaterThan(heliosGain.gain.value);

    engine.setSpatialBalance(1); // Far right (Helios)
    expect(heliosGain.gain.value).toBeGreaterThan(gaiaGain.gain.value);
    engine.dispose();
  });

  it('degrades silently when AudioContext is unavailable', () => {
    Object.defineProperty(window, 'AudioContext', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    const engine = new MinecraftSoundEngine(false);
    expect(engine.unlock()).toBe(false);
    expect(() => {
      engine.playChestOpen();
      engine.playChestClose();
      engine.playPageTurn();
      engine.playBlockWipeCascade('place', 'left-to-right', 200);
      engine.dispose();
    }).not.toThrow();
  });
});
