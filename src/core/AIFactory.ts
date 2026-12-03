import type { GameType } from './GameType';
import type { AIPlayer } from './AIPlayer';
import { TicTacToeAI } from '../games/tictactoe/TicTacToeAI';
import { Connect4AI } from '../games/connect4/Connect4AI';
import { ReversiAI } from '../games/reversi/ReversiAI';

export type Difficulty = 'easy' | 'normal' | 'hard';

export function createAI(game: GameType, difficulty: Difficulty): AIPlayer {
  const randomness = difficulty === 'easy' ? 0.35 : 0;
  switch (game) {
    case 'tictactoe': {
      const depth = difficulty === 'easy' ? 1 : difficulty === 'normal' ? 4 : 9;
      return new TicTacToeAI(depth, randomness);
    }
    case 'connect4': {
      const depth = difficulty === 'easy' ? 2 : difficulty === 'normal' ? 5 : 7;
      return new Connect4AI(depth, randomness);
    }
    case 'reversi': {
      const depth = difficulty === 'easy' ? 2 : difficulty === 'normal' ? 4 : 6;
      return new ReversiAI(depth, randomness);
    }
  }
}