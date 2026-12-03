import type { Player } from '../../core/Player';
import type { Move } from '../../core/Move';
import type { GameState } from '../../core/GameState';
import type { GameEngine } from '../../core/GameType';

const SIZE = 3;

function emptyBoard(): (Player | null)[][] {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}

function checkWin(board: (Player | null)[][], p: Player): boolean {
  for (let i = 0; i < SIZE; i++) {
    if (board[i].every(c => c === p)) return true;
    if (board.every(r => r[i] === p)) return true;
  }
  if (board[0][0] === p && board[1][1] === p && board[2][2] === p) return true;
  if (board[0][2] === p && board[1][1] === p && board[2][0] === p) return true;
  return false;
}

export class TicTacToeRules implements GameEngine {
  readonly type = 'tictactoe' as const;

  createInitialState(): GameState {
    return { board: emptyBoard(), currentPlayer: 'P1', status: 'playing', winner: null, moveHistory: [] };
  }

  getLegalMoves(state: GameState): Move[] {
    if (state.status !== 'playing') return [];
    const moves: Move[] = [];
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        if (state.board[y][x] === null) moves.push({ x, y, player: state.currentPlayer });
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
      if (checkWin(state.board, p)) {
        return { ...state, status: 'win', winner: p };
      }
    }
    const full = state.board.every(r => r.every(c => c !== null));
    if (full) return { ...state, status: 'draw', winner: null };
    return state;
  }

  evaluate(state: GameState, player: Player): number {
    if (state.status === 'win') {
      if (state.winner === player) return 1000;
      if (state.winner !== null) return -1000;
    }
    if (state.status === 'draw') return 0;
    return 0;
  }
}