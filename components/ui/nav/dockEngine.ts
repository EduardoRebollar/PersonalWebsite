/** An icon's circle, in px, at rest and right under the cursor. The icon is half of it. */
export const DOCK_REST = 36;
const DOCK_PEAK = 56;
/** How far from an icon's middle the cursor still makes it grow. */
const DOCK_REACH = 150;

// The dock's spring (mass 0.1, stiffness 150, damping 12) settles without overshooting,
// so its exact motion is two fading exponentials with these rates, per second.
const FAST = -60 - Math.sqrt(60 * 60 - 1500);
const SLOW = -60 + Math.sqrt(60 * 60 - 1500);

type Icon = { el: HTMLElement; size: number; speed: number; target: number };

/**
 * The dock's magnification: icons near the cursor grow, and spring back when it
 * leaves. Writes `--dock-size` on each icon and asks for frames only while
 * something is still moving.
 */
export class DockEngine {
  private icons: Icon[] = [];
  private cursor = Infinity;
  private moved = false;
  private frame = 0;
  private last = 0;

  attach(row: HTMLElement) {
    this.icons = Array.from(row.querySelectorAll<HTMLElement>('[data-dock-icon]'), (el) => ({
      el,
      size: DOCK_REST,
      speed: 0,
      target: DOCK_REST,
    }));
    return () => {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      for (const { el } of this.icons) el.style.setProperty('--dock-size', `${DOCK_REST}px`);
      this.icons = [];
    };
  }

  /** `x` is the cursor's place across the screen; `Infinity` once it has left. */
  point(x: number) {
    this.cursor = x;
    this.moved = true;
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private aim() {
    for (const icon of this.icons) {
      const box = icon.el.getBoundingClientRect();
      const away = Math.abs(this.cursor - box.x - box.width / 2);
      const near = Math.max(0, 1 - away / DOCK_REACH);
      icon.target = DOCK_REST + (DOCK_PEAK - DOCK_REST) * near;
    }
  }

  private step = (now: number) => {
    if (this.moved) this.aim();
    this.moved = false;

    const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    const slow = Math.exp(SLOW * dt);
    const fast = Math.exp(FAST * dt);

    let moving = false;
    for (const icon of this.icons) {
      const gap = icon.size - icon.target;
      const a = (icon.speed - FAST * gap) / (SLOW - FAST);
      const b = gap - a;
      const left = a * slow + b * fast;
      icon.speed = a * SLOW * slow + b * FAST * fast;
      if (Math.abs(left) < 0.01 && Math.abs(icon.speed) < 0.1) {
        icon.size = icon.target;
        icon.speed = 0;
      } else {
        icon.size = icon.target + left;
        moving = true;
      }
      icon.el.style.setProperty('--dock-size', `${icon.size.toFixed(2)}px`);
    }

    this.frame = moving ? requestAnimationFrame(this.step) : 0;
  };
}
