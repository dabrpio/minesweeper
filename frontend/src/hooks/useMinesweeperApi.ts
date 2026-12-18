import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, authApi, scoresApi } from '../api/client';
import type { User } from '../api/client';
import type { Difficulty } from '../domain/minesweeper';

export const QUERY_KEYS = {
  me: ['auth', 'me'] as const,
  leaderboard: ['leaderboard'] as const,
};

export function useCurrentUser() {
  return useQuery<User | null>({
    queryKey: QUERY_KEYS.me,
    queryFn: async () => {
      try {
        return await authApi.getMe();
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          return null;
        }
        throw err;
      }
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) =>
      authApi.login(username, password),
    onSuccess: (user) => {
      queryClient.setQueryData(QUERY_KEYS.me, user);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) =>
      authApi.register(username, password),
    onSuccess: (user) => {
      queryClient.setQueryData(QUERY_KEYS.me, user);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.setQueryData(QUERY_KEYS.me, null);
      queryClient.removeQueries({ queryKey: QUERY_KEYS.leaderboard });
    },
  });
}

export function useLeaderboard(enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.leaderboard,
    queryFn: () => scoresApi.getLeaderboard(),
    enabled,
  });
}

export function useSubmitScore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ difficulty, durationMs }: { difficulty: Difficulty; durationMs: number }) =>
      scoresApi.submitScore(difficulty, durationMs),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
    },
  });
}
