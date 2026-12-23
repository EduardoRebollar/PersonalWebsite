import type { Ref } from 'react';

/**
 * The speaker panel at the bottom of the cabinet: a bullseye speaker with
 * light bars spreading out from it. Drawn on the canvas by the light show,
 * which `ref` hands it to.
 */
export function SpeakerPanel({ ref }: { ref?: Ref<HTMLCanvasElement> }) {
  return (
    <div className="rs-spk" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
