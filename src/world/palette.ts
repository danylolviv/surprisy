/**
 * Warm pastel dusk color palette for the explorable world.
 * All world rendering modules import colors from here -- single source of truth.
 */
export const palette = {
  // Sky gradient (top to bottom)
  skyTop: 0xf5b87a, // Warm golden orange
  skyMid: 0xe8927c, // Salmon pink
  skyLow: 0xb878b0, // Soft lavender
  skyBottom: 0x6a5a99, // Deep purple dusk

  // Ground / terrain
  snowWhite: 0xf0e6f0, // Slightly warm white (not pure white)
  snowShadow: 0xd4c4d8, // Lavender shadow on snow
  snowHighlight: 0xfff5f5, // Bright snow highlight

  // Vegetation
  treeDark: 0x3a5a4a, // Dark pine green
  treeMid: 0x5a7a60, // Mid pine green
  treeLight: 0x7a9a78, // Light pine highlight
  trunk: 0x6a4a3a, // Warm brown

  // Buildings / landmarks
  buildingWarm: 0xe8c8a8, // Warm cream stone
  buildingCool: 0xb0a0c0, // Cool lavender stone
  roofWarm: 0xc86050, // Terracotta red roof
  roofCool: 0x7070a0, // Slate blue roof
  windowGlow: 0xffe4a0, // Warm yellow window light

  // Details
  lampGlow: 0xffe8b0, // Warm lamppost glow
  iceBlue: 0xc0d8e8, // Frozen pond ice
  benchBrown: 0x8a6a4a, // Park bench wood

  // UI / text
  textLight: 0xfff0e8, // Warm white for text
  textShadow: 0x4a3050, // Dark purple text shadow
} as const;
