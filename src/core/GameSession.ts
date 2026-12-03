import type { Move } from './Move';
import type { GameState } from './GameState';
import type { GameEngine } from './GameType';
import type { AIPlayer } from './AIPlayer';

export type Mode = '1P' | '2P';

export interface SessionConfig {
  game: GameEngine;
  mode: Mode;
  difficulty: 'easy' | 'normal' | 'hard';
  ai: AIPlayer | null;
}

export class GameSession {
  config: SessionConfig;
  state: GameState;
  private undoStack: GameState[] = [];
  scores = { p1: 0, p2: 0, draw: 0 };

  constructor(config: SessionConfig) {
    this.config = config;
    this.state = config.game.createInitialState();
  }

  get engine(): GameEngine { return this.config.game; }

  reset(): void {
    this.state = this.engine.createInitialState();
    this.undoStack = [];
  }

  applyMove(move: Move): boolean {
    const legal = this.engine.getLegalMoves(this.state).some(m => m.x === move.x && m.y === move.y && m.player === move.player);
    if (!legal) return false;
    if (this.state.status !== 'playing') return false;
    this.undoStack.push(cloneState(this.state));
    this.state = this.engine.checkStatus(this.engine.applyMove(this.state, move));
    return true;
  }

  undo(): boolean {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.state = prev;
    return true;
  }

  canUndo(): boolean { return this.undoStack.length > 0; }

  recordResult(): void {
    if (this.state.status === 'win') {
      if (this.state.winner === 'P1') this.scores.p1++;
      else if (this.state.winner === 'P2') this.scores.p2++;
    } else if (this.state.status === 'draw') {
      this.scores.draw++;
    }
  }
}

function cloneState(s: GameState): GameState {
  return {
    board: s.board.map(row => row.slice()),
    currentPlayer: s.currentPlayer,
    status: s.status,
    winner: s.winner,
    moveHistory: s.moveHistory.map(m => ({ ...m })),
  };
}

export function cloneGameState(s: GameState): GameState { return cloneState(s); }