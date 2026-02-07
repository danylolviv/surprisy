import { Container } from 'pixi.js';

/**
 * All game screens implement this interface.
 * Screens are PixiJS Container subclasses with optional lifecycle hooks.
 * Navigation calls these methods at the appropriate times.
 */
export interface AppScreen extends Container {
  /** Called before show(). Use to set initial state, load data, position elements. */
  prepare?(data?: unknown): void;
  /** Called to animate the screen in. Return promise that resolves when animation completes. */
  show?(): Promise<void>;
  /** Called to animate the screen out. Return promise that resolves when animation completes. */
  hide?(): Promise<void>;
  /** Called every frame by the ticker. delta is frame time in normalized units. */
  update?(delta: number): void;
  /** Called when viewport resizes. Use to reposition/rescale elements. */
  resize?(width: number, height: number): void;
}
