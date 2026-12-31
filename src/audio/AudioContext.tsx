import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { WipeDirection } from '../transitions/blockWipe';
import { type AudioSceneMode, MinecraftSoundEngine } from './soundEngine';

export interface AudioController {
  muted: boolean;
  unlocked: boolean;
  toggleMute: () => void;
  setSceneMode: (mode: AudioSceneMode) => void;
  setSpatialBalance: (normalizedX: number) => void;
  playLoadChime: () => void;
  playBlockWipeCascade: (kind: 'place' | 'break', direction: WipeDirection, sweepMs?: number) => void;
  playChestOpen: () => void;
  playChestClose: () => void;
  playPageTurn: () => void;
  playMapOpen: () => void;
  playUiClick: () => void;
  playCopyChime: () => void;
}

const AudioReactContext = createContext<AudioController | null>(null);

function SpeakerPixelIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="pixel-art h-4 w-4 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Speaker body */}
      <rect x="2" y="6" width="3" height="4" fill="#ffffff" />
      <rect x="5" y="5" width="2" height="6" fill="#e5e5e5" />
      <rect x="7" y="3" width="2" height="10" fill="#ffffff" />
      {muted ? (
        <>
          {/* Red X when muted */}
          <rect x="11" y="5" width="1" height="1" fill="#f87171" />
          <rect x="14" y="5" width="1" height="1" fill="#f87171" />
          <rect x="12" y="6" width="2" height="2" fill="#ef4444" />
          <rect x="11" y="8" width="1" height="1" fill="#f87171" />
          <rect x="14" y="8" width="1" height="1" fill="#f87171" />
          <rect x="11" y="9" width="1" height="1" fill="#dc2626" />
          <rect x="14" y="9" width="1" height="1" fill="#dc2626" />
        </>
      ) : (
        <>
          {/* Golden sound waves when active */}
          <rect x="11" y="6" width="1" height="4" fill="#fde047" />
          <rect x="13" y="4" width="1" height="8" fill="#facc15" />
        </>
      )}
    </svg>
  );
}

export interface AudioProviderProps {
  children: ReactNode;
  /** Initial scene mode (synced by route changes via setSceneMode) */
  initialSceneMode?: AudioSceneMode;
  /** Hide the floating global mute button if desired in focused tests */
  hideMuteButton?: boolean;
}

export function AudioProvider({
  children,
  initialSceneMode = 'none',
  hideMuteButton = false,
}: AudioProviderProps) {
  const engineRef = useRef<MinecraftSoundEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new MinecraftSoundEngine();
    engineRef.current.setSceneMode(initialSceneMode);
  }

  const [muted, setMuted] = useState<boolean>(() => engineRef.current!.isMuted());
  const [unlocked, setUnlocked] = useState<boolean>(false);

  // Strict browser autoplay protection: unlock AudioContext on first user gesture (capture phase
  // so even the very first button click has audio unlocked before its onClick handler fires).
  // Calling `revive()` on mount ensures React StrictMode's simulated unmount/remount works cleanly.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.revive();

    function handleFirstGesture() {
      if (!engine) return;
      const didUnlock = engine.unlock();
      if (didUnlock) {
        setUnlocked(true);
      }
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      window.removeEventListener('click', handleFirstGesture, true);
    }

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      window.removeEventListener('click', handleFirstGesture, true);
      engine.dispose();
    };
  }, []);

  const toggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const nextMuted = engine.toggleMute();
    setMuted(nextMuted);
    setUnlocked(engine.isUnlocked());
    if (!nextMuted) {
      engine.playUiClick();
    }
  }, []);

  const controller = useMemo<AudioController>(
    () => ({
      muted,
      unlocked,
      toggleMute,
      setSceneMode: (mode) => engineRef.current?.setSceneMode(mode),
      setSpatialBalance: (x) => engineRef.current?.setSpatialBalance(x),
      playLoadChime: () => engineRef.current?.playLoadChime(),
      playBlockWipeCascade: (kind, dir, sweepMs) =>
        engineRef.current?.playBlockWipeCascade(kind, dir, sweepMs),
      playChestOpen: () => engineRef.current?.playChestOpen(),
      playChestClose: () => engineRef.current?.playChestClose(),
      playPageTurn: () => engineRef.current?.playPageTurn(),
      playMapOpen: () => engineRef.current?.playMapOpen(),
      playUiClick: () => engineRef.current?.playUiClick(),
      playCopyChime: () => engineRef.current?.playCopyChime(),
    }),
    [muted, toggleMute, unlocked],
  );

  return (
    <AudioReactContext.Provider value={controller}>
      {children}
      {!hideMuteButton ? (
        <button
          type="button"
          data-testid="audio-mute-toggle"
          aria-pressed={muted}
          aria-label={muted ? 'Unmute portal audio' : 'Mute portal audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          onClick={toggleMute}
          className="mc-stone-btn fixed top-3 right-3 z-30 flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold tracking-wider uppercase focus-visible:ring-4 focus-visible:ring-amber-300 focus-visible:outline-none"
        >
          <SpeakerPixelIcon muted={muted} />
          <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
        </button>
      ) : null}
    </AudioReactContext.Provider>
  );
}

export function useAudio(): AudioController | null {
  return useContext(AudioReactContext);
}
