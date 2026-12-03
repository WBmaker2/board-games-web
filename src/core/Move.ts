import type { Player } from './Player';

export interface Move {
  x: number;
  y: number;
  player: Player;
}