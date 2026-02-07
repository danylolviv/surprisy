import { Text } from 'pixi.js';
import { MiniGameBase } from './MiniGameBase';
import { palette } from '../world/palette';
import { JigsawGame } from './jigsaw/JigsawGame';
import { MemoryGame } from './memory/MemoryGame';
import { SnowballGame } from './snowball/SnowballGame';
import { SnowGlobeGame } from './snowglobe/SnowGlobeGame';
import { WordScrambleGame } from './wordscramble/WordScrambleGame';
import { SlidingPuzzleGame } from './sliding/SlidingPuzzleGame';
import { BubblePopGame } from './bubblepop/BubblePopGame';

/**
 * Placeholder mini-game that auto-completes after 1 second.
 * Used for checkpoints that don't yet have a real game implemented.
 */
class PlaceholderGame extends MiniGameBase {
  private timer: ReturnType<typeof setTimeout> | null = null;

  setup(screenWidth: number, screenHeight: number): void {
    const label = new Text({
      text: `Mini-game coming soon...\n[${this.checkpointId}]`,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 24,
        fill: palette.textLight,
        align: 'center',
      },
    });
    label.anchor.set(0.5);
    label.x = screenWidth / 2;
    label.y = screenHeight / 2;
    this.addChild(label);

    // Auto-complete after 1 second
    this.timer = setTimeout(() => this.complete(), 1000);
  }

  getInstructionText(): string {
    return 'Placeholder game';
  }

  onUpdate(_delta: number): void {
    // No-op for placeholder
  }

  onResize(_width: number, _height: number): void {
    // No-op for placeholder
  }

  override destroy(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    super.destroy();
  }
}

/**
 * Registry mapping checkpoint IDs to mini-game constructors.
 * Plans 02-04 will replace entries with real game classes.
 */
const gameMap: Record<string, new (id: string) => MiniGameBase> = {
  melitopol: JigsawGame,
  copenhagen: MemoryGame,
  aarhus: SnowballGame,
  odense: SnowGlobeGame,
  aalborg: WordScrambleGame,
  roskilde: SlidingPuzzleGame,
  esbjerg: BubblePopGame,
};

/**
 * Create the appropriate mini-game instance for a checkpoint.
 * Falls back to PlaceholderGame for unknown IDs.
 */
export function createGameForCheckpoint(id: string): MiniGameBase {
  const Ctor = gameMap[id] ?? PlaceholderGame;
  return new Ctor(id);
}
