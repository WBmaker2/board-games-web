import type { Player } from './Player';
import type { Move } from './Move';

export interface GameState {
  board: (Player | null)[][];
  currentPlayer: Player;
  status: 'playing' | 'win' | 'draw';
  winner: Player | null;
  moveHistory: Move[];
}