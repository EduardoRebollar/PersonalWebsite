'use client';

import { Pills } from './Pills';
import { Swap } from './Swap';
import { headSay, type Mode } from './stagePaint';

const MODES = [
  { key: 'cover', label: 'Cover a word' },
  { key: 'order', label: 'Change the order' },
  { key: 'replay', label: 'Watch it read' },
] as const satisfies readonly { key: Mode; label: string }[];

const FFNN_SAY: Record<Mode, string> = {
  cover: 'It looks at each word on its own, so the others don’t notice when one goes missing.',
  order: 'Order means nothing to it. All 5,040 ways to arrange these words score 45, so it flags every single one.',
  replay: 'It takes in every word at the same moment, so there’s no order to watch.',
};

const CAPTION = {
  still:
    'I made up this sentence, but the threads come from my real models. The thicker the thread, the more that word’s reading changed.',
  replay:
    'I made up this sentence. The replay shows the order the BiLSTM reads in, and skips the blank space after the last word.',
};

type StageControlsProps = {
  mode: Mode;
  /** How many words are covered (cover mode). */
  patches: number;
  /** BiLSTM toxic score for the current order, 0 to 1. */
  score: number;
  /** True when the words aren't in their original order. */
  reordered: boolean;
  progress: number;
  playing: boolean;
  onMode: (m: Mode) => void;
  onClear: () => void;
  onTwin: () => void;
  onShuffle: () => void;
  onDrag: (p: number) => void;
  onPlay: () => void;
};

function bilstmSay(mode: Mode, reordered: boolean, score: number): string {
  if (mode === 'cover') {
    return 'It reads each word together with the words around it, so hiding one changes them all.';
  }
  if (mode === 'replay') {
    return 'It starts from both ends at once. A word is done when both needles have passed it.';
  }
  if (!reordered) {
    return 'Order matters here. Anything that scores 30 or more gets flagged, so this one does.';
  }
  return `It was 33. The BiLSTM read every word again, and ${
    score >= 0.3 ? 'this version still gets flagged.' : 'this version drops below 30, so it isn’t flagged.'
  }`;
}

/**
 * The three columns under the stage: what the FFNN did, the three modes and
 * their buttons, and what the BiLSTM did. Counters (`data-n`, `data-sc`) and
 * the replay progress are filled in by the stage's motion engine, so they tick
 * with the beads instead of jumping.
 */
export function StageControls(p: StageControlsProps) {
  const { mode, patches } = p;
  const someCovered = mode === 'cover' && patches > 0;
  const plainCount = mode === 'replay' || (mode === 'cover' && patches === 0);
  const ffnnCount = mode === 'replay' ? 'All seven arrive at once' : 'No patches yet';
  const bilstmCount = mode === 'replay' ? headSay(p.progress) : 'No patches yet';
  const rightSay = bilstmSay(mode, p.reordered, p.score);
  const caption = mode === 'replay' ? CAPTION.replay : CAPTION.still;

  return (
    <section className="bl-trio" aria-label="Try it on the sentence">
      <div className="bl-trio__side">
        <h2 className="bl-trio__name">FFNN</h2>
        <p className="bl-trio__count bl-nums bl-ffnn-text" aria-hidden="true">
          {mode === 'order' && (
            <span className="bl-swap" key="order">
              Toxic score <span>45</span> out of 100
            </span>
          )}
          {someCovered && (
            <span className="bl-swap" key="n">
              <span data-n="left" /> of 7 words read differently
            </span>
          )}
          {plainCount && (
            <span className="bl-swap" key={`plain-${mode}`}>
              {ffnnCount}
            </span>
          )}
        </p>
        <Swap className="bl-trio__say" watch={FFNN_SAY[mode]}>
          {FFNN_SAY[mode]}
        </Swap>
      </div>

      <div className="bl-trio__mid">
        <Pills
          label="What to try"
          className="bl-modes"
          options={MODES}
          value={mode}
          onChange={p.onMode}
        />
        <div className="bl-trio__tools">
          {mode === 'cover' && (
            <>
              <p className="bl-swap bl-trio__hint">Press any word above to cover it with a patch.</p>
              <button type="button" className="bl-pill bl-pill--sm" onClick={p.onClear}>
                Remove all patches
              </button>
            </>
          )}
          {mode === 'order' && (
            <>
              <p className="bl-swap bl-trio__hint">Same seven words, very different comment.</p>
              <div className="bl-swap bl-trio__row">
                <button type="button" className="bl-pill bl-pill--sm" onClick={p.onTwin}>
                  Swap the meaning
                </button>
                <button type="button" className="bl-pill bl-pill--sm" onClick={p.onShuffle}>
                  Shuffle
                </button>
              </div>
            </>
          )}
          {mode === 'replay' && (
            <>
              <label className="bl-swap bl-trio__hint" htmlFor="bl-head">
                Drag through the sentence
              </label>
              <div className="bl-swap bl-trio__scrub">
                <input
                  id="bl-head"
                  data-head-slider
                  type="range"
                  min={0}
                  max={7}
                  step={0.05}
                  // Uncontrolled: the engine writes the value straight to the
                  // slider while playing (React updates every frame dropped
                  // frames on phones).
                  defaultValue={p.progress}
                  aria-valuetext={headSay(p.progress)}
                  onInput={(e) => p.onDrag(Number(e.currentTarget.value))}
                />
                <button type="button" className="bl-pill bl-pill--sm" onClick={p.onPlay}>
                  {p.playing ? 'Restart' : 'Play again'}
                </button>
              </div>
            </>
          )}
        </div>
        <Swap className="bl-trio__caption" watch={caption}>
          {caption}
        </Swap>
      </div>

      <div className="bl-trio__side bl-trio__side--end">
        <h2 className="bl-trio__name">BiLSTM</h2>
        <p className="bl-trio__count bl-nums bl-bilstm-text" aria-hidden="true">
          {mode === 'order' && (
            <span className="bl-swap" key="order">
              Toxic score <span data-sc="right" /> out of 100
            </span>
          )}
          {someCovered && (
            <span className="bl-swap" key="n">
              <span data-n="right" /> of 7 words read differently
            </span>
          )}
          {plainCount && (
            <span className="bl-swap" key={`plain-${mode}`} data-said={mode === 'replay' ? 'right' : undefined}>
              {bilstmCount}
            </span>
          )}
        </p>
        <Swap className="bl-trio__say" watch={rightSay}>
          {rightSay}
        </Swap>
      </div>
    </section>
  );
}
