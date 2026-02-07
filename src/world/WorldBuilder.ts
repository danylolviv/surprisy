import { Container } from 'pixi.js';
import { CityLandmark } from './CityLandmark';
import { createDetailsBetweenCities } from './details';
import { CITIES, WORLD_WIDTH, getCityX } from './config';

/**
 * Build the complete explorable world: place 7 city landmarks and scatter
 * between-city details (trees, lampposts, ponds, benches, animals, bushes).
 *
 * @param worldContainer - The scrollable container to add all objects to
 * @param groundY - The base Y position of the ground line
 * @returns Object containing the landmarks array for proximity checking
 */
export function buildWorld(
  worldContainer: Container,
  groundY: number,
): { landmarks: CityLandmark[] } {
  const landmarks: CityLandmark[] = [];

  // 1. Place city landmarks
  for (const city of CITIES) {
    const cityX = getCityX(city.index);
    const landmark = new CityLandmark({
      id: city.id,
      name: city.name,
      groundY,
    });
    landmark.x = cityX;
    worldContainer.addChild(landmark);
    landmarks.push(landmark);
  }

  // 2. Fill gaps between cities with environmental details
  const gapBuffer = 200; // pixels of empty space around each city landmark

  // Before first city
  const firstCityX = getCityX(0);
  if (firstCityX - gapBuffer > 0) {
    const details = createDetailsBetweenCities(0, firstCityX - gapBuffer, groundY);
    worldContainer.addChild(details);
  }

  // Between each pair of adjacent cities
  for (let i = 0; i < CITIES.length - 1; i++) {
    const startX = getCityX(i) + gapBuffer;
    const endX = getCityX(i + 1) - gapBuffer;
    if (endX > startX) {
      const details = createDetailsBetweenCities(startX, endX, groundY);
      worldContainer.addChild(details);
    }
  }

  // After last city
  const lastCityX = getCityX(CITIES.length - 1);
  if (lastCityX + gapBuffer < WORLD_WIDTH) {
    const details = createDetailsBetweenCities(lastCityX + gapBuffer, WORLD_WIDTH, groundY);
    worldContainer.addChild(details);
  }

  return { landmarks };
}
