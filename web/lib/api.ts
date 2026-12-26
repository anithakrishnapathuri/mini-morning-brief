import 'server-only';

export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  code: string;
  label: string;
  level: FlagLevel;
}

export interface Facts {
  close: number;
  dayChangePct: number;
  volumeRatio: number;
  high20: number;
  low20: number;
}

export interface StockBrief extends Instrument {
  status: 'ok' | 'not_enough_history' | 'no_trade';
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}

export interface Brief {
  date: string;
  latestDate: string;
  stocks: StockBrief[];
}

/** An error response from the API, with a message that is safe to show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const getInstruments = () => request<Instrument[]>('/instruments');
export const getWatchlist = () => request<Instrument[]>('/watchlist');

export function getBrief(date?: string): Promise<Brief> {
  return request<Brief>(date ? `/brief?${new URLSearchParams({ date })}` : '/brief');
}

export function addToWatchlist(symbol: string): Promise<{ symbol: string }> {
  return request('/watchlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });
}

export function removeFromWatchlist(symbol: string): Promise<void> {
  return request(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
}

async function request<Result>(path: string, init?: RequestInit): Promise<Result> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error('API_URL is not set');
  }
  // A pasted URL often ends in a slash, which would give "//brief".
  const response = await fetch(`${apiUrl.replace(/\/$/, '')}${path}`, { ...init, cache: 'no-store' });
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  return response.status === 204 ? (undefined as Result) : response.json();
}

async function readErrorMessage(response: Response): Promise<string> {
  const body: { message?: string | string[] } | null = await response.json().catch(() => null);
  return [body?.message ?? `The API returned status ${response.status}`].flat().join('. ');
}
