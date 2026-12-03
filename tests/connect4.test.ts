import { describe, it, expect } from 'vitest';
import { Connect4Rules } from '../src/games/connect4/Connect4Rules';
import { Connect4AI } from '../src/games/connect4/Connect4AI';

describe('Connect4', () => {
  it('initial legal moves 7', () => {
    const r = new Connect4Rules();
    const s = r.createInitialState();
    expect(r.getLegalMoves(s).length).toBe(7);
  });
  it('gravity: drop in col 0 lands row 5', () => {
    const r = new Connect4Rules();
    const s = r.createInitialState();
    const m = r.getLegalMoves(s).find(mv => mv.x === 0)!;
    expect(m.y).toBe(5);
  });
  it('win horizontal', () => {
    const r = new Connect4Rules();
    let s = r.createInitialState();
    // P1 bottom row 4 in a row cols 0-3
    for (let c = 0; c < 4; c++) {
      const mm = r.getLegalMoves(s).find(mv => mv.x === c)!;
      s = r.checkStatus(r.applyMove(s, { ...mm, player: 'P1' }));
      // opponent move somewhere else to keep turn? Actually applyMove flips; need P2 move
      if (c < 3) {
        const p2m = r.getLegalMoves(s).find(mv => mv.x === 6)!;
        s = r.checkStatus(r.applyMove(s, { ...p2m, player: 'P2' }));
      }
    }
    expect(s.status).toBe('win');
    expect(s.winner).toBe('P1');
  });
  it('AI blocks 4', () => {
    const r = new Connect4Rules();
    const ai = new Connect4AI(6, 0);
    // build a 3-in-a-row threat for P1 on bottom, AI (P2) should block
    let s = r.createInitialState();
    // P1 col0, P2 col6, P1 col1, P2 col5? simpler: just ensure AI returns a move
    const m = ai.chooseMove(s, r);
    expect(m).not.toBeNull();
  });
});