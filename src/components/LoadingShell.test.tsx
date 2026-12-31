import { act, render, screen } from '@testing-library/react';
import { LoadingShell } from './LoadingShell';

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? matches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('LoadingShell', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders golden Maucraft title, itsmau.fyi indicator, percentage readout, procedural dirt backdrop, and chunk canvas without external GIFs', () => {
    render(<LoadingShell isReady={false} />);

    const shell = screen.getByTestId('loading-shell');
    expect(shell).toBeInTheDocument();
    expect(shell.style.backgroundImage).toContain('data:image/svg+xml');
    expect(shell.innerHTML).not.toContain('minecraft_loading.gif');

    expect(screen.getByText('Maucraft')).toBeInTheDocument();
    expect(screen.getByText('itsmau.fyi')).toBeInTheDocument();
    expect(screen.getByTestId('minecraft-chunk-canvas')).toBeInTheDocument();

    const bar = screen.getByRole('progressbar', { name: /portal load progress/i });
    expect(Number(bar.getAttribute('aria-valuenow'))).toBeLessThan(100);
    expect(screen.getByTestId('loading-percentage')).toHaveTextContent('%');
  });

  it('transitions to 100% and dismisses once ready to reveal the interactive viewport', () => {
    const onComplete = vi.fn();
    const { rerender } = render(
      <LoadingShell isReady={false} settleMs={200} onComplete={onComplete} />,
    );

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(
      6,
    );

    rerender(<LoadingShell isReady={true} settleMs={200} onComplete={onComplete} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    expect(screen.getByTestId('minecraft-chunk-canvas')).toHaveAttribute('data-progress', '100');

    act(() => {
      vi.advanceTimersByTime(220);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('loading-shell')).not.toBeInTheDocument();
  });

  it('respects prefers-reduced-motion by avoiding rapid animation ticks while still revealing cleanly', () => {
    mockReducedMotion(true);
    const onComplete = vi.fn();
    const { rerender } = render(
      <LoadingShell isReady={false} settleMs={150} onComplete={onComplete} />,
    );

    expect(screen.getByTestId('loading-shell')).toHaveAttribute('data-reduced-motion', 'true');
    const initialProgress = screen.getByRole('progressbar').getAttribute('aria-valuenow');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    // Progress remains static (no rapid intermediate frame loop)
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(initialProgress);

    rerender(<LoadingShell isReady={true} settleMs={150} onComplete={onComplete} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');

    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('loading-shell')).not.toBeInTheDocument();
  });

  it('dismisses within the under-5-second safety budget even if artwork load stalls', () => {
    const onComplete = vi.fn();
    render(
      <LoadingShell isReady={false} maxWaitMs={3000} settleMs={100} onComplete={onComplete} />,
    );

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('loading-shell')).not.toBeInTheDocument();
  });
});
