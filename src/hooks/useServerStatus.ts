import { useCallback, useEffect, useRef, useState } from 'react';
import { type ServerStatus, fetchServerStatus } from '../telemetry/serverStatus';

export interface UseServerStatusOptions {
  refreshIntervalMs?: number;
  timeoutMs?: number;
}

const DEFAULT_REFRESH_INTERVAL_MS = 60_000;

export function useServerStatus(
  statusUrl: string,
  options: UseServerStatusOptions = {},
): {
  status: ServerStatus;
  refresh: () => void;
} {
  const { refreshIntervalMs = DEFAULT_REFRESH_INTERVAL_MS, timeoutMs } = options;
  const [status, setStatus] = useState<ServerStatus>({ state: 'checking' });
  const abortRef = useRef<AbortController | null>(null);
  const lastFetchedAtRef = useRef<number>(0);

  const loadStatus = useCallback(
    (showChecking: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      lastFetchedAtRef.current = Date.now();

      if (showChecking) {
        setStatus({ state: 'checking' });
      }

      void fetchServerStatus(statusUrl, {
        signal: controller.signal,
        timeoutMs,
      }).then((next) => {
        if (!controller.signal.aborted) {
          setStatus(next);
        }
      });
    },
    [statusUrl, timeoutMs],
  );

  useEffect(() => {
    loadStatus(true);

    const intervalId =
      refreshIntervalMs > 0
        ? window.setInterval(() => {
            // Pause periodic telemetry polling while the browser tab is hidden
            if (typeof document !== 'undefined' && document.hidden) {
              return;
            }
            loadStatus(false);
          }, refreshIntervalMs)
        : undefined;

    function handleVisibilityChange() {
      if (
        refreshIntervalMs > 0 &&
        !document.hidden &&
        Date.now() - lastFetchedAtRef.current >= refreshIntervalMs
      ) {
        loadStatus(false);
      }
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      abortRef.current?.abort();
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [loadStatus, refreshIntervalMs]);

  const refresh = useCallback(() => {
    loadStatus(true);
  }, [loadStatus]);

  return { status, refresh };
}
