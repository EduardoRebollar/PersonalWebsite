// DTP3 coverage (% of one-year-olds given the third dose of the
// diphtheria/tetanus/pertussis vaccine), 1985–2024, for the eight countries in
// the senior comps' line chart. Generated from Our World in Data's
// share-of-children-vaccinated-by-vaccine.csv (WHO/UNICEF WUENIC, 2025
// release); values are copied as published, not rounded or smoothed.

export type CoverageSeries = {
  country: string;
  /** One value per year, FIRST_YEAR..LAST_YEAR. */
  values: readonly number[];
};

export const FIRST_YEAR = 1985;
export const LAST_YEAR = 2024;

export const dtp3Coverage: readonly CoverageSeries[] = [
  { country: "Afghanistan", values: [15, 11, 25, 35, 33, 25, 23, 21, 18, 12, 20, 31, 28, 27, 27, 24, 33, 36, 41, 50, 58, 58, 63, 64, 63, 66, 68, 67, 64, 62, 64, 66, 64, 68, 65, 61, 55, 58, 60, 59] },
  { country: "Central African Rep.", values: [20, 19, 22, 42, 64, 82, 64, 45, 47, 48, 53, 48, 43, 43, 33, 37, 40, 44, 47, 51, 54, 51, 48, 45, 42, 45, 47, 47, 23, 45, 43, 42, 42, 40, 38, 37, 35, 33, 40, 42] },
  { country: "Chad", values: [3, 10, 14, 14, 20, 20, 18, 10, 13, 18, 18, 20, 24, 37, 45, 38, 26, 25, 23, 22, 26, 41, 29, 19, 26, 40, 33, 40, 39, 36, 42, 41, 41, 47, 53, 55, 62, 66, 67, 68] },
  { country: "Côte d'Ivoire", values: [25, 30, 31, 31, 42, 54, 39, 49, 50, 50, 52, 55, 58, 58, 58, 65, 66, 65, 62, 68, 77, 77, 76, 74, 81, 78, 61, 82, 75, 73, 79, 87, 83, 83, 79, 72, 73, 73, 79, 77] },
  { country: "DR Congo", values: [37, 32, 38, 41, 38, 35, 16, 23, 29, 26, 23, 18, 18, 18, 25, 30, 30, 38, 42, 54, 61, 62, 65, 68, 71, 60, 70, 71, 71, 73, 70, 70, 71, 71, 73, 70, 65, 65, 60, 65] },
  { country: "Ethiopia", values: [6, 7, 16, 16, 26, 49, 21, 13, 28, 57, 57, 55, 55, 42, 28, 30, 32, 35, 37, 39, 43, 46, 50, 54, 58, 61, 65, 61, 59, 61, 62, 64, 65, 62, 61, 62, 63, 63, 70, 73] },
  { country: "Nigeria", values: [16, 22, 29, 36, 47, 56, 39, 43, 29, 44, 34, 26, 21, 21, 31, 29, 27, 25, 29, 33, 36, 40, 42, 53, 63, 56, 53, 36, 39, 43, 42, 53, 55, 61, 66, 62, 61, 59, 67, 67] },
  { country: "Somalia", values: [22, 17, 25, 26, 18, 19, 20, 21, 22, 23, 22, 21, 19, 33, 36, 33, 33, 40, 40, 30, 35, 26, 40, 31, 42, 45, 41, 42, 44, 46, 48, 49, 51, 53, 57, 55, 62, 71, 69, 70] },
];
