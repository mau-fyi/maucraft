import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { TransitionLink, TransitionProvider, usePageTransition } from './TransitionContext';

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

function HistoryControls() {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" data-testid="browser-back" onClick={() => navigate(-1)}>
        Back
      </button>
      <button type="button" data-testid="browser-forward" onClick={() => navigate(1)}>
        Forward
      </button>
    </div>
  );
}

function TransitionedInner() {
  const transition = usePageTransition();
  return (
    <>
      <HistoryControls />
      <Routes location={transition?.displayedLocation}>
        <Route
          path="/"
          element={
            <div>
              <h1>Home View</h1>
              <TransitionLink to="/gaia" data-testid="go-gaia">
                Gaia
              </TransitionLink>
              <TransitionLink to="/helios" data-testid="go-helios">
                Helios
              </TransitionLink>
            </div>
          }
        />
        <Route path="/gaia" element={<h1>Gaia View</h1>} />
        <Route path="/helios" element={<h1>Helios View</h1>} />
      </Routes>
    </>
  );
}

function TestRoutes() {
  return (
    <TransitionProvider sweepMs={100} tileDurationMs={50} holdMs={20}>
      <TransitionedInner />
    </TransitionProvider>
  );
}

describe('BlockWipeOverlay & TransitionProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('wipes Minecraft dirt blocks L->R entering Gaia, R->L on browser Back, and L->R on browser Forward', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <TestRoutes />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('go-gaia'));

    const overlay = screen.getByTestId('block-wipe-overlay');
    expect(overlay).toHaveAttribute('data-block-theme', 'dirt');
    expect(overlay).toHaveAttribute('data-phase', 'covering');
    expect(overlay).toHaveAttribute('data-direction', 'left-to-right');
    expect(screen.getByText('Home View')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(190);
    });
    expect(screen.getByText('Gaia View')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();

    // Browser Back (Gaia -> Home): keeps Gaia visible while dirt blocks cover right-to-left
    fireEvent.click(screen.getByTestId('browser-back'));
    const backOverlay = screen.getByTestId('block-wipe-overlay');
    expect(backOverlay).toHaveAttribute('data-direction', 'right-to-left');
    expect(backOverlay).toHaveAttribute('data-phase', 'covering');
    expect(screen.getByText('Gaia View')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.getByText('Home View')).toBeInTheDocument();
    expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();

    // Browser Forward (Home -> Gaia): wipes left-to-right back into Gaia
    fireEvent.click(screen.getByTestId('browser-forward'));
    expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
      'data-direction',
      'left-to-right',
    );
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.getByText('Gaia View')).toBeInTheDocument();
  });

  it('wipes R->L entering Helios and L->R on browser Back to Home', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <TestRoutes />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('go-helios'));
    expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
      'data-direction',
      'right-to-left',
    );

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.getByText('Helios View')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('browser-back'));
    expect(screen.getByTestId('block-wipe-overlay')).toHaveAttribute(
      'data-direction',
      'left-to-right',
    );
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.getByText('Home View')).toBeInTheDocument();
  });

  it('bypasses the animated block wipe when prefers-reduced-motion is enabled', () => {
    mockReducedMotion(true);
    render(
      <MemoryRouter initialEntries={['/']}>
        <TestRoutes />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('go-gaia'));
    expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
    expect(screen.getByText('Gaia View')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('browser-back'));
    expect(screen.queryByTestId('block-wipe-overlay')).not.toBeInTheDocument();
    expect(screen.getByText('Home View')).toBeInTheDocument();
  });
});
