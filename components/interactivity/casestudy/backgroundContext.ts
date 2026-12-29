'use client';

import { createContext, use } from 'react';

/** The loops behind the page, title sketches and strollers, as CaseStudyShell sees them. */
export type BackgroundState = {
  /** Motion is allowed. False on the server, so nothing that depends on it is in the HTML. */
  isAllowed: boolean;
  isPaused: boolean;
  toggle: () => void;
};

export const BackgroundContext = createContext<BackgroundState>({ isAllowed: false, isPaused: false, toggle: () => {} });

export const useBackground = (): BackgroundState => use(BackgroundContext);
