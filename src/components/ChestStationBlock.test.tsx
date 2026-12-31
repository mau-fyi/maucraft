import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChestStationBlock } from './ChestStationBlock';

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

describe('ChestStationBlock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders closed at rest, plays chest.gif on click, holds open while dialog is open, and resets to closed', () => {
    const onOpenDialog = vi.fn();
    const { rerender } = render(
      <ChestStationBlock isDialogOpen={false} onOpenDialog={onOpenDialog} openDurationMs={500} />,
    );

    const button = screen.getByTestId('station-loot-chest');
    const sprite = screen.getByTestId('chest-block-sprite');
    expect(button).toHaveAttribute('data-chest-state', 'closed');
    expect(sprite).toHaveAttribute('src', '/chest_closed.png');

    // Click triggers opening animation via /chest.gif
    fireEvent.click(button);
    expect(button).toHaveAttribute('data-chest-state', 'opening');
    expect(sprite.getAttribute('src')).toMatch(/^\/chest\.gif\?play=\d+$/);
    expect(onOpenDialog).not.toHaveBeenCalled();

    // After opening duration, dialog opens
    act(() => {
      vi.advanceTimersByTime(520);
    });
    expect(onOpenDialog).toHaveBeenCalledTimes(1);

    // While dialog is open, chest stays on /chest_open.png
    rerender(
      <ChestStationBlock isDialogOpen={true} onOpenDialog={onOpenDialog} openDurationMs={500} />,
    );
    expect(button).toHaveAttribute('data-chest-state', 'open');
    expect(sprite).toHaveAttribute('src', '/chest_open.png');

    // Closing dialog returns chest to /chest_closed.png
    rerender(
      <ChestStationBlock isDialogOpen={false} onOpenDialog={onOpenDialog} openDurationMs={500} />,
    );
    expect(button).toHaveAttribute('data-chest-state', 'closed');
    expect(sprite).toHaveAttribute('src', '/chest_closed.png');
  });

  it('skips the GIF playback delay under prefers-reduced-motion', () => {
    mockReducedMotion(true);
    const onOpenDialog = vi.fn();
    render(
      <ChestStationBlock isDialogOpen={false} onOpenDialog={onOpenDialog} openDurationMs={640} />,
    );

    fireEvent.click(screen.getByTestId('station-loot-chest'));
    expect(onOpenDialog).toHaveBeenCalledTimes(1);
  });
});
