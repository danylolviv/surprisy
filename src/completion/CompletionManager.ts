import { Container } from 'pixi.js';
import gsap from 'gsap';
import { TransitionSequence } from './TransitionSequence';
import { GreetingCard } from './GreetingCard';
import { CompletionPanel } from './CompletionPanel';
import type { SnowSystem } from '../world/SnowSystem';
import type { Character } from '../character/Character';
import type { ProgressHUD } from '../ui/ProgressHUD';
import type { ProgressStore } from '../core/ProgressStore';
import type { CheckpointManager } from '../checkpoint/CheckpointManager';

/**
 * Orchestrator for the full completion flow after all 7 checkpoints are found.
 *
 * Lifecycle:
 *  1. Detection  - checkCompletion() called after each mini-game
 *  2. Free explore - 10-second timer before cinematic starts
 *  3. Transition  - "!" -> "?" + lock -> photo flight -> explosion
 *  4. Greeting    - Full-screen Ukrainian greeting card with typewriter
 *  5. Panel       - Replay/reset buttons for post-completion state
 *
 * Each phase creates a component, adds it to worldScene, and destroys
 * the previous one on transition. Clean lifecycle with proper GSAP cleanup.
 */
export class CompletionManager {
  private triggered = false;
  private worldScene: Container;
  private screenWidth: number;
  private screenHeight: number;

  // References to WorldScene subsystems (set via setReferences)
  private snowSystem: SnowSystem | null = null;
  private character: Character | null = null;
  private worldContainer: Container | null = null;
  private progressHUD: ProgressHUD | null = null;
  private disableInput: (() => void) | null = null;
  private enableInput: (() => void) | null = null;
  private progressStore: ProgressStore | null = null;
  private checkpointManager: CheckpointManager | null = null;

  // Active sub-components (at most one at a time)
  private transitionSequence: TransitionSequence | null = null;
  private greetingCard: GreetingCard | null = null;
  private completionPanel: CompletionPanel | null = null;
  private delayedCallTween: gsap.core.Tween | null = null;

  constructor(worldScene: Container, screenWidth: number, screenHeight: number) {
    this.worldScene = worldScene;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
  }

  /**
   * Set references to WorldScene subsystems.
   * Called from WorldScene.prepare() after all subsystems are created.
   */
  setReferences(refs: {
    snowSystem: SnowSystem;
    character: Character;
    worldContainer: Container;
    progressHUD: ProgressHUD;
    progressStore: ProgressStore;
    checkpointManager: CheckpointManager;
    disableInput: () => void;
    enableInput: () => void;
  }): void {
    this.snowSystem = refs.snowSystem;
    this.character = refs.character;
    this.worldContainer = refs.worldContainer;
    this.progressHUD = refs.progressHUD;
    this.progressStore = refs.progressStore;
    this.checkpointManager = refs.checkpointManager;
    this.disableInput = refs.disableInput;
    this.enableInput = refs.enableInput;
  }

  /**
   * Check if all 7 checkpoints are complete.
   * Called after each mini-game completes and on startup (resume scenario).
   * If all complete, starts the 10-second free-explore timer.
   */
  checkCompletion(): void {
    if (this.triggered) return;
    if (!this.progressStore?.allComplete(7)) return;
    this.triggered = true;

    // 10 seconds of free exploration before cinematic starts
    this.delayedCallTween = gsap.delayedCall(10, () => this.startTransition());
  }

  /** Update screen dimensions on resize. Forwards to active child. */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    if (this.transitionSequence) this.transitionSequence.resize(width, height);
    if (this.greetingCard) this.greetingCard.resize(width, height);
    if (this.completionPanel) this.completionPanel.resize(width, height);
  }

  /** Clean up all resources and sub-components. */
  destroy(): void {
    if (this.delayedCallTween) {
      this.delayedCallTween.kill();
      this.delayedCallTween = null;
    }

    if (this.transitionSequence) {
      this.transitionSequence.removeFromParent();
      this.transitionSequence.destroy();
      this.transitionSequence = null;
    }

    if (this.greetingCard) {
      this.greetingCard.removeFromParent();
      this.greetingCard.destroy();
      this.greetingCard = null;
    }

    if (this.completionPanel) {
      this.completionPanel.removeFromParent();
      this.completionPanel.destroy();
      this.completionPanel = null;
    }
  }

  // --- Private flow methods ---

  /**
   * Phase 3: Start the cinematic transition sequence.
   * Creates TransitionSequence, wires events, and plays.
   */
  private startTransition(): void {
    if (!this.character || !this.worldContainer || !this.progressHUD) return;

    this.transitionSequence = new TransitionSequence(this.screenWidth, this.screenHeight);
    this.worldScene.addChild(this.transitionSequence);

    // Listen for movement lock (triggered when "?" mark appears)
    this.transitionSequence.on('lockMovement', () => {
      this.disableInput?.();
    });

    // Listen for transition complete (after explosion fades)
    this.transitionSequence.on('complete', () => {
      this.showGreeting();
    });

    // Start the sequence with character position, camera offset, and HUD position
    this.transitionSequence.start(
      this.character.x,
      this.character.y,
      this.worldContainer.x,
      this.progressHUD.x,
      this.progressHUD.y,
    );
  }

  /**
   * Phase 4: Show the greeting card with typewriter effect.
   * Removes transition, fades snow, starts typewriter.
   */
  private showGreeting(): void {
    // Remove transition sequence
    if (this.transitionSequence) {
      this.transitionSequence.removeFromParent();
      this.transitionSequence.destroy();
      this.transitionSequence = null;
    }

    // Fade out snow
    this.snowSystem?.fadeOut(2);

    // Create and show greeting card
    this.greetingCard = new GreetingCard(this.screenWidth, this.screenHeight);
    this.worldScene.addChild(this.greetingCard);
    this.greetingCard.startTypewriter();

    // Listen for dismiss (user taps after typewriter completes)
    this.greetingCard.on('dismiss', () => {
      this.showCompletionPanel();
    });
  }

  /**
   * Phase 5: Show the completion panel with replay/reset buttons.
   * Removes greeting card, enables replay mode on checkpoints.
   */
  private showCompletionPanel(): void {
    // Remove greeting card
    if (this.greetingCard) {
      this.greetingCard.removeFromParent();
      this.greetingCard.destroy();
      this.greetingCard = null;
    }

    // Create completion panel
    this.completionPanel = new CompletionPanel(
      this.screenWidth,
      this.screenHeight,
      // onReplay: return to world with replay mode
      () => {
        if (this.completionPanel) {
          this.completionPanel.removeFromParent();
          this.completionPanel.destroy();
          this.completionPanel = null;
        }
        // Re-enable world interaction
        this.enableInput?.();
        // Enable checkpoint replay mode (completed checkpoints show entry prompts)
        if (this.checkpointManager) {
          this.checkpointManager.replayMode = true;
        }
        // triggered stays true -- greeting will not play again
      },
      // onReset: clear progress and reload page
      () => {
        this.progressStore?.reset();
        location.reload();
      },
    );
    this.worldScene.addChild(this.completionPanel);
  }
}
