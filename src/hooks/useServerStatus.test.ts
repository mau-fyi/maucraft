import { act, renderHook } from '@testing-library/react';
import { useServerStatus } from './useServerStatus';

describe('useServerStatus visibility-aware polling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('pauses periodic polling while the tab is hidden and refreshes once returning visible after interval elapses', async () => {
    let isHidden = false;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => isHidden,
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ online: true, players: { online: 3, max: 20 } }),
    } as Response);

    renderHook(() =>
      useServerStatus('https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi', {
        refreshIntervalMs: 60_000,
      }),
    );

    // Initial mount fetch
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Background tab: 3 minutes pass -> zero polling requests fired
    isHidden = true;
    await act(async () => {
      vi.advanceTimersByTime(180_000);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Returning to foreground tab triggers a single fresh check
    isHidden = false;
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
