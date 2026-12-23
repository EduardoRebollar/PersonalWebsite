import type { Ref } from 'react';

/**
 * The dance floor under the machine: a checkerboard in perspective whose
 * tiles light up, with the machine's glow reflected on it. Drawn on the
 * canvas by the light show, which `ref` hands it to.
 */
export function DanceFloor({ ref }: { ref?: Ref<HTMLCanvasElement> }) {
  return (
    <div className="rs-floor" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
