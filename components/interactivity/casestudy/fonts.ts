// Fonts for the Interactivity "blueprint" case study, loaded only on its route.
// Same approach as components/redditSentiment/casestudy/fonts.ts: page-specific
// CSS variable names, so nothing collides with the site's global fonts.
//
// Red Hat Display: headings and big numbers.
// Red Hat Text: everything else.

import { Red_Hat_Display, Red_Hat_Text } from 'next/font/google';

export const fontDisplay = Red_Hat_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--bp-font-display',
});

export const fontText = Red_Hat_Text({
  subsets: ['latin'],
  display: 'swap',
  variable: '--bp-font-text',
  // All case studies share one route, so a preloaded font downloads on every one of them.
  preload: false,
});

/** Spread onto the `.bp-cs` root in CaseStudyShell. */
export const bpFontVariables = `${fontDisplay.variable} ${fontText.variable}`;
