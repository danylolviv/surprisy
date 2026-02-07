import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { SnowPatch } from './SnowPatch';
import { palette } from '../../world/palette';

/** Number of snow patches to clear. */
const PATCH_COUNT = 18;

/**
 * Snow Globe Shake mini-game for Checkpoint 4 (Odense).
 *
 * The player taps/clicks on a decorative snow globe to clear snow patches,
 * gradually revealing colorful blocks underneath. Each tap removes one
 * random patch with a fade+scale animation. After all patches are cleared,
 * the game completes.
 *
 * Event-driven: onUpdate is a no-op.
 */
export class SnowGlobeGame extends MiniGameBase {
  private patches: SnowPatch[] = [];
  private snowContainer!: Container;
  private countText!: Text;

  setup(screenWidth: number, screenHeight: number): void {
    // Globe geometry
    const cx = screenWidth / 2;
    const cy = screenHeight * 0.42;
    const radius = Math.min(screenWidth, screenHeight) * 0.28;

    // --- Photo placeholder area (colorful blocks revealed under snow) ---
    const photoContainer = new Container();
    this.addChild(photoContainer);

    // Use a circular Graphics mask to clip the photo area
    const clipMask = new Graphics();
    clipMask.circle(cx, cy, radius);
    clipMask.fill(0x000000);
    photoContainer.addChild(clipMask);
    photoContainer.mask = clipMask;

    // Draw colorful blocks inside the globe to simulate a warm photo
    const colors = [
      palette.windowGlow,
      palette.buildingWarm,
      palette.roofWarm,
      palette.skyMid,
      palette.skyTop,
      palette.skyLow,
    ];
    const blockW = (radius * 2) / 3;
    const blockH = (radius * 2) / 2;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const block = new Graphics();
        block.rect(
          cx - radius + col * blockW,
          cy - radius + row * blockH,
          blockW,
          blockH,
        );
        block.fill(colors[row * 3 + col]);
        photoContainer.addChild(block);
      }
    }

    // --- Snow patches overlaid on the photo area ---
    this.snowContainer = new Container();
    this.addChild(this.snowContainer);

    for (let i = 0; i < PATCH_COUNT; i++) {
      // Polar coordinates for random placement within globe circle
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius * 0.85;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      // Vary radii for organic feel
      const patchRadius = 15 + Math.random() * 15;

      const patch = new SnowPatch(px, py, patchRadius);
      this.patches.push(patch);
      this.snowContainer.addChild(patch);
    }

    // --- Tap detection on snow container ---
    this.snowContainer.eventMode = 'static';
    this.snowContainer.hitArea = {
      contains: (x: number, y: number) => {
        const dx = x - cx;
        const dy = y - cy;
        return dx * dx + dy * dy <= radius * radius;
      },
    };
    this.snowContainer.on('pointertap', () => this.onGlobeTap());

    // --- Globe frame ---
    const frame = new Graphics();

    // Circular rim
    frame.circle(cx, cy, radius + 3);
    frame.stroke({ color: palette.iceBlue, width: 5 });

    // Brown pedestal below globe
    const pedestalW = radius;
    const pedestalH = radius * 0.3;
    const pedestalX = cx - pedestalW / 2;
    const pedestalY = cy + radius - 2;
    frame.roundRect(pedestalX, pedestalY, pedestalW, pedestalH, 6);
    frame.fill(palette.benchBrown);

    // Decorative base cap at top of pedestal overlapping globe edge
    const capW = radius * 0.6;
    const capH = 10;
    frame.roundRect(cx - capW / 2, pedestalY - 2, capW, capH, 4);
    frame.fill(palette.iceBlue);

    this.addChild(frame);

    // --- Progress text ---
    this.countText = new Text({
      text: `${this.patches.length} left`,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 20,
        fill: palette.textLight,
        align: 'center',
      },
    });
    this.countText.anchor.set(0.5);
    this.countText.x = cx;
    this.countText.y = cy - radius - 24;
    this.addChild(this.countText);
  }

  /** Handle a tap on the snow globe area. */
  private onGlobeTap(): void {
    if (this.patches.length === 0) return;

    // Pick a random patch
    const idx = Math.floor(Math.random() * this.patches.length);
    const patch = this.patches.splice(idx, 1)[0];

    patch.onRemove = () => {
      patch.parent?.removeChild(patch);
      patch.destroy();
    };
    patch.remove();

    // Update counter
    this.countText.text =
      this.patches.length > 0 ? `${this.patches.length} left` : 'Clear!';

    // Complete after all patches removed
    if (this.patches.length === 0) {
      gsap.delayedCall(0.4, () => this.complete());
    }
  }

  getInstructionText(): string {
    return 'Tap the snow globe to shake off the snow!';
  }

  onUpdate(_delta: number): void {
    // Event-driven; no per-frame logic needed
  }

  onResize(_w: number, _h: number): void {
    // Static layout set once in setup
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    // Kill any pending delayedCalls
    gsap.globalTimeline.getChildren(false, false, true).forEach((tween) => {
      if (
        tween.vars &&
        typeof tween.vars.onComplete === 'function' &&
        tween.vars.onComplete === this.complete.bind(this)
      ) {
        tween.kill();
      }
    });
    // Clean up remaining patches
    for (const patch of this.patches) {
      gsap.killTweensOf(patch);
      gsap.killTweensOf(patch.scale);
    }
    this.patches.length = 0;
    super.destroy();
  }
}
