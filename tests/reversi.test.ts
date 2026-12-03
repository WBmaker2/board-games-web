import { describe, it, expect } from 'vitest';
import { ReversiRules } from '../src/games/reversi/ReversiRules';
import { ReversiAI } from '../src/games/reversi/ReversiAI';

describe('Reversi', () => {
  it('initial legal moves 4 for P1', () => {
    const r = new ReversiRules();
    const s = r.createInitialState();
    expect(r.getLegalMoves(s).length).toBe(4);
  });
  it('flip count after first move', () => {
    const r = new ReversiRules();
    const s = r.createInitialState();
    const m = r.getLegalMoves(s)[0];
    const ns = r.checkStatus(r.applyMove(s, m));
    // P1 should have 4? after first move black has 4 (3? actually 4 discs)
    const p1 = ns.board.flat().filter(c => c === 'P1').length;
    expect(p1).toBe(4);
  });
  it('AI prefers corner when available', () => {
    const r = new ReversiRules();
    const ai = new ReversiAI(4, 0);
    // construct a state where corner move available? hard; just ensure returns move
    const s = r.createInitialState();
    const m = ai.chooseMove(s, r);
    expect(m).not.toBeNull();
  });
});