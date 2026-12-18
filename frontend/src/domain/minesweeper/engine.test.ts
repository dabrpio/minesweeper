import { describe, expect, it } from 'vitest';
import {
  DIFFICULTY_CONFIGS,
  createGame,
  formatDurationMs,
  formatTimerDisplay,
  getRemainingMines,
  revealCell,
  toggleFlag,
} from './engine';
import type { Cell, Difficulty, GameState } from './types';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCustomBoard(
  rows: number,
  cols: number,
  mineCoords: Array<[number, number]>,
  difficulty: Difficulty = 'easy',
): GameState {
  const mineSet = new Set(mineCoords.map(([r, c]) => `${r},${c}`));
  const board: Cell[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < cols; c++) {
      let adjacentMines = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (mineSet.has(`${r + dr},${c + dc}`)) adjacentMines++;
        }
      }
      row.push({
        row: r,
        col: c,
        hasMine: mineSet.has(`${r},${c}`),
        isRevealed: false,
        isFlagged: false,
        adjacentMines,
        isDetonated: false,
      });
    }
    board.push(row);
  }
  return {
    difficulty,
    rows,
    cols,
    totalMines: mineCoords.length,
    board,
    status: 'playing',
    minesPlaced: true,
    revealedSafeCount: 0,
    flaggedCount: 0,
  };
}

describe('Minesweeper Pure Domain Engine', () => {
  it('REQ-GAME-01: initializes exact dimensions and mine counts for easy, medium, and hard presets', () => {
    const easy = createGame('easy');
    expect(easy.rows).toBe(5);
    expect(easy.cols).toBe(5);
    expect(easy.totalMines).toBe(3);
    expect(easy.board).toHaveLength(5);
    expect(easy.board[0]).toHaveLength(5);
    expect(easy.status).toBe('idle');
    expect(easy.minesPlaced).toBe(false);

    const medium = createGame('medium');
    expect(medium.rows).toBe(10);
    expect(medium.cols).toBe(10);
    expect(medium.totalMines).toBe(16);

    const hard = createGame('hard');
    expect(hard.rows).toBe(15);
    expect(hard.cols).toBe(15);
    expect(hard.totalMines).toBe(45);

    expect(DIFFICULTY_CONFIGS.easy).toEqual({ rows: 5, cols: 5, mines: 3, label: 'Easy (5×5)' });
  });

  it('REQ-GAME-02: first click is never a mine, places exact mines, computes neighbor counts, and transitions to playing', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const initial = createGame('easy');
      const next = revealCell(initial, 2, 2, createSeededRng(seed));

      // Immutability check
      expect(initial.minesPlaced).toBe(false);
      expect(initial.status).toBe('idle');

      expect(next.minesPlaced).toBe(true);
      expect(next.board[2][2].hasMine).toBe(false);
      expect(next.board[2][2].isRevealed).toBe(true);
      expect(['playing', 'won']).toContain(next.status);

      const placedMines = next.board.flat().filter((cell) => cell.hasMine).length;
      expect(placedMines).toBe(3);

      // Verify every cell's adjacentMines matches manual count
      for (let r = 0; r < next.rows; r++) {
        for (let c = 0; c < next.cols; c++) {
          let manual = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < next.rows && nc >= 0 && nc < next.cols && next.board[nr][nc].hasMine) {
                manual++;
              }
            }
          }
          expect(next.board[r][c].adjacentMines).toBe(manual);
        }
      }
    }
  });

  it('REQ-GAME-03: zero-adjacent reveal flood-fills connected zeros and numbered border; flagged and already-revealed clicks (no chording) are no-ops', () => {
    // 5x5 board with a single mine at (4,4) so (0,0) flood-fills everything except (4,4)
    const state = buildCustomBoard(5, 5, [
      [4, 4],
      [4, 3],
      [3, 4],
    ]);

    const afterFlood = revealCell(state, 0, 0);
    expect(afterFlood.board[0][0].isRevealed).toBe(true);
    expect(afterFlood.board[0][0].adjacentMines).toBe(0);
    // Bordering numbered cell (3,3) should be revealed, mines must stay hidden
    expect(afterFlood.board[3][3].isRevealed).toBe(true);
    expect(afterFlood.board[3][3].adjacentMines).toBe(3);
    expect(afterFlood.board[4][4].isRevealed).toBe(false);
    expect(afterFlood.board[4][3].isRevealed).toBe(false);
    expect(afterFlood.board[3][4].isRevealed).toBe(false);

    // Flagging a hidden cell blocks left-click reveal
    const board2 = buildCustomBoard(5, 5, [[0, 0]]);
    const flagged = toggleFlag(board2, 0, 1);
    const clickedFlagged = revealCell(flagged, 0, 1);
    expect(clickedFlagged.board[0][1].isRevealed).toBe(false);
    expect(clickedFlagged).toBe(flagged);

    // Chording explicitly disabled: clicking a satisfied revealed number does NOT reveal neighbors
    const board3 = buildCustomBoard(3, 3, [[0, 0]]);
    const step1 = revealCell(board3, 0, 1); // number 1
    expect(step1.board[0][1].isRevealed).toBe(true);
    expect(step1.board[0][1].adjacentMines).toBe(1);
    const step2 = toggleFlag(step1, 0, 0); // flag the only neighbor mine
    const step3 = revealCell(step2, 0, 1); // click the satisfied '1' -> must be no-op
    expect(step3).toBe(step2);
    expect(step3.board[1][1].isRevealed).toBe(false);
  });

  it('REQ-GAME-04: toggleFlag switches between flagged and unflagged (2-state only), updates remaining mines, and ignores revealed cells', () => {
    const initial = createGame('easy');
    expect(getRemainingMines(initial)).toBe(3);

    const flagged = toggleFlag(initial, 1, 1);
    expect(flagged.board[1][1].isFlagged).toBe(true);
    expect(flagged.flaggedCount).toBe(1);
    expect(getRemainingMines(flagged)).toBe(2);

    const unflagged = toggleFlag(flagged, 1, 1);
    expect(unflagged.board[1][1].isFlagged).toBe(false);
    expect(unflagged.flaggedCount).toBe(0);
    expect(getRemainingMines(unflagged)).toBe(3);

    // Flagging an already-revealed cell is a no-op
    const playing = revealCell(initial, 0, 0, createSeededRng(42));
    const afterFlagRevealed = toggleFlag(playing, 0, 0);
    expect(afterFlagRevealed).toBe(playing);
    expect(afterFlagRevealed.board[0][0].isFlagged).toBe(false);
  });

  it('REQ-GAME-05: revealing a mine triggers loss, reveals all mines, marks detonated cell, and locks further moves', () => {
    const state = buildCustomBoard(3, 3, [
      [0, 0],
      [2, 2],
    ]);
    // Place a wrong flag on (0, 2)
    const withWrongFlag = toggleFlag(state, 0, 2);
    const lost = revealCell(withWrongFlag, 0, 0);

    expect(lost.status).toBe('lost');
    expect(lost.board[0][0].isRevealed).toBe(true);
    expect(lost.board[0][0].isDetonated).toBe(true);
    expect(lost.board[2][2].isRevealed).toBe(true);
    expect(lost.board[2][2].isDetonated).toBe(false);
    // Wrong flag stays flagged so UI can highlight it
    expect(lost.board[0][2].isFlagged).toBe(true);

    // Further moves are ignored after loss
    expect(revealCell(lost, 1, 1)).toBe(lost);
    expect(toggleFlag(lost, 1, 1)).toBe(lost);
  });

  it('REQ-GAME-05: revealing all safe cells triggers win, auto-flags remaining mines, and locks further moves', () => {
    const state = buildCustomBoard(3, 3, [[0, 0]]);
    // Revealing (2, 2) has 0 adjacent mines -> flood-fills all 8 safe cells in one click
    const won = revealCell(state, 2, 2);

    expect(won.status).toBe('won');
    expect(won.revealedSafeCount).toBe(8);
    expect(won.board[0][0].hasMine).toBe(true);
    expect(won.board[0][0].isFlagged).toBe(true);
    expect(getRemainingMines(won)).toBe(0);

    // Further moves are ignored after win
    expect(revealCell(won, 0, 0)).toBe(won);
    expect(toggleFlag(won, 0, 0)).toBe(won);
  });

  it('REQ-GAME-06: timer formatting helpers produce 000-padded seconds and human-readable durations', () => {
    expect(formatTimerDisplay(0)).toBe('000');
    expect(formatTimerDisplay(7420)).toBe('007');
    expect(formatTimerDisplay(125900)).toBe('125');
    expect(formatTimerDisplay(1500000)).toBe('999');

    expect(formatDurationMs(7420)).toBe('7.42s');
    expect(formatDurationMs(65300)).toBe('1:05.30');
  });
});
