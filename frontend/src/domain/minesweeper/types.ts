export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameStatus = 'idle' | 'playing' | 'won' | 'lost';

export interface DifficultyConfig {
  readonly rows: number;
  readonly cols: number;
  readonly mines: number;
  readonly label: string;
}

export interface Cell {
  readonly row: number;
  readonly col: number;
  readonly hasMine: boolean;
  readonly isRevealed: boolean;
  readonly isFlagged: boolean;
  readonly adjacentMines: number;
  readonly isDetonated: boolean;
}

export interface GameState {
  readonly difficulty: Difficulty;
  readonly rows: number;
  readonly cols: number;
  readonly totalMines: number;
  readonly board: readonly (readonly Cell[])[];
  readonly status: GameStatus;
  readonly minesPlaced: boolean;
  readonly revealedSafeCount: number;
  readonly flaggedCount: number;
}
