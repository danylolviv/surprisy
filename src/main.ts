import { Application } from 'pixi.js';
import gsap from 'gsap';
import { PixiPlugin } from 'gsap/PixiPlugin';
import * as PIXI from 'pixi.js';
import { Navigation } from './navigation';
import { LoadingScreen } from './screens/LoadingScreen';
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

  // 5. Loading complete -- for Phase 1, just hold the loading screen
  loadingScreen.updateProgress(1);

  console.log(
    '[Surprisy] App ready. Progress:',
    progressStore.completedCount,
    'checkpoints completed.',
  );
})();
