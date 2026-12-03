import type { BoardLayout } from './BoardRenderer';
import Phaser from 'phaser';

export class InputController {
  private scene: Phaser.Scene;
  private layout: BoardLayout;
  private onClick: (x: number, y: number) => void;
  private enabled = true;

  constructor(scene: Phaser.Scene, layout: BoardLayout, onClick: (x: number, y: number) => void) {
    this.scene = scene;
    this.layout = layout;
    this.onClick = onClick;
    scene.input.on('pointerdown', this.handle, this);
  }

  setEnabled(v: boolean): void { this.enabled = v; }
  setLayout(layout: BoardLayout): void { this.layout = layout; }

  private handle(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled) return;
    const { cellSize, originX, originY, rows, cols } = this.layout;
    const x = Math.floor((pointer.x - originX) / cellSize);
    const y = Math.floor((pointer.y - originY) / cellSize);
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    this.onClick(x, y);
  }

  destroy(): void { this.scene.input.off('pointerdown', this.handle, this); }
}