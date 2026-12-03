import type { Player } from '../../core/Player';
import type { Move } from '../../core/Move';
import type { GameState } from '../../core/GameState';
import type { GameEngine } from '../../core/GameType';

const SIZE = 8;
const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] as const;

const WEIGHTS: number[][] = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [10, -2, -1, -1, -1, -1, -2, 10],
  [5, -2, -1, -1, -1, -1, -2, 5],
  [5, -2, -1, -1, -1, -1, -2, 5],
  [10, -2, -1, -1, -1, -1, -2, 10],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
];

function emptyBoard(): (Player | null)[][] {
  const b = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  b[3][3] = 'P2'; b[3][4] = 'P1';
  b[4][3] = 'P1'; b[4][4] = 'P2';
  return b;
}

function legalMovesFor(board: (Player | null)[][], player: Player): Move[] {
  const moves: Move[] = [];
  const opp = player === 'P1' ? 'P2' : 'P1';
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (board[y][x] !== null) continue;
      let ok = false;
      for (const [dx, dy] of DIRS) {
        let nx = x + dx, ny = y + dy;
        let foundOpp = false;
        while (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && board[ny][nx] === opp) {
          foundOpp = true; nx += dx; ny += dy;
        }
        if (foundOpp && nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && board[ny][nx] === player) { ok = true; break; }
      }
      if (ok) moves.push({ x, y, player });
    }
  }
  return moves;
}

function applyAt(board: (Player | null)[][], move: Move): (Player | null)[][] {
  const b = board.map(r => r.slice());
  const p = move.player;
  const opp = p === 'P1' ? 'P2' : 'P1';
  b[move.y][move.x] = p;
  for (const [dx, dy] of DIRS) {
    let nx = move.x + dx, ny = move.y + dy;
    const toFlip: [number, number][] = [];
    while (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && b[ny][nx] === opp) {
      toFlip.push([nx, ny]); nx += dx; ny += dy;
    }
    if (toFlip.length > 0 && nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && b[ny][nx] === p) {
      for (const [fx, fy] of toFlip) b[fy][fx] = p;
    }
  }
  return b;
}

function countPieces(board: (Player | null)[][]): { p1: number; p2: number } {
  let p1 = 0, p2 = 0;
  for (const r of board) for (const c of r) { if (c === 'P1') p1++; else if (c === 'P2') p2++; }
  return { p1, p2 };
}

export class ReversiRules implements GameEngine {
  readonly type = 'reversi' as const;

  createInitialState(): GameState {
    return { board: emptyBoard(), currentPlayer: 'P1', status: 'playing', winner: null, moveHistory: [] };
  }

  getLegalMoves(state: GameState): Move[] {
    if (state.status !== 'playing') return [];
    return legalMovesFor(state.board, state.currentPlayer);
  }

  applyMove(state: GameState, move: Move): GameState {
    const board = applyAt(state.board, move);
    const history = [...state.moveHistory, move];
    const next: Player = move.player === 'P1' ? 'P2' : 'P1';
    return { board, currentPlayer: next, status: 'playing', winner: null, moveHistory: history };
  }

  checkStatus(state: GameState): GameState {
    const cur = state.currentPlayer;
    const curMoves = legalMovesFor(state.board, cur);
    if (curMoves.length > 0) return state;
    const other: Player = cur === 'P1' ? 'P2' : 'P1';
    const otherMoves = legalMovesFor(state.board, other);
    if (otherMoves.length > 0) {
      return { ...state, currentPlayer: other };
    }
    // terminal
    const { p1, p2 } = countPieces(state.board);
    if (p1 > p2) return { ...state, status: 'win', winner: 'P1' };
    if (p2 > p1) return { ...state, status: 'win', winner: 'P2' };
    return { ...state, status: 'draw', winner: null };
  }

  evaluate(state: GameState, player: Player): number {
    if (state.status === 'win') {
      if (state.winner === player) return 100000;
      if (state.winner !== null) return -100000;
    }
    if (state.status === 'draw') return 0;
    const opp = player === 'P1' ? 'P2' : 'P1';
    // position weights
    let posScore = 0;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (state.board[y][x] === player) posScore += WEIGHTS[y][x];
      else if (state.board[y][x] === opp) posScore -= WEIGHTS[y][x];
    }
    const myMoves = legalMovesFor(state.board, player).length;
    const oppMoves = legalMovesFor(state.board, opp).length;
    const mobility = myMoves - oppMoves;
    const { p1, p2 } = countPieces(state.board);
    const myCount = player === 'P1' ? p1 : p2;
    const oppCount = player === 'P1' ? p2 : p1;
    const discDiff = myCount - oppCount;
    return posScore + mobility * 5 + (state.moveHistory.length > 50 ? discDiff * 2 : 0);
  }
}