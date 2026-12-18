import { DIFFICULTY_ORDER, formatDurationMs } from '../domain/minesweeper';
import type { Difficulty } from '../domain/minesweeper';
import type { LeaderboardResponse } from '../api/client';
import styles from './Leaderboard.module.css';

interface LeaderboardProps {
  data: LeaderboardResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  selectedDifficulty: Difficulty;
  currentUsername: string;
  onSelectDifficulty: (difficulty: Difficulty) => void;
}

const TAB_LABELS: Record<Difficulty, string> = {
  easy: '5×5',
  medium: '10×10',
  hard: '15×15',
};

export function Leaderboard({
  data,
  isLoading,
  isError,
  selectedDifficulty,
  currentUsername,
  onSelectDifficulty,
}: LeaderboardProps) {
  const entries = data?.[selectedDifficulty] ?? [];

  return (
    <aside className={styles.panel} aria-label="Top 5 Leaderboard">
      <div className={styles.header}>
        <h2 className={styles.title}>Top 5 Fastest Players</h2>
        <div className={styles.tabs} role="tablist" aria-label="Leaderboard difficulty">
          {DIFFICULTY_ORDER.map((diff) => (
            <button
              key={diff}
              type="button"
              role="tab"
              aria-selected={selectedDifficulty === diff}
              className={`${styles.tab} ${selectedDifficulty === diff ? styles.tabActive : ''}`}
              onClick={() => onSelectDifficulty(diff)}
            >
              {TAB_LABELS[diff]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.body}>
        {isLoading && <p className={styles.statusText}>Loading rankings...</p>}
        {isError && (
          <p className={styles.errorText} role="alert">
            Could not load leaderboard.
          </p>
        )}
        {!isLoading && !isError && entries.length === 0 && (
          <p className={styles.statusText}>
            No completed games on {TAB_LABELS[selectedDifficulty]} yet. Be the first!
          </p>
        )}
        {!isLoading && !isError && entries.length > 0 && (
          <ol className={styles.list}>
            {entries.map((entry) => {
              const isMe = entry.username === currentUsername;
              return (
                <li
                  key={`${entry.rank}-${entry.username}`}
                  className={`${styles.row} ${isMe ? styles.rowCurrentUser : ''}`}
                >
                  <span
                    className={`${styles.rank} ${
                      entry.rank === 1
                        ? styles.rank1
                        : entry.rank === 2
                          ? styles.rank2
                          : entry.rank === 3
                            ? styles.rank3
                            : ''
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <span className={styles.username}>
                    {entry.username}
                    {isMe && <span className={styles.youTag}>you</span>}
                  </span>
                  <span className={styles.time}>{formatDurationMs(entry.duration_ms)}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </aside>
  );
}
