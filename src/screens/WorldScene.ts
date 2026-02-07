import { Container, Text } from 'pixi.js';
import type { Renderer } from 'pixi.js';
import gsap from 'gsap';
import { ParallaxBackground } from '../world/ParallaxBackground';
import { WorldCamera } from '../world/WorldCamera';
import { SnowSystem } from '../world/SnowSystem';
import { createTerrain } from '../world/terrain';
import { buildWorld } from '../world/WorldBuilder';
import type { CityLandmark } from '../world/CityLandmark';
import { palette } from '../world/palette';
import {
  WORLD_WIDTH,
  GROUND_Y_RATIO,
  EDGE_WARNING_TEXT,
  getCityX,
} from '../world/config';

/** Scroll speed in pixels per frame when holding arrow keys */
const SCROLL_SPEED = 6;

/**
 * The main game screen -- a scrollable winter world with parallax sky,
 * falling snow, rolling terrain, and camera-controlled viewport.
 *
 * Implements the AppScreen lifecycle (prepare, show, hide, update, resize).
 * After loading, Navigation transitions here from LoadingScreen.
 *
 * Temporary keyboard (arrow keys) and touch/mouse drag input is wired for
 * scrolling. This will be replaced by character movement in Phase 3.
 */
export class WorldScene extends Container {
  /** PixiJS renderer reference for subsystem creation */
  private renderer: Renderer;

  /** Parallax sky/mountain/hill layers behind the world */
  private parallaxBg!: ParallaxBackground;

  /** Scrollable container holding all world-space objects (terrain, etc.) */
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

  // -- Temporary scroll input state --
  private keysHeld = { left: false, right: false };
  private isDragging = false;
  private dragLastX = 0;

  /** Bound event handlers for cleanup */
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor(renderer: Renderer) {
    super();
    this.renderer = renderer;

    // Bind keyboard handlers for later cleanup
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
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
    const groundBaseY = sh * GROUND_Y_RATIO;
    const terrain = createTerrain(WORLD_WIDTH, groundBaseY, sh);
    this.worldContainer.addChild(terrain);

    // 3b. City landmarks and between-city details
    const { landmarks } = buildWorld(this.worldContainer, groundBaseY);
    this.landmarks = landmarks;

    // 4. Camera -- start centered on first city (Melitopol)
    this.camera = new WorldCamera(this.worldContainer, WORLD_WIDTH, sw);
    this.camera.setCameraX(getCityX(0));

    // 5. Snow system (viewport space -- on TOP of everything, not in worldContainer)
    this.snowSystem = new SnowSystem(this.renderer, sw, sh);
    this.addChild(this.snowSystem.container);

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

    // 7. Set up temporary scroll input
    this.setupScrollInput();
  }

  async show(): Promise<void> {
    await gsap.to(this, { alpha: 1, duration: 0.6, ease: 'power2.out' });
  }

  async hide(): Promise<void> {
    // Kill all GSAP tweens on this scene
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.edgeWarning);

    // Remove input listeners
    this.teardownScrollInput();

    await gsap.to(this, { alpha: 0, duration: 0.4, ease: 'power2.in' });
  }

  update(delta: number): void {
    // 1. Process keyboard scroll
    if (this.keysHeld.left) {
      this.camera.setCameraX(this.camera.centerX - SCROLL_SPEED * delta);
    }
    if (this.keysHeld.right) {
      this.camera.setCameraX(this.camera.centerX + SCROLL_SPEED * delta);
    }

    // 2. Update snow
    this.snowSystem.update(delta);

    // 3. Update parallax based on camera position
    this.parallaxBg.updateScroll(this.camera.centerX);

    // 4. Edge warning fade in/out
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

    // 5. City name proximity checks
    for (const landmark of this.landmarks) {
      landmark.checkProximity(this.camera.centerX);
    }
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Update subsystems
    this.parallaxBg.resize(width, height);
    this.snowSystem.resize(width, height);
    this.camera.resize(width);

    // Reposition edge warning text
    this.edgeWarning.x = width / 2;
    this.edgeWarning.y = height * 0.15;
  }

  // -- Temporary scroll input (replaced by character movement in Phase 3) --

  private setupScrollInput(): void {
    // Keyboard
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);

    // Touch/mouse drag
    this.eventMode = 'static';
    this.hitArea = { contains: () => true };
    this.on('pointerdown', this.onPointerDown, this);
    this.on('pointermove', this.onPointerMove, this);
    this.on('pointerup', this.onPointerUp, this);
    this.on('pointerupoutside', this.onPointerUp, this);
  }

  private teardownScrollInput(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);

    this.off('pointerdown', this.onPointerDown, this);
    this.off('pointermove', this.onPointerMove, this);
    this.off('pointerup', this.onPointerUp, this);
    this.off('pointerupoutside', this.onPointerUp, this);
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft' || e.key === 'a') this.keysHeld.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') this.keysHeld.right = true;
  }

  private onKeyUp(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft' || e.key === 'a') this.keysHeld.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') this.keysHeld.right = false;
  }

  private onPointerDown(e: { global: { x: number } }): void {
    this.isDragging = true;
    this.dragLastX = e.global.x;
  }

  private onPointerMove(e: { global: { x: number } }): void {
    if (!this.isDragging) return;
    const dx = e.global.x - this.dragLastX;
    this.dragLastX = e.global.x;
    // Drag left = move camera right (world scrolls left)
    this.camera.setCameraX(this.camera.centerX - dx);
  }

  private onPointerUp(): void {
    this.isDragging = false;
  }
}
