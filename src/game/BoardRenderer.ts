import type { GameState } from '../core/GameState';
import type { Move } from '../core/Move';
import Phaser from 'phaser';

export interface BoardLayout {
  rows: number;
  cols: number;
  cellSize: number;
  originX: number;
  originY: number;
}

export class BoardRenderer {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private graphics: Phaser.GameObjects.Graphics;
  private pieceSprites: Phaser.GameObjects.Arc[][] = [];
  private highlight: Phaser.GameObjects.Graphics;
  private layout: BoardLayout;

  constructor(scene: Phaser.Scene, layout: BoardLayout) {
    this.scene = scene;
    this.layout = layout;
    this.container = scene.add.container(0, 0);
    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);
    this.highlight = scene.add.graphics();
    this.container.add(this.highlight);
    this.buildGrid();
    this.buildPieces();
  }

  get containerObj(): Phaser.GameObjects.Container { return this.container; }
  getLayout(): BoardLayout { return this.layout; }

  private buildGrid(): void {
    const g = this.graphics;
    g.clear();
    const { rows, cols, cellSize, originX, originY } = this.layout;
    const w = cols * cellSize;
    const h = rows * cellSize;
    // shadow
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(originX - 2, originY + 4, w + 8, h + 8, 10);
    // background
    g.fillStyle(0x1E1C35, 1);
    g.fillRoundedRect(originX - 4, originY - 4, w + 8, h + 8, 8);
    g.lineStyle(2, 0x4C1D95, 0.9);
    g.strokeRoundedRect(originX - 4, originY - 4, w + 8, h + 8, 8);
    // inner border glow
    g.lineStyle(2, 0x3a5a8f, 0.8);
    g.strokeRoundedRect(originX - 4, originY - 4, w + 8, h + 8, 8);
    // cells
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = originX + c * cellSize;
        const y = originY + r * cellSize;
        g.fillStyle(0x27273B, 1);
        g.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);
      }
    }
    // grid lines
    g.lineStyle(1, 0x4a5f8f, 0.6);
    for (let c = 0; c <= cols; c++) {
      g.beginPath();
      g.moveTo(originX + c * cellSize, originY);
      g.lineTo(originX + c * cellSize, originY + h);
      g.strokePath();
    }
    for (let r = 0; r <= rows; r++) {
      g.beginPath();
      g.moveTo(originX, originY + r * cellSize);
      g.lineTo(originX + w, originY + r * cellSize);
      g.strokePath();
    }
  }

  private buildPieces(): void {
    const { rows, cols, cellSize, originX, originY } = this.layout;
    this.pieceSprites = [];
    for (let r = 0; r < rows; r++) {
      const row: Phaser.GameObjects.Arc[] = [];
      for (let c = 0; c < cols; c++) {
        const x = originX + c * cellSize + cellSize / 2;
        const y = originY + r * cellSize + cellSize / 2;
        const arc = this.scene.add.circle(x, y, cellSize * 0.38, 0x000000, 0);
        this.container.add(arc);
        row.push(arc);
      }
      this.pieceSprites.push(row);
    }
  }

  render(state: GameState, lastMove: Move | null): void {
    const { rows, cols } = this.layout;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = state.board[r][c];
        const arc = this.pieceSprites[r][c];
        if (cell === null) {
          arc.setFillStyle(0x000000, 0);
        } else {
          const color = cell === 'P1' ? 0xF43F5E : 0x22D3EE;
          arc.setFillStyle(color, 1);
        }
      }
    }
    // highlight last move
    this.highlight.clear();
    if (lastMove) {
      const { cellSize, originX, originY } = this.layout;
      const x = originX + lastMove.x * cellSize;
      const y = originY + lastMove.y * cellSize;
      this.highlight.lineStyle(3, 0xffffff, 0.9);
      this.highlight.strokeRect(x + 3, y + 3, cellSize - 6, cellSize - 6);
    }
  }

  destroy(): void {
    this.container.destroy(true);
  }
}