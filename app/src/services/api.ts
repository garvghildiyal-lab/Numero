import type {
  BotDifficulty,
  GameDefinition,
  GameId,
  MatchSummary,
  RoundOutcome,
  StartMatchInput,
  SubmittedAnswerValue,
} from '@numera/shared';
import { Platform } from 'react-native';

declare const process: {
  env: {
    EXPO_PUBLIC_API_URL?: string;
  };
};

function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.trim()) {
    return fromEnv.replace(/\/+$/, '');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:4000/api/v1`;
  }
  return 'http://localhost:4000/api/v1';
}

const API_BASE = resolveBaseUrl();
const HEALTH_URL = API_BASE.endsWith('/api/v1')
  ? `${API_BASE.slice(0, -'/api/v1'.length)}/health`
  : '/health';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  postgres: boolean;
  redis: boolean;
  timestamp: string;
}

export interface RecentMatchRow {
  matchId: string;
  gameId: GameId;
  category: string;
  mode: string;
  botDifficulty: BotDifficulty | null;
  status: string;
  score: number;
  opponentScore: number | null;
  correctCount: number;
  totalRounds: number;
  won: boolean;
  xpEarned: number;
  startedAt: string;
}

export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_OFFLINE',
      'Cannot reach the Numera arena server. Check your connection and retry.'
    );
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const errObj = body?.error as { code?: string; message?: string } | undefined;
    throw new ApiClientError(
      res.status,
      errObj?.code ?? 'REQUEST_FAILED',
      errObj?.message ?? `Request failed (${res.status}).`
    );
  }

  return body as T;
}

export const api = {
  getHealth: () => requestJson<HealthResponse>(HEALTH_URL),
  getGames: () => requestJson<{ games: GameDefinition[] }>(`${API_BASE}/games`),
  listMatches: (limit = 10) =>
    requestJson<{ matches: RecentMatchRow[] }>(`${API_BASE}/matches?limit=${limit}`),
  startMatch: (input: StartMatchInput) =>
    requestJson<{ match: MatchSummary }>(`${API_BASE}/matches`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getMatch: (matchId: string) =>
    requestJson<{ match: MatchSummary }>(`${API_BASE}/matches/${matchId}`),
  submitRound: (matchId: string, roundIndex: number, answer: SubmittedAnswerValue) =>
    requestJson<{ outcome: RoundOutcome; match: MatchSummary }>(
      `${API_BASE}/matches/${matchId}/submit`,
      {
        method: 'POST',
        body: JSON.stringify({ roundIndex, answer }),
      }
    ),
  getMatchReview: (matchId: string) =>
    requestJson<{ match: MatchSummary }>(`${API_BASE}/matches/${matchId}/review`),
};
