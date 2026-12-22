import type { ReactNode } from 'react';

/** The small needle that rides down each edge thread (sticky). */
export function EdgeNeedle() {
  return (
    <svg viewBox="0 0 14 74" aria-hidden="true" focusable="false">
      <path
        d="M7 74L3.4 16C2.6 5 4 0 7 0S11.4 5 10.6 16Z"
        fill="#f4f5fa"
        stroke="#000"
        strokeWidth="2"
      />
      <path d="M7 6V15" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * A stretch of page with the two edge threads running down beside it, each
 * carrying its sticky needle: the threads after they split again under the
 * care label. (The first stretch, under the stage, lives in Stage because the
 * opening draws those threads.)
 */
export function EdgeRun({ children }: { children: ReactNode }) {
  return (
    <div className="bl-run">
      <div className="bl-edge bl-edge--l" aria-hidden="true">
        <EdgeNeedle />
      </div>
      <div className="bl-edge bl-edge--r" aria-hidden="true">
        <EdgeNeedle />
      </div>
      {children}
    </div>
  );
}
