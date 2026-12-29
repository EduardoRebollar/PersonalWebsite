/* =============================================================================
   The study's charts as participants saw them in question form A: the bar chart
   (question 2), the scatter plot (question 3) and the heatmap (question 4), plus
   the answer choices for question 6 and the color bands that the scatter plot,
   the heatmap and the map share. The line chart (question 6) is in
   dtp3Coverage.ts and the map (question 5) in africaMap.ts.

   Values are WHO/UNICEF coverage estimates (WUENIC, 2025 release), in percent.
   ========================================================================== */

/* ---- Question 2: bar chart -------------------------------------------------- */

/** Measles vaccine (MCV1) coverage in 2017, A to Z. */
export const barChart: readonly { country: string; coverage: number }[] = [
  { country: 'Afghanistan', coverage: 64 },
  { country: 'China', coverage: 99 },
  { country: 'Ethiopia', coverage: 59 },
  { country: 'Guinea', coverage: 48 },
  { country: 'India', coverage: 90 },
  { country: 'Kenya', coverage: 84 },
  { country: 'Mali', coverage: 70 },
  { country: 'Nigeria', coverage: 54 },
  { country: 'Pakistan', coverage: 76 },
  { country: 'Vietnam', coverage: 97 },
];

/* ---- Question 3: scatter plot ------------------------------------------------ */

/** DTP3 coverage in 21 African countries, in 2000 and in 2024. */
export const scatterPlot: readonly { country: string; in2000: number; in2024: number }[] = [
  { country: 'Algeria', in2000: 86, in2024: 92 },
  { country: 'Benin', in2000: 78, in2024: 63 },
  { country: 'Burkina Faso', in2000: 45, in2024: 91 },
  { country: 'Cameroon', in2000: 62, in2024: 77 },
  { country: 'Central African Rep.', in2000: 37, in2024: 42 },
  { country: 'Chad', in2000: 38, in2024: 68 },
  { country: 'Egypt', in2000: 98, in2024: 97 },
  { country: 'Eritrea', in2000: 81, in2024: 95 },
  { country: 'Ethiopia', in2000: 30, in2024: 73 },
  { country: 'Guinea', in2000: 46, in2024: 63 },
  { country: 'Kenya', in2000: 82, in2024: 91 },
  { country: 'Libya', in2000: 94, in2024: 86 },
  { country: 'Madagascar', in2000: 57, in2024: 60 },
  { country: 'Mali', in2000: 43, in2024: 82 },
  { country: 'Mozambique', in2000: 70, in2024: 70 },
  { country: 'Namibia', in2000: 79, in2024: 74 },
  { country: 'Niger', in2000: 34, in2024: 86 },
  { country: 'Nigeria', in2000: 29, in2024: 67 },
  { country: 'South Africa', in2000: 73, in2024: 74 },
  { country: 'Sudan', in2000: 62, in2024: 39 },
  { country: 'Tanzania', in2000: 79, in2024: 83 },
];

/* ---- Question 4: heatmap ------------------------------------------------------ */

export const heatmapYears = [2000, 2005, 2010, 2015, 2020, 2024] as const;

/** MCV1 coverage in twelve countries, one value per year in `heatmapYears`. */
export const heatmap: readonly { country: string; values: readonly number[] }[] = [
  { country: 'Benin', values: [70, 61, 68, 67, 54, 44] },
  { country: 'Burkina Faso', values: [48, 84, 92, 88, 88, 88] },
  { country: 'Cambodia', values: [65, 79, 90, 85, 83, 83] },
  { country: 'Chad', values: [28, 27, 46, 46, 45, 66] },
  { country: "Côte d'Ivoire", values: [68, 84, 64, 67, 63, 75] },
  { country: 'India', values: [56, 68, 82, 87, 89, 97] },
  { country: 'Indonesia', values: [76, 77, 78, 87, 76, 85] },
  { country: 'Iraq', values: [86, 69, 75, 71, 93, 91] },
  { country: 'Mali', values: [49, 73, 78, 67, 62, 72] },
  { country: 'Pakistan', values: [57, 61, 57, 75, 83, 86] },
  { country: 'South Africa', values: [72, 64, 72, 86, 84, 76] },
  { country: 'Syria', values: [84, 81, 82, 64, 70, 81] },
];

/* ---- Question 6: answer choices ------------------------------------------------ */

export const answerChoices = [
  '2000–2003',
  '2004–2008',
  '2009–2012',
  '2013–2016',
  '2017–2020',
  '2021–2024',
] as const;
export type AnswerChoice = (typeof answerChoices)[number];

/* ---- Color bands ---------------------------------------------------------------- */

/**
 * The seven steps of the color key, from the lowest coverage to the highest.
 * `from` is where a band starts; it ends where the next one begins.
 */
export const colorBands: readonly { from: number; color: string }[] = [
  { from: 0, color: '#0A3569' },
  { from: 40, color: '#08498A' },
  { from: 50, color: '#095EA9' },
  { from: 60, color: '#1A75C3' },
  { from: 70, color: '#54A5E8' },
  { from: 80, color: '#9ED4FD' },
  { from: 90, color: '#CCE9FF' },
];

/** The band a coverage value falls in, by index. */
export const bandOf = (coverage: number): number => colorBands.findLastIndex(({ from }) => coverage >= from);
