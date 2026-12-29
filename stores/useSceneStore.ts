import { create } from 'zustand';

/**
 * Shared motion + intro state. DOM components subscribe to this to gate
 * motion-heavy surfaces (animated backgrounds, the skill orbit) on
 * reduced-motion, and to defer the Hero reveal until the SpiralSplash intro is
 * dismissed.
 */

export type SceneState = {
  /** True once DeviceDetector has read the motion preference on mount. */
  initialized: boolean;
  reducedMotion: boolean;
  /** Flipped true once the SpiralSplash "Enter" is dismissed. Lets the Hero
   *  defer its name reveal until the intro overlay clears. */
  splashDismissed: boolean;

  initialize: (params: { reducedMotion: boolean }) => void;
  setReducedMotion: (value: boolean) => void;
  dismissSplash: () => void;
};

export const useSceneStore = create<SceneState>((set) => ({
  initialized: false,
  reducedMotion: false,
  splashDismissed: false,

  initialize: (params) => set({ ...params, initialized: true }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  dismissSplash: () => set({ splashDismissed: true }),
}));
