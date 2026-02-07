import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from './MiniGameBase';
import { InstructionOverlay } from './InstructionOverlay';
import { PhotoRevealStub } from './PhotoRevealStub';
import { createGameForCheckpoint } from './gameRegistry';

/**
 * Lifecycle orchestrator for mini-games.
 * Manages the full enter -> play -> reveal -> dismiss -> return flow
 * as a Container overlay on WorldScene.
 *
 * Sequence:
 * 1. Dimmer fades in, world systems pause
 * 2. Game container created and setup() called
 * 3. Instruction overlay shown briefly
 * 4. Game plays until it emits 'complete'
 * 5. PhotoRevealStub shown with tap-to-dismiss
 * 6. Dimmer fades out, world systems resume, checkpoint marked complete
 */
export class MiniGameManager {
  private parentContainer: Container;
  private screenWidth: number;
  private screenHeight: number;

  private active = false;
  private currentGame: MiniGameBase | null = null;
  private dimmer: Graphics | null = null;
  private instructionOverlay: InstructionOverlay | null = null;
  private revealStub: PhotoRevealStub | null = null;

  /** Called when mini-game starts -- pause world systems. */
  public onPause: () => void = () => {};

  /** Called when mini-game ends -- resume world systems. */
  public onResume: () => void = () => {};

  /** Called when mini-game fully completes -- mark checkpoint done. */
  public onComplete: (id: string) => void = () => {};

  constructor(parentContainer: Container, screenWidth: number, screenHeight: number) {
    this.parentContainer = parentContainer;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
  }

  /** Launch a mini-game for the given checkpoint ID. */
  startGame(id: string): void {
    if (this.active) return;
    this.active = true;

    // 1. Pause world systems
    this.onPause();

    // 2. Create dimmer (full-screen dark overlay blocking world clicks)
    this.dimmer = new Graphics();
    this.dimmer.rect(0, 0, this.screenWidth, this.screenHeight);
    this.dimmer.fill({ color: 0x000000, alpha: 1 });
    this.dimmer.alpha = 0;
    this.dimmer.eventMode = 'static';
    this.dimmer.hitArea = { contains: () => true };
    this.parentContainer.addChild(this.dimmer);

    gsap.to(this.dimmer, { alpha: 0.6, duration: 0.4, ease: 'power2.out' });

    // 3. Create game via registry
    const game = createGameForCheckpoint(id);
    this.currentGame = game;
    this.parentContainer.addChild(game);

    // 4. Setup game
    game.setup(this.screenWidth, this.screenHeight);

    // 5. Instruction overlay
    this.instructionOverlay = new InstructionOverlay(game.getInstructionText());
    this.instructionOverlay.x = this.screenWidth / 2;
    this.instructionOverlay.y = 60;
    this.parentContainer.addChild(this.instructionOverlay);
    this.instructionOverlay.show();

    // 6. Listen for game completion
    game.on('complete', () => this.onGameComplete(id));
  }

  /** Called when the game emits 'complete'. Transition to photo reveal. */
  private onGameComplete(id: string): void {
    // Remove game
    if (this.currentGame) {
      this.parentContainer.removeChild(this.currentGame);
      this.currentGame.destroy();
      this.currentGame = null;
    }

    // Remove instruction overlay
    if (this.instructionOverlay) {
      this.parentContainer.removeChild(this.instructionOverlay);
      this.instructionOverlay.destroy();
      this.instructionOverlay = null;
    }

    // Show photo reveal stub
    this.revealStub = new PhotoRevealStub();
    this.revealStub.x = this.screenWidth / 2;
    this.revealStub.y = this.screenHeight / 2;
    this.parentContainer.addChild(this.revealStub);
    this.revealStub.show();

    this.revealStub.on('dismiss', () => this.exitToWorld(id));
  }

  /** Return to world: fade out dimmer, clean up, fire callbacks. */
  private exitToWorld(id: string): void {
    // Fade out dimmer
    if (this.dimmer) {
      gsap.to(this.dimmer, {
        alpha: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          if (this.dimmer) {
            this.parentContainer.removeChild(this.dimmer);
            this.dimmer.destroy();
            this.dimmer = null;
          }
        },
      });
    }

    // Remove reveal stub
    if (this.revealStub) {
      this.parentContainer.removeChild(this.revealStub);
      this.revealStub.destroy();
      this.revealStub = null;
    }

    this.active = false;
    this.currentGame = null;

    // Fire completion callback (marks checkpoint done, refreshes HUD)
    this.onComplete(id);

    // Resume world systems
    this.onResume();
  }

  /** Per-frame update. Forward to active game. */
  update(delta: number): void {
    if (this.active && this.currentGame) {
      this.currentGame.onUpdate(delta);
    }
  }

  /** Handle viewport resize. */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    if (this.dimmer) {
      this.dimmer.clear();
      this.dimmer.rect(0, 0, width, height);
      this.dimmer.fill({ color: 0x000000, alpha: 1 });
    }

    if (this.currentGame) {
      this.currentGame.onResize(width, height);
    }
  }

  /** Clean up everything. */
  destroy(): void {
    if (this.currentGame) {
      this.parentContainer.removeChild(this.currentGame);
      this.currentGame.destroy();
      this.currentGame = null;
    }
    if (this.instructionOverlay) {
      this.parentContainer.removeChild(this.instructionOverlay);
      this.instructionOverlay.destroy();
      this.instructionOverlay = null;
    }
    if (this.revealStub) {
      this.parentContainer.removeChild(this.revealStub);
      this.revealStub.destroy();
      this.revealStub = null;
    }
    if (this.dimmer) {
      gsap.killTweensOf(this.dimmer);
      this.parentContainer.removeChild(this.dimmer);
      this.dimmer.destroy();
      this.dimmer = null;
    }
    this.active = false;
  }
}
