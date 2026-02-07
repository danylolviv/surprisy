import { Container } from 'pixi.js';

export interface AppScreen extends Container {
  prepare?(data?: unknown): void;
  show?(): Promise<void>;
  hide?(): Promise<void>;
  update?(delta: number): void;
  resize?(width: number, height: number): void;
}
