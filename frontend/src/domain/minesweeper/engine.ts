import type { Cell, Difficulty, DifficultyConfig, GameState } from './types';

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: { rows: 5, cols: 5, mines: 3, label: 'Easy (5×5)' },
  medium: { rows: 10, cols: 10, mines: 16, label: 'Medium (10×10)' },
  hard: { rows: 15, cols: 15, mines: 45, label: 'Hard (15×15)' },
};

export const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];

const NEIGHBOR_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

function isInBounds(rows: number, cols: number, r: number, c: number): boolean {
  return r >= 0 && r < rows && c >= 0 && c < cols;
}

function cloneBoard(board: readonly (readonly Cell[])[]): Cell[][] {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function createGame(difficulty: Difficulty): GameState {
  const { rows, cols, mines } = DIFFICULTY_CONFIGS[difficulty];
  const board: Cell[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        row: r,
        col: c,
        hasMine: false,
        isRevealed: false,
        isFlagged: false,
        adjacentMines: 0,
        isDetonated: false,
      });
    }
    board.push(row);
  }

  return {
    difficulty,
    rows,
    cols,
    totalMines: mines,
    board,
    status: 'idle',
    minesPlaced: false,
    revealedSafeCount: 0,
    flaggedCount: 0,
  };
}

function placeMines(
  board: Cell[][],
  rows: number,
  cols: number,
  totalMines: number,
  safeRow: number,
  safeCol: number,
  rng: () => number,
): void {
  const candidates: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === safeRow && c === safeCol) continue;
      candidates.push([r, c]);
    }
  }

  // Fisher-Yates partial shuffle for uniform mine distribution
  for (let i = 0; i < totalMines; i++) {
    const j = i + Math.floor(rng() * (candidates.length - i));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
    const [mr, mc] = candidates[i];
    board[mr][mc] = { ...board[mr][mc], hasMine: true };
  }

  // Compute adjacent mine counts
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = 0;
      for (const [dr, dc] of NEIGHBOR_OFFSETS) {
        const nr = r + dr;
        const nc = c + dc;
        if (isInBounds(rows, cols, nr, nc) && board[nr][nc].hasMine) {
          count++;
        }
      }
      board[r][c] = { ...board[r][c], adjacentMines: count };
    }
  }
}

export function revealCell(
  state: GameState,
  row: number,
  col: number,
  rng: () => number = Math.random,
): GameState {
  if (state.status === 'won' || state.status === 'lost') {
    return state;
  }
  if (!isInBounds(state.rows, state.cols, row, col)) {
    return state;
  }

  const target = state.board[row][col];
  // Flagged cells and already-revealed cells (no chording) are no-ops
  if (target.isFlagged || target.isRevealed) {
    return state;
  }

  const nextBoard = cloneBoard(state.board);
  let minesPlaced = state.minesPlaced;

  if (!minesPlaced) {
    placeMines(nextBoard, state.rows, state.cols, state.totalMines, row, col, rng);
    minesPlaced = true;
  }

  // Loss condition: clicked a mine
  if (nextBoard[row][col].hasMine) {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = nextBoard[r][c];
        if (cell.hasMine) {
          nextBoard[r][c] = {
            ...cell,
            isRevealed: true,
            isDetonated: r === row && c === col,
          };
        }
      }
    }
    return {
      ...state,
      board: nextBoard,
      status: 'lost',
      minesPlaced,
    };
  }

  // Iterative BFS flood-fill starting from (row, col)
  let revealedSafeCount = state.revealedSafeCount;
  const queue: Array<[number, number]> = [[row, col]];

  while (queue.length > 0) {
    const [cr, cc] = queue.shift()!;
    const current = nextBoard[cr][cc];
    if (current.isRevealed || current.isFlagged || current.hasMine) {
      continue;
    }

    nextBoard[cr][cc] = { ...current, isRevealed: true };
    revealedSafeCount++;

    if (current.adjacentMines === 0) {
      for (const [dr, dc] of NEIGHBOR_OFFSETS) {
        const nr = cr + dr;
        const nc = cc + dc;
        if (isInBounds(state.rows, state.cols, nr, nc)) {
          const neighbor = nextBoard[nr][nc];
          if (!neighbor.isRevealed && !neighbor.isFlagged && !neighbor.hasMine) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }

  const totalSafeCells = state.rows * state.cols - state.totalMines;
  if (revealedSafeCount >= totalSafeCells) {
    let flaggedCount = state.flaggedCount;
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = nextBoard[r][c];
        if (cell.hasMine && !cell.isFlagged) {
          nextBoard[r][c] = { ...cell, isFlagged: true };
          flaggedCount++;
        }
      }
    }
    return {
      ...state,
      board: nextBoard,
      status: 'won',
      minesPlaced,
      revealedSafeCount,
      flaggedCount,
    };
  }

  return {
    ...state,
    board: nextBoard,
    status: 'playing',
    minesPlaced,
    revealedSafeCount,
  };
}

export function toggleFlag(state: GameState, row: number, col: number): GameState {
  if (state.status === 'won' || state.status === 'lost') {
    return state;
  }
  if (!isInBounds(state.rows, state.cols, row, col)) {
    return state;
  }

  const target = state.board[row][col];
  if (target.isRevealed) {
    return state;
  }

  const nextBoard = cloneBoard(state.board);
  const nextFlagged = !target.isFlagged;
  nextBoard[row][col] = { ...target, isFlagged: nextFlagged };

  return {
    ...state,
    board: nextBoard,
    flaggedCount: state.flaggedCount + (nextFlagged ? 1 : -1),
  };
}

export function getRemainingMines(state: GameState): number {
  return state.totalMines - state.flaggedCount;
}

export function formatTimerDisplay(elapsedMs: number): string {
  const seconds = Math.max(0, Math.min(999, Math.floor(elapsedMs / 1000)));
  return String(seconds).padStart(3, '0');
}

export function formatDurationMs(durationMs: number): string {
  const safeMs = Math.max(0, durationMs);
  const totalSeconds = safeMs / 1000;
  if (totalSeconds < 60) {
    return `${totalSeconds.toFixed(2)}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = (totalSeconds % 60).toFixed(2).padStart(5, '0');
  return `${minutes}:${remainingSeconds}`;
}
