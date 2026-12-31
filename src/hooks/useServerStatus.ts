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

  const loadStatus = useCallback(
    (showChecking: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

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
            loadStatus(false);
          }, refreshIntervalMs)
        : undefined;

    return () => {
      abortRef.current?.abort();
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [loadStatus, refreshIntervalMs]);

  const refresh = useCallback(() => {
    loadStatus(true);
  }, [loadStatus]);

  return { status, refresh };
}
