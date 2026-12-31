import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AudioProvider, useAudio } from './AudioContext';

function AudioProbeButton() {
  const audio = useAudio();
  return (
    <button
      type="button"
      data-testid="probe-unlock-state"
      data-unlocked={audio?.unlocked ? 'true' : 'false'}
      onClick={() => audio?.playChestOpen()}
    >
      Trigger Chest Sound
    </button>
  );
}

describe('AudioProvider & global mute toggle', () => {
  const originalAudioContext = window.AudioContext;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window, 'AudioContext', {
      value: originalAudioContext,
      configurable: true,
      writable: true,
    });
  });

  it('renders an accessible mute toggle that persists muted state in localStorage', async () => {
    const user = userEvent.setup();
    render(
      <AudioProvider initialSceneMode="home">
        <div>Portal Content</div>
      </AudioProvider>,
    );

    const toggle = screen.getByTestId('audio-mute-toggle');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('aria-label', 'Mute portal audio');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle).toHaveAttribute('aria-label', 'Unmute portal audio');
    expect(window.localStorage.getItem('maucraft.audio.muted')).toBe('true');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem('maucraft.audio.muted')).toBe('false');
  });

  it('survives React StrictMode double-mount and unlocks AudioContext on the very first click', async () => {
    let createdCount = 0;
    const oscStarts = vi.fn();

    class MinimalAudioContext {
      state = 'running';
      currentTime = 0;
      sampleRate = 44100;
      destination = {};
      constructor() {
        createdCount += 1;
      }
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
      createGain = () => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
          setTargetAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
        connect: vi.fn(),
      });
      createOscillator = () => ({
        type: 'sine',
        frequency: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: oscStarts,
        stop: vi.fn(),
      });
      createBiquadFilter = () => ({
        type: 'bandpass',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        Q: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      });
      createBuffer = (_c: number, len: number, rate: number) => ({
        sampleRate: rate,
        length: len,
        getChannelData: () => new Float32Array(len),
      });
      createBufferSource = () => ({
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      });
    }

    Object.defineProperty(window, 'AudioContext', {
      value: MinimalAudioContext,
      configurable: true,
      writable: true,
    });

    const user = userEvent.setup();
    render(
      <StrictMode>
        <AudioProvider initialSceneMode="gaia">
          <AudioProbeButton />
        </AudioProvider>
      </StrictMode>,
    );

    expect(createdCount).toBe(0);
    await user.click(screen.getByTestId('probe-unlock-state'));
    expect(createdCount).toBe(1);
    expect(screen.getByTestId('probe-unlock-state')).toHaveAttribute('data-unlocked', 'true');
    expect(oscStarts).toHaveBeenCalled();
  });
});
