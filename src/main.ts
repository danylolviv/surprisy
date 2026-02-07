import { Application } from 'pixi.js';
import gsap from 'gsap';
import { PixiPlugin } from 'gsap/PixiPlugin';
import * as PIXI from 'pixi.js';
import { Navigation } from './navigation';
import { LoadingScreen } from './screens/LoadingScreen';
import { WorldScene } from './screens/WorldScene';
import { ProgressStore } from './core/ProgressStore';
import { initAssets, loadBundle } from './assets';

// Register GSAP PixiPlugin globally (once, at startup)
gsap.registerPlugin(PixiPlugin);
PixiPlugin.registerPIXI(PIXI);

/** Global references accessible to all screens */
export let app: Application;
export let navigation: Navigation;
export let progressStore: ProgressStore;

(async () => {
  // 1. Create and initialize PixiJS Application
  app = new Application();

  await app.init({
    background: '#0a1628',
    resizeTo: window,
    autoDensity: true,
    resolution: window.devicePixelRatio || 1,
    antialias: true,
    powerPreference: 'high-performance',
  });

  document.getElementById('game')!.appendChild(app.canvas);

  // 2. Initialize subsystems
  navigation = new Navigation(app);
  progressStore = new ProgressStore();

  // 3. Show loading screen immediately (no assets needed -- built with primitives)
  const loadingScreen = new LoadingScreen();
  await navigation.showScreen(loadingScreen);

  // 4. Initialize asset system and load preload bundle
  await initAssets();
  await loadBundle('preload', (progress) => {
    loadingScreen.updateProgress(progress);
  });

  // 5. Loading complete -- brief pause to show completion, then transition
  loadingScreen.updateProgress(1);

  // Let the user see the completed loading indicator briefly
  await new Promise((resolve) => setTimeout(resolve, 500));

  // 6. Transition to the main world scene
  const worldScene = new WorldScene(app.renderer);
  await navigation.showScreen(worldScene);

  console.log(
    '[Surprisy] World loaded. Progress:',
    progressStore.completedCount,
    'checkpoints completed.',
  );

  // Dev/test reset button
  const resetBtn = document.createElement('button');
  resetBtn.textContent = 'Reset Progress';
  Object.assign(resetBtn.style, {
    position: 'fixed',
    bottom: '10px',
    left: '10px',
    zIndex: '9999',
    padding: '6px 12px',
    fontSize: '12px',
    opacity: '0.6',
    cursor: 'pointer',
    background: '#333',
    color: '#fff',
    border: '1px solid #666',
    borderRadius: '4px',
  });
  resetBtn.addEventListener('click', () => {
    progressStore.reset();
    location.reload();
  });
  document.body.appendChild(resetBtn);
})();
