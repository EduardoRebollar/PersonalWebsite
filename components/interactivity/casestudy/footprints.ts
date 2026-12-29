/** The two feet land this far to either side of the line someone walks, for a person drawn at full size. */
const APART = 10;
/** Half of a print: 12 by 30 at full size, toes up. */
const MIDDLE = { x: 6, y: 15 } as const;
const LASTS_MS = 3000;
/** Down at once, there for a moment, then gone. */
const FADE: Keyframe[] = [
  { opacity: 0 },
  { opacity: 0.4, offset: 0.04 },
  { opacity: 0.34, offset: 0.4 },
  { opacity: 0 },
];

/**
 * A fixed set of footprints, used over and over. Each one is put down once and
 * fades by itself: an opacity animation on the compositor, with no work per
 * frame here.
 */
export class Footprints {
  private readonly fades = new Map<HTMLElement | SVGElement, Animation>();
  private next = 0;
  private isLeft = false;

  constructor(private readonly prints: readonly SVGElement[]) {}

  /** One step at `x`, `y`, walking in the direction `angle` (radians, 0 is to the right). */
  put(x: number, y: number, angle: number, size: number): void {
    const print = this.prints[this.next++ % this.prints.length];
    if (!print) return;
    const aside = (this.isLeft ? -APART : APART) * size;
    const left = x - MIDDLE.x - Math.sin(angle) * aside;
    const top = y - MIDDLE.y + Math.cos(angle) * aside;
    const turn = angle + Math.PI / 2;
    print.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) rotate(${turn.toFixed(3)}rad) scale(${this.isLeft ? size : -size}, ${size})`;
    this.isLeft = !this.isLeft;
    this.fades.get(print)?.cancel();
    this.fades.set(print, print.animate(FADE, LASTS_MS));
  }

  clear(): void {
    for (const fade of this.fades.values()) fade.cancel();
    this.fades.clear();
  }
}
