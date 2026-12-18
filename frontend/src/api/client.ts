import type { Difficulty } from '../domain/minesweeper';

export interface User {
  id: number;
  username: string;
}

export interface ScoreSubmissionResponse {
  id: number;
  difficulty: Difficulty;
  duration_ms: number;
  created_at: string;
  is_personal_best: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  duration_ms: number;
  created_at: string;
}

export interface LeaderboardResponse {
  easy: LeaderboardEntry[];
  medium: LeaderboardEntry[];
  hard: LeaderboardEntry[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (method !== 'GET' && method !== 'HEAD') {
    let csrfToken = getCookie('csrftoken');
    if (!csrfToken) {
      await fetch('/api/auth/csrf/', { credentials: 'include' });
      csrfToken = getCookie('csrftoken');
    }
    if (csrfToken) {
      headers.set('X-CSRFToken', csrfToken);
    }
  }

  const response = await fetch(path, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    let fieldErrors: Record<string, string[]> = {};
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        detail = data.detail;
      }
      if (data?.errors && typeof data.errors === 'object') {
        fieldErrors = data.errors as Record<string, string[]>;
        const firstFieldMsg = Object.values(fieldErrors).flat()[0];
        if (firstFieldMsg && detail.startsWith('Request failed')) {
          detail = firstFieldMsg;
        }
      }
    } catch {
      // Non-JSON error body
    }
    throw new ApiError(response.status, detail, fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const authApi = {
  async ensureCsrf(): Promise<void> {
    await fetch('/api/auth/csrf/', { credentials: 'include' });
  },
  getMe(): Promise<User> {
    return request<User>('/api/auth/me/');
  },
  register(username: string, password: string): Promise<User> {
    return request<User>('/api/auth/register/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  login(username: string, password: string): Promise<User> {
    return request<User>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  async logout(): Promise<void> {
    await request('/api/auth/logout/', { method: 'POST' });
  },
};

export const scoresApi = {
  submitScore(difficulty: Difficulty, durationMs: number): Promise<ScoreSubmissionResponse> {
    return request<ScoreSubmissionResponse>('/api/scores/', {
      method: 'POST',
      body: JSON.stringify({
        difficulty,
        duration_ms: Math.max(1, Math.round(durationMs)),
      }),
    });
  },
  getLeaderboard(): Promise<LeaderboardResponse> {
    return request<LeaderboardResponse>('/api/leaderboard/');
  },
};
