/* =============================================================================
   BiLSTM vs FFNN: numbers behind the seven-word demo ("the stage").

   Measured from the two trained models in the project repo, not drawn by hand.
   "Change" is how far a word's own reading moved, as a share of its size
   (length of the difference / length of the original). It sets thread thickness.
   The sentence is made up. The threads are real.
   ========================================================================== */

/** Word index in the original sentence, 0 to 6. */
export type WordId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WORDS = ['the', 'article', 'is', 'right', 'you', 'are', 'garbage'] as const;
export const HOME: readonly WordId[] = [0, 1, 2, 3, 4, 5, 6];
/** "you are right the article is garbage": the "Swap the meaning" button. */
export const TWIN: readonly WordId[] = [4, 5, 3, 0, 1, 2, 6];

/** Each patch lands at its own small angle. */
export const PATCH_TILT_DEG = [-2.2, 1.6, -1.4, 2.1, -2.4, 1.8, -1.2] as const;

/** FFNN: change in a word's reading when that word itself is covered. All others stay at 0. */
export const FFNN_OWN_CHANGE = [1.0, 0.99, 0.46, 0.96, 0.89, 0.93, 1.01] as const;

/** FFNN toxic score. The same in all 5,040 orders of these seven words. */
export const FFNN_SCORE = 0.452;

/** A comment is flagged at this score or above. */
export const FLAG_AT = 0.3;

/**
 * BiLSTM: change in every word for every set of covered words.
 * 128 rows (bit i set = word i covered) x 7 words, 2 characters each,
 * change x 100 in base 36. Read it with `coverChange`, never by hand.
 */
const COVER_TABLE =
  '00000000000000190s0l0i0h0g0e2r1v1h1b1818163l2d1v1o1m1m1m110o0j0g0e0d0c271e130y0v0u0s' +
  '3h2d1v1o1l1l1l482t28201y1z20180u0p0n0l0k0j291i181411100y3g2d1x1s1p1q1q452t2922212324' +
  '221f16110y0x0v31201n1h1e1d1c422s29222022234o352k2b292d2g2r1x1m1g1b1610170y0v0u0t0q0n' +
  '1g0v0i0b0605042o1n140v0q0o0m1f130z0x0w0t0q0s0f0c0b0c0b0b2j1m140u0o0m0k3m2a1o1d171614' +
  '110r0p0o0n0m0j0s0e08050404042l1o18100v0t0r3k2b1q1h1c1b1a0j0c09070708071v130s0k0e0c0a' +
  '3g2a1q1h1b1a184a2t261w1r1r1r0c0806050404021k0z0r0n0l0k0i30211m1g1d1c1b3t2j201t1r1r1q' +
  '1d0w0p0l0i0h0e2h1l1913100y0v3p2i201s1q1q1p4e2y2c232223241j120v0s0q0o0m2j1o1d19161512' +
  '3o2j221w1u1v1v4c2x2d262427292c1l1c1613110z39261s1m1i1i1g482w2d262426274u392n2e2d2h2k' +
  '2g1r1h1c1915100z0s0q0q0q0o0m1r130o0g0b09072y1t19100u0s0q150x0u0u0t0r0p110j0c08090909' +
  '2t1s1a0z0t0r0o3u2g1t1i1c1a180q0l0k0k0k0j0i130k0c080302022u1v1d15100y0v3s2h1v1m1h1g1e' +
  '0t0h0c07050505261a0x0p0i0g0d3o2g1v1l1g1e1c4h2y2b201v1w1v1j15100y0x0w0t0n0e0d0e0f0g0f' +
  '281e0y0p0k0g0d3a221h17120y0v0k0h0h0h0i0j0i1i0t0j0a06030335211i16110x0t422m1z1n1i1f1c' +
  '0d09090a0a0b0b1l0x0n0h0b070535231l1c161310402m201r1m1k1i1c0t0l0e0805022k1l160x0r0n0j' +
  '3w2l211q1l1j1g4m322e231z1z1y4m372o2d261x1o2z281y1t1p1k1d110s0o0p0q0q0p22150l0b070708' +
  '382c211w1s1m1g1n1c19191816121w140n0c08090a361w180s0j0e0b2s201r1n1k1g1a1a110z10100z0w' +
  '1x150o0f060403361x1b0y0p0l0h1g16141414120z180p0j0h0i0j0j301w1b0x0n0j0f422l1v1h191511' +
  '150w0t0t0t0s0r0u0f0b0a0b0c0c2j1m150w0q0m0i3j291o1d1814110m0f0e0d0e0f0f1u110p0g0a0603' +
  '3f281o1d17130z4a2s241s1n1l1i0o0e0a090707081x150u0n0h0d093f2a1r1i1c1916482s261w1s1q1o' +
  '1p120s0k0e0a062v1t1d140x0t0o432r261w1q1p1m4s372j282424244a302j2a231w1o2m201s1p1m1h1c' +
  '160s0k0k0m0n0m2d1c0r0f0705052v251w1s1p1k1f1f151414151310271b0s0f0706063g231e0y0p0k0f' +
  '2e1s1l1i1g1d19130u0u0v0w0w0u291d0v0k0b06023g251h150v0r0m160z0y0z100z0x1i0t0k0f0e0g0g' +
  '3b231h130u0p0k4a2r211n1f1b17';

/** One measured order. `change` packs 7 words the same way as COVER_TABLE. */
type Order = { order: string; score: number; change: string };

/** [0] is the original order, [1] is TWIN, the rest feed "Shuffle". */
const ORDERS: readonly Order[] = [
  { order: '0123456', score: 0.328, change: '00000000000000' },
  { order: '4530126', score: 0.262, change: '4z2z2f0j1v1f0n' },
  { order: '4150623', score: 0.274, change: '4z0v2g2c1w0y0f' },
  { order: '3650421', score: 0.313, change: '564q2k1s0p0z1s' },
  { order: '2130564', score: 0.317, change: '4e061m0l100h0i' },
  { order: '2540361', score: 0.318, change: '544n1m150p1j09' },
  { order: '6301542', score: 0.277, change: '3n222z0z100a28' },
  { order: '1360245', score: 0.321, change: '4m151c120o0p1h' },
  { order: '1032645', score: 0.34, change: '1u160n0k0h0i0w' },
  { order: '5106234', score: 0.293, change: '3f0c1f1b1b2411' },
  { order: '3054216', score: 0.289, change: '293j1m1r0a110h' },
  { order: '2160543', score: 0.31, change: '4q0h1j200t081f' },
  { order: '2405613', score: 0.308, change: '403w1n2f180h0d' },
  { order: '6051423', score: 0.285, change: '2m292h2d0o0y29' },
  { order: '5206413', score: 0.309, change: '3w3t0t2c0m250v' },
  { order: '6210345', score: 0.267, change: '4r190p0y0z1028' },
  { order: '4032516', score: 0.265, change: '2i3q160i1v0e0n' },
  { order: '2630514', score: 0.286, change: '4v3l1k0g1k0a1q' },
  { order: '4301562', score: 0.267, change: '3p24310z1v0c09' },
  { order: '2306154', score: 0.292, change: '3g2m1j111b0b11' },
  { order: '4012365', score: 0.27, change: '2a19100y1w1008' },
  { order: '4205316', score: 0.266, change: '3u3s0t171w0i0p' },
  { order: '6054231', score: 0.309, change: '334x221z0g0x2c' },
  { order: '6340215', score: 0.293, change: '593z1z110n1d2a' },
  { order: '4502613', score: 0.29, change: '42411c2j1x1g0c' },
  { order: '5301624', score: 0.291, change: '3e1u20111a240p' },
];

const unpack = (table: string, index: number): number =>
  parseInt(table.slice(index * 2, index * 2 + 2), 36) / 100;

/** BiLSTM change for `word` when `covered` words are patched. */
export function coverChange(covered: readonly WordId[], word: WordId): number {
  const mask = covered.reduce<number>((sum, w) => sum + (1 << w), 0);
  return unpack(COVER_TABLE, mask * 7 + word);
}

export type OrderResult = { order: WordId[]; score: number; change: number[] };

const readOrder = (o: Order): OrderResult => ({
  order: o.order.split('').map((c) => Number(c) as WordId),
  score: o.score,
  change: HOME.map((w) => unpack(o.change, w)),
});

export const ORDER_RESULTS: readonly OrderResult[] = ORDERS.map(readOrder);

/** The measured result for an order on this page. */
export function findOrder(order: readonly WordId[]): OrderResult {
  const key = order.join('');
  const hit = ORDER_RESULTS.find((o) => o.order.join('') === key);
  if (!hit) throw new Error(`No measured result for order ${key}`);
  return hit;
}
