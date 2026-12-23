// Subject-specific palette for the InteractivityViz dashboard. Generic chart
// chrome (fontStack, nivoTheme, chartNeutrals) is imported from
// lib/nivo-theme, shared with any other Nivo chart on the site.

import { chartNeutrals, fontStack, nivoTheme } from "@/lib/nivo-theme";

export { fontStack, nivoTheme, chartNeutrals };

// The dataviz skill's reference categorical order, assigned to the countries
// alphabetically. Validated on the chart canvas (#F7F8FB): adjacent CVD ΔE ≥
// 11.8, normal-vision ΔE ≥ 20.5. Four slots sit below 3:1 contrast, so every
// line is also named in the key and the data has a table view. The
// alphabetical order happens to land the Q6 pair on the poster's colors
// (Central African Rep. orange, Ethiopia green). Colors are keyed by country,
// so filtering never repaints the remaining lines.
export const countryColors: Record<string, string> = {
  "Afghanistan":          "#257de0",
  "Central African Rep.": "#f47230",
  "Chad":                 "#00b894",
  "Côte d'Ivoire":        "#f2a600",
  "DR Congo":             "#ee7fac",
  "Ethiopia":             "#008a17",
  "Nigeria":              "#6a4ce2",
  "Somalia":              "#ec4647",
};

export const colorFor = (country: string): string =>
  countryColors[country] ?? chartNeutrals.subtext;
