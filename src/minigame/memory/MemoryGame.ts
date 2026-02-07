import { MiniGameBase } from '../MiniGameBase';
import { MemoryCard } from './MemoryCard';
import gsap from 'gsap';

/** Number of rows in the memory grid. */
const ROWS = 3;
/** Number of columns in the memory grid. */
const COLS = 4;
/** Number of unique pairs (ROWS * COLS / 2). */
const PAIRS = 6;
/** Time in ms to peek at mismatched cards before flipping back. */
const MISMATCH_PEEK_TIME = 2000;

/**
 * Memory Match mini-game for Copenhagen (Checkpoint 2).
 * 12 cards (6 pairs) in a 3x4 grid. Flip two cards to find matching
 * pairs with a generous 2-second peek time for mismatches.
 */
export class MemoryGame extends MiniGameBase {
  private cards: MemoryCard[] = [];
  private firstCard: MemoryCard | null = null;
  private secondCard: MemoryCard | null = null;
  private matchedPairs = 0;
  private interactionLocked = false;
  private timeoutIds: ReturnType<typeof setTimeout>[] = [];

  setup(screenWidth: number, screenHeight: number): void {
    // Calculate card dimensions: ~70% of min screen dimension, divided by grid
    const minDim = Math.min(screenWidth, screenHeight);
    const gridArea = minDim * 0.7;
    const gap = 8;
    const cardWidth = (gridArea - (COLS - 1) * gap) / COLS;
    const cardHeight = (gridArea - (ROWS - 1) * gap) / ROWS;
    const cardSize = Math.min(cardWidth, cardHeight);

    // Build shuffled icon pairs using Fisher-Yates
    const iconIds = this.createShuffledPairs();

    // Calculate grid origin to center on screen
    const totalW = COLS * cardSize + (COLS - 1) * gap;
    const totalH = ROWS * cardSize + (ROWS - 1) * gap;
    const originX = (screenWidth - totalW) / 2 + cardSize / 2;
    const originY = (screenHeight - totalH) / 2 + cardSize / 2;

    // Create cards
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const idx = row * COLS + col;
        const card = new MemoryCard(iconIds[idx], cardSize, cardSize);
        card.x = originX + col * (cardSize + gap);
        card.y = originY + row * (cardSize + gap);
        card.on('card-tap', (c: MemoryCard) => this.onCardFlipped(c));
        this.cards.push(card);
        this.addChild(card);
      }
    }
  }

  /** Generate a shuffled array of icon IDs (each appears twice). */
  private createShuffledPairs(): number[] {
    const ids: number[] = [];
    for (let i = 0; i < PAIRS; i++) {
      ids.push(i, i);
    }
    // Fisher-Yates shuffle
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }

  /** Handle a card being flipped face-up. */
  private async onCardFlipped(card: MemoryCard): Promise<void> {
    if (this.interactionLocked) return;
    if (card.isFlipped || card.isMatched) return;

    if (!this.firstCard) {
      // First card of the pair
      this.firstCard = card;
      await card.flipToFront();
    } else if (!this.secondCard) {
      // Second card of the pair
      this.secondCard = card;
      this.lockInteraction();
      await card.flipToFront();
      this.checkForMatch();
    }
  }

  /** Check if the two flipped cards match. */
  private checkForMatch(): void {
    const first = this.firstCard!;
    const second = this.secondCard!;

    if (first.iconId === second.iconId) {
      // Match found
      first.setMatched();
      second.setMatched();
      this.matchedPairs++;
      this.resetSelection();
      this.unlockInteraction();

      if (this.matchedPairs >= PAIRS) {
        // All pairs matched -- game won
        const tid = setTimeout(() => this.complete(), 500);
        this.timeoutIds.push(tid);
      }
    } else {
      // Mismatch: let player peek for 2 seconds, then flip back
      const tid = setTimeout(async () => {
        await Promise.all([first.flipToBack(), second.flipToBack()]);
        this.resetSelection();
        this.unlockInteraction();
      }, MISMATCH_PEEK_TIME);
      this.timeoutIds.push(tid);
    }
  }

  private resetSelection(): void {
    this.firstCard = null;
    this.secondCard = null;
  }

  private lockInteraction(): void {
    this.interactionLocked = true;
    this.interactiveChildren = false;
  }

  private unlockInteraction(): void {
    this.interactionLocked = false;
    this.interactiveChildren = true;
  }

  getInstructionText(): string {
    return 'Find matching pairs';
  }

  onUpdate(_delta: number): void {
    // No per-frame logic needed; game is event-driven
  }

  onResize(_width: number, _height: number): void {
    // Grid is positioned once in setup; resize not handled for simplicity
  }

  override destroy(): void {
    // Clear all pending timeouts
    for (const tid of this.timeoutIds) {
      clearTimeout(tid);
    }
    this.timeoutIds.length = 0;

    // Kill GSAP tweens on all cards
    for (const card of this.cards) {
      gsap.killTweensOf(card.scale);
    }
    this.cards.length = 0;

    super.destroy();
  }
}
