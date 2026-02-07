import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';

const PHOTO_COUNT = 7;
const PHOTO_SIZE = 24;
const TRAIL_INTERVAL_MS = 50;
const SPARKLE_COUNT = 35;

/**
 * Cinematic transition sequence that plays after all 7 checkpoints are found.
 *
 * Timeline:
 *  [0s]       "!" mark bounces in above character
 *  [3s]       "?" mark bounces in + emit 'lockMovement'
 *  [3s]       7 gold photo squares launch from HUD corner with sparkle trails
 *  [5.5-7.5s] Photos arrive at screen center (staggered)
 *  [7.5s]     Sparkle explosion triggered by last photo arrival
 *  [~9s]      Emit 'complete' after explosion fades
 */
export class TransitionSequence extends Container {
  private timeline: gsap.core.Timeline;
  private screenWidth: number;
  private screenHeight: number;
  private markContainer: Container;
  private photoContainer: Container;
  private sparkleContainer: Container;

  /** All individual tweens (photo flights, sparkle fades, etc.) for cleanup. */
  private activeTweens: gsap.core.Tween[] = [];
  /** Trail spawn interval IDs for cleanup. */
  private trailIntervals: ReturnType<typeof setInterval>[] = [];

  constructor(screenWidth: number, screenHeight: number) {
    super();
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    this.markContainer = new Container();
    this.photoContainer = new Container();
    this.sparkleContainer = new Container();

    this.addChild(this.markContainer);
    this.addChild(this.photoContainer);
    this.addChild(this.sparkleContainer);

    this.timeline = gsap.timeline({ paused: true });
  }

  /**
   * Start the cinematic sequence.
   * @param characterWorldX - Character X in world space
   * @param characterWorldY - Character Y in world space
   * @param cameraOffsetX - Current camera offset (worldContainer.x)
   * @param hudCornerX - Screen X of the ProgressHUD (photo flight origin)
   * @param hudCornerY - Screen Y of the ProgressHUD (photo flight origin)
   */
  start(
    characterWorldX: number,
    characterWorldY: number,
    cameraOffsetX: number,
    hudCornerX: number,
    hudCornerY: number,
  ): void {
    // Character position in viewport space
    const vpX = characterWorldX + cameraOffsetX;
    const vpY = characterWorldY - 115;

    // --- Phase 1: "!" mark ---
    const exclamation = this.createMark('!', 0xffd700);
    exclamation.x = vpX;
    exclamation.y = vpY;
    exclamation.scale.set(0);
    this.markContainer.addChild(exclamation);

    // Bounce-in at t=0
    this.timeline.to(exclamation, {
      pixi: { scale: 1 },
      duration: 0.4,
      ease: 'back.out(2)',
    }, 0);

    // Gentle bob (starts after bounce completes)
    this.timeline.to(exclamation, {
      y: vpY - 5,
      duration: 0.8,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    }, 0.4);

    // --- Phase 2: "?" mark at t=3s ---
    const question = this.createMark('?', 0xff6b6b);
    question.x = vpX + 15;
    question.y = vpY;
    question.scale.set(0);
    this.markContainer.addChild(question);

    this.timeline.to(question, {
      pixi: { scale: 1 },
      duration: 0.4,
      ease: 'back.out(2)',
      onStart: () => {
        this.emit('lockMovement');
      },
    }, 3);

    // Bob for question mark too
    this.timeline.to(question, {
      y: vpY - 5,
      duration: 0.8,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    }, 3.4);

    // --- Phase 3: Photo flight at t=3s ---
    const centerX = this.screenWidth / 2;
    const centerY = this.screenHeight / 2;

    this.timeline.call(() => {
      this.launchPhotos(hudCornerX, hudCornerY, centerX, centerY);
    }, [], 3);

    this.timeline.play();
  }

  /**
   * Launch 7 gold photo squares from HUD corner to screen center
   * via curved bezier paths with sparkle trails.
   */
  private launchPhotos(
    startX: number,
    startY: number,
    centerX: number,
    centerY: number,
  ): void {
    let completedCount = 0;

    for (let i = 0; i < PHOTO_COUNT; i++) {
      const photo = new Graphics();
      photo.roundRect(0, 0, PHOTO_SIZE, PHOTO_SIZE, 3);
      photo.fill({ color: palette.windowGlow, alpha: 0.9 });
      photo.stroke({ color: palette.textLight, width: 1 });
      photo.pivot.set(PHOTO_SIZE / 2, PHOTO_SIZE / 2);
      photo.x = startX;
      photo.y = startY;
      this.photoContainer.addChild(photo);

      // Random bezier control point
      const cpX = startX + (Math.random() - 0.5) * this.screenWidth * 0.6;
      const cpY = startY + (Math.random() - 0.5) * this.screenHeight * 0.5;

      // Staggered durations (2.5s to 4.5s)
      const duration = 2.5 + (i / (PHOTO_COUNT - 1)) * 2.0;

      // Animate along quadratic bezier using progress proxy
      const proxy = { t: 0 };
      const tween = gsap.to(proxy, {
        t: 1,
        duration,
        ease: 'power2.in',
        onUpdate: () => {
          const t = proxy.t;
          const invT = 1 - t;
          // Quadratic bezier: B(t) = (1-t)^2*P0 + 2(1-t)t*P1 + t^2*P2
          photo.x = invT * invT * startX + 2 * invT * t * cpX + t * t * centerX;
          photo.y = invT * invT * startY + 2 * invT * t * cpY + t * t * centerY;
        },
        onComplete: () => {
          completedCount++;
          // When the last photo arrives, trigger explosion
          if (completedCount === PHOTO_COUNT) {
            this.clearTrails();
            this.photoContainer.removeChildren();
            this.triggerExplosion(centerX, centerY);
          }
        },
      });
      this.activeTweens.push(tween);

      // Sparkle trail: spawn a small white circle every 50ms
      const interval = setInterval(() => {
        if (photo.destroyed) {
          clearInterval(interval);
          return;
        }
        this.spawnTrailParticle(photo.x, photo.y);
      }, TRAIL_INTERVAL_MS);
      this.trailIntervals.push(interval);
    }
  }

  /** Spawn a single sparkle trail particle at the given position. */
  private spawnTrailParticle(x: number, y: number): void {
    const radius = 1.5 + Math.random() * 1.5;
    const particle = new Graphics();
    particle.circle(0, 0, radius);
    particle.fill({ color: 0xffffff, alpha: 0.8 });
    particle.x = x;
    particle.y = y;
    this.sparkleContainer.addChild(particle);

    const tween = gsap.to(particle, {
      alpha: 0,
      pixi: { scale: 0.3 },
      duration: 0.4,
      ease: 'power1.out',
      onComplete: () => {
        particle.destroy();
      },
    });
    this.activeTweens.push(tween);
  }

  /**
   * Sparkle explosion at center after all photos collide.
   * 30-40 star-shaped sparkles burst radially with color mix.
   */
  private triggerExplosion(cx: number, cy: number): void {
    const colors = [0xffd700, 0xffffff, 0xd0a0f0];
    let completedSparkles = 0;

    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const sparkle = new Graphics();
      const color = colors[i % colors.length];
      const outerR = 4 + Math.random() * 4;
      sparkle.star(0, 0, 4, outerR, outerR * 0.4);
      sparkle.fill({ color, alpha: 1 });
      sparkle.x = cx;
      sparkle.y = cy;
      sparkle.alpha = 1;
      sparkle.scale.set(0);
      this.sparkleContainer.addChild(sparkle);

      // Random radial burst
      const angle = Math.random() * Math.PI * 2;
      const distance = 80 + Math.random() * 120;
      const targetX = cx + Math.cos(angle) * distance;
      const targetY = cy + Math.sin(angle) * distance;
      const duration = 0.6 + Math.random() * 0.6;
      const rotationEnd = (Math.random() - 0.5) * Math.PI * 4;

      const tween = gsap.to(sparkle, {
        x: targetX,
        y: targetY,
        alpha: 0,
        rotation: rotationEnd,
        pixi: { scale: 1 },
        duration,
        ease: 'power2.out',
        onComplete: () => {
          sparkle.destroy();
          completedSparkles++;
          if (completedSparkles === SPARKLE_COUNT) {
            this.emitComplete();
          }
        },
      });
      this.activeTweens.push(tween);

      // Quick scale-in for initial burst feel
      gsap.fromTo(sparkle,
        { pixi: { scale: 0 } },
        {
          pixi: { scale: 1 },
          duration: 0.15,
          ease: 'back.out(2)',
        },
      );
    }
  }

  /** Emit 'complete' event signalling the transition is finished. */
  private emitComplete(): void {
    this.emit('complete');
  }

  /** Clear all trail spawn intervals. */
  private clearTrails(): void {
    for (const interval of this.trailIntervals) {
      clearInterval(interval);
    }
    this.trailIntervals = [];
  }

  /** Update screen dimensions on resize. */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;
  }

  override destroy(): void {
    // Kill the master timeline
    this.timeline.kill();

    // Kill all individual tweens
    for (const tween of this.activeTweens) {
      tween.kill();
    }
    this.activeTweens = [];

    // Clear trail intervals
    this.clearTrails();

    // Kill any tweens on child containers
    gsap.killTweensOf(this.markContainer);
    gsap.killTweensOf(this.photoContainer);
    gsap.killTweensOf(this.sparkleContainer);

    // Destroy children
    super.destroy({ children: true });
  }

  /** Create an "!" or "?" text mark with drop shadow. */
  private createMark(char: string, color: number): Text {
    const mark = new Text({
      text: char,
      style: {
        fontFamily: 'Georgia, serif',
        fontSize: 36,
        fontWeight: 'bold',
        fill: color,
        dropShadow: {
          color: palette.textShadow,
          blur: 6,
          distance: 2,
          angle: Math.PI / 4,
        },
      },
    });
    mark.anchor.set(0.5);
    return mark;
  }
}
