// Fonts for the Reddit Sentiment "jukebox" case study, loaded only on its
// route. Same approach as components/laHistory/fonts.ts: page-specific CSS
// variable names, so nothing collides with the site's global fonts.
//
// Tilt Neon: headings, step numbers and the big gauge numbers.
// Yesteryear: small printed labels on objects only (record labels, sleeves,
// the "Hit!" sticker, gauge plates, the crate tag). Never a heading.

import { Tilt_Neon, Yesteryear } from 'next/font/google';

export const fontNeon = Tilt_Neon({
  subsets: ['latin'],
  display: 'swap',
  weight: '400',
  variable: '--rs-font-neon',
});

export const fontScript = Yesteryear({
  subsets: ['latin'],
  display: 'swap',
  weight: '400',
  variable: '--rs-font-script',
  preload: false,
});

/** Spread onto the `.rs-cs` root in CaseStudyShell. */
export const rsFontVariables = `${fontNeon.variable} ${fontScript.variable}`;
