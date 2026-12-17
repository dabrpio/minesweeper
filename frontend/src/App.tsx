import { useEffect, useRef, useState } from 'react';
import { ApiError } from './api/client';
import { AuthForm } from './components/AuthForm';
import { Board } from './components/Board';
import { FlagIcon } from './components/Icons';
import { Leaderboard } from './components/Leaderboard';
import { createGame, revealCell, toggleFlag } from './domain/minesweeper';
import type { Difficulty, GameState } from './domain/minesweeper';
import {
  useCurrentUser,
  useLeaderboard,
  useLogout,
  useSubmitScore,
} from './hooks/useMinesweeperApi';
import styles from './App.module.css';

export function App() {
  const { data: user, isLoading: isAuthLoading } = useCurrentUser();
  const logoutMutation = useLogout();
  const submitScoreMutation = useSubmitScore();

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [leaderboardTab, setLeaderboardTab] = useState<Difficulty>('easy');
  const [game, setGame] = useState<GameState>(() => createGame('easy'));
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isPersonalBest, setIsPersonalBest] = useState<boolean>(false);
  const [scoreError, setScoreError] = useState<string | null>(null);

  const startedAtRef = useRef<number | null>(null);
  const gameInstanceIdRef = useRef<number>(1);
  const submittedInstanceIdRef = useRef<number | null>(null);

  const leaderboardQuery = useLeaderboard(Boolean(user));

  // Monotonic timer while actively playing
  useEffect(() => {
    if (game.status !== 'playing' || startedAtRef.current === null) {
      return;
    }
    const interval = window.setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedMs(performance.now() - startedAtRef.current);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [game.status]);

  function startFreshGame(nextDifficulty: Difficulty) {
    gameInstanceIdRef.current += 1;
    submittedInstanceIdRef.current = null;
    startedAtRef.current = null;
    setDifficulty(nextDifficulty);
    setLeaderboardTab(nextDifficulty);
    setGame(createGame(nextDifficulty));
    setElapsedMs(0);
    setIsPersonalBest(false);
    setScoreError(null);
  }

  function handleRevealCell(row: number, col: number) {
    const wasIdle = game.status === 'idle';
    const now = performance.now();

    const nextGame = revealCell(game, row, col);
    if (nextGame === game) return;

    if (wasIdle && nextGame.minesPlaced) {
      startedAtRef.current = now;
    }

    let finalElapsed = elapsedMs;
    if (nextGame.status === 'won' || nextGame.status === 'lost') {
      finalElapsed =
        startedAtRef.current !== null ? Math.max(1, performance.now() - startedAtRef.current) : 1;
      setElapsedMs(finalElapsed);
    }

    setGame(nextGame);

    if (
      nextGame.status === 'won' &&
      submittedInstanceIdRef.current !== gameInstanceIdRef.current
    ) {
      submittedInstanceIdRef.current = gameInstanceIdRef.current;
      setScoreError(null);
      submitScoreMutation.mutate(
        { difficulty: nextGame.difficulty, durationMs: finalElapsed },
        {
          onSuccess: (res) => {
            setIsPersonalBest(res.is_personal_best);
          },
          onError: (err) => {
            setScoreError(
              err instanceof ApiError ? err.message : 'Failed to save score to leaderboard.',
            );
          },
        },
      );
    }
  }

  function handleToggleFlag(row: number, col: number) {
    setGame((prev) => toggleFlag(prev, row, col));
  }

  if (isAuthLoading) {
    return (
      <main className={styles.loadingScreen}>
        <p className={styles.loadingText}>Loading Minesweeper...</p>
      </main>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className={styles.appShell}>
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <FlagIcon className={styles.brandIcon} />
          <span className={styles.brandName}>Minesweeper</span>
        </div>

        <div className={styles.userControls}>
          <span className={styles.userBadge}>
            Player: <strong>{user.username}</strong>
          </span>
          <button
            type="button"
            className={styles.logoutButton}
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className={styles.workspace}>
        <div className={styles.boardColumn}>
          <Board
            game={game}
            elapsedMs={elapsedMs}
            isPersonalBest={isPersonalBest}
            scoreError={scoreError}
            onSelectDifficulty={startFreshGame}
            onReset={() => startFreshGame(difficulty)}
            onRevealCell={handleRevealCell}
            onToggleFlag={handleToggleFlag}
          />
        </div>

        <Leaderboard
          data={leaderboardQuery.data}
          isLoading={leaderboardQuery.isLoading}
          isError={leaderboardQuery.isError}
          selectedDifficulty={leaderboardTab}
          currentUsername={user.username}
          onSelectDifficulty={setLeaderboardTab}
        />
      </main>
    </div>
  );
}
