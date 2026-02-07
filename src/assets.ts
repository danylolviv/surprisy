import { Assets } from 'pixi.js';

/** Bundle manifest -- each screen registers its assets here */
const manifest = {
  bundles: [
    {
      name: 'preload',
      assets: [
        {
          alias: 'CormorantGaramond-Regular',
          src: `${import.meta.env.BASE_URL}fonts/CormorantGaramond-Regular.woff2`,
          data: { family: 'Cormorant Garamond' },
        },
        {
          alias: 'CormorantGaramond-SemiBold',
          src: `${import.meta.env.BASE_URL}fonts/CormorantGaramond-SemiBold.woff2`,
          data: { family: 'Cormorant Garamond', weight: '600' },
        },
      ],
    },
  ],
};

/** Initialize the asset system. Call once at startup. */
export async function initAssets(): Promise<void> {
  await Assets.init({ manifest });
}

/**
 * Load a bundle with progress callback.
 * @param bundleName - Name of the bundle to load
 * @param onProgress - Called with 0-1 progress value
 */
export async function loadBundle(
  bundleName: string,
  onProgress?: (progress: number) => void,
): Promise<void> {
  await Assets.loadBundle(bundleName, onProgress);
}

/** Check if a bundle has been loaded */
export function areBundlesLoaded(bundleName: string): boolean {
  try {
    return Assets.cache.has(bundleName);
  } catch {
    return false;
  }
}
