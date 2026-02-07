import { Text } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { LetterTile } from './LetterTile';
import { palette } from '../../world/palette';

/** The target word the player must spell. */
const TARGET_WORD = 'TILLYKKE';

/** Tile dimensions. */
const TILE_SIZE = 50;
const TILE_GAP = 8;

/** Seconds before hint button appears. */
const HINT_DELAY = 10;

/**
 * Word Scramble mini-game for Aalborg (Checkpoint 5).
 * The player taps two letter tiles to swap their positions,
 * rearranging scrambled letters to spell "TILLYKKE" (Danish for "congratulations").
 * Event-driven: onUpdate is a no-op.
 */
export class WordScrambleGame extends MiniGameBase {
  private tiles: LetterTile[] = [];
  private letters: string[] = [];
  private selectedIndex: number | null = null;
  private hintButton: Text | null = null;
  private hintDelay: gsap.core.Tween | null = null;
  private isComplete = false;

  setup(screenWidth: number, screenHeight: number): void {
    // Scramble letters ensuring different from target
    this.letters = this.scrambleLetters(TARGET_WORD);

    // Title text
    const title = new Text({
      text: 'Unscramble the word!',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 22,
        fill: palette.textLight,
        align: 'center',
      },
    });
    title.anchor.set(0.5);
    title.x = screenWidth / 2;
    title.y = screenHeight * 0.28;
    this.addChild(title);

    // Hint text below tiles
    const hint = new Text({
      text: 'A Danish congratulations!',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 16,
        fill: palette.snowShadow,
        align: 'center',
        fontStyle: 'italic',
      },
    });
    hint.anchor.set(0.5);
    hint.x = screenWidth / 2;
    hint.y = screenHeight * 0.55;
    this.addChild(hint);

    // Create letter tiles in horizontal row
    const totalWidth = TARGET_WORD.length * TILE_SIZE + (TARGET_WORD.length - 1) * TILE_GAP;
    const startX = (screenWidth - totalWidth) / 2 + TILE_SIZE / 2;
    const tileY = screenHeight * 0.4;

    for (let i = 0; i < this.letters.length; i++) {
      const tile = new LetterTile(this.letters[i], TILE_SIZE);
      tile.x = startX + i * (TILE_SIZE + TILE_GAP);
      tile.y = tileY;
      tile.on('pointertap', () => this.onTileTap(i));
      this.tiles.push(tile);
      this.addChild(tile);
    }

    // Schedule hint button appearance after HINT_DELAY seconds
    this.hintDelay = gsap.delayedCall(HINT_DELAY, () => this.showHintButton(screenWidth, screenHeight));
  }

  getInstructionText(): string {
    return 'Tap two letters to swap them!';
  }

  onUpdate(_delta: number): void {
    // Event-driven; no per-frame logic needed
  }

  onResize(_width: number, _height: number): void {
    // Layout set once in setup; resize not handled for simplicity
  }

  // -- Internal ---------------------------------------------------------------

  /** Scramble letters using Fisher-Yates, ensuring result differs from target. */
  private scrambleLetters(word: string): string[] {
    const letters = word.split('');
    let attempts = 0;
    do {
      for (let i = letters.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [letters[i], letters[j]] = [letters[j], letters[i]];
      }
      attempts++;
    } while (letters.join('') === word && attempts < 100);
    return letters;
  }

  /** Handle a tile tap: select first, then swap with second. */
  private onTileTap(index: number): void {
    if (this.isComplete) return;

    if (this.selectedIndex === null) {
      // First selection
      this.selectedIndex = index;
      this.tiles[index].setHighlighted(true);
    } else if (this.selectedIndex === index) {
      // Deselect same tile
      this.tiles[index].setHighlighted(false);
      this.selectedIndex = null;
    } else {
      // Swap the two tiles
      this.swapTiles(this.selectedIndex, index);
      this.tiles[this.selectedIndex].setHighlighted(false);
      this.selectedIndex = null;
      this.checkWin();
    }
  }

  /** Swap letters and animate tile positions. */
  private swapTiles(indexA: number, indexB: number): void {
    // Swap in letter array
    [this.letters[indexA], this.letters[indexB]] = [this.letters[indexB], this.letters[indexA]];

    // Update tile text
    this.tiles[indexA].setLetter(this.letters[indexA]);
    this.tiles[indexB].setLetter(this.letters[indexB]);

    // Animate positions: swap x coordinates
    const xA = this.tiles[indexA].x;
    const xB = this.tiles[indexB].x;
    this.tiles[indexA].playSwapTo(xB);
    this.tiles[indexB].playSwapTo(xA);

    // Also swap tile references in array so indices stay consistent
    [this.tiles[indexA], this.tiles[indexB]] = [this.tiles[indexB], this.tiles[indexA]];
  }

  /** Check if current letter order matches the target word. */
  private checkWin(): void {
    const current = this.letters.join('');
    if (current === TARGET_WORD) {
      this.isComplete = true;

      // Celebration animation on all tiles with stagger
      this.tiles.forEach((tile, i) => {
        gsap.delayedCall(i * 0.08, () => tile.playCelebrate());
      });

      // Complete after celebration
      gsap.delayedCall(this.tiles.length * 0.08 + 0.4, () => this.complete());
    }
  }

  /** Show a hint button that highlights one misplaced letter. */
  private showHintButton(screenWidth: number, screenHeight: number): void {
    if (this.isComplete) return;

    this.hintButton = new Text({
      text: 'Hint',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 18,
        fill: palette.windowGlow,
        align: 'center',
      },
    });
    this.hintButton.anchor.set(0.5);
    this.hintButton.x = screenWidth / 2;
    this.hintButton.y = screenHeight * 0.65;
    this.hintButton.eventMode = 'static';
    this.hintButton.cursor = 'pointer';
    this.hintButton.on('pointertap', () => this.giveHint());
    this.addChild(this.hintButton);

    // Fade in
    this.hintButton.alpha = 0;
    gsap.to(this.hintButton, { alpha: 1, duration: 0.4 });
  }

  /** Highlight one misplaced letter as a hint. */
  private giveHint(): void {
    if (this.isComplete) return;

    const target = TARGET_WORD.split('');
    for (let i = 0; i < this.letters.length; i++) {
      if (this.letters[i] !== target[i]) {
        this.tiles[i].setHintFlash();
        break;
      }
    }
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    if (this.hintDelay) {
      this.hintDelay.kill();
      this.hintDelay = null;
    }
    for (const tile of this.tiles) {
      gsap.killTweensOf(tile);
      gsap.killTweensOf(tile.scale);
    }
    this.tiles.length = 0;
    if (this.hintButton) {
      gsap.killTweensOf(this.hintButton);
    }
    super.destroy();
  }
}
