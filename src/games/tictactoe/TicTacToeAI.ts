import type { Player } from '../../core/Player';
import type { GameState } from '../../core/GameState';
import type { GameEngine } from '../../core/GameType';
import type { Move } from '../../core/Move';
import type { AIPlayer } from '../../core/AIPlayer';

export class TicTacToeAI implements AIPlayer {
  constructor(private depth: number, private randomness = 0) {}

  chooseMove(state: GameState, engine: GameEngine): Move | null {
    const moves = engine.getLegalMoves(state);
    if (moves.length === 0) return null;
    if (Math.random() < this.randomness) return moves[Math.floor(Math.random() * moves.length)];
    let bestScore = -Infinity;
    let bestMoves: Move[] = [];
    for (const m of moves) {
      const next = engine.checkStatus(engine.applyMove(state, m));
      const score = this.minimax(next, engine, this.depth - 1, false, state.currentPlayer);
      if (score > bestScore) { bestScore = score; bestMoves = [m]; }
      else if (score === bestScore) bestMoves.push(m);
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
  }

  private minimax(state: GameState, engine: GameEngine, depth: number, isMax: boolean, aiPlayer: Player): number {
    if (depth === 0 || state.status !== 'playing') {
      return engine.evaluate(state, aiPlayer) + (state.status === 'playing' ? 0 : 0);
    }
    const moves = engine.getLegalMoves(state);
    if (moves.length === 0) return engine.evaluate(state, aiPlayer);
    if (isMax) {
      let best = -Infinity;
      for (const m of moves) {
        const next = engine.checkStatus(engine.applyMove(state, m));
        best = Math.max(best, this.minimax(next, engine, depth - 1, false, aiPlayer));
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const next = engine.checkStatus(engine.applyMove(state, m));
        best = Math.min(best, this.minimax(next, engine, depth - 1, true, aiPlayer));
      }
      return best;
    }
  }
}