import type { Player } from '../../core/Player';
import type { Move } from '../../core/Move';
import type { GameState } from '../../core/GameState';
import type { GameEngine } from '../../core/GameType';

const ROWS = 6;
const COLS = 7;

function emptyBoard(): (Player | null)[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function lowestEmpty(board: (Player | null)[][], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === null) return r;
  return -1;
}

function checkWin(board: (Player | null)[][], p: Player): boolean {
  // horizontal
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++)
      if (board[r][c] === p && board[r][c+1] === p && board[r][c+2] === p && board[r][c+3] === p) return true;
  // vertical
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r <= ROWS - 4; r++)
      if (board[r][c] === p && board[r+1][c] === p && board[r+2][c] === p && board[r+3][c] === p) return true;
  // diag down-right
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c <= COLS - 4; c++)
      if (board[r][c] === p && board[r+1][c+1] === p && board[r+2][c+2] === p && board[r+3][c+3] === p) return true;
  // diag down-left
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 3; c < COLS; c++)
      if (board[r][c] === p && board[r+1][c-1] === p && board[r+2][c-2] === p && board[r+3][c-3] === p) return true;
  return false;
}

export class Connect4Rules implements GameEngine {
  readonly type = 'connect4' as const;

  createInitialState(): GameState {
    return { board: emptyBoard(), currentPlayer: 'P1', status: 'playing', winner: null, moveHistory: [] };
  }

  getLegalMoves(state: GameState): Move[] {
    if (state.status !== 'playing') return [];
    const moves: Move[] = [];
    for (let c = 0; c < COLS; c++) {
      const r = lowestEmpty(state.board, c);
      if (r >= 0) moves.push({ x: c, y: r, player: state.currentPlayer });
    }
    return moves;
  }

  applyMove(state: GameState, move: Move): GameState {
    const board = state.board.map(r => r.slice());
    board[move.y][move.x] = move.player;
    const history = [...state.moveHistory, move];
    const next: Player = move.player === 'P1' ? 'P2' : 'P1';
    return { board, currentPlayer: next, status: 'playing', winner: null, moveHistory: history };
  }

  checkStatus(state: GameState): GameState {
    const last = state.moveHistory[state.moveHistory.length - 1];
    if (last) {
      const p = last.player;
      if (checkWin(state.board, p)) return { ...state, status: 'win', winner: p };
    }
    const full = state.board.every(r => r.every(c => c !== null));
    if (full) return { ...state, status: 'draw', winner: null };
    return state;
  }

  evaluate(state: GameState, player: Player): number {
    if (state.status === 'win') {
      if (state.winner === player) return 100000;
      if (state.winner !== null) return -100000;
    }
    if (state.status === 'draw') return 0;
    // heuristic: center column preference + potential connections
    let score = 0;
    const centerCol = 3;
    for (let r = 0; r < ROWS; r++) if (state.board[r][centerCol] === player) score += 3;
    // count 2/3 in a row windows
    score += countWindows(state.board, player, 2) * 1;
    score += countWindows(state.board, player, 3) * 5;
    const opp = player === 'P1' ? 'P2' : 'P1';
    score -= countWindows(state.board, opp, 2) * 1;
    score -= countWindows(state.board, opp, 3) * 6;
    return score;
  }
}

function countWindows(board: (Player | null)[][], p: Player, need: number): number {
  let count = 0;
  const lines: (Player | null)[][] = [];
  // horizontal
  for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS - 4; c++) lines.push([board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]]);
  // vertical
  for (let c = 0; c < COLS; c++) for (let r = 0; r <= ROWS - 4; r++) lines.push([board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]]);
  // diag
  for (let r = 0; r <= ROWS - 4; r++) for (let c = 0; c <= COLS - 4; c++) lines.push([board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]]);
  for (let r = 0; r <= ROWS - 4; r++) for (let c = 3; c < COLS; c++) lines.push([board[r][c], board[r+1][c-1], board[r+2][c-2], board[r+3][c-3]]);
  for (const w of lines) {
    const pc = w.filter(x => x === p).length;
    const empty = w.filter(x => x === null).length;
    if (pc === need && empty === 4 - need) count++;
  }
  return count;
}