export type Player = 'P1' | 'P2';

export const otherPlayer = (p: Player): Player => (p === 'P1' ? 'P2' : 'P1');