import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { GREETING_TEXT, GREETING_PARAGRAPHS } from './greetingText';
import { PeonyRenderer } from './PeonyRenderer';

/**
 * Full-screen greeting card overlay with typewriter text reveal
 * and progressive peony bloom animation.
 *
 * The typewriter reveals the full Ukrainian greeting at ~55ms per character
 * (~1 minute total). Peonies bloom along card edges as each paragraph completes.
 * After text finishes, a "tap to continue" prompt appears. Tapping emits 'dismiss'.
 */
export class GreetingCard extends Container {
  private screenWidth: number;
  private screenHeight: number;
  private dimmer: Graphics;
  private cardBody: Graphics;
  private greetingText: Text;
  private peonyRenderer: PeonyRenderer;
  private typewriterTween: gsap.core.Tween | null = null;
  private dismissText: Text | null = null;
  private dismissTween: gsap.core.Tween | null = null;

  /** Pre-computed cumulative char indices where each paragraph ends. */
  private paragraphEndIndices: number[] = [];
  private nextParagraphIndex = 0;

  constructor(screenWidth: number, screenHeight: number) {
    super();
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    // Make GreetingCard itself the interactive target (blocks events to world behind)
    this.eventMode = 'static';
    this.hitArea = { contains: () => true };

    // --- Dimmer: full-screen semi-transparent overlay ---
    this.dimmer = new Graphics();
    this.dimmer.rect(0, 0, screenWidth, screenHeight);
    this.dimmer.fill({ color: 0x000000, alpha: 0.5 });
    this.addChild(this.dimmer);

    // --- Card body: centered cream rect ---
    const cardW = this.getCardWidth();
    const cardH = this.getCardHeight();
    const cardX = (screenWidth - cardW) / 2;
    const cardY = (screenHeight - cardH) / 2;

    this.cardBody = new Graphics();
    this.drawCardBody(cardX, cardY, cardW, cardH);
    this.addChild(this.cardBody);

    // --- Greeting text ---
    const fontSize = this.computeFontSize(cardW, cardH);
    this.greetingText = new Text({
      text: '',
      style: {
        fontFamily: 'Cormorant Garamond',
        fontSize,
        fill: '#2a1a0a',
        wordWrap: true,
        wordWrapWidth: cardW * 0.85,
        lineHeight: fontSize * 1.5,
        align: 'left',
        letterSpacing: 0.3,
      },
    });
    this.greetingText.anchor.set(0.5, 0);
    this.greetingText.x = screenWidth / 2;
    this.greetingText.y = cardY + 30;
    this.addChild(this.greetingText);

    // --- Peony renderer ---
    this.peonyRenderer = new PeonyRenderer();
    this.addChild(this.peonyRenderer);

    // Pre-compute paragraph end character indices
    this.computeParagraphEndIndices();
  }

  /** Begin the typewriter text reveal. Call after adding to stage. */
  startTypewriter(): void {
    const charDelay = 0.055; // 55ms per character
    const totalDuration = GREETING_TEXT.length * charDelay;
    const progress = { charIndex: 0 };

    this.typewriterTween = gsap.to(progress, {
      charIndex: GREETING_TEXT.length,
      duration: totalDuration,
      ease: 'none',
      onUpdate: () => {
        const idx = Math.floor(progress.charIndex);
        this.greetingText.text = GREETING_TEXT.substring(0, idx);

        // Check paragraph boundaries for peony spawning
        while (
          this.nextParagraphIndex < this.paragraphEndIndices.length &&
          idx >= this.paragraphEndIndices[this.nextParagraphIndex]
        ) {
          this.spawnPeonies(this.nextParagraphIndex);
          this.nextParagraphIndex++;
        }
      },
      onComplete: () => this.onTypewriterComplete(),
    });
  }

  /** Resize layout for new screen dimensions. */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Redraw dimmer
    this.dimmer.clear();
    this.dimmer.rect(0, 0, width, height);
    this.dimmer.fill({ color: 0x000000, alpha: 0.5 });

    // Recalculate card
    const cardW = this.getCardWidth();
    const cardH = this.getCardHeight();
    const cardX = (width - cardW) / 2;
    const cardY = (height - cardH) / 2;

    this.cardBody.clear();
    this.drawCardBody(cardX, cardY, cardW, cardH);

    // Recalculate text
    const fontSize = this.computeFontSize(cardW, cardH);
    this.greetingText.style.fontSize = fontSize;
    this.greetingText.style.wordWrapWidth = cardW * 0.85;
    this.greetingText.style.lineHeight = fontSize * 1.5;
    this.greetingText.x = width / 2;
    this.greetingText.y = cardY + 30;

    // Reposition dismiss text if present
    if (this.dismissText) {
      this.dismissText.x = width / 2;
      this.dismissText.y = cardY + cardH - 30;
    }
  }

  override destroy(): void {
    // Kill typewriter tween
    if (this.typewriterTween) {
      this.typewriterTween.kill();
      this.typewriterTween = null;
    }

    // Kill dismiss tweens
    if (this.dismissTween) {
      this.dismissTween.kill();
      this.dismissTween = null;
    }
    if (this.dismissText) {
      gsap.killTweensOf(this.dismissText);
    }

    // Kill dimmer tweens
    gsap.killTweensOf(this.dimmer);

    // Destroy peony renderer
    this.peonyRenderer.destroy();

    super.destroy({ children: true });
  }

  // --- Private helpers ---

  private getCardWidth(): number {
    return Math.min(this.screenWidth * 0.88, 520);
  }

  private getCardHeight(): number {
    return this.screenHeight * 0.82;
  }

  private drawCardBody(x: number, y: number, w: number, h: number): void {
    this.cardBody.roundRect(x, y, w, h, 12);
    this.cardBody.fill({ color: 0xfff8f0, alpha: 0.95 });
    this.cardBody.stroke({ color: 0xe8d0c0, width: 1.5, alpha: 0.6 });
  }

  private computeFontSize(cardW: number, cardH: number): number {
    let fontSize = Math.min(22, this.screenWidth * 0.042);
    fontSize = Math.max(16, fontSize);

    // Test if text would overflow at this font size.
    // Rough heuristic: average char width ~ fontSize * 0.45 for Cyrillic
    const avgCharWidth = fontSize * 0.45;
    const wrapWidth = cardW * 0.85;
    const charsPerLine = Math.floor(wrapWidth / avgCharWidth);
    const estimatedLines = GREETING_TEXT.length / Math.max(charsPerLine, 1);
    const estimatedTextHeight = estimatedLines * fontSize * 1.5;
    const maxHeight = cardH * 0.85;

    if (estimatedTextHeight > maxHeight) {
      const scale = maxHeight / estimatedTextHeight;
      fontSize = Math.max(16, fontSize * scale);
    }

    return fontSize;
  }

  /**
   * Pre-compute cumulative character indices where each paragraph ends
   * in the full GREETING_TEXT string.
   */
  private computeParagraphEndIndices(): void {
    let pos = 0;
    for (const paragraph of GREETING_PARAGRAPHS) {
      // Find this paragraph in the remaining text
      const idx = GREETING_TEXT.indexOf(paragraph, pos);
      if (idx === -1) continue;
      const endIdx = idx + paragraph.length;
      this.paragraphEndIndices.push(endIdx);
      pos = endIdx;
    }
  }

  /**
   * Spawn peonies at card edges when a paragraph boundary is crossed.
   * The number and positions vary by paragraph index for progressive buildup.
   */
  private spawnPeonies(paragraphIndex: number): void {
    const cardW = this.getCardWidth();
    const cardH = this.getCardHeight();
    const cardX = (this.screenWidth - cardW) / 2;
    const cardY = (this.screenHeight - cardH) / 2;

    // Define peony placements per paragraph
    const placements = this.getPeonyPlacements(paragraphIndex, cardX, cardY, cardW, cardH);

    for (const p of placements) {
      this.peonyRenderer.bloom(p.x, p.y, p.radius, p.color);
    }
  }

  private getPeonyPlacements(
    paraIdx: number,
    cardX: number,
    cardY: number,
    cardW: number,
    cardH: number,
  ): { x: number; y: number; radius: number; color: 'white' | 'purple' }[] {
    const rnd = () => 15 + Math.random() * 20; // radius 15-35
    const colorChoice = (): 'white' | 'purple' => Math.random() < 0.6 ? 'white' : 'purple';
    const edgeJitter = () => (Math.random() - 0.5) * 20;

    switch (paraIdx) {
      case 0: // Salutation: 2 peonies at top corners
        return [
          { x: cardX + 20 + edgeJitter(), y: cardY + 20 + edgeJitter(), radius: rnd(), color: 'white' },
          { x: cardX + cardW - 20 + edgeJitter(), y: cardY + 25 + edgeJitter(), radius: rnd(), color: 'purple' },
        ];
      case 1: // 3 peonies along left/right edges
        return [
          { x: cardX + 15 + edgeJitter(), y: cardY + cardH * 0.25 + edgeJitter(), radius: rnd(), color: colorChoice() },
          { x: cardX + cardW - 15 + edgeJitter(), y: cardY + cardH * 0.2 + edgeJitter(), radius: rnd(), color: colorChoice() },
          { x: cardX + cardW - 10 + edgeJitter(), y: cardY + cardH * 0.35 + edgeJitter(), radius: rnd(), color: 'white' },
        ];
      case 2: // 3 more peonies, slightly lower
        return [
          { x: cardX + 10 + edgeJitter(), y: cardY + cardH * 0.45 + edgeJitter(), radius: rnd(), color: colorChoice() },
          { x: cardX + cardW - 12 + edgeJitter(), y: cardY + cardH * 0.5 + edgeJitter(), radius: rnd(), color: 'white' },
          { x: cardX + 18 + edgeJitter(), y: cardY + cardH * 0.55 + edgeJitter(), radius: rnd(), color: 'purple' },
        ];
      case 3: // 3 peonies near bottom corners
        return [
          { x: cardX + 20 + edgeJitter(), y: cardY + cardH - 30 + edgeJitter(), radius: rnd(), color: colorChoice() },
          { x: cardX + cardW - 20 + edgeJitter(), y: cardY + cardH - 25 + edgeJitter(), radius: rnd(), color: 'white' },
          { x: cardX + cardW * 0.5 + edgeJitter(), y: cardY + cardH - 15 + edgeJitter(), radius: rnd(), color: colorChoice() },
        ];
      case 4: // 4 peonies filling remaining edge space
        return [
          { x: cardX + 12 + edgeJitter(), y: cardY + cardH * 0.7 + edgeJitter(), radius: rnd(), color: colorChoice() },
          { x: cardX + cardW - 14 + edgeJitter(), y: cardY + cardH * 0.65 + edgeJitter(), radius: rnd(), color: 'white' },
          { x: cardX + 10 + edgeJitter(), y: cardY + cardH * 0.15 + edgeJitter(), radius: rnd(), color: 'purple' },
          { x: cardX + cardW - 10 + edgeJitter(), y: cardY + cardH * 0.8 + edgeJitter(), radius: rnd(), color: colorChoice() },
        ];
      default: // paragraph 5+ (final): 3 peonies, overlapping for lush effect
        return [
          { x: cardX + 25 + edgeJitter(), y: cardY + cardH * 0.35 + edgeJitter(), radius: rnd(), color: 'white' },
          { x: cardX + cardW - 25 + edgeJitter(), y: cardY + cardH * 0.45 + edgeJitter(), radius: rnd(), color: 'purple' },
          { x: cardX + cardW * 0.3 + edgeJitter(), y: cardY + 15 + edgeJitter(), radius: rnd(), color: colorChoice() },
        ];
    }
  }

  /** Called when typewriter finishes. Shows dismiss prompt after delay. */
  private onTypewriterComplete(): void {
    const cardH = this.getCardHeight();
    const cardY = (this.screenHeight - cardH) / 2;

    gsap.delayedCall(1.5, () => {
      // Avoid acting on destroyed instance
      if (this.destroyed) return;

      this.dismissText = new Text({
        text: 'tap to continue',
        style: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          fill: '#8a7a6a',
        },
      });
      this.dismissText.anchor.set(0.5);
      this.dismissText.x = this.screenWidth / 2;
      this.dismissText.y = cardY + cardH - 30;
      this.dismissText.alpha = 0;
      this.addChild(this.dismissText);

      // Gentle pulsing alpha
      this.dismissTween = gsap.to(this.dismissText, {
        alpha: 0.7,
        duration: 1.2,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });

      // Enable tap-to-dismiss on the card itself
      this.on('pointertap', this.onDismissTap);
    });
  }

  private onDismissTap = (): void => {
    this.off('pointertap', this.onDismissTap);
    this.emit('dismiss');
  };
}
