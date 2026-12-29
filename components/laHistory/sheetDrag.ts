// Dragging a sheet by its top edge: down closes it, up makes it taller (when it
// has a taller size). Only the top edge drags, so reading and scrolling inside
// the sheet never move it. Everything is a transform while the finger is down;
// the real height changes once, when the sheet comes to rest.

const SLOP = 6; // px before a press counts as a drag
const FLICK = 0.5; // px per ms
const SETTLE = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';

type Options = {
  /** The sheet has a taller size, drawn by the stylesheet for `[data-tall]`. */
  canGrow: boolean;
  onTall?: (tall: boolean) => void;
  /** It has been let go below the screen and is on its way down. */
  onClosing?: () => void;
  /** It is out of sight. */
  onClose: () => void;
};

type Drag = {
  id: number;
  startY: number;
  moved: boolean;
  /** Where the sheet rests, measured from the top of its largest size. */
  rest: number;
  offset: number;
  height: number;
  lastY: number;
  lastTime: number;
  speed: number;
};

export class SheetDrag {
  private drag: Drag | null = null;
  private dragged = false;
  private timer = 0;

  constructor(
    private readonly sheet: HTMLElement,
    private readonly handle: HTMLElement,
    private readonly options: Options,
  ) {
    handle.addEventListener('pointerdown', this.down);
    handle.addEventListener('pointermove', this.move);
    handle.addEventListener('pointerup', this.up);
    handle.addEventListener('pointercancel', this.up);
    // The tap that ends a drag isn't a press of the grip.
    handle.addEventListener('click', this.swallowClick, true);
  }

  destroy() {
    this.handle.removeEventListener('pointerdown', this.down);
    this.handle.removeEventListener('pointermove', this.move);
    this.handle.removeEventListener('pointerup', this.up);
    this.handle.removeEventListener('pointercancel', this.up);
    this.handle.removeEventListener('click', this.swallowClick, true);
    this.reset();
  }

  /** Back to the size and place the stylesheet gives it. */
  reset() {
    window.clearTimeout(this.timer);
    this.drag = null;
    this.sheet.removeAttribute('data-tall');
    this.release();
  }

  /** The grip as a button: switch between the two sizes without dragging. */
  toggle() {
    const rest = this.unfold();
    this.settle(rest === 0 ? this.lowRest() : 0);
  }

  /** Slide down out of sight, then close. */
  close() {
    this.unfold();
    const { offsetHeight } = this.sheet;
    this.settle(offsetHeight, offsetHeight);
  }

  private get tall() {
    return this.sheet.hasAttribute('data-tall');
  }

  private release() {
    const { style } = this.sheet;
    style.removeProperty('transition');
    style.removeProperty('transform');
  }

  /** Give the sheet its largest size without it appearing to move. */
  private unfold(): number {
    const before = this.sheet.getBoundingClientRect().top;
    this.sheet.style.transition = 'none';
    this.sheet.style.transform = 'none';
    if (this.options.canGrow) this.sheet.setAttribute('data-tall', '');
    const rest = Math.max(0, before - this.sheet.getBoundingClientRect().top);
    this.place(rest);
    return rest;
  }

  /** Where the smaller size sits, measured from the top of the largest one. */
  private lowRest(): number {
    if (!this.options.canGrow) return 0;
    const { transform } = this.sheet.style;
    this.sheet.style.transform = 'none';
    const top = this.sheet.getBoundingClientRect().top;
    this.sheet.removeAttribute('data-tall');
    const low = this.sheet.getBoundingClientRect().top;
    this.sheet.setAttribute('data-tall', '');
    this.sheet.style.transform = transform;
    return Math.max(0, low - top);
  }

  private place(offset: number) {
    this.sheet.style.transform = `translateY(${offset}px)`;
  }

  private down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    const button = (e.target as Element).closest('button');
    if (button && !button.hasAttribute('data-grip')) return;
    this.drag = {
      id: e.pointerId,
      startY: e.clientY,
      moved: false,
      rest: 0,
      offset: 0,
      height: 0,
      lastY: e.clientY,
      lastTime: e.timeStamp,
      speed: 0,
    };
  };

  private move = (e: PointerEvent) => {
    const { drag } = this;
    if (!drag || e.pointerId !== drag.id) return;
    const travel = e.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.abs(travel) < SLOP) return;
      drag.moved = true;
      window.clearTimeout(this.timer);
      this.handle.setPointerCapture(drag.id);
      drag.rest = this.unfold();
      drag.height = this.sheet.offsetHeight;
    }
    const elapsed = e.timeStamp - drag.lastTime;
    if (elapsed > 0) {
      drag.speed = (e.clientY - drag.lastY) / elapsed;
      drag.lastY = e.clientY;
      drag.lastTime = e.timeStamp;
    }
    drag.offset = Math.min(drag.height, Math.max(0, drag.rest + travel));
    this.place(drag.offset);
  };

  private up = (e: PointerEvent) => {
    const { drag } = this;
    if (!drag || e.pointerId !== drag.id) return;
    this.drag = null;
    if (!drag.moved) return;
    this.dragged = true;
    window.setTimeout(() => (this.dragged = false), 0);

    const stops = [0, this.lowRest(), drag.height].filter((s, i, all) => all.indexOf(s) === i);
    // A finger that stopped before lifting isn't flicking.
    const speed = e.timeStamp - drag.lastTime > 80 ? 0 : drag.speed;
    let target: number;
    if (e.type === 'pointercancel') target = drag.rest;
    else if (speed > FLICK) target = stops.find((s) => s > drag.offset) ?? drag.height;
    else if (speed < -FLICK) target = stops.filter((s) => s < drag.offset).at(-1) ?? 0;
    else {
      target = stops.reduce((best, s) =>
        Math.abs(s - drag.offset) < Math.abs(best - drag.offset) ? s : best,
      );
    }
    this.settle(target, drag.height);
  };

  private swallowClick = (e: MouseEvent) => {
    if (!this.dragged) return;
    this.dragged = false;
    e.preventDefault();
    e.stopPropagation();
  };

  private settle(target: number, closedAt = Infinity) {
    if (target >= closedAt) this.options.onClosing?.();
    void this.sheet.offsetHeight; // so the browser starts from where it is now
    this.sheet.style.transition = SETTLE;
    this.place(target);
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (target >= closedAt) {
        // Stays off screen until the owner closes it and calls reset().
        this.options.onClose();
        return;
      }
      const tall = this.options.canGrow && target === 0;
      if (!tall) this.sheet.removeAttribute('data-tall');
      this.sheet.style.transition = 'none';
      this.sheet.style.transform = 'none';
      void this.sheet.offsetHeight;
      this.release();
      this.options.onTall?.(this.tall);
    }, 290);
  }
}
