import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { palette } from './palette';

// ---------- Shared GraphicsContexts (created once, reused by many Graphics) ----------

/** Layered pine tree in palette greens + trunk. ~25px wide, ~45px tall. */
function createPineTreeContext(): GraphicsContext {
  const ctx = new GraphicsContext();

  // Trunk
  ctx.rect(-3, 30, 6, 15);
  ctx.fill(palette.trunk);

  // Three triangle layers (bottom to top)
  // Bottom layer
  ctx.moveTo(0, 5);
  ctx.lineTo(-12, 25);
  ctx.lineTo(12, 25);
  ctx.closePath();
  ctx.fill(palette.treeDark);

  // Middle layer
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, 18);
  ctx.lineTo(10, 18);
  ctx.closePath();
  ctx.fill(palette.treeMid);

  // Top layer
  ctx.moveTo(0, -5);
  ctx.lineTo(-7, 12);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fill(palette.treeLight);

  return ctx;
}

/** Round canopy tree in palette treeMid/treeLight + trunk. ~30px wide, ~40px tall. */
function createDeciduousTreeContext(): GraphicsContext {
  const ctx = new GraphicsContext();

  // Trunk
  ctx.rect(-3, 20, 6, 20);
  ctx.fill(palette.trunk);

  // Canopy -- larger circle
  ctx.circle(0, 10, 15);
  ctx.fill(palette.treeMid);

  // Highlight
  ctx.circle(-3, 7, 10);
  ctx.fill({ color: palette.treeLight, alpha: 0.6 });

  return ctx;
}

/** Low rounded bush shape with snow cap. ~20px wide, ~15px tall. */
function createSnowBushContext(): GraphicsContext {
  const ctx = new GraphicsContext();

  // Bush body
  ctx.ellipse(0, 5, 10, 8);
  ctx.fill(palette.snowShadow);

  // Snow cap on top
  ctx.ellipse(0, 0, 8, 4);
  ctx.fill(palette.snowWhite);

  return ctx;
}

// Lazy-initialized shared contexts
let _pineCtx: GraphicsContext | null = null;
let _deciduousCtx: GraphicsContext | null = null;
let _snowBushCtx: GraphicsContext | null = null;

function getPineTreeContext(): GraphicsContext {
  if (!_pineCtx) _pineCtx = createPineTreeContext();
  return _pineCtx;
}

function getDeciduousTreeContext(): GraphicsContext {
  if (!_deciduousCtx) _deciduousCtx = createDeciduousTreeContext();
  return _deciduousCtx;
}

function getSnowBushContext(): GraphicsContext {
  if (!_snowBushCtx) _snowBushCtx = createSnowBushContext();
  return _snowBushCtx;
}

// ---------- Individual detail factories ----------

/** Lamppost: thin pole with a warm glow circle at top. */
export function createLamppost(groundY: number): Container {
  const container = new Container();

  // Pole
  const pole = new Graphics();
  pole.rect(-2, groundY - 40, 4, 40);
  pole.fill(palette.benchBrown);
  container.addChild(pole);

  // Glow circle at top
  const glow = new Graphics();
  glow.circle(0, groundY - 42, 15);
  glow.fill({ color: palette.lampGlow, alpha: 0.3 });
  container.addChild(glow);

  // Small lamp head
  const head = new Graphics();
  head.rect(-4, groundY - 44, 8, 4);
  head.fill(palette.benchBrown);
  container.addChild(head);

  container.cullable = true;
  return container;
}

/** Frozen pond: flat ellipse with a highlight line. */
export function createFrozenPond(groundY: number): Graphics {
  const g = new Graphics();

  // Ice surface
  g.ellipse(0, groundY - 2, 30, 10);
  g.fill({ color: palette.iceBlue, alpha: 0.7 });

  // Highlight line across
  g.moveTo(-15, groundY - 4);
  g.lineTo(10, groundY - 6);
  g.stroke({ width: 1, color: palette.snowHighlight });

  g.cullable = true;
  return g;
}

/** Simple bench shape. ~20x12px. */
export function createBench(groundY: number): Graphics {
  const g = new Graphics();

  // Seat
  g.rect(-10, groundY - 12, 20, 3);
  g.fill(palette.benchBrown);

  // Left leg
  g.rect(-8, groundY - 9, 3, 9);
  g.fill(palette.benchBrown);

  // Right leg
  g.rect(5, groundY - 9, 3, 9);
  g.fill(palette.benchBrown);

  // Back rest
  g.rect(-10, groundY - 18, 2, 9);
  g.fill(palette.benchBrown);
  g.rect(8, groundY - 18, 2, 9);
  g.fill(palette.benchBrown);
  g.rect(-10, groundY - 18, 20, 2);
  g.fill(palette.benchBrown);

  g.cullable = true;
  return g;
}

/** Tiny animal silhouette (rabbit or bird). ~10-15px. */
export function createSmallAnimal(groundY: number): Graphics {
  const g = new Graphics();
  const animalColor = 0x5a4a40;

  // Randomly pick rabbit or bird based on position hash
  if (Math.random() > 0.5) {
    // Rabbit: small body + ears
    g.ellipse(0, groundY - 5, 5, 4);
    g.fill(animalColor);
    // Ears
    g.ellipse(-2, groundY - 12, 1.5, 4);
    g.fill(animalColor);
    g.ellipse(2, groundY - 12, 1.5, 4);
    g.fill(animalColor);
  } else {
    // Bird: small body + beak + tail
    g.ellipse(0, groundY - 4, 5, 3);
    g.fill(animalColor);
    // Head
    g.circle(5, groundY - 6, 2.5);
    g.fill(animalColor);
    // Beak
    g.moveTo(7, groundY - 6);
    g.lineTo(10, groundY - 5);
    g.lineTo(7, groundY - 4);
    g.closePath();
    g.fill(0x8a6a00);
    // Tail feathers
    g.moveTo(-5, groundY - 5);
    g.lineTo(-9, groundY - 8);
    g.lineTo(-4, groundY - 4);
    g.closePath();
    g.fill(animalColor);
  }

  g.cullable = true;
  return g;
}

// ---------- Seeded random for deterministic layout ----------

/** Simple mulberry32 PRNG for deterministic detail placement. */
function seededRandom(seed: number): () => number {
  let t = seed | 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let v = Math.imul(t ^ (t >>> 15), 1 | t);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Main composite generator ----------

/**
 * Create a Container filled with 8-15 randomly placed details between two X positions.
 * Uses a seeded PRNG so layout is deterministic for a given startX.
 *
 * @param startX - Left boundary (world X)
 * @param endX - Right boundary (world X)
 * @param groundY - Base Y position of the ground line
 * @returns Container of detail objects with cullable set
 */
export function createDetailsBetweenCities(
  startX: number,
  endX: number,
  groundY: number,
): Container {
  const container = new Container();
  const span = endX - startX;

  // Don't generate details for very small spans
  if (span < 100) return container;

  const rand = seededRandom(Math.round(startX));

  // Determine counts
  const treeCount = 4 + Math.floor(rand() * 5);   // 4-8
  const lampCount = 2 + Math.floor(rand() * 2);    // 2-3
  const pondCount = rand() > 0.5 ? 1 : 0;          // 0-1
  const benchCount = rand() > 0.5 ? 1 : 0;         // 0-1
  const animalCount = rand() > 0.5 ? 1 : 0;        // 0-1
  const bushCount = 1 + Math.floor(rand() * 3);     // 1-3

  // Trees (mix of pine and deciduous)
  for (let i = 0; i < treeCount; i++) {
    const x = startX + rand() * span;
    const isPine = rand() > 0.4;
    const ctx = isPine ? getPineTreeContext() : getDeciduousTreeContext();
    const tree = new Graphics({ context: ctx });
    const scale = 0.8 + rand() * 0.4; // 0.8 - 1.2
    tree.scale.set(scale);
    tree.x = x;
    tree.y = groundY - (isPine ? 45 : 40) * scale + (isPine ? 45 : 40) * scale;
    // Position so base sits on groundY: graphic draws from top, base is at bottom
    tree.y = groundY;
    tree.cullable = true;
    container.addChild(tree);
  }

  // Lampposts
  for (let i = 0; i < lampCount; i++) {
    const x = startX + rand() * span;
    const lamp = createLamppost(groundY);
    lamp.x = x;
    container.addChild(lamp);
  }

  // Frozen ponds
  for (let i = 0; i < pondCount; i++) {
    const x = startX + rand() * span;
    const pond = createFrozenPond(groundY);
    pond.x = x;
    container.addChild(pond);
  }

  // Benches
  for (let i = 0; i < benchCount; i++) {
    const x = startX + rand() * span;
    const bench = createBench(groundY);
    bench.x = x;
    container.addChild(bench);
  }

  // Small animals
  for (let i = 0; i < animalCount; i++) {
    const x = startX + rand() * span;
    const animal = createSmallAnimal(groundY);
    animal.x = x;
    container.addChild(animal);
  }

  // Snow bushes
  for (let i = 0; i < bushCount; i++) {
    const x = startX + rand() * span;
    const ctx = getSnowBushContext();
    const bush = new Graphics({ context: ctx });
    bush.x = x;
    bush.y = groundY;
    bush.cullable = true;
    container.addChild(bush);
  }

  return container;
}
