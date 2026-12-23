/**
 * The speaker panel at the bottom of the cabinet: a bullseye speaker with
 * light bars spreading out from it, drawn on a canvas by the light show.
 */
export function SpeakerPanel() {
  return (
    <div className="rs-spk" aria-hidden="true">
      <canvas />
    </div>
  );
}
