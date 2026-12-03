import { describe, it, expect } from 'vitest';
import { TicTacToeRules } from '../src/games/tictactoe/TicTacToeRules';
import { TicTacToeAI } from '../src/games/tictactoe/TicTacToeAI';

describe('TicTacToe', () => {
  it('initial legal moves 9', () => {
    const r = new TicTacToeRules();
    const s = r.createInitialState();
    expect(r.getLegalMoves(s).length).toBe(9);
  });
  it('win detection', () => {
    const r = new TicTacToeRules();
    let s = r.createInitialState();
    // P1 (0,0),(1,0),(2,0) vertical col0
    s = r.checkStatus(r.applyMove(s, { x: 0, y: 0, player: 'P1' }));
    s = r.checkStatus(r.applyMove(s, { x: 1, y: 0, player: 'P2' }));
    s = r.checkStatus(r.applyMove(s, { x: 0, y: 1, player: 'P1' }));
    s = r.checkStatus(r.applyMove(s, { x: 1, y: 1, player: 'P2' }));
    s = r.checkStatus(r.applyMove(s, { x: 0, y: 2, player: 'P1' }));
    expect(s.status).toBe('win');
    expect(s.winner).toBe('P1');
  });
  it('draw', () => {
    const r = new TicTacToeRules();
    // full board with no 3-in-a-row
    const board = [
      ['P1','P2','P2'],
      ['P2','P1','P1'],
      ['P1','P2','P2'],
    ] as any;
    const s = r.checkStatus({ board, currentPlayer: 'P1', status: 'playing', winner: null, moveHistory: [] });
    expect(s.status).toBe('draw');
  });
  it('AI blocks win', () => {
    const r = new TicTacToeRules();
    const ai = new TicTacToeAI(9, 0);
    let s = r.createInitialState();
    s = r.checkStatus(r.applyMove(s, { x: 0, y: 0, player: 'P1' }));
    s = r.checkStatus(r.applyMove(s, { x: 1, y: 1, player: 'P2' }));
    s = r.checkStatus(r.applyMove(s, { x: 1, y: 0, player: 'P1' }));
    // P1 has (0,0),(1,0) -> threat (2,0). AI should block
    const m = ai.chooseMove(s, r);
    expect(m).not.toBeNull();
    expect(m!.x).toBe(2);
    expect(m!.y).toBe(0);
  });
});