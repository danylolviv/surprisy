import { ParticleContainer, Particle, Graphics, Texture } from 'pixi.js';
import type { Renderer } from 'pixi.js';
import gsap from 'gsap';

/**
 * Internal tracking data for each snow particle.
 * Extends beyond what Particle stores: fall speed, drift amplitude, and sine phase.
 */
interface SnowParticle {
  /** The PixiJS Particle instance */
  particle: Particle;
  /** Fall speed in px/frame (0.3-1.2) */
  speed: number;
  /** Horizontal drift amplitude (0.15-0.45) */
  drift: number;
  /** Current sine wave phase for horizontal drift */
  driftPhase: number;
}

/**
 * Determine adaptive snow particle count based on device capability.
 * Desktop: 350, Mobile: 200, Low-end Android: 100.
 */
function getSnowCount(): number {
  const isLowEnd =
    /Android/.test(navigator.userAgent) &&
    (navigator.hardwareConcurrency ?? 4) <= 4;
  const isMobile = 'ontouchstart' in window;

  if (isLowEnd) return 100;
  if (isMobile) return 200;
  return 350;
}

/**
 * High-performance snow particle system using PixiJS v8 ParticleContainer.
 *
 * Creates a cozy falling-snow atmosphere across the viewport.
 * Operates in viewport/screen space (not world space) -- add `container`
 * directly to the stage, NOT to the scrolling world container.
 *
 * Particles have varying sizes, alpha, speeds, and sinusoidal horizontal drift
 * to create a natural, gentle snowfall effect.
 */
export class SnowSystem {
  /** The ParticleContainer -- add this to the stage for rendering */
  public container: ParticleContainer;

  /** Internal particle tracking data */
  private particles: SnowParticle[] = [];

  /** Current viewport dimensions */
  private screenWidth: number;
  private screenHeight: number;

  /** Shared snow texture (kept for cleanup) */
  private snowTexture: Texture;

  /** Whether the system has been stopped (no updates after fade completes). */
  private stopped = false;

  /**
   * @param renderer - PixiJS Renderer, used to generate the snow texture
   * @param screenWidth - Current viewport width
   * @param screenHeight - Current viewport height
   */
  constructor(renderer: Renderer, screenWidth: number, screenHeight: number) {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    // 1. Create a small white circle texture for snow particles
    const graphics = new Graphics().circle(0, 0, 3).fill({ color: 0xffffff });
    this.snowTexture = renderer.generateTexture({
      target: graphics,
      resolution: 2,
    });
    graphics.destroy();

    // Set linear scale mode for soft edges (not pixel-art nearest-neighbor)
    this.snowTexture.source.scaleMode = 'linear';

    // 2. Determine adaptive particle count
    const count = getSnowCount();

    // 3. Create ParticleContainer -- only position changes per frame
    //    (scale and alpha are set once at creation and stay static)
    this.container = new ParticleContainer({
      dynamicProperties: {
        position: true,
        rotation: false,
        color: false,
        vertex: false,
        uvs: false,
      },
    });

    // 4. Create particles with varying properties
    for (let i = 0; i < count; i++) {
      const scale = 0.3 + Math.random() * 0.7; // 0.3-1.0
      const particle = new Particle({
        texture: this.snowTexture,
        x: Math.random() * screenWidth,
        y: Math.random() * screenHeight,
        scaleX: scale,
        scaleY: scale,
        alpha: 0.3 + Math.random() * 0.4, // 0.3-0.7
        anchorX: 0.5,
        anchorY: 0.5,
      });

      const snowParticle: SnowParticle = {
        particle,
        speed: 0.3 + Math.random() * 0.9, // 0.3-1.2
        drift: 0.15 + Math.random() * 0.3, // 0.15-0.45
        driftPhase: Math.random() * Math.PI * 2,
      };

      this.particles.push(snowParticle);
      this.container.addParticle(particle);
    }
  }

  /**
   * Update all particle positions. Call each frame.
   * @param delta - Frame time in normalized units (1 = one frame at 60fps)
   */
  update(delta: number): void {
    if (this.stopped) return;
    for (let i = 0; i < this.particles.length; i++) {
      const sp = this.particles[i];
      const p = sp.particle;

      // Fall downward
      p.y += sp.speed * delta;

      // Sinusoidal horizontal drift
      sp.driftPhase += 0.015 * delta;
      p.x += Math.sin(sp.driftPhase) * sp.drift * delta;

      // Wrap at bottom edge: reset to top
      if (p.y > this.screenHeight + 10) {
        p.y = -10;
        p.x = Math.random() * this.screenWidth;
      }

      // Wrap horizontal edges
      if (p.x < -10) {
        p.x = this.screenWidth + 10;
      } else if (p.x > this.screenWidth + 10) {
        p.x = -10;
      }
    }
  }

  /**
   * Gracefully fade out snow over the given duration (seconds).
   * After fade completes, stops updating particles.
   */
  fadeOut(duration: number = 2): void {
    if (this.stopped) return;
    gsap.to(this.container, {
      alpha: 0,
      duration,
      ease: 'power2.inOut',
      onComplete: () => {
        this.stopped = true;
      },
    });
  }

  /**
   * Handle viewport resize. Redistributes any particles outside new bounds.
   * @param screenWidth - New viewport width
   * @param screenHeight - New viewport height
   */
  resize(screenWidth: number, screenHeight: number): void {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    // Redistribute particles that are now outside bounds
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i].particle;
      if (p.x > screenWidth) {
        p.x = Math.random() * screenWidth;
      }
      if (p.y > screenHeight) {
        p.y = Math.random() * screenHeight;
      }
    }
  }

  /**
   * Clean up all resources.
   */
  destroy(): void {
    this.container.destroy();
    this.snowTexture.destroy(true);
    this.particles.length = 0;
  }
}
