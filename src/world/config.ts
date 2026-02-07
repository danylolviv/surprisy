/**
 * World dimensions, city data, and shared layout constants.
 * All spatial calculations derive from these values -- single source of truth.
 */

/** Reference screen width for spacing calculations */
export const SCREEN_WIDTH_ESTIMATE = 1200;

/** Distance between adjacent cities (~4.5 screen widths) */
export const CITY_SPACING = SCREEN_WIDTH_ESTIMATE * 4.5; // 5400px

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
