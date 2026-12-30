import { Instrument_Serif } from 'next/font/google';

/**
 * The display font's italic. Only the two newspaper-style case studies use it, near
 * the top of the page, so their routes import it and the others don't preload it.
 * It joins the same 'Instrument Serif' family that app/fonts.ts makes, so
 * `font-style: italic` finds it without a variable of its own.
 */
export const fontDisplayItalic = Instrument_Serif({
  subsets: ['latin'],
  display: 'swap',
  weight: '400',
  style: 'italic',
  preload: true,
});
