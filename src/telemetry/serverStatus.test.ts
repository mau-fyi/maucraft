import { act, renderHook, waitFor } from '@testing-library/react';
import { useServerStatus } from '../hooks/useServerStatus';
import { fetchServerStatus, parseMcStatusPayload } from './serverStatus';

describe('parseMcStatusPayload & fetchServerStatus', () => {
  it('parses online payloads with player counts and version', () => {
    expect(
      parseMcStatusPayload({
        online: true,
        players: { online: 7, max: 20 },
        version: { name_clean: '1.21.4' },
      }),
    ).toEqual({
      state: 'online',
      playersOnline: 7,
      playersMax: 20,
      version: '1.21.4',
    });
  });

  it('parses offline payloads and rejects malformed payloads as unavailable', () => {
    expect(parseMcStatusPayload({ online: false })).toEqual({ state: 'offline' });
    expect(parseMcStatusPayload({ online: true, players: {} })).toEqual({ state: 'unavailable' });
    expect(parseMcStatusPayload(null)).toEqual({ state: 'unavailable' });
  });

  it('handles HTTP errors, network errors, and timeouts gracefully', async () => {
    const nonOkFetch = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    await expect(
      fetchServerStatus('https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi', {
        fetchImpl: nonOkFetch as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ state: 'unavailable' });

    const networkErrFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(
      fetchServerStatus('https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi', {
        fetchImpl: networkErrFetch as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ state: 'unavailable' });

    vi.useFakeTimers();
    try {
      const hangingFetch = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      });

      const promise = fetchServerStatus(
        'https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi',
        {
          timeoutMs: 2000,
          fetchImpl: hangingFetch as unknown as typeof fetch,
        },
      );

      await act(async () => {
        vi.advanceTimersByTime(2100);
      });

      await expect(promise).resolves.toEqual({ state: 'unavailable' });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('useServerStatus hook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches initial status and supports manual refresh', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ online: true, players: { online: 3, max: 20 } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ online: true, players: { online: 5, max: 20 } }),
      } as Response);

    const { result } = renderHook(() =>
      useServerStatus('https://api.mcstatus.io/v2/status/java/gaia.itsmau.fyi', {
        refreshIntervalMs: 0,
      }),
    );

    expect(result.current.status).toEqual({ state: 'checking' });

    await waitFor(() => {
      expect(result.current.status).toEqual({
        state: 'online',
        playersOnline: 3,
        playersMax: 20,
      });
    });

    act(() => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.status).toEqual({
        state: 'online',
        playersOnline: 5,
        playersMax: 20,
      });
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
