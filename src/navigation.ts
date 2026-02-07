import { Application } from 'pixi.js';
import gsap from 'gsap';
import type { AppScreen } from './types';

/**
 * Navigation (SceneManager) -- the single gateway through which all screens
 * are displayed. Follows the PixiJS open-games Coordinator pattern.
 *
 * Handles screen lifecycle: prepare -> resize -> show (fade in)
 * On transition: hide (fade out) -> destroy old -> prepare -> resize -> show new
 */
export class Navigation {
  private app: Application;
  private currentScreen?: AppScreen;
  private isTransitioning = false;

  constructor(app: Application) {
    this.app = app;

    // Wire ticker to call update() on current screen every frame
    this.app.ticker.add((ticker) => {
      this.currentScreen?.update?.(ticker.deltaTime);
    });

    // Wire resize to call resize() on current screen
    window.addEventListener('resize', () => {
      if (this.currentScreen?.resize) {
        const { width, height } = this.app.screen;
        this.currentScreen.resize(width, height);
      }
    });
  }

  /** The app's screen width (shortcut). */
  get width(): number {
    return this.app.screen.width;
  }

  /** The app's screen height (shortcut). */
  get height(): number {
    return this.app.screen.height;
  }

  /**
   * Show a new screen, replacing the current one.
   * If a screen is currently displayed, it is hidden (fade out), removed, and destroyed first.
   * The new screen goes through: prepare -> addChild -> resize -> show (fade in).
   */
  async showScreen(screen: AppScreen, data?: unknown): Promise<void> {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    try {
      // Hide and destroy the current screen if one exists
      if (this.currentScreen) {
        const oldScreen = this.currentScreen;
        this.currentScreen = undefined;
        await this.hideScreen(oldScreen);
        this.app.stage.removeChild(oldScreen);
        oldScreen.destroy({ children: true });
      }

      // Prepare the new screen
      screen.prepare?.(data);
      this.app.stage.addChild(screen);

      // Notify of current dimensions
      const { width, height } = this.app.screen;
      screen.resize?.(width, height);

      // Set as current screen before show so ticker delivers update() during animation
      this.currentScreen = screen;

      // Animate in: use screen's custom show() or default fade
      screen.alpha = 0;
      if (screen.show) {
        await screen.show();
      } else {
        await gsap.to(screen, {
          alpha: 1,
          duration: 0.3,
          ease: 'power2.out',
        });
      }
    } finally {
      this.isTransitioning = false;
    }
  }

  /**
   * Hide a screen with fade-out animation.
   * Kills any in-progress GSAP tweens on the screen first to prevent conflicts.
   */
  private async hideScreen(screen: AppScreen): Promise<void> {
    gsap.killTweensOf(screen);
    if (screen.hide) {
      await screen.hide();
    } else {
      await gsap.to(screen, {
        alpha: 0,
        duration: 0.3,
        ease: 'power2.in',
      });
    }
  }
}
