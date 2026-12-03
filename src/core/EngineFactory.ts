import type { GameEngine } from './GameType';
import { TicTacToeRules } from '../games/tictactoe/TicTacToeRules';
import { Connect4Rules } from '../games/connect4/Connect4Rules';
import { ReversiRules } from '../games/reversi/ReversiRules';

export function createEngine(type: 'tictactoe' | 'connect4' | 'reversi'): GameEngine {
  switch (type) {
    case 'tictactoe': return new TicTacToeRules();
    case 'connect4': return new Connect4Rules();
    case 'reversi': return new ReversiRules();
  }
}