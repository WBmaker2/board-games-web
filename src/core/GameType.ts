import type { GameState } from './GameState';
import type { Move } from './Move';
import type { Player } from './Player';

export type GameType = 'tictactoe' | 'connect4' | 'reversi';

export interface GameEngine {
  readonly type: GameType;
  createInitialState(): GameState;
  getLegalMoves(state: GameState): Move[];
  applyMove(state: GameState, move: Move): GameState;
  checkStatus(state: GameState): GameState;
  evaluate(state: GameState, player: Player): number;
}