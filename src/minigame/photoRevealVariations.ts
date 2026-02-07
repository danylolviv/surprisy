/**
 * Animation variation configs for the Polaroid photo reveal.
 * Each checkpoint gets a subtly different unfold animation
 * to keep the "discovered memory" moment feeling fresh.
 */

export interface RevealVariation {
  /** Initial rotation in degrees, slight tilt on entry (-5 to +5) */
  initialRotation: number;
  /** Horizontal slide-in offset in pixels (-80 to +80) */
  entryOffsetX: number;
  /** Vertical slide-in offset in pixels (40 to 120) */
  entryOffsetY: number;
  /** Total animation duration in seconds (2.0 to 3.0) */
  totalDuration: number;
  /** Initial scale factor (0.2 to 0.4) */
  scaleStart: number;
  /** Delay before photo "develops" relative to card entry (0.3 to 0.8) */
  developDelay: number;
  /** GSAP ease for primary motion */
  ease: string;
  /** GSAP ease for rotation settle */
  settleEase: string;
}

/**
 * 7 variation configs keyed by checkpoint ID.
 * All share the same Polaroid unfold family but differ subtly
 * in entry direction, rotation, pacing, and easing.
 *
 * melitopol (first) and esbjerg (last) are the most dramatic --
 * longer duration, more pronounced entry.
 */
export const REVEAL_VARIATIONS: Record<string, RevealVariation> = {
  melitopol: {
    initialRotation: -4,
    entryOffsetX: -60,
    entryOffsetY: 100,
    totalDuration: 2.8,
    scaleStart: 0.25,
    developDelay: 0.7,
    ease: 'back.out(1.2)',
    settleEase: 'elastic.out(1,0.5)',
  },
  copenhagen: {
    initialRotation: 3,
    entryOffsetX: 50,
    entryOffsetY: 70,
    totalDuration: 2.2,
    scaleStart: 0.3,
    developDelay: 0.4,
    ease: 'power3.out',
    settleEase: 'power2.out',
  },
  aarhus: {
    initialRotation: -2,
    entryOffsetX: -40,
    entryOffsetY: 80,
    totalDuration: 2.4,
    scaleStart: 0.35,
    developDelay: 0.5,
    ease: 'power2.out',
    settleEase: 'elastic.out(1,0.5)',
  },
  odense: {
    initialRotation: 5,
    entryOffsetX: 70,
    entryOffsetY: 50,
    totalDuration: 2.0,
    scaleStart: 0.3,
    developDelay: 0.3,
    ease: 'power3.out',
    settleEase: 'power2.out',
  },
  aalborg: {
    initialRotation: -3,
    entryOffsetX: 30,
    entryOffsetY: 110,
    totalDuration: 2.5,
    scaleStart: 0.25,
    developDelay: 0.6,
    ease: 'power2.out',
    settleEase: 'elastic.out(1,0.5)',
  },
  roskilde: {
    initialRotation: 2,
    entryOffsetX: -80,
    entryOffsetY: 60,
    totalDuration: 2.3,
    scaleStart: 0.4,
    developDelay: 0.5,
    ease: 'back.out(1.2)',
    settleEase: 'power2.out',
  },
  esbjerg: {
    initialRotation: -5,
    entryOffsetX: 0,
    entryOffsetY: 120,
    totalDuration: 3.0,
    scaleStart: 0.2,
    developDelay: 0.8,
    ease: 'back.out(1.2)',
    settleEase: 'elastic.out(1,0.5)',
  },
};
