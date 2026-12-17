import type { CSSProperties, MouseEvent } from 'react';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  formatDurationMs,
  formatTimerDisplay,
  getRemainingMines,
} from '../domain/minesweeper';
import type { Cell, Difficulty, GameState } from '../domain/minesweeper';
import { FlagIcon, MineIcon, ResetIcon, StopwatchIcon } from './Icons';
import styles from './Board.module.css';

interface BoardProps {
  game: GameState;
  elapsedMs: number;
  isPersonalBest: boolean;
  scoreError: string | null;
  onSelectDifficulty: (difficulty: Difficulty) => void;
  onReset: () => void;
  onRevealCell: (row: number, col: number) => void;
  onToggleFlag: (row: number, col: number) => void;
}

const NUMBER_CLASS: Record<number, string> = {
  1: styles.num1,
  2: styles.num2,
  3: styles.num3,
  4: styles.num4,
  5: styles.num5,
  6: styles.num6,
  7: styles.num7,
  8: styles.num8,
};

function getCellAriaLabel(cell: Cell, status: GameState['status']): string {
  const base = `Row ${cell.row + 1}, Column ${cell.col + 1}`;
  if (cell.isRevealed) {
    if (cell.hasMine) return `${base}, mine`;
    if (cell.adjacentMines === 0) return `${base}, empty`;
    return `${base}, ${cell.adjacentMines} adjacent ${cell.adjacentMines === 1 ? 'mine' : 'mines'}`;
  }
  if (cell.isFlagged) {
    if (status === 'lost' && !cell.hasMine) return `${base}, wrong flag`;
    return `${base}, flagged`;
  }
  return `${base}, hidden`;
}

export function Board({
  game,
  elapsedMs,
  isPersonalBest,
  scoreError,
  onSelectDifficulty,
  onReset,
  onRevealCell,
  onToggleFlag,
}: BoardProps) {
  const remainingMines = getRemainingMines(game);
  const timerText = formatTimerDisplay(elapsedMs);
  const isFinished = game.status === 'won' || game.status === 'lost';

  function handleContextMenu(e: MouseEvent, row: number, col: number) {
    e.preventDefault();
    onToggleFlag(row, col);
  }

  function getContourClasses(row: number, col: number): string {
    const classes: string[] = [];
    const { board, rows, cols } = game;
    if (row > 0 && !board[row - 1][col].isRevealed) classes.push(styles.contourTop);
    if (row < rows - 1 && !board[row + 1][col].isRevealed) classes.push(styles.contourBottom);
    if (col > 0 && !board[row][col - 1].isRevealed) classes.push(styles.contourLeft);
    if (col < cols - 1 && !board[row][col + 1].isRevealed) classes.push(styles.contourRight);
    return classes.join(' ');
  }

  const gridStyle = {
    '--board-cols': game.cols,
  } as CSSProperties;

  return (
    <section
      className={styles.boardCard}
      aria-label="Minesweeper board"
      data-difficulty={game.difficulty}
    >
      <header className={styles.header}>
        <select
          aria-label="Difficulty"
          className={styles.difficultySelect}
          value={game.difficulty}
          onChange={(e) => onSelectDifficulty(e.target.value as Difficulty)}
        >
          {DIFFICULTY_ORDER.map((diff) => (
            <option key={diff} value={diff}>
              {DIFFICULTY_CONFIGS[diff].label}
            </option>
          ))}
        </select>

        <div className={styles.hud}>
          <div className={styles.hudItem} title="Remaining mines">
            <FlagIcon className={styles.hudIcon} />
            <span className={styles.hudValue} data-testid="mine-counter">
              {remainingMines}
            </span>
          </div>

          <div className={styles.hudItem} title="Elapsed time">
            <StopwatchIcon className={styles.hudIcon} />
            <span className={styles.hudValue} data-testid="timer-display">
              {timerText}
            </span>
          </div>
        </div>

        <button
          type="button"
          className={styles.resetButton}
          onClick={onReset}
          aria-label="New Game"
          title="New Game"
        >
          <ResetIcon className={styles.resetIcon} />
        </button>
      </header>

      <div className={styles.gridWrapper}>
        <div
          className={`${styles.grid} ${styles[`grid_${game.difficulty}`]}`}
          style={gridStyle}
          role="grid"
          aria-label={`${DIFFICULTY_CONFIGS[game.difficulty].label} Minesweeper grid`}
        >
          {game.board.map((row) =>
            row.map((cell) => {
              const isLight = (cell.row + cell.col) % 2 === 0;
              const isWrongFlag = game.status === 'lost' && cell.isFlagged && !cell.hasMine;

              let tileClass = isLight ? styles.hiddenLight : styles.hiddenDark;
              if (cell.isRevealed) {
                if (cell.isDetonated) {
                  tileClass = styles.detonated;
                } else {
                  tileClass = `${isLight ? styles.revealedLight : styles.revealedDark} ${getContourClasses(cell.row, cell.col)}`;
                }
              }

              return (
                <button
                  key={`${cell.row}-${cell.col}`}
                  type="button"
                  className={`${styles.cell} ${tileClass} ${
                    cell.isRevealed && !cell.hasMine && cell.adjacentMines > 0
                      ? NUMBER_CLASS[cell.adjacentMines]
                      : ''
                  }`}
                  aria-label={getCellAriaLabel(cell, game.status)}
                  onClick={() => onRevealCell(cell.row, cell.col)}
                  onContextMenu={(e) => handleContextMenu(e, cell.row, cell.col)}
                  disabled={isFinished}
                >
                  {cell.isRevealed && cell.hasMine && <MineIcon className={styles.cellIcon} />}
                  {cell.isRevealed && !cell.hasMine && cell.adjacentMines > 0 && (
                    <span className={styles.cellNumber}>{cell.adjacentMines}</span>
                  )}
                  {!cell.isRevealed && cell.isFlagged && (
                    <span className={isWrongFlag ? styles.wrongFlag : styles.flagWrap}>
                      <FlagIcon className={styles.cellIcon} />
                    </span>
                  )}
                </button>
              );
            }),
          )}
        </div>

        {isFinished && (
          <div className={styles.overlay} role="status" aria-live="polite">
            <div className={styles.outcomeCard}>
              <h2
                className={`${styles.outcomeTitle} ${
                  game.status === 'won' ? styles.outcomeWin : styles.outcomeLoss
                }`}
              >
                {game.status === 'won' ? 'You Win!' : 'Game Over'}
              </h2>
              <p className={styles.outcomeTime}>
                Time: <strong>{formatDurationMs(elapsedMs)}</strong>
              </p>
              {game.status === 'won' && isPersonalBest && (
                <p className={styles.personalBestBadge}>New Personal Best!</p>
              )}
              {scoreError && <p className={styles.scoreError}>{scoreError}</p>}
              <button type="button" className={styles.playAgainButton} onClick={onReset}>
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className={styles.hintBar}>
        <span>Left-click: reveal</span>
        <span>Right-click: flag mine</span>
      </footer>
    </section>
  );
}
