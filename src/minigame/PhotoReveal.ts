import { Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import gsap from 'gsap';
import { REVEAL_VARIATIONS, RevealVariation } from './photoRevealVariations';

/** Convert degrees to radians. */
function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Polaroid aspect ratio: 3 wide by 4 tall (portrait). */
const POLAROID_ASPECT = 3 / 4;

interface PolaroidLayout {
  cardW: number;
  cardH: number;
  photoW: number;
  photoH: number;
  borderSide: number;
  borderTop: number;
  borderBottom: number;
  /** Y offset of photo center within the card (accounts for larger bottom border). */
  photoOffsetY: number;
}

/**
 * Calculate responsive Polaroid dimensions that fit within the viewport.
 * Card fills up to 85% width and 80% height, maintaining portrait aspect.
 */
function calculatePolaroidSize(screenW: number, screenH: number): PolaroidLayout {
  const maxW = screenW * 0.85;
  const maxH = screenH * 0.80;

  // Start from max width, derive height from aspect ratio
  let cardW = maxW;
  let cardH = cardW / POLAROID_ASPECT;

  // If too tall, constrain by height
  if (cardH > maxH) {
    cardH = maxH;
    cardW = cardH * POLAROID_ASPECT;
  }

  // Borders -- Instax/Polaroid proportions
  const borderSide = cardW * 0.08;
  const borderTop = cardH * 0.06;
  const borderBottom = cardH * 0.14;

  const photoW = cardW - borderSide * 2;
  const photoH = cardH - borderTop - borderBottom;

  // Photo center offset from card center (shifted up because bottom border is larger)
  const photoTopFromCardCenter = -cardH / 2 + borderTop;
  const photoCenterY = photoTopFromCardCenter + photoH / 2;

  return {
    cardW,
    cardH,
    photoW,
    photoH,
    borderSide,
    borderTop,
    borderBottom,
    photoOffsetY: photoCenterY,
  };
}

/**
 * Polaroid-style photo reveal overlay.
 * Displays a photo within a white Polaroid frame with a GSAP unfold animation.
 * Each checkpoint gets a subtly different animation via RevealVariation configs.
 *
 * Lifecycle:
 * 1. Construct (hidden)
 * 2. await show() -- loads photo, builds frame, plays unfold animation
 * 3. User taps anywhere after animation -- fades out and emits 'dismiss'
 *
 * Replaces PhotoRevealStub with the real implementation.
 */
export class PhotoReveal extends Container {
  private card: Container;
  private frame: Graphics;
  private shadow: Graphics;
  private photo: Sprite | null = null;
  private photoMask: Graphics | null = null;
  private timeline: gsap.core.Timeline | null = null;
  private screenWidth: number;
  private screenHeight: number;
  private checkpointId: string;
  private variation: RevealVariation;
  private dismissable = false;
  private dismissed = false;

  constructor(checkpointId: string, screenWidth: number, screenHeight: number) {
    super();

    this.checkpointId = checkpointId;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    // Look up variation; fall back to melitopol defaults if checkpoint unknown
    this.variation = REVEAL_VARIATIONS[checkpointId] ?? REVEAL_VARIATIONS['melitopol'];

    // Card container groups frame + photo + mask
    this.card = new Container();
    this.addChild(this.card);

    // Create frame and shadow graphics (will be drawn in buildLayout)
    this.shadow = new Graphics();
    this.card.addChild(this.shadow);

    this.frame = new Graphics();
    this.card.addChild(this.frame);

    // Start hidden until show() is called
    this.alpha = 0;
    this.visible = false;

    // Full-screen interactivity for tap-to-dismiss
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = { contains: () => true };

    this.on('pointertap', () => {
      if (!this.dismissable || this.dismissed) return;
      this.dismissed = true;
      gsap.to(this, {
        alpha: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => { this.emit('dismiss'); },
      });
    });
  }

  /**
   * Load the photo texture, build the Polaroid layout, and play
   * the unfold animation. Resolves when animation completes.
   */
  async show(): Promise<void> {
    // Load photo texture with BASE_URL for deployment
    const texture = await Assets.load<Texture>(
      `${import.meta.env.BASE_URL}photos/${this.checkpointId}.jpg`,
    );

    // Build the visual layout
    this.buildLayout(texture);

    // Position card at screen center
    this.card.x = this.screenWidth / 2;
    this.card.y = this.screenHeight / 2;

    // Make visible
    this.visible = true;
    this.alpha = 1;

    // Play unfold animation
    await this.playUnfoldAnimation();
  }

  /**
   * Build the Polaroid frame, photo sprite, and mask.
   */
  private buildLayout(texture: Texture): void {
    const layout = calculatePolaroidSize(this.screenWidth, this.screenHeight);

    // Shadow (drawn behind frame)
    this.shadow.clear();
    this.shadow.roundRect(
      -layout.cardW / 2 + 3,
      -layout.cardH / 2 + 3,
      layout.cardW,
      layout.cardH,
      4,
    );
    this.shadow.fill({ color: 0x1a1020, alpha: 0.15 });

    // White Polaroid frame
    this.frame.clear();
    this.frame.roundRect(
      -layout.cardW / 2,
      -layout.cardH / 2,
      layout.cardW,
      layout.cardH,
      4,
    );
    this.frame.fill({ color: 0xffffff });

    // Remove old photo/mask if rebuilding (resize case)
    if (this.photoMask) {
      this.card.removeChild(this.photoMask);
      this.photoMask.destroy();
      this.photoMask = null;
    }
    if (this.photo) {
      this.card.removeChild(this.photo);
      this.photo.destroy();
      this.photo = null;
    }

    // Photo mask -- clips photo to inner area
    // Must be added as child BEFORE being assigned as mask (PixiJS v8)
    this.photoMask = new Graphics();
    this.photoMask.rect(
      -layout.photoW / 2,
      layout.photoOffsetY - layout.photoH / 2,
      layout.photoW,
      layout.photoH,
    );
    this.photoMask.fill({ color: 0xffffff });
    this.card.addChild(this.photoMask);

    // Photo sprite
    this.photo = new Sprite(texture);
    this.photo.anchor.set(0.5, 0.5);

    // Uniform scale to cover the inner photo area
    const scaleX = layout.photoW / texture.width;
    const scaleY = layout.photoH / texture.height;
    const photoScale = Math.max(scaleX, scaleY);
    this.photo.scale.set(photoScale);

    // Center within inner photo area
    this.photo.x = 0;
    this.photo.y = layout.photoOffsetY;

    // Assign mask
    this.photo.mask = this.photoMask;

    // Start transparent -- will "develop" during animation
    this.photo.alpha = 0;

    this.card.addChild(this.photo);
  }

  /**
   * Play the GSAP unfold animation sequence.
   * Returns a promise that resolves when the timeline completes.
   */
  private playUnfoldAnimation(): Promise<void> {
    const v = this.variation;

    // Apply initial state
    this.card.alpha = 0;
    this.card.scale.set(v.scaleStart);
    this.card.rotation = deg2rad(v.initialRotation);
    this.card.x += v.entryOffsetX;
    this.card.y += v.entryOffsetY;

    // Target center position
    const targetX = this.screenWidth / 2;
    const targetY = this.screenHeight / 2;

    // Slide duration is about 35% of total
    const slideDuration = v.totalDuration * 0.35;
    // Settle overlap starts slightly after slide begins
    const settleDuration = v.totalDuration * 0.3;
    // Photo develop duration
    const developDuration = v.totalDuration * 0.4;

    return new Promise<void>((resolve) => {
      this.timeline = gsap.timeline({
        onComplete: () => {
          this.dismissable = true;
          resolve();
        },
      });

      // Step a: Card slides to center + scales to 1 + fades in
      this.timeline.to(this.card, {
        x: targetX,
        y: targetY,
        alpha: 1,
        duration: slideDuration,
        ease: v.ease,
      });
      this.timeline.to(
        this.card.scale,
        {
          x: 1,
          y: 1,
          duration: slideDuration,
          ease: v.ease,
        },
        '<',
      );

      // Step b: Rotation settles to 0 (overlapping with slide)
      this.timeline.to(
        this.card,
        {
          rotation: 0,
          duration: settleDuration,
          ease: v.settleEase,
        },
        '<0.1',
      );

      // Step c: Photo "develops" -- alpha 0 -> 1
      if (this.photo) {
        this.timeline.to(
          this.photo,
          {
            alpha: 1,
            duration: developDuration,
            ease: 'power1.in',
          },
          `<${v.developDelay}`,
        );
      }
    });
  }

  /**
   * Recalculate layout for new screen dimensions.
   */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Rebuild frame if photo is loaded
    if (this.photo && this.photo.texture) {
      this.buildLayout(this.photo.texture);
    }

    // Reposition card at center
    this.card.x = width / 2;
    this.card.y = height / 2;
  }

  /**
   * Kill all GSAP tweens and clean up children.
   */
  override destroy(): void {
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.card);
    gsap.killTweensOf(this.card.scale);
    if (this.photo) {
      gsap.killTweensOf(this.photo);
    }
    super.destroy({ children: true });
  }
}
