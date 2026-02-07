/**
 * World dimensions, city data, and shared layout constants.
 * All spatial calculations derive from these values -- single source of truth.
 */

/** Reference screen width for spacing calculations */
export const SCREEN_WIDTH_ESTIMATE = 1200;

/** Distance between adjacent cities (~2.25 screen widths) */
export const CITY_SPACING = SCREEN_WIDTH_ESTIMATE * 2.25; // 2700px

/** Padding before first city and after last city */
export const EDGE_PADDING = SCREEN_WIDTH_ESTIMATE * 1.5; // 1800px

/** City definitions with Ukrainian display names */
export const CITIES = [
  { id: 'melitopol', name: 'Мелітополь', index: 0 },
  { id: 'copenhagen', name: 'Копенгаген', index: 1 },
  { id: 'aarhus', name: 'Орхус', index: 2 },
  { id: 'odense', name: 'Оденсе', index: 3 },
  { id: 'aalborg', name: 'Ольборг', index: 4 },
  { id: 'roskilde', name: 'Роскілле', index: 5 },
  { id: 'esbjerg', name: 'Есб\u2019єрг', index: 6 },
] as const;

/**
 * Total world width derived from city count and spacing.
 * Formula: EDGE_PADDING * 2 + (CITIES.length - 1) * CITY_SPACING
 * = 1800 * 2 + 6 * 5400 = 36000px
 */
export const WORLD_WIDTH = EDGE_PADDING * 2 + (CITIES.length - 1) * CITY_SPACING;

/** Get the world X coordinate for a city by its index */
export function getCityX(index: number): number {
  return EDGE_PADDING + index * CITY_SPACING;
}

/** Ground level as a ratio of screen height (75%) */
export const GROUND_Y_RATIO = 0.75;

/** Edge-of-world warning text (Ukrainian inside joke) */
export const EDGE_WARNING_TEXT = 'Ей братішуа, полегше, тюююююю!!';

/** Distance from landmark center to trigger city name fade-in (px) */
export const CITY_NAME_REVEAL_DISTANCE = 400;

// -- Checkpoint system constants --

/** Distance in px for checkpoint entry prompt to appear */
export const CHECKPOINT_PROXIMITY = 250;

/** Multiplier for hide distance to prevent flicker at threshold */
export const CHECKPOINT_HYSTERESIS = 1.3;

/** Seconds of wandering before hint arrow shows */
export const HINT_DELAY_SECONDS = 20;

/** Warm gold/amber color for unvisited checkpoint glow */
export const CHECKPOINT_GLOW_COLOR = 0xffbf40;

/** Cool ice-blue color for completed checkpoint glow (matches palette.iceBlue) */
export const CHECKPOINT_COMPLETE_COLOR = 0xc0d8e8;
