import {
  type MouseEvent,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Link,
  type LinkProps,
  type Location,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useAudio } from '../audio/AudioContext';
import { BlockWipeOverlay } from './BlockWipeOverlay';
import { type WipeDirection, type WipePhase, resolveWipeDirection } from './blockWipe';

interface TransitionContextValue {
  displayedLocation: Location;
  navigateWithWipe: (to: string) => void;
  isTransitioning: boolean;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface TransitionProviderProps {
  children: ReactNode;
  /** Disable animated wipes (e.g. focused non-transition tests) */
  disabled?: boolean;
  /** Duration of the block sweep across the screen (ms) */
  sweepMs?: number;
  /** Per-block pop animation duration (ms) */
  tileDurationMs?: number;
  /** Brief hold at full dirt-block coverage before swapping/revealing (ms) */
  holdMs?: number;
}

export function TransitionProvider({
  children,
  disabled = false,
  sweepMs = 240,
  tileDurationMs = 110,
  holdMs = 45,
}: TransitionProviderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const audio = useAudio();

  const [displayedLocation, setDisplayedLocation] = useState<Location>(location);
  const [phase, setPhase] = useState<WipePhase>('idle');
  const [direction, setDirection] = useState<WipeDirection>('left-to-right');

  const timersRef = useRef<number[]>([]);
  const phaseRef = useRef<WipePhase>('idle');
  phaseRef.current = phase;
  const displayedPathRef = useRef<string>(displayedLocation.pathname);
  displayedPathRef.current = displayedLocation.pathname;

  // Tracks programmatic navigations already orchestrated by navigateWithWipe
  const pendingProgrammaticTargetRef = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const runWipeSequence = useCallback(
    (wipeDir: WipeDirection, onCovered: () => void) => {
      clearTimers();
      const totalCoverMs = sweepMs + tileDurationMs + 36;
      const totalRevealMs = sweepMs + tileDurationMs + 36;

      setDirection(wipeDir);
      setPhase('covering');
      audio?.playBlockWipeCascade('place', wipeDir, sweepMs);

      const swapTimer = window.setTimeout(() => {
        onCovered();
        const revealTimer = window.setTimeout(() => {
          setPhase('revealing');
          audio?.playBlockWipeCascade('break', wipeDir, sweepMs);
          const finishTimer = window.setTimeout(() => {
            setPhase('idle');
          }, totalRevealMs);
          timersRef.current.push(finishTimer);
        }, holdMs);
        timersRef.current.push(revealTimer);
      }, totalCoverMs);

      timersRef.current.push(swapTimer);
    },
    [audio, clearTimers, holdMs, sweepMs, tileDurationMs],
  );

  // Intercept browser Back / Forward (popstate) or external router navigations
  useEffect(() => {
    if (location.pathname === displayedPathRef.current) {
      setDisplayedLocation(location);
      return;
    }

    // Programmatic navigate() called right when our cover completed: sync immediately
    if (pendingProgrammaticTargetRef.current === location.pathname) {
      pendingProgrammaticTargetRef.current = null;
      setDisplayedLocation(location);
      return;
    }

    const wipeDir = resolveWipeDirection(displayedPathRef.current, location.pathname);
    if (!wipeDir || disabled || prefersReducedMotion()) {
      clearTimers();
      setPhase('idle');
      setDisplayedLocation(location);
      return;
    }

    // Freeze displayedLocation on the old screen while dirt blocks cover, then reveal new location
    const targetLocation = location;
    runWipeSequence(wipeDir, () => {
      setDisplayedLocation(targetLocation);
    });
  }, [clearTimers, disabled, location, runWipeSequence]);

  const navigateWithWipe = useCallback(
    (to: string) => {
      if (phaseRef.current !== 'idle') {
        return;
      }

      const wipeDir = resolveWipeDirection(displayedPathRef.current, to);
      if (!wipeDir) {
        return;
      }

      if (disabled || prefersReducedMotion()) {
        pendingProgrammaticTargetRef.current = to;
        navigate(to);
        return;
      }

      runWipeSequence(wipeDir, () => {
        pendingProgrammaticTargetRef.current = to;
        navigate(to);
      });
    },
    [disabled, navigate, runWipeSequence],
  );

  return (
    <TransitionContext.Provider
      value={{
        displayedLocation,
        navigateWithWipe,
        isTransitioning: phase !== 'idle',
      }}
    >
      {children}
      <BlockWipeOverlay
        phase={phase}
        direction={direction}
        sweepMs={sweepMs}
        tileDurationMs={tileDurationMs}
      />
    </TransitionContext.Provider>
  );
}

export function usePageTransition(): TransitionContextValue | null {
  return useContext(TransitionContext);
}

export function TransitionLink({ to, onClick, ...rest }: LinkProps) {
  const transition = usePageTransition();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      !transition ||
      typeof to !== 'string' ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      rest.target === '_blank'
    ) {
      return;
    }

    event.preventDefault();
    transition.navigateWithWipe(to);
  }

  return <Link to={to} onClick={handleClick} {...rest} />;
}
