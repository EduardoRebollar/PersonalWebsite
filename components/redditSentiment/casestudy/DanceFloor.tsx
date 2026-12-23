/**
 * The dance floor under the machine: a checkerboard in perspective whose
 * tiles light up, with the machine's glow reflected on it. Drawn on a canvas
 * by the light show.
 */
export function DanceFloor() {
  return (
    <div className="rs-floor" aria-hidden="true">
      <canvas />
    </div>
  );
}
