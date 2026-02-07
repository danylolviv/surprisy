import { Application, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { PixiPlugin } from 'gsap/PixiPlugin';
import * as PIXI from 'pixi.js';

// Register GSAP PixiPlugin globally (once, at startup)
gsap.registerPlugin(PixiPlugin);
PixiPlugin.registerPIXI(PIXI);

(async () => {
  const app = new Application();

  await app.init({
    background: '#0a1628',
    resizeTo: window,
    autoDensity: true,
    resolution: window.devicePixelRatio || 1,
    antialias: true,
    powerPreference: 'high-performance',
  });

  document.getElementById('game')!.appendChild(app.canvas);

  // -- Pointer event verification --
  // Create a full-screen interactive area to prove pointer events work
  const hitArea = new Graphics();
  hitArea.rect(0, 0, app.screen.width, app.screen.height);
  hitArea.fill({ color: 0x000000, alpha: 0.001 });
  hitArea.eventMode = 'static';
  hitArea.cursor = 'pointer';
  app.stage.addChild(hitArea);

  // Placeholder text showing the app is alive
  const text = new Text({
    text: 'Surprisy',
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 48,
      fill: 0xffffff,
      align: 'center',
    },
  });
  text.anchor.set(0.5);
  text.x = app.screen.width / 2;
  text.y = app.screen.height / 2;
  app.stage.addChild(text);

  // Log pointer events to prove both mouse and touch work
  hitArea.on('pointertap', (e) => {
    console.log(
      `[Surprisy] Pointer tap at (${Math.round(e.global.x)}, ${Math.round(e.global.y)}) -- type: ${e.pointerType}`,
    );
  });

  // Handle resize: update hit area and re-center text
  const onResize = () => {
    hitArea.clear();
    hitArea.rect(0, 0, app.screen.width, app.screen.height);
    hitArea.fill({ color: 0x000000, alpha: 0.001 });
    text.x = app.screen.width / 2;
    text.y = app.screen.height / 2;
  };
  window.addEventListener('resize', onResize);

  console.log(
    '[Surprisy] App initialized. Canvas size:',
    app.screen.width,
    'x',
    app.screen.height,
  );
})();
