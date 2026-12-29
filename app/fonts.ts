import { Geist, Instrument_Serif, JetBrains_Mono } from 'next/font/google';

export const fontSans = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist',
  preload: true,
});

export const fontDisplay = Instrument_Serif({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-instrument-serif',
  weight: '400',
  style: ['normal', 'italic'],
  preload: true,
});

export const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
  preload: false,
  // Until it arrives, use the device's own code font: its letters are as wide, so lines
  // break in the same places. Next's default stand-in is a stretched Arial, whose
  // capitals are wider, and labels and buttons jumped when the real font replaced it.
  // That stretched Arial still draws arrows and ticks, which JetBrains Mono doesn't have
  // (the 'JetBrains Mono Symbols' face in globals.css).
  adjustFontFallback: false,
  fallback: [
    'JetBrains Mono Symbols',
    'ui-monospace',
    'SFMono-Regular',
    'Menlo',
    'Consolas',
    'monospace',
  ],
});

export const fontClassNames = `${fontSans.variable} ${fontDisplay.variable} ${fontMono.variable}`;
