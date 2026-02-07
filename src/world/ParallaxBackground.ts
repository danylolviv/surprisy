import { Container, Graphics, TilingSprite } from 'pixi.js';
import type { Renderer, Texture } from 'pixi.js';
import { palette } from './palette';

/**
 * Internal representation of a single parallax layer.
 * Each layer scrolls at its own speed relative to camera movement.
 */
interface ParallaxLayer {
  /** The TilingSprite that renders the repeating texture */
  sprite: TilingSprite;
  /** Scroll speed multiplier (0.0 = static, 1.0 = moves with camera) */
  speed: number;
}

/**
 * 3-layer parallax background creating cinematic depth in the world.
 *
 * Layers (back to front):
 * 1. Far sky gradient (speed 0.1) -- warm dusk gradient, barely moves
 * 2. Mid mountain/treeline silhouette (speed 0.4) -- distant dark peaks
 * 3. Near hill/tree silhouettes (speed 0.7) -- mid-distance landscape
 *
 * Each layer uses TilingSprite for seamless infinite horizontal scroll.
 * Call `updateScroll(cameraX)` every frame to shift layers.
 */
export class ParallaxBackground {
  /** Public container holding all layers -- add this to the scene */
  public container: Container;

  /** Internal layer data for scroll calculations */
  private layers: ParallaxLayer[] = [];

  /** Texture references for cleanup */
  private textures: Texture[] = [];

  constructor(renderer: Renderer, screenWidth: number, screenHeight: number) {
    this.container = new Container();

    // Build layers back-to-front
    this.createSkyLayer(renderer, screenWidth, screenHeight);
    this.createMountainLayer(renderer, screenWidth, screenHeight);
    this.createNearHillLayer(renderer, screenWidth, screenHeight);
  }

  /**
   * Layer 1: Far sky gradient (speed 0.1).
   * A 1px-wide vertical column texture with warm dusk palette bands.
   * Tiles horizontally to fill any width. Barely moves for max depth.
   */
  private createSkyLayer(
    renderer: Renderer,
    screenWidth: number,
    screenHeight: number,
  ): void {
    const g = new Graphics();
    const bandCount = 10;
    const bandHeight = screenHeight / bandCount;

    // Gradient colors from top to bottom (warm dusk palette)
    const colors = [
      palette.skyTop,    // warm golden orange
      palette.skyTop,
      lerpColor(palette.skyTop, palette.skyMid, 0.5),
      palette.skyMid,    // salmon pink
      lerpColor(palette.skyMid, palette.skyLow, 0.3),
      lerpColor(palette.skyMid, palette.skyLow, 0.7),
      palette.skyLow,    // soft lavender
      lerpColor(palette.skyLow, palette.skyBottom, 0.4),
      lerpColor(palette.skyLow, palette.skyBottom, 0.7),
      palette.skyBottom, // deep purple dusk
    ];

    // Draw 1px-wide gradient column
    for (let i = 0; i < bandCount; i++) {
      g.rect(0, i * bandHeight, 1, bandHeight + 1); // +1 to avoid gaps
      g.fill(colors[i]);
    }

    // Add subtle star dots in upper 40%
    const starRegionHeight = screenHeight * 0.4;
    for (let s = 0; s < 18; s++) {
      const sx = 0.5; // center of the 1px column -- they tile too
      const sy = Math.random() * starRegionHeight;
      const starAlpha = 0.2 + Math.random() * 0.3;
      g.circle(sx, sy, 0.5);
      g.fill({ color: 0xffffff, alpha: starAlpha });
    }

    const texture = renderer.generateTexture({ target: g, resolution: 1 });
    g.destroy();
    this.textures.push(texture);

    const sprite = new TilingSprite({
      texture,
      width: screenWidth,
      height: screenHeight,
    });

    this.layers.push({ sprite, speed: 0.1 });
    this.container.addChild(sprite);
  }

  /**
   * Layer 2: Mid mountain/treeline silhouette (speed 0.4).
   * A ~2400px wide texture with dark purple mountain peaks in the lower portion.
   * Seamless at edges (start and end heights match).
   */
  private createMountainLayer(
    renderer: Renderer,
    screenWidth: number,
    screenHeight: number,
  ): void {
    const texWidth = 2400;
    const texHeight = Math.round(screenHeight * 0.4); // lower 40%
    const g = new Graphics();

    // Generate seamless mountain silhouette points
    const points: number[] = [];
    const startEndHeight = 60; // matching height at seam
    const numPeaks = 7;

    for (let x = 0; x <= texWidth; x += 4) {
      let y: number;
      if (x < 40) {
        // Blend from seam height
        const t = x / 40;
        const baseY = this.mountainHeight(x, texWidth, numPeaks);
        y = startEndHeight + (baseY - startEndHeight) * t;
      } else if (x > texWidth - 40) {
        // Blend back to seam height
        const t = (texWidth - x) / 40;
        const baseY = this.mountainHeight(x, texWidth, numPeaks);
        y = startEndHeight + (baseY - startEndHeight) * t;
      } else {
        y = this.mountainHeight(x, texWidth, numPeaks);
      }
      points.push(x, texHeight - y);
    }

    // Close path: go down and across bottom
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) {
      g.lineTo(points[i], points[i + 1]);
    }
    g.lineTo(texWidth, texHeight);
    g.lineTo(0, texHeight);
    g.closePath();
    g.fill(palette.skyBottom);

    const texture = renderer.generateTexture({ target: g, resolution: 1 });
    g.destroy();
    this.textures.push(texture);

    const sprite = new TilingSprite({
      texture,
      width: screenWidth,
      height: texHeight,
    });
    // Position in the lower portion of the screen
    sprite.y = screenHeight - texHeight;

    this.layers.push({ sprite, speed: 0.4 });
    this.container.addChild(sprite);
  }

  /**
   * Generate mountain silhouette height at a given x position.
   * Uses overlapping sine waves for varied peaks.
   */
  private mountainHeight(x: number, texWidth: number, numPeaks: number): number {
    const base = 50;
    const h1 = Math.sin((x / texWidth) * Math.PI * numPeaks) * 35;
    const h2 = Math.sin((x / texWidth) * Math.PI * (numPeaks * 0.6) + 1.2) * 20;
    const h3 = Math.sin((x / texWidth) * Math.PI * (numPeaks * 1.4) + 0.7) * 12;
    return base + h1 + h2 + h3;
  }

  /**
   * Layer 3: Near hill/tree silhouettes (speed 0.7).
   * A ~1600px wide texture with slightly lighter silhouettes than mountains.
   * Represents mid-distance landscape between far peaks and near ground.
   */
  private createNearHillLayer(
    renderer: Renderer,
    screenWidth: number,
    screenHeight: number,
  ): void {
    const texWidth = 1600;
    const texHeight = Math.round(screenHeight * 0.35); // lower 35%
    const g = new Graphics();

    // Use a color between skyLow and skyBottom for mid-distance
    const hillColor = lerpColor(palette.skyLow, palette.skyBottom, 0.6);

    // Generate gentle hill + tree-top silhouette
    const startEndHeight = 40;
    const points: number[] = [];

    for (let x = 0; x <= texWidth; x += 3) {
      let baseY: number;
      // Rolling hills with tree-like bumps
      const hill = Math.sin((x / texWidth) * Math.PI * 5) * 20
        + Math.sin((x / texWidth) * Math.PI * 11 + 0.5) * 10
        + Math.sin((x / texWidth) * Math.PI * 23 + 1.3) * 5;
      baseY = 35 + hill;

      // Add small triangular tree-top bumps every ~80px
      const treePhase = (x % 80) / 80;
      if (treePhase < 0.3) {
        baseY += Math.sin(treePhase / 0.3 * Math.PI) * 15;
      }

      // Seamless blending at edges
      if (x < 30) {
        const t = x / 30;
        baseY = startEndHeight + (baseY - startEndHeight) * t;
      } else if (x > texWidth - 30) {
        const t = (texWidth - x) / 30;
        baseY = startEndHeight + (baseY - startEndHeight) * t;
      }

      points.push(x, texHeight - baseY);
    }

    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) {
      g.lineTo(points[i], points[i + 1]);
    }
    g.lineTo(texWidth, texHeight);
    g.lineTo(0, texHeight);
    g.closePath();
    g.fill(hillColor);

    const texture = renderer.generateTexture({ target: g, resolution: 1 });
    g.destroy();
    this.textures.push(texture);

    const sprite = new TilingSprite({
      texture,
      width: screenWidth,
      height: texHeight,
    });
    sprite.y = screenHeight - texHeight;

    this.layers.push({ sprite, speed: 0.7 });
    this.container.addChild(sprite);
  }

  /**
   * Shift all parallax layers based on the camera's world X position.
   * Call every frame after updating the camera.
   * @param cameraX - The camera's current center X in world space
   */
  updateScroll(cameraX: number): void {
    for (let i = 0; i < this.layers.length; i++) {
      const layer = this.layers[i];
      layer.sprite.tilePosition.x = -cameraX * layer.speed;
    }
  }

  /**
   * Handle viewport resize. Updates layer dimensions and repositioning.
   * @param screenWidth - New viewport width
   * @param screenHeight - New viewport height
   */
  resize(screenWidth: number, screenHeight: number): void {
    for (let i = 0; i < this.layers.length; i++) {
      const layer = this.layers[i];
      layer.sprite.width = screenWidth;

      if (i === 0) {
        // Sky: full screen
        layer.sprite.height = screenHeight;
      } else if (i === 1) {
        // Mountains: lower 40%
        const h = Math.round(screenHeight * 0.4);
        layer.sprite.height = h;
        layer.sprite.y = screenHeight - h;
      } else {
        // Near hills: lower 35%
        const h = Math.round(screenHeight * 0.35);
        layer.sprite.height = h;
        layer.sprite.y = screenHeight - h;
      }
    }
  }

  /**
   * Clean up all textures and containers.
   */
  destroy(): void {
    for (const tex of this.textures) {
      tex.destroy(true);
    }
    this.textures.length = 0;
    this.container.destroy({ children: true });
    this.layers.length = 0;
  }
}

/**
 * Linearly interpolate between two hex colors.
 * @param c1 - Start color (0xRRGGBB)
 * @param c2 - End color (0xRRGGBB)
 * @param t - Interpolation factor (0 = c1, 1 = c2)
 * @returns Interpolated hex color
 */
function lerpColor(c1: number, c2: number, t: number): number {
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;

  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);

  return (r << 16) | (g << 8) | b;
}
