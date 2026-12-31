import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChestStationBlock, __resetChestGifCacheForTests } from './ChestStationBlock';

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
    __resetChestGifCacheForTests();
    vi.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders closed at rest, plays cached chest.gif without cache-busting query strings, holds open while dialog is open, and resets to closed', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['gif-bytes'], { type: 'image/gif' }),
    } as Response);
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createUrlSpy = vi.fn().mockReturnValue('blob:chest-cached-frame');
    const revokeUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createUrlSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeUrlSpy,
      configurable: true,
      writable: true,
    });

    try {
      const onOpenDialog = vi.fn();
      const { rerender } = render(
        <ChestStationBlock isDialogOpen={false} onOpenDialog={onOpenDialog} openDurationMs={500} />,
      );

      const button = screen.getByTestId('station-loot-chest');
      const sprite = screen.getByTestId('chest-block-sprite');
      expect(button).toHaveAttribute('data-chest-state', 'closed');
      expect(sprite).toHaveAttribute('src', '/chest_closed.png');

      // First click fetches /chest.gif once (never ?play=<nonce>)
      fireEvent.click(button);
      expect(button).toHaveAttribute('data-chest-state', 'opening');
      expect(sprite).toHaveAttribute('src', '/chest.gif');
      expect(onOpenDialog).not.toHaveBeenCalled();

      // Let cached Blob promise resolve and open animation finish
      await act(async () => {
        await Promise.resolve();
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

      // Second click reuses the in-memory Blob URL with ZERO additional network fetches
      fireEvent.click(button);
      expect(createUrlSpy).toHaveBeenCalledTimes(1);
      expect(sprite).toHaveAttribute('src', 'blob:chest-cached-frame');
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      rerender(
        <ChestStationBlock isDialogOpen={true} onOpenDialog={onOpenDialog} openDurationMs={500} />,
      );
      expect(revokeUrlSpy).toHaveBeenCalledWith('blob:chest-cached-frame');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        value: originalCreate,
        configurable: true,
        writable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: originalRevoke,
        configurable: true,
        writable: true,
      });
    }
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
