import Phaser from 'phaser';
import { createEngine } from '../core/EngineFactory';
import { createAI } from '../core/AIFactory';
import { GameSession, type Mode } from '../core/GameSession';
import { BoardRenderer } from './BoardRenderer';
import { InputController } from './InputController';
import { LocalStorageStore } from '../storage/LocalStorageStore';
import type { GameType } from '../core/GameType';
import type { Move } from '../core/Move';

type SceneState = 'menu' | 'playing' | 'result';

const GAME_LABEL: Record<GameType, string> = {
  tictactoe: '틱택토',
  connect4: '커넥트4',
  reversi: '오델로',
};

const DIMS: Record<GameType, { rows: number; cols: number }> = {
  tictactoe: { rows: 3, cols: 3 },
  connect4: { rows: 6, cols: 7 },
  reversi: { rows: 8, cols: 8 },
};

export class GameShellScene extends Phaser.Scene {
  private sceneState: SceneState = 'menu';
  private store = new LocalStorageStore();

  // menu selection
  private selectedGame: GameType = 'tictactoe';
  private selectedMode: Mode = '1P';
  private selectedDiff: 'easy' | 'normal' | 'hard' = 'normal';

  // game runtime
  private session: GameSession | null = null;
  private boardRenderer: BoardRenderer | null = null;
  private inputCtrl: InputController | null = null;
  private aiThinking = false;

  // UI objects
  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private helpText!: Phaser.GameObjects.Text;
  private menuDescText!: Phaser.GameObjects.Text;
  private menuContainer!: Phaser.GameObjects.Container;
  private gameContainer!: Phaser.GameObjects.Container;
  private resultContainer!: Phaser.GameObjects.Container;

  // buttons refs
  private gameBtns: Phaser.GameObjects.Container[] = [];
  private modeBtns: Phaser.GameObjects.Container[] = [];
  private diffBtns: Phaser.GameObjects.Container[] = [];

  constructor() { super('GameShellScene'); }

  private drawBackground(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const g = this.add.graphics().setDepth(-10);
    // gradient-ish bands
    g.fillStyle(0x0F0F23, 1);
    g.fillRect(0, 0, w, h);
    // glowing orbs
    const orbs = [
      { x: w * 0.15, y: h * 0.2, r: 180, c: 0x7C3AED, a: 0.18 },
      { x: w * 0.85, y: h * 0.15, r: 160, c: 0xF43F5E, a: 0.15 },
      { x: w * 0.5, y: h * 0.85, r: 220, c: 0x22D3EE, a: 0.10 },
    ];
    for (const o of orbs) {
      g.fillStyle(o.c, o.a);
      g.fillCircle(o.x, o.y, o.r);
    }
    // subtle grid
    g.lineStyle(1, 0x4C1D95, 0.08);
    const step = 48;
    for (let x = 0; x <= w; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.strokePath(); }
    for (let y = 0; y <= h; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.strokePath(); }
  }

  create(): void {
    this.drawBackground();
    this.titleText = this.add.text(this.scale.width / 2, 18, 'BOARD GAMES', { fontSize: '34px', color: '#A78BFA', fontFamily: 'Jua, sans-serif', fontStyle: 'bold' }).setOrigin(0.5, 0);
    this.statusText = this.add.text(this.scale.width / 2, 60, '', { fontSize: '16px', color: '#E2E8F0', fontFamily: 'Noto Sans KR, sans-serif', fontStyle: '600' }).setOrigin(0.5, 0);
    this.scoreText = this.add.text(this.scale.width / 2, 86, '', { fontSize: '13px', color: '#94A3B8', fontFamily: 'Noto Sans KR, sans-serif' }).setOrigin(0.5, 0);
    this.helpText = this.add.text(this.scale.width / 2, 108, '', { fontSize: '13px', color: '#94A3B8', fontFamily: 'Noto Sans KR, sans-serif', align: 'center', wordWrap: { width: this.scale.width * 0.86 } }).setOrigin(0.5, 0);

    this.menuContainer = this.add.container(0, 0);
    this.gameContainer = this.add.container(0, 0);
    this.resultContainer = this.add.container(0, 0);

    this.buildMenu();
    this.showMenu();

    this.scale.on('resize', () => this.handleResize());
  }

  // ---------- Menu ----------
  private buildMenu(): void {
    const cx = this.scale.width / 2;
    let y = 80;
    const subtitle = this.add.text(cx, 56, 'Tic-Tac-Toe  ·  Connect Four  ·  Reversi', { fontSize: '14px', color: '#94A3B8', fontFamily: 'Noto Sans KR, sans-serif' }).setOrigin(0.5, 0);
    this.menuContainer.add(subtitle);
    const mkSection = (label: string, yy: number) => {
      const t = this.add.text(cx, yy, label, { fontSize: '16px', color: '#90a0c0', fontStyle: 'bold' }).setOrigin(0.5, 0);
      this.menuContainer.add(t);
    };

    mkSection('게임 선택', y); y += 40;
    const games: GameType[] = ['tictactoe', 'connect4', 'reversi'];
    this.gameBtns = games.map((g, i) => {
      const btn = this.makeButton(cx - 120 + i * 120, y, 110, 44, GAME_LABEL[g], () => { this.selectedGame = g; this.refreshMenu(); });
      this.menuContainer.add(btn);
      return btn;
    });
    y += 64;

    mkSection('모드 선택', y); y += 40;
    const modes: Mode[] = ['1P', '2P'];
    this.modeBtns = modes.map((m, i) => {
      const label = m === '1P' ? '1인 vs AI' : '2인 로컬';
      const btn = this.makeButton(cx - 60 + i * 120, y, 110, 44, label, () => { this.selectedMode = m; this.refreshMenu(); });
      this.menuContainer.add(btn);
      return btn;
    });
    y += 64;

    mkSection('난이도', y); y += 40;
    const diffs: Array<'easy' | 'normal' | 'hard'> = ['easy', 'normal', 'hard'];
    const diffLabels = { easy: '쉬움', normal: '보통', hard: '어려움' };
    this.diffBtns = diffs.map((d, i) => {
      const btn = this.makeButton(cx - 120 + i * 120, y, 110, 44, diffLabels[d], () => { this.selectedDiff = d; this.refreshMenu(); });
      this.menuContainer.add(btn);
      return btn;
    });
    y += 72;

    this.menuDescText = this.add.text(cx, y, '', { fontSize: '13px', color: '#94A3B8', fontFamily: 'Noto Sans KR, sans-serif', align: 'center', wordWrap: { width: this.scale.width * 0.86 } }).setOrigin(0.5, 0);
    this.menuContainer.add(this.menuDescText);
    y += 100;

    // Start button
    const startBtn = this.makeButton(cx, y, 200, 56, '게임 시작', () => this.startGame(), 0xF43F5E);
    this.menuContainer.add(startBtn);

    this.refreshMenu();
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void, color = 0x7C3AED): Phaser.GameObjects.Container {
    const r = h / 2;
    // shadow
    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.45);
    shadow.fillRoundedRect(-w / 2 + 2, -h / 2 + 5, w, h, r);
    // glow (hidden by default)
    const glow = this.add.graphics();
    glow.fillStyle(color, 0.35);
    glow.fillRoundedRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, r + 6);
    glow.setVisible(false);
    // base
    const base = this.add.graphics();
    base.fillGradientStyle(color, color, this.darken(color, 0.35), this.darken(color, 0.35), 1);
    base.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    base.lineStyle(2, 0xffffff, 0.22);
    base.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    // highlight stripe
    const hi = this.add.graphics();
    hi.fillStyle(0xffffff, 0.12);
    hi.fillRoundedRect(-w / 2 + 4, -h / 2 + 3, w - 8, h * 0.35, r - 2);
    const text = this.add.text(0, 0, label, { fontSize: '15px', color: '#FFFFFF', fontFamily: 'Noto Sans KR, sans-serif', fontStyle: '700' }).setOrigin(0.5);
    const c = this.add.container(x, y, [glow, shadow, base, hi, text]);
    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    c.add(hit);
    hit.on('pointerdown', onClick);
    hit.on('pointerover', () => { glow.setVisible(true); c.setScale(1.06); text.setScale(1.02); });
    hit.on('pointerout', () => { glow.setVisible(false); c.setScale(1); text.setScale(1); });
    (c as any)._glow = glow;
    return c;
  }

  private darken(color: number, amt: number): number {
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    return ((Math.round(r * (1 - amt)) & 0xff) << 16) | ((Math.round(g * (1 - amt)) & 0xff) << 8) | (Math.round(b * (1 - amt)) & 0xff);
  }

  private refreshMenu(): void {
    // highlight selected
    const games: GameType[] = ['tictactoe', 'connect4', 'reversi'];
    this.gameBtns.forEach((btn, i) => {
      const glow = (btn as any)._glow as Phaser.GameObjects.Graphics;
      if (glow) glow.setVisible(games[i] === this.selectedGame);
      btn.setScale(games[i] === this.selectedGame ? 1.08 : 1);
    });
    const modes: Mode[] = ['1P', '2P'];
    this.modeBtns.forEach((btn, i) => {
      const glow = (btn as any)._glow as Phaser.GameObjects.Graphics;
      if (glow) glow.setVisible(modes[i] === this.selectedMode);
      btn.setScale(modes[i] === this.selectedMode ? 1.08 : 1);
    });
    const diffs = ['easy', 'normal', 'hard'];
    this.diffBtns.forEach((btn, i) => {
      const glow = (btn as any)._glow as Phaser.GameObjects.Graphics;
      if (glow) glow.setVisible(diffs[i] === this.selectedDiff);
      btn.setScale(diffs[i] === this.selectedDiff ? 1.08 : 1);
      btn.setVisible(this.selectedMode === '1P');
    });
    // diff section visibility
    const RULES: Record<GameType, string> = {
      tictactoe: '틱택토: 3×3 보드에 자신의 말을 가로·세로·대각선으로 먼저 3개 잇으면 승리. 보드가 가득 차면 무승부.',
      connect4: '커넥트4: 7개 열 중 하나를 선택해 말을 떨어뜨립니다. 가로·세로·대각선으로 먼저 4개를 잇으면 승리.',
      reversi: '오델로: 상대 말을 양방향으로 끼우면 뒤집습니다. 둘 곳이 없으면 자동 패스. 종료 시 말이 많은 쪽이 승리.',
    };
    this.menuDescText.setText(RULES[this.selectedGame]);
  }

  private showMenu(): void {
    this.sceneState = 'menu';
    this.menuContainer.setVisible(true);
    this.gameContainer.setVisible(false);
    this.resultContainer.setVisible(false);
    this.helpText.setVisible(false);
    this.titleText.setText('BOARD GAMES');
    this.statusText.setText('게임을 선택하세요');
    this.scoreText.setText('');
  }

  // ---------- Game start ----------
  private startGame(): void {
    // cleanup previous
    if (this.boardRenderer) { this.boardRenderer.destroy(); this.boardRenderer = null; }
    if (this.inputCtrl) { this.inputCtrl.destroy(); this.inputCtrl = null; }
    this.gameContainer.removeAll(true);

    const engine = createEngine(this.selectedGame);
    const ai = this.selectedMode === '1P' ? createAI(this.selectedGame, this.selectedDiff) : null;
    this.session = new GameSession({ game: engine, mode: this.selectedMode, difficulty: this.selectedDiff, ai });
    const stored = this.store.loadScores()[this.selectedGame];
    if (stored) this.session.scores = { p1: stored.p1, p2: stored.p2, draw: stored.draw };

    const dims = DIMS[this.selectedGame];
    const layout = this.computeLayout(dims.rows, dims.cols);
    this.boardRenderer = new BoardRenderer(this, layout);
    this.gameContainer.add(this.boardRenderer.containerObj);

    this.inputCtrl = new InputController(this, layout, (x, y) => this.onBoardClick(x, y));

    // UI buttons
    const cx = this.scale.width / 2;
    const bottomY = this.scale.height - 40;
    const undoBtn = this.makeButton(cx - 120, bottomY, 90, 36, '되돌리기', () => this.doUndo());
    const restartBtn = this.makeButton(cx, bottomY, 90, 36, '새 게임', () => this.restartGame());
    const menuBtn = this.makeButton(cx + 120, bottomY, 90, 36, '메뉴', () => this.backToMenu());
    this.gameContainer.add([undoBtn, restartBtn, menuBtn]);

    this.sceneState = 'playing';
    this.menuContainer.setVisible(false);
    this.gameContainer.setVisible(true);
    this.resultContainer.setVisible(false);
    this.helpText.setVisible(true);

    this.updateGameUI();
    this.renderBoard();
  }

  private computeLayout(rows: number, cols: number) {
    const maxDim = Math.max(rows, cols);
    const avail = Math.min(this.scale.width * 0.92, this.scale.height * 0.62);
    let cellSize = Math.floor(avail / maxDim);
    if (cellSize < 24) cellSize = 24;
    const boardW = cols * cellSize;
    const boardH = rows * cellSize;
    const originX = (this.scale.width - boardW) / 2;
    let originY = (this.scale.height - boardH) / 2 + 40;
    if (originY < 130) originY = 130;
    return { rows, cols, cellSize, originX, originY };
  }

  // ---------- Game flow ----------
  private onBoardClick(x: number, y: number): void {
    if (this.sceneState !== 'playing' || this.aiThinking) return;
    if (!this.session) return;
    const state = this.session.state;
    if (state.status !== 'playing') return;

    // find legal move
    let move: Move | null = null;
    if (this.selectedGame === 'connect4') {
      move = this.session.engine.getLegalMoves(state).find(m => m.x === x) ?? null;
    } else {
      move = this.session.engine.getLegalMoves(state).find(m => m.x === x && m.y === y) ?? null;
    }
    if (!move) {
      // shake? ignore
      return;
    }
    // disable input during
    this.aiThinking = true;
    const ok = this.session.applyMove(move);
    if (!ok) { this.aiThinking = false; return; }
    this.session.state = this.session.engine.checkStatus(this.session.state);
    // record result if terminal
    if (this.session.state.status !== 'playing') {
      this.session.recordResult();
      this.saveScores();
    }
    this.renderBoard();
    this.updateGameUI();

    if (this.session.state.status !== 'playing') {
      this.aiThinking = false;
      this.showResult();
      return;
    }

    // AI turn
    if (this.session.config.mode === '1P' && this.session.state.currentPlayer === 'P2') {
      this.time.delayedCall(300, () => this.doAIMove());
    } else {
      this.aiThinking = false;
    }
  }

  private doAIMove(): void {
    if (!this.session) { this.aiThinking = false; return; }
    if (this.session.state.status !== 'playing') { this.aiThinking = false; return; }
    const ai = this.session.config.ai;
    if (!ai) { this.aiThinking = false; return; }
    const move = ai.chooseMove(this.session.state, this.session.engine);
    if (move) {
      this.session.applyMove(move);
      this.session.state = this.session.engine.checkStatus(this.session.state);
      if (this.session.state.status !== 'playing') this.session.recordResult();
      this.saveScores();
    }
    this.renderBoard();
    this.updateGameUI();
    this.aiThinking = false;
    if (this.session.state.status !== 'playing') this.showResult();
  }

  private renderBoard(): void {
    if (!this.boardRenderer || !this.session) return;
    const last = this.session.state.moveHistory.length ? this.session.state.moveHistory[this.session.state.moveHistory.length - 1] : null;
    this.boardRenderer.render(this.session.state, last);
  }

  private updateGameUI(): void {
    if (!this.session) return;
    const name = GAME_LABEL[this.selectedGame];
    this.titleText.setText(name);
    const s = this.session.state;
    if (s.status === 'playing') {
      const who = s.currentPlayer === 'P1' ? '플레이어 1' : (this.session.config.mode === '1P' ? 'AI' : '플레이어 2');
      this.statusText.setText(`현재 차례: ${who}`);
    } else if (s.status === 'win') {
      const who = s.winner === 'P1' ? '플레이어 1' : (this.session.config.mode === '1P' ? 'AI' : '플레이어 2');
      this.statusText.setText(`승리: ${who}`);
    } else {
      this.statusText.setText('무승부');
    }
    const sc = this.session.scores;
    this.scoreText.setText(`P1 ${sc.p1}  :  ${sc.p2} P2   무승부 ${sc.draw}`);
    const RULES: Record<GameType, string> = {
      tictactoe: '규칙: 3×3 보드에 자신의 말을 먼저 가로·세로·대각선으로 3개 잇기. 보드 가득 차면 무승부.',
      connect4: '규칙: 열을 선택해 말을 떨어뜨려 가로·세로·대각선으로 먼저 4개 잇기.',
      reversi: '규칙: 상대 말을 양방향으로 끼워 뒤집기. 둘 곳 없으면 패스. 종료 시 말이 많은 쪽 승리.',
    };
    this.helpText.setText(RULES[this.selectedGame]);
  }

  private doUndo(): void {
    if (this.sceneState !== 'playing' || this.aiThinking) return;
    if (!this.session) return;
    if (this.session.config.mode === '1P') {
      // undo two moves (player + ai) if possible
      if (this.session.canUndo()) this.session.undo();
      if (this.session.canUndo() && this.session.state.currentPlayer === 'P2') this.session.undo();
    } else {
      this.session.undo();
    }
    this.renderBoard();
    this.updateGameUI();
  }

  private restartGame(): void {
    if (!this.session) return;
    this.session.reset();
    this.renderBoard();
    this.updateGameUI();
    this.resultContainer.setVisible(false);
    this.sceneState = 'playing';
  }

  private backToMenu(): void {
    if (this.boardRenderer) { this.boardRenderer.destroy(); this.boardRenderer = null; }
    if (this.inputCtrl) { this.inputCtrl.destroy(); this.inputCtrl = null; }
    this.gameContainer.removeAll(true);
    this.session = null;
    this.showMenu();
  }

  private showResult(): void {
    this.sceneState = 'result';
    this.resultContainer.removeAll(true);
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const bg = this.add.rectangle(cx, cy, 320, 180, 0x1E1C35, 0.96).setStrokeStyle(2, 0xF43F5E);
    const title = this.session!.state.status === 'win'
      ? (this.session!.state.winner === 'P1' ? '플레이어 1 승리!' : (this.session!.config.mode === '1P' ? 'AI 승리!' : '플레이어 2 승리!'))
      : '무승부';
    const t = this.add.text(cx, cy - 40, title, { fontSize: '24px', color: '#F43F5E', fontFamily: 'Jua, sans-serif' }).setOrigin(0.5);
    const again = this.makeButton(cx - 70, cy + 40, 120, 40, '다시하기', () => this.restartGame());
    const menu = this.makeButton(cx + 70, cy + 40, 120, 40, '메뉴로', () => this.backToMenu());
    this.resultContainer.add([bg, t, again, menu]);
    this.resultContainer.setVisible(true);
  }

  private saveScores(): void {
    if (!this.session) return;
    const scores = this.store.loadScores();
    const key = this.selectedGame;
    const s = this.session.scores;
    scores[key] = { p1: s.p1, p2: s.p2, draw: s.draw };
    this.store.saveScores(scores);
    // also persist settings last game
    const settings = this.store.loadSettings();
    settings.lastGame = this.selectedGame;
    this.store.saveSettings(settings);
  }

  private handleResize(): void {
    // recompute layout if in game
    if (this.sceneState === 'playing' && this.session && this.boardRenderer) {
      const dims = DIMS[this.selectedGame];
      const layout = this.computeLayout(dims.rows, dims.cols);
      // rebuild renderer
      this.boardRenderer.destroy();
      this.boardRenderer = new BoardRenderer(this, layout);
      this.gameContainer.add(this.boardRenderer.containerObj);
      // move to back? container order: add at end; fine
      if (this.inputCtrl) { this.inputCtrl.destroy(); }
      this.inputCtrl = new InputController(this, layout, (x, y) => this.onBoardClick(x, y));
      this.renderBoard();
    }
  }
}