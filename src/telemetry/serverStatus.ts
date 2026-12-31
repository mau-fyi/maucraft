export type ServerStatus =
  | { state: 'checking' }
  | {
      state: 'online';
      playersOnline: number;
      playersMax: number;
      version?: string;
    }
  | { state: 'offline' }
  | { state: 'unavailable' };

export type ResolvedServerStatus = Exclude<ServerStatus, { state: 'checking' }>;

export interface FetchServerStatusOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 6000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseMcStatusPayload(payload: unknown): ResolvedServerStatus {
  if (!isRecord(payload) || typeof payload.online !== 'boolean') {
    return { state: 'unavailable' };
  }

  if (!payload.online) {
    return { state: 'offline' };
  }

  if (!isRecord(payload.players)) {
    return { state: 'unavailable' };
  }

  const playersOnline = payload.players.online;
  const playersMax = payload.players.max;
  if (
    typeof playersOnline !== 'number' ||
    !Number.isFinite(playersOnline) ||
    playersOnline < 0 ||
    typeof playersMax !== 'number' ||
    !Number.isFinite(playersMax) ||
    playersMax < 0
  ) {
    return { state: 'unavailable' };
  }

  let version: string | undefined;
  if (isRecord(payload.version)) {
    if (typeof payload.version.name_clean === 'string' && payload.version.name_clean.length > 0) {
      version = payload.version.name_clean;
    } else if (
      typeof payload.version.name_raw === 'string' &&
      payload.version.name_raw.length > 0
    ) {
      version = payload.version.name_raw;
    }
  }

  return {
    state: 'online',
    playersOnline: Math.floor(playersOnline),
    playersMax: Math.floor(playersMax),
    ...(version ? { version } : {}),
  };
}

export async function fetchServerStatus(
  statusUrl: string,
  options: FetchServerStatusOptions = {},
): Promise<ResolvedServerStatus> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, fetchImpl = globalThis.fetch } = options;
  if (typeof fetchImpl !== 'function') {
    return { state: 'unavailable' };
  }

  const controller = new AbortController();
  const handleExternalAbort = () => controller.abort();

  if (signal?.aborted) {
    return { state: 'unavailable' };
  }
  signal?.addEventListener('abort', handleExternalAbort, { once: true });

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(statusUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      return { state: 'unavailable' };
    }

    const data: unknown = await response.json();
    return parseMcStatusPayload(data);
  } catch {
    return { state: 'unavailable' };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', handleExternalAbort);
  }
}
