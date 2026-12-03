import type { Player } from '../../core/Player';
import type { GameState } from '../../core/GameState';
import type { GameEngine } from '../../core/GameType';
import type { Move } from '../../core/Move';
import type { AIPlayer } from '../../core/AIPlayer';

export class Connect4AI implements AIPlayer {
  constructor(private depth: number, private randomness = 0) {}

  chooseMove(state: GameState, engine: GameEngine): Move | null {
    const moves = engine.getLegalMoves(state);
    if (moves.length === 0) return null;
    if (Math.random() < this.randomness) return moves[Math.floor(Math.random() * moves.length)];
    // move ordering: center first
    const ordered = [...moves].sort((a, b) => Math.abs(a.x - 3) - Math.abs(b.x - 3));
    let bestScore = -Infinity;
    let bestMoves: Move[] = [];
    for (const m of ordered) {
      const next = engine.checkStatus(engine.applyMove(state, m));
      const score = this.alphabeta(next, engine, this.depth - 1, -Infinity, Infinity, false, state.currentPlayer);
      if (score > bestScore) { bestScore = score; bestMoves = [m]; }
      else if (score === bestScore) bestMoves.push(m);
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
  }

  private alphabeta(state: GameState, engine: GameEngine, depth: number, alpha: number, beta: number, isMax: boolean, aiPlayer: Player): number {
    if (depth === 0 || state.status !== 'playing') {
      return engine.evaluate(state, aiPlayer);
    }
    const moves = engine.getLegalMoves(state);
    if (moves.length === 0) return engine.evaluate(state, aiPlayer);
    const ordered = [...moves].sort((a, b) => Math.abs(a.x - 3) - Math.abs(b.x - 3));
    if (isMax) {
      let best = -Infinity;
      for (const m of ordered) {
        const next = engine.checkStatus(engine.applyMove(state, m));
        best = Math.max(best, this.alphabeta(next, engine, depth - 1, alpha, beta, false, aiPlayer));
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of ordered) {
        const next = engine.checkStatus(engine.applyMove(state, m));
        best = Math.min(best, this.alphabeta(next, engine, depth - 1, alpha, beta, true, aiPlayer));
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
      return best;
    }
  }
}