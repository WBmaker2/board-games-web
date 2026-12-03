export interface Settings { volume: number; theme: string; lastGame: string | null; }
export interface Scores { [game: string]: { p1: number; p2: number; draw: number } | undefined; }

const K_SETTINGS = 'boardgames.settings';
const K_SCORES = 'boardgames.scores';
const K_SESSION = 'boardgames.lastSession';

export class LocalStorageStore {
  loadSettings(): Settings {
    try { return JSON.parse(localStorage.getItem(K_SETTINGS) || '{}') as Settings; }
    catch { return { volume: 1, theme: 'dark', lastGame: null }; }
  }
  saveSettings(s: Settings): void { localStorage.setItem(K_SETTINGS, JSON.stringify(s)); }

  loadScores(): Scores {
    try { return JSON.parse(localStorage.getItem(K_SCORES) || '{}') as Scores; }
    catch { return {}; }
  }
  saveScores(s: Scores): void { localStorage.setItem(K_SCORES, JSON.stringify(s)); }

  saveSession(data: unknown): void { localStorage.setItem(K_SESSION, JSON.stringify(data)); }
  loadSession(): unknown { try { return JSON.parse(localStorage.getItem(K_SESSION) || 'null'); } catch { return null; } }
  clearSession(): void { localStorage.removeItem(K_SESSION); }
}