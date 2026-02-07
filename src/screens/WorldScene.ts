import { Container, Point, Text } from 'pixi.js';
import type { Renderer } from 'pixi.js';
import gsap from 'gsap';
import { ParallaxBackground } from '../world/ParallaxBackground';
import { WorldCamera } from '../world/WorldCamera';
import { SnowSystem } from '../world/SnowSystem';
import { createTerrain, terrainOffset } from '../world/terrain';
import { buildWorld } from '../world/WorldBuilder';
import { Character } from '../character/Character';
import { FootprintTrail } from '../character/FootprintTrail';
import { CheckpointManager } from '../checkpoint/CheckpointManager';
import { ProgressHUD } from '../ui/ProgressHUD';
import { HintArrow } from '../ui/HintArrow';
import { MiniGameManager } from '../minigame/MiniGameManager';
import { CompletionManager } from '../completion/CompletionManager';
import type { CityLandmark } from '../world/CityLandmark';
import { palette } from '../world/palette';
import { progressStore } from '../main';
import {
  WORLD_WIDTH,
  GROUND_Y_RATIO,
  EDGE_WARNING_TEXT,
  CITIES,
  getCityX,
} from '../world/config';

/**
 * The main game screen -- a winter world with parallax sky,
 * falling snow, rolling terrain, and a player-controlled character.
 *
 * The player clicks/taps anywhere on screen and the character
 * skips toward that world position, following rolling terrain hills.
 *
 * Implements the AppScreen lifecycle (prepare, show, hide, update, resize).
 * After loading, Navigation transitions here from LoadingScreen.
 */
export class WorldScene extends Container {
  /** PixiJS renderer reference for subsystem creation */
  private renderer: Renderer;

  /** Parallax sky/mountain/hill layers behind the world */
  private parallaxBg!: ParallaxBackground;

  /** Scrollable container holding all world-space objects (terrain, character, etc.) */
  private worldContainer!: Container;

  /** Camera controls worldContainer offset and edge clamping */
  private camera!: WorldCamera;

  /** Viewport-space snow particle system */
  private snowSystem!: SnowSystem;

  /** City landmark objects for proximity-based name reveals */
  private landmarks: CityLandmark[] = [];

  /** Edge warning text overlay (viewport space) */
  private edgeWarning!: Text;

  /** Whether the edge warning is currently visible */
  private edgeWarningVisible = false;

  /** Current viewport dimensions */
  private screenWidth = 800;
  private screenHeight = 600;

  /** Player-controlled character */
  private character!: Character;

  /** Base ground Y position (recalculated on resize) */
  private groundBaseY = 0;

  /** Boot-print footprints that trail behind the character */
  private footprintTrail!: FootprintTrail;

  /** Previous character position for computing per-frame step distance */
  private prevCharX = 0;
  private prevCharY = 0;

  /** Checkpoint system: glows, proximity detection, entry prompts */
  private checkpointManager!: CheckpointManager;

  /** Progress HUD: 7 photo frames in top-right corner */
  private progressHUD!: ProgressHUD;

  /** Hint arrow: directional guide toward nearest unvisited checkpoint */
  private hintArrow!: HintArrow;

  /** Mini-game lifecycle orchestrator (overlay on WorldScene) */
  private miniGameManager!: MiniGameManager;

  /** Completion sequence orchestrator (final greeting flow) */
  private completionManager!: CompletionManager;

  /** Reusable Point for screen-to-world coordinate conversion (avoids GC) */
  private tempPoint = new Point();

  constructor(renderer: Renderer) {
    super();
    this.renderer = renderer;
  }

  // -- AppScreen lifecycle --

  prepare(): void {
    const sw = this.screenWidth;
    const sh = this.screenHeight;

    // 1. Parallax background (behind everything)
    this.parallaxBg = new ParallaxBackground(this.renderer, sw, sh);
    this.addChild(this.parallaxBg.container);

    // 2. World container (scrollable ground layer)
    this.worldContainer = new Container();
    this.addChild(this.worldContainer);

    // 3. Terrain
    this.groundBaseY = sh * GROUND_Y_RATIO;
    const terrain = createTerrain(WORLD_WIDTH, this.groundBaseY, sh);
    this.worldContainer.addChild(terrain);

    // 3b. City landmarks and between-city details
    const { landmarks } = buildWorld(this.worldContainer, this.groundBaseY);
    this.landmarks = landmarks;

    // 3c. Character -- placed in middle of walkable snow band at first city (Melitopol)
    this.character = new Character();
    this.character.x = getCityX(0);
    const terrainY = this.groundBaseY + terrainOffset(this.character.x);
    this.character.y = terrainY + (sh - 10 - terrainY) * 0.3;
    this.worldContainer.addChild(this.character);
    this.prevCharX = this.character.x;
    this.prevCharY = this.character.y;

    // 3d. Footprint trail (world space, behind character)
    this.footprintTrail = new FootprintTrail(this.worldContainer);

    // 4. Camera -- start centered on character's initial position
    this.camera = new WorldCamera(this.worldContainer, WORLD_WIDTH, sw);
    this.camera.setCameraX(this.character.x);

    // 5. Snow system (viewport space -- on TOP of everything, not in worldContainer)
    this.snowSystem = new SnowSystem(this.renderer, sw, sh);
    this.addChild(this.snowSystem.container);

    // 5b. Checkpoint system -- glows on landmarks, proximity detection
    this.checkpointManager = new CheckpointManager(
      this.worldContainer,
      this.landmarks,
      progressStore,
    );
    this.checkpointManager.resize(sw, sh);

    // Checkpoint entry launches mini-game via MiniGameManager
    this.checkpointManager.onEnter = (id: string) => {
      this.miniGameManager.startGame(id);
    };

    // 5c. Progress HUD (viewport space -- top-right corner)
    this.progressHUD = new ProgressHUD();
    this.progressHUD.refresh(progressStore, CITIES.map((c) => c.id));
    this.progressHUD.x = sw - (7 * 34 + 10);
    this.progressHUD.y = 15;
    this.addChild(this.progressHUD);

    // 5d. Hint arrow (viewport space)
    this.hintArrow = new HintArrow();
    this.hintArrow.resize(sw, sh);
    this.addChild(this.hintArrow);

    // Listen for hint arrow navigate event -- auto-walk to nearest unvisited checkpoint
    this.hintArrow.on('navigate', () => {
      const nearest = this.checkpointManager.getNearestUnvisited(this.character.x);
      if (nearest) {
        const targetTerrainY = this.groundBaseY + terrainOffset(nearest.x);
        const targetY = targetTerrainY + (sh - 10 - targetTerrainY) * 0.3;
        this.character.setTarget(nearest.x, targetY);
      }
    });

    // 5e. Mini-game manager (viewport-space overlay)
    this.miniGameManager = new MiniGameManager(this, sw, sh);
    this.miniGameManager.onPause = () => {
      this.checkpointManager.setPaused(true);
      this.hintArrow.setPaused(true);
    };
    this.miniGameManager.onResume = () => {
      this.checkpointManager.setPaused(false);
      this.hintArrow.setPaused(false);
    };
    this.miniGameManager.onComplete = (id: string) => {
      this.checkpointManager.completeCheckpoint(id, progressStore);
      // Show photo thumbnail for the freshly completed checkpoint (before refresh, which only shows gold fill)
      const cityIndex = CITIES.findIndex((c) => c.id === id);
      if (cityIndex >= 0) this.progressHUD.markCompleted(cityIndex, id);
      this.progressHUD.refresh(progressStore, CITIES.map((c) => c.id));
      this.hintArrow.resetTimer();
      this.completionManager.checkCompletion();
    };

    // 5f. Completion manager (final greeting sequence)
    this.completionManager = new CompletionManager(this, sw, sh);
    this.completionManager.setReferences({
      snowSystem: this.snowSystem,
      character: this.character,
      worldContainer: this.worldContainer,
      progressHUD: this.progressHUD,
      progressStore: progressStore,
      checkpointManager: this.checkpointManager,
      disableInput: () => this.off('pointertap', this.onTapToMove, this),
      enableInput: () => this.on('pointertap', this.onTapToMove, this),
    });

    // Check if already complete on load (resume scenario)
    this.completionManager.checkCompletion();

    // 6. Edge warning text (viewport space, centered, initially hidden)
    this.edgeWarning = new Text({
      text: EDGE_WARNING_TEXT,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 24,
        fill: palette.textLight,
        align: 'center',
        dropShadow: {
          color: palette.textShadow,
          blur: 4,
          distance: 2,
          angle: Math.PI / 4,
        },
      },
    });
    this.edgeWarning.anchor.set(0.5);
    this.edgeWarning.x = sw / 2;
    this.edgeWarning.y = sh * 0.15;
    this.edgeWarning.alpha = 0;
    this.edgeWarning.visible = false;
    this.addChild(this.edgeWarning);

    // 7. Set up click-to-move input
    this.eventMode = 'static';
    this.hitArea = { contains: () => true };
    this.on('pointertap', this.onTapToMove, this);
  }

  async show(): Promise<void> {
    await gsap.to(this, { alpha: 1, duration: 0.6, ease: 'power2.out' });
  }

  async hide(): Promise<void> {
    // Kill all GSAP tweens on this scene
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.edgeWarning);

    // Remove click-to-move input
    this.off('pointertap', this.onTapToMove, this);

    // Clean up footprint trail
    this.footprintTrail.destroy();

    // Clean up checkpoint system, mini-game, and completion manager
    this.checkpointManager.destroy();
    this.hintArrow.destroy();
    this.miniGameManager.destroy();
    this.completionManager.destroy();

    await gsap.to(this, { alpha: 0, duration: 0.4, ease: 'power2.in' });
  }

  update(delta: number): void {
    // 1. Update character movement and animation (2D on snow surface)
    this.character.update(delta, this.groundBaseY, terrainOffset, this.screenHeight - 10);

    // 2. Footprint trail -- compute 2D step distance from position delta
    const dxStep = this.character.x - this.prevCharX;
    const dyStep = this.character.y - this.prevCharY;
    const stepDistance = Math.sqrt(dxStep * dxStep + dyStep * dyStep);
    this.prevCharX = this.character.x;
    this.prevCharY = this.character.y;
    this.footprintTrail.update(
      this.character.x,
      this.character.y,
      stepDistance,
      this.character.isMoving,
    );

    // 3. Camera follow with elastic damping + idle breathing sway
    const breatheOffset = this.camera.updateBreathing(delta, !this.character.isMoving);
    this.camera.followTarget(this.character.x + breatheOffset, delta);

    // 4. Update snow (viewport-space, order-independent)
    this.snowSystem.update(delta);

    // 5. Update parallax based on (now-updated) camera position
    this.parallaxBg.updateScroll(this.camera.centerX);

    // 6. Edge warning fade in/out + wave reaction at edges
    const edge = this.camera.isNearEdge();
    if (edge !== null && !this.edgeWarningVisible) {
      this.edgeWarningVisible = true;
      this.edgeWarning.visible = true;
      gsap.killTweensOf(this.edgeWarning);
      gsap.to(this.edgeWarning, {
        alpha: 1,
        duration: 0.4,
        ease: 'back.out(1.7)',
      });
    } else if (edge === null && this.edgeWarningVisible) {
      this.edgeWarningVisible = false;
      gsap.killTweensOf(this.edgeWarning);
      gsap.to(this.edgeWarning, {
        alpha: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          this.edgeWarning.visible = false;
        },
      });
    }

    // Wave reaction at world edges
    if (edge !== null) {
      this.character.playWaveReaction();
    }

    // 7. City name proximity checks + jump reaction near landmarks
    for (const landmark of this.landmarks) {
      landmark.checkProximity(this.camera.centerX);

      // Jump reaction when character is within 200px of a landmark
      const dist = Math.abs(this.character.x - landmark.x);
      if (dist < 200) {
        this.character.playJumpReaction();
        break; // One reaction at a time
      }
    }

    // 8. Checkpoint proximity detection (entry prompt)
    this.checkpointManager.update(this.character.x, this.character.y, this.camera.centerX);

    // 9. Hint arrow distance-aware timer
    const nearestUnvisited = this.checkpointManager.getNearestUnvisited(this.character.x);
    this.hintArrow.update(
      delta,
      this.character.x,
      nearestUnvisited ? nearestUnvisited.x : null,
      this.character.isMoving,
    );

    // 10. Mini-game update (forwarded to active game if any)
    this.miniGameManager.update(delta);
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Recalculate ground base Y
    this.groundBaseY = height * GROUND_Y_RATIO;

    // Update subsystems
    this.parallaxBg.resize(width, height);
    this.snowSystem.resize(width, height);
    this.camera.resize(width);

    // Reposition edge warning text
    this.edgeWarning.x = width / 2;
    this.edgeWarning.y = height * 0.15;

    // Update checkpoint system
    this.checkpointManager.resize(width, height);

    // Reposition progress HUD
    this.progressHUD.x = width - (7 * 34 + 10);
    this.progressHUD.y = 15;

    // Update hint arrow
    this.hintArrow.resize(width, height);

    // Update mini-game manager
    this.miniGameManager.resize(width, height);

    // Update completion manager
    this.completionManager.resize(width, height);
  }

  // -- Click-to-move input --

  /**
   * Handle click/tap: convert screen position to world coordinates
   * and set the character's movement target.
   */
  private onTapToMove(e: { global: { x: number; y: number } }): void {
    const worldPos = this.worldContainer.toLocal(e.global, undefined, this.tempPoint);
    this.character.setTarget(worldPos.x, worldPos.y);
  }
}
