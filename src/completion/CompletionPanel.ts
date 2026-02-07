import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';

/**
 * Post-greeting completion panel with replay and reset buttons.
 *
 * Shown after the greeting card is dismissed. Displays a playful
 * congratulations message and two action buttons:
 * - "Go explore and replay games" (returns to world with replay mode)
 * - "Start from scratch" (clears progress and reloads page)
 *
 * Reset button has a two-tap confirmation with 3-second auto-revert.
 */
export class CompletionPanel extends Container {
  private screenWidth: number;
  private screenHeight: number;
  private dimmer: Graphics;
  private messageText: Text;
  private replayBtn: Container;
  private resetBtn: Container;
  private resetBtnBg: Graphics;
  private resetBtnLabel: Text;
  private resetConfirmed = false;
  private resetRevertTween: gsap.core.Tween | null = null;
  private onReplay: () => void;
  private onReset: () => void;

  constructor(
    screenWidth: number,
    screenHeight: number,
    onReplay: () => void,
    onReset: () => void,
  ) {
    super();
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    this.onReplay = onReplay;
    this.onReset = onReset;

    // --- Dimmer: full-screen semi-transparent overlay blocking world clicks ---
    this.dimmer = new Graphics();
    this.drawDimmer();
    this.dimmer.eventMode = 'static';
    this.dimmer.hitArea = { contains: () => true };
    this.dimmer.on('pointertap', this.onDimmerTap, this);
    this.addChild(this.dimmer);

    // --- Fun congratulations message ---
    this.messageText = new Text({
      text: 'you can go and celebrate now lil hot shit',
      style: {
        fontFamily: 'Cormorant Garamond',
        fontSize: 22,
        fill: '#fff0e8',
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 300,
      },
    });
    this.messageText.anchor.set(0.5);
    this.messageText.x = screenWidth / 2;
    this.messageText.y = screenHeight * 0.28;
    this.addChild(this.messageText);

    // --- Replay button ---
    this.replayBtn = this.createButton(
      'Go explore and replay games',
      0x5a7a60,
      screenHeight * 0.50,
      () => this.onReplay(),
    );
    this.addChild(this.replayBtn);

    // --- Reset button ---
    this.resetBtn = new Container();
    const btnW = Math.min(screenWidth * 0.75, 340);
    this.resetBtnBg = new Graphics();
    this.resetBtnBg.roundRect(-btnW / 2, -25, btnW, 50, 8);
    this.resetBtnBg.fill({ color: 0x8a6a4a });
    this.resetBtn.addChild(this.resetBtnBg);

    this.resetBtnLabel = new Text({
      text: 'Start from scratch',
      style: {
        fontFamily: 'Cormorant Garamond',
        fontSize: 17,
        fill: '#ffffff',
      },
    });
    this.resetBtnLabel.anchor.set(0.5);
    this.resetBtn.addChild(this.resetBtnLabel);

    this.resetBtn.x = screenWidth / 2;
    this.resetBtn.y = screenHeight * 0.62;
    this.resetBtn.eventMode = 'static';
    this.resetBtn.cursor = 'pointer';
    this.resetBtn.on('pointertap', this.onResetTap, this);
    this.addChild(this.resetBtn);

    // --- Fade in ---
    this.alpha = 0;
    gsap.to(this, { alpha: 1, duration: 0.4, ease: 'power2.out' });
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Redraw dimmer
    this.dimmer.clear();
    this.drawDimmer();

    // Reposition message
    this.messageText.x = width / 2;
    this.messageText.y = height * 0.28;

    // Reposition replay button
    const btnW = Math.min(width * 0.75, 340);
    this.replayBtn.x = width / 2;
    this.replayBtn.y = height * 0.50;
    const replayBg = this.replayBtn.getChildAt(0) as Graphics;
    replayBg.clear();
    replayBg.roundRect(-btnW / 2, -25, btnW, 50, 8);
    replayBg.fill({ color: 0x5a7a60 });

    // Reposition reset button
    this.resetBtn.x = width / 2;
    this.resetBtn.y = height * 0.62;
    this.resetBtnBg.clear();
    this.resetBtnBg.roundRect(-btnW / 2, -25, btnW, 50, 8);
    this.resetBtnBg.fill({ color: this.resetConfirmed ? 0xa04040 : 0x8a6a4a });
  }

  override destroy(): void {
    if (this.resetRevertTween) {
      this.resetRevertTween.kill();
      this.resetRevertTween = null;
    }
    gsap.killTweensOf(this);
    super.destroy({ children: true });
  }

  // --- Private helpers ---

  private drawDimmer(): void {
    this.dimmer.rect(0, 0, this.screenWidth, this.screenHeight);
    this.dimmer.fill({ color: 0x000000, alpha: 0.6 });
  }

  private createButton(
    label: string,
    color: number,
    yPos: number,
    handler: () => void,
  ): Container {
    const btn = new Container();
    const btnW = Math.min(this.screenWidth * 0.75, 340);

    const bg = new Graphics();
    bg.roundRect(-btnW / 2, -25, btnW, 50, 8);
    bg.fill({ color });
    btn.addChild(bg);

    const text = new Text({
      text: label,
      style: {
        fontFamily: 'Cormorant Garamond',
        fontSize: 17,
        fill: '#ffffff',
      },
    });
    text.anchor.set(0.5);
    btn.addChild(text);

    btn.x = this.screenWidth / 2;
    btn.y = yPos;
    btn.eventMode = 'static';
    btn.cursor = 'pointer';
    btn.on('pointertap', handler);

    return btn;
  }

  private onResetTap = (): void => {
    if (!this.resetConfirmed) {
      // First tap: show confirmation
      this.resetConfirmed = true;
      this.resetBtnLabel.text = 'Tap again to confirm reset';

      const btnW = Math.min(this.screenWidth * 0.75, 340);
      this.resetBtnBg.clear();
      this.resetBtnBg.roundRect(-btnW / 2, -25, btnW, 50, 8);
      this.resetBtnBg.fill({ color: 0xa04040 });

      // Auto-revert after 3 seconds
      this.resetRevertTween = gsap.delayedCall(3, () => this.revertResetButton());
    } else {
      // Second tap: confirm reset
      if (this.resetRevertTween) {
        this.resetRevertTween.kill();
        this.resetRevertTween = null;
      }
      this.onReset();
    }
  };

  private onDimmerTap = (): void => {
    // Tapping dimmer (not on buttons) reverts reset confirmation
    if (this.resetConfirmed) {
      this.revertResetButton();
    }
  };

  private revertResetButton(): void {
    if (this.resetRevertTween) {
      this.resetRevertTween.kill();
      this.resetRevertTween = null;
    }
    this.resetConfirmed = false;
    this.resetBtnLabel.text = 'Start from scratch';

    const btnW = Math.min(this.screenWidth * 0.75, 340);
    this.resetBtnBg.clear();
    this.resetBtnBg.roundRect(-btnW / 2, -25, btnW, 50, 8);
    this.resetBtnBg.fill({ color: 0x8a6a4a });
  }
}
