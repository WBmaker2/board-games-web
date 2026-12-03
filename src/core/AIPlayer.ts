import type { GameState } from './GameState';
import type { GameEngine } from './GameType';
import type { Move } from './Move';

export interface AIPlayer {
  chooseMove(state: GameState, engine: GameEngine): Move | null;
}