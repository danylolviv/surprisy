import { Container } from 'pixi.js';
import { CheckpointGlow } from './CheckpointGlow';
import { EntryPrompt } from './EntryPrompt';
import { CITIES, CHECKPOINT_PROXIMITY, CHECKPOINT_HYSTERESIS } from '../world/config';
import type { ProgressStore } from '../core/ProgressStore';
import type { CityLandmark } from '../world/CityLandmark';

/** Per-checkpoint state bundle. */
interface CheckpointData {
  id: string;
  landmark: CityLandmark;
  worldX: number;
  glow: CheckpointGlow;
  completed: boolean;
}

/**
 * Manages 7 city checkpoints: attaches glows to landmarks, detects
 * character proximity, shows the evasive EntryPrompt, and tracks
 * completion state through ProgressStore.
 */
export class CheckpointManager {
  private checkpoints: CheckpointData[] = [];
  private activePrompt: EntryPrompt | null = null;
  private activeCheckpointId: string | null = null;
  private paused = false;
  private worldContainer: Container;
  private screenWidth = 800;
  private screenHeight = 600;

  /** Callback fired when a checkpoint's entry prompt is caught. */
  public onEnter?: (id: string) => void;
  public replayMode = false;

  constructor(
    worldContainer: Container,
    landmarks: CityLandmark[],
    progressStore: ProgressStore,
  ) {
    this.worldContainer = worldContainer;

    for (let i = 0; i < landmarks.length; i++) {
      const landmark = landmarks[i];
      const city = CITIES[i];
      if (!city) continue;

      const id = city.id;
      const dims = CheckpointManager.getLandmarkDimensions(id);
      const glow = new CheckpointGlow(dims.w, dims.h);

      // Add glow behind the landmark's existing children
      landmark.addChildAt(glow.graphic, 0);

      // Position glow vertically centered on the landmark
      // Landmarks are drawn with base at groundY; the glow should sit
      // roughly at the vertical midpoint of the drawn shape.
      glow.graphic.y = -dims.h / 2;

      const completed = progressStore.isCheckpointComplete(id);
      if (completed) {
        glow.setCompleted();
      } else {
        glow.startPulse();
      }

      this.checkpoints.push({
        id,
        landmark,
        worldX: landmark.x,
        glow,
        completed,
      });
    }
  }

  /**
   * Per-frame update: check character proximity to all unvisited checkpoints.
   * Shows an evasive EntryPrompt when within range, removes it when out of range.
   */
  update(characterX: number, characterY: number, cameraX?: number): void {
    if (this.paused) return;

    // Compute visible viewport bounds in world space
    const camX = cameraX ?? characterX;
    const vpMinX = camX - this.screenWidth / 2;
    const vpMaxX = camX + this.screenWidth / 2;

    for (const cp of this.checkpoints) {
      if (cp.completed && !this.replayMode) continue;

      const dist = Math.abs(characterX - cp.worldX);

      // Show prompt when character enters proximity range
      if (dist < CHECKPOINT_PROXIMITY && !this.activePrompt) {
        const prompt = new EntryPrompt();
        prompt.setViewportBounds(vpMinX, 0, vpMaxX, this.screenHeight);

        // Position above the character in world space
        prompt.x = cp.worldX;
        prompt.y = characterY - 60;

        this.worldContainer.addChild(prompt);
        prompt.on('caught', () => this.onCheckpointEnter(cp.id));

        this.activePrompt = prompt;
        this.activeCheckpointId = cp.id;
        break; // Only one prompt at a time
      }

      // Remove prompt when character walks away (with hysteresis)
      if (
        dist >= CHECKPOINT_PROXIMITY * CHECKPOINT_HYSTERESIS &&
        this.activePrompt &&
        this.activeCheckpointId === cp.id
      ) {
        this.removeActivePrompt();
      }
    }
  }

  /** Mark a checkpoint as complete and switch its glow to ice-blue. */
  completeCheckpoint(id: string, progressStore: ProgressStore): void {
    progressStore.completeCheckpoint(id);

    const cp = this.checkpoints.find((c) => c.id === id);
    if (cp) {
      cp.completed = true;
      cp.glow.setCompleted();
    }
  }

  /** Find the nearest unvisited checkpoint to the given world X. */
  getNearestUnvisited(characterX: number): { x: number; id: string } | null {
    let nearest: CheckpointData | null = null;
    let nearestDist = Infinity;

    for (const cp of this.checkpoints) {
      if (cp.completed) continue;
      const dist = Math.abs(characterX - cp.worldX);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = cp;
      }
    }

    return nearest ? { x: nearest.worldX, id: nearest.id } : null;
  }

  /** Whether any checkpoints remain unvisited. */
  hasUnvisited(): boolean {
    return this.checkpoints.some((cp) => !cp.completed);
  }

  /** Update screen dimensions for EntryPrompt bounds clamping. */
  resize(screenWidth: number, screenHeight: number): void {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
  }

  /** Pause or resume proximity detection (e.g. during mini-game). */
  setPaused(paused: boolean): void {
    this.paused = paused;

    // Remove any active prompt when pausing
    if (paused && this.activePrompt) {
      this.removeActivePrompt();
    }
  }

  destroy(): void {
    this.removeActivePrompt();
    for (const cp of this.checkpoints) {
      cp.glow.destroy();
    }
    this.checkpoints.length = 0;
  }

  // -- Private --

  private onCheckpointEnter(id: string): void {
    console.log('[Checkpoint] Entering:', id);
    this.removeActivePrompt();
    this.onEnter?.(id);
  }

  private removeActivePrompt(): void {
    if (this.activePrompt) {
      this.activePrompt.off('caught');
      this.worldContainer.removeChild(this.activePrompt);
      this.activePrompt.destroy();
      this.activePrompt = null;
      this.activeCheckpointId = null;
    }
  }

  /**
   * Return approximate width/height for each city's landmark,
   * used to size the CheckpointGlow ellipse proportionally.
   */
  private static getLandmarkDimensions(id: string): { w: number; h: number } {
    switch (id) {
      case 'melitopol':
        return { w: 76, h: 90 };
      case 'copenhagen':
        return { w: 50, h: 100 };
      case 'aarhus':
        return { w: 70, h: 80 };
      case 'odense':
        return { w: 60, h: 70 };
      case 'aalborg':
        return { w: 100, h: 60 };
      case 'roskilde':
        return { w: 70, h: 100 };
      case 'esbjerg':
        return { w: 90, h: 70 };
      default:
        return { w: 70, h: 80 };
    }
  }
}
