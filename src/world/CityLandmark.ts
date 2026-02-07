import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from './palette';
import { CITY_NAME_REVEAL_DISTANCE } from './config';

/**
 * A city landmark container: a pixel art silhouette and a Ukrainian name label.
 * The name label fades in when the camera approaches and fades out when it moves away.
 */
export class CityLandmark extends Container {
  /** The Ukrainian city name text label */
  private nameLabel: Text;
  /** Whether the name label is currently visible (or fading in) */
  private nameVisible = false;

  constructor({ id, name, groundY }: { id: string; name: string; groundY: number }) {
    super();

    // 1. Draw the landmark graphic
    const landmark = this.drawLandmark(id);
    this.addChild(landmark);

    // Position the landmark so its base sits on groundY (relative to this container's y).
    // Each landmark is drawn with y=0 at its base, so we just position landmark at groundY.
    landmark.y = groundY - CityLandmark.getLandmarkHeight(id);

    // 2. Name label -- centered above the landmark
    this.nameLabel = new Text({
      text: name,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 18,
        fill: palette.textLight,
        dropShadow: {
          color: palette.textShadow,
          distance: 1,
          blur: 2,
        },
      },
    });
    this.nameLabel.anchor.set(0.5);
    this.nameLabel.x = 0;
    this.nameLabel.y = landmark.y - 20;
    this.nameLabel.alpha = 0;
    this.addChild(this.nameLabel);

    this.cullable = true;
  }

  /**
   * Check camera proximity and fade the name label in or out.
   * @param cameraCenterX - The world X coordinate the camera is centered on
   */
  checkProximity(cameraCenterX: number): void {
    const distance = Math.abs(this.x - cameraCenterX);

    if (distance < CITY_NAME_REVEAL_DISTANCE && !this.nameVisible) {
      this.nameVisible = true;
      gsap.killTweensOf(this.nameLabel);
      gsap.to(this.nameLabel, { alpha: 1, duration: 0.8, ease: 'power2.out' });
    } else if (distance >= CITY_NAME_REVEAL_DISTANCE * 1.5 && this.nameVisible) {
      this.nameVisible = false;
      gsap.killTweensOf(this.nameLabel);
      gsap.to(this.nameLabel, { alpha: 0, duration: 0.5, ease: 'power2.in' });
    }
  }

  /** Return the pixel height of a landmark by id (used for positioning). */
  public static getLandmarkHeight(id: string): number {
    switch (id) {
      case 'melitopol': return 90;
      case 'copenhagen': return 100;
      case 'aarhus': return 80;
      case 'odense': return 70;
      case 'aalborg': return 60;
      case 'roskilde': return 100;
      case 'esbjerg': return 70;
      default: return 80;
    }
  }

  /**
   * Draw a distinct pixel art silhouette for each city.
   * All drawing uses palette colors. Origin is top-left of the shape;
   * position is adjusted in the constructor so the base sits on groundY.
   */
  private drawLandmark(id: string): Graphics {
    const g = new Graphics();

    switch (id) {
      case 'melitopol':
        this.drawMelitopol(g);
        break;
      case 'copenhagen':
        this.drawCopenhagen(g);
        break;
      case 'aarhus':
        this.drawAarhus(g);
        break;
      case 'odense':
        this.drawOdense(g);
        break;
      case 'aalborg':
        this.drawAalborg(g);
        break;
      case 'roskilde':
        this.drawRoskilde(g);
        break;
      case 'esbjerg':
        this.drawEsbjerg(g);
        break;
    }

    return g;
  }

  // ----- City landmark drawing methods -----

  /** Melitopol: Cherry tree silhouette (~80x90) */
  private drawMelitopol(g: Graphics): void {
    // Trunk
    g.rect(-4, 40, 8, 50);
    g.fill(palette.trunk);

    // Canopy -- large warm-toned oval
    g.ellipse(0, 20, 38, 30);
    g.fill(palette.roofWarm);

    // Lighter highlight layer
    g.ellipse(-5, 15, 25, 20);
    g.fill({ color: palette.buildingWarm, alpha: 0.6 });

    // Cherries (small circles)
    const cherryPositions = [
      { x: -20, y: 30 },
      { x: 15, y: 25 },
      { x: -10, y: 35 },
      { x: 25, y: 32 },
      { x: 5, y: 38 },
    ];
    for (const cp of cherryPositions) {
      g.circle(cp.x, cp.y, 3);
      g.fill(0xcc3333);
    }
  }

  /** Copenhagen: Spire/tower (~50x100) */
  private drawCopenhagen(g: Graphics): void {
    // Tower body
    g.rect(-12, 20, 24, 80);
    g.fill(palette.buildingWarm);

    // Windows
    for (let row = 0; row < 4; row++) {
      g.rect(-6, 30 + row * 16, 5, 8);
      g.fill(palette.windowGlow);
      g.rect(1, 30 + row * 16, 5, 8);
      g.fill(palette.windowGlow);
    }

    // Spiral spire on top
    g.moveTo(0, -5);
    g.lineTo(-12, 20);
    g.lineTo(12, 20);
    g.closePath();
    g.fill(palette.roofCool);

    // Spire tip
    g.moveTo(0, -10);
    g.lineTo(-3, 0);
    g.lineTo(3, 0);
    g.closePath();
    g.fill(palette.roofCool);

    // Waterfront at base
    g.rect(-25, 95, 50, 5);
    g.fill({ color: palette.iceBlue, alpha: 0.7 });
  }

  /** Aarhus: ARoS-inspired cubic building (~70x80) with rainbow arc */
  private drawAarhus(g: Graphics): void {
    // Main building -- large square
    g.rect(-35, 20, 70, 60);
    g.fill(palette.buildingCool);

    // Windows grid
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        g.rect(-28 + col * 16, 28 + row * 16, 8, 10);
        g.fill(palette.windowGlow);
      }
    }

    // Rainbow arc on top (6 colored rectangles)
    const rainbowColors = [0xdd3333, 0xdd8833, 0xdddd33, 0x33aa33, 0x3355dd, 0x8833aa];
    const arcWidth = 60;
    const segmentW = arcWidth / rainbowColors.length;
    for (let i = 0; i < rainbowColors.length; i++) {
      g.rect(-30 + i * segmentW, 12, segmentW, 8);
      g.fill(rainbowColors[i]);
    }
  }

  /** Odense: Fairy-tale cottage (~60x70) */
  private drawOdense(g: Graphics): void {
    // House body
    g.rect(-20, 30, 40, 40);
    g.fill(palette.buildingWarm);

    // Exaggerated pointed roof
    g.moveTo(0, 0);
    g.lineTo(-30, 30);
    g.lineTo(30, 30);
    g.closePath();
    g.fill(palette.roofWarm);

    // Round door
    g.circle(0, 60, 8);
    g.fill(palette.trunk);

    // Tiny window with glow
    g.rect(-14, 40, 8, 8);
    g.fill(palette.windowGlow);

    // Chimney
    g.rect(12, 5, 8, 25);
    g.fill(palette.buildingCool);

    // Smoke circles (low alpha)
    g.circle(16, 0, 4);
    g.fill({ color: palette.snowShadow, alpha: 0.3 });
    g.circle(18, -8, 3);
    g.fill({ color: palette.snowShadow, alpha: 0.2 });
    g.circle(15, -14, 2.5);
    g.fill({ color: palette.snowShadow, alpha: 0.15 });
  }

  /** Aalborg: Bridge/harbor (~100x60) */
  private drawAalborg(g: Graphics): void {
    // Bridge span (horizontal)
    g.rect(-50, 20, 100, 8);
    g.fill(palette.buildingCool);

    // Support pillars
    g.rect(-35, 20, 6, 40);
    g.fill(palette.buildingCool);
    g.rect(0, 20, 6, 40);
    g.fill(palette.buildingCool);
    g.rect(30, 20, 6, 40);
    g.fill(palette.buildingCool);

    // Crane silhouette on right end
    g.rect(38, 0, 4, 28);
    g.fill(palette.buildingWarm);
    // Crane arm
    g.rect(30, 0, 20, 3);
    g.fill(palette.buildingWarm);
    // Crane hook line
    g.rect(32, 3, 2, 10);
    g.fill(palette.buildingWarm);

    // Water reflection below
    g.rect(-50, 55, 100, 5);
    g.fill({ color: palette.iceBlue, alpha: 0.5 });
  }

  /** Roskilde: Cathedral twin spires (~70x100) */
  private drawRoskilde(g: Graphics): void {
    // Left tower
    g.rect(-30, 20, 20, 80);
    g.fill(palette.buildingWarm);
    // Left spire
    g.moveTo(-20, -5);
    g.lineTo(-30, 20);
    g.lineTo(-10, 20);
    g.closePath();
    g.fill(palette.roofWarm);

    // Right tower
    g.rect(10, 20, 20, 80);
    g.fill(palette.buildingWarm);
    // Right spire
    g.moveTo(20, -5);
    g.lineTo(10, 20);
    g.lineTo(30, 20);
    g.closePath();
    g.fill(palette.roofWarm);

    // Connecting lower wall
    g.rect(-10, 40, 20, 60);
    g.fill(palette.buildingWarm);

    // Cross shapes on top of each spire
    // Left cross
    g.rect(-21, -10, 2, 8);
    g.fill(palette.roofCool);
    g.rect(-24, -8, 8, 2);
    g.fill(palette.roofCool);
    // Right cross
    g.rect(19, -10, 2, 8);
    g.fill(palette.roofCool);
    g.rect(16, -8, 8, 2);
    g.fill(palette.roofCool);

    // Windows
    for (let row = 0; row < 3; row++) {
      g.rect(-26, 30 + row * 18, 6, 10);
      g.fill(palette.windowGlow);
      g.rect(20, 30 + row * 18, 6, 10);
      g.fill(palette.windowGlow);
    }
  }

  /** Esbjerg: Coastal cliff with figure silhouettes (~90x70) */
  private drawEsbjerg(g: Graphics): void {
    // Cliff shape -- angled ground line
    g.moveTo(-45, 30);
    g.lineTo(-45, 70);
    g.lineTo(45, 70);
    g.lineTo(45, 40);
    g.lineTo(20, 25);
    g.lineTo(-10, 20);
    g.closePath();
    g.fill(palette.snowShadow);

    // Cliff edge highlight
    g.moveTo(-45, 30);
    g.lineTo(-10, 20);
    g.lineTo(20, 25);
    g.lineTo(45, 40);
    g.stroke({ width: 2, color: palette.snowHighlight });

    // 4 human figure silhouettes standing on the cliff
    const figureColor = 0x3a3040;
    const figureXs = [-25, -8, 10, 28];
    const figureBaseYs = [28, 22, 23, 32]; // Following cliff slope

    for (let i = 0; i < figureXs.length; i++) {
      const fx = figureXs[i];
      const fy = figureBaseYs[i];
      // Body (rectangle)
      g.rect(fx - 3, fy - 20, 6, 16);
      g.fill(figureColor);
      // Head (circle)
      g.circle(fx, fy - 24, 4);
      g.fill(figureColor);
    }
  }
}
