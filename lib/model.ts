// The token radar's model, radar-3: one snapshot of the protocol universe in, one ranked board out.
//
// What radar-3 changes against radar-2, the previous version of this entry:
//
// 1. Every pre-token protocol the snapshot records is now valued and accounted for, not a capped
//    selection. radar-2 ranked 174 rows and left the rest of the pre-token universe invisible.
//    radar-3 values all of them (342 on this snapshot) in three classes: the house watchlist and
//    the early finds that pass the screens form the ranked launch board (194 rows); the records
//    the screens set aside (wrapped, staked or bridged products, versioned releases, exchange
//    house brands, sub-products of tokens that already trade) form a watch list the dashboard
//    shows in its own view, each with its value, the reason it is watched, and a plan for using
//    the product. A ranked board whose first rows were an exchange and two bridges would be
//    ranking venues, not launches; a radar that hid those records would be hiding its own field
//    of view. radar-3 does neither.
//
// 2. The value model keeps radar-2's calibration and states more of its evidence. The base multiple
//    is still the median market-cap/TVL ratio of the category's launched peers, computed from the
//    snapshot on every run and shrunk toward the global median by peer count. radar-3 adds the peer
//    ratios' interquartile range, so every row can show the value range its category's peers support
//    (their first to third quartile), and a confidence grade from the peer count and the record's
//    completeness. Neither enters the value arithmetic: the implied value stays one stated formula.
//
// 3. Farm plans run to seven steps and are class-aware. A launch candidate's plan is a farming
//    schedule (act, second footprint, points enrolment, trend-sized entry, hold cadence, exit rule,
//    claim and log). A watch row's plan is written as what it is: how to use the product as a tool
//    while the launch to farm, if any ever comes, belongs to its parent.
//
// The one formula, from the snapshot's own figures only:
//
//   multiple   = the category's calibrated mcap/TVL multiple (see above)
//   base       = tvl_usd x multiple
//   growth     = clamp(change_7d, -60, 120) per cent
//   growthMult = 1 + (growth / 100) x 0.5
//   maturity   = 0.6 + min(age_days, 1095) / 1095 x 0.4   (age_days unknown: 365)
//   implied    = max(1, round(base x growthMult x maturity))
//
// A protocol is called pre-token only in the snapshot's sense: its record carries no token. The
// record is not proof, and the dashboard says so on every view.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  /** A tokenized protocol counts as a calibration peer only at or above this TVL. */
  peer_min_tvl: number;
  /** Shrinkage: a category's own median is weighted by its peer count against this many global peers. */
  shrink_k: number;
  /** A calibrated multiple is never stated outside this band. */
  multiple_min: number;
  multiple_max: number;
  /** A peer's own ratio is read at most at this cap: past it, a token's cap is carried by things TVL cannot see. */
  ratio_cap: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  peer_min_tvl: 5_000_000,
  shrink_k: 6,
  multiple_min: 0.02,
  multiple_max: 2.5,
  ratio_cap: 2.0,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-3';

/** How many live-token protocols the Already trading view carries, by market cap. */
export const LIVE_ROWS = 32;

/** A board row's class: why the radar holds it where it does. */
export type RowClass = 'watchlist' | 'early' | 'watch';

/** One category's calibration: its launched peers, their median and spread, and the multiple they support. */
export interface CategoryStat {
  category: string;
  peers: number;
  median_ratio: number;
  q1_ratio: number;
  q3_ratio: number;
  multiple: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** How much evidence stands behind one row's multiple. */
export type Confidence = 'high' | 'medium' | 'low' | 'global';

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  class: RowClass;
  screen_reason: string | null;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    base_multiple: number;
    category: string | null;
    category_peers: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
    confidence: Confidence;
  };
  farm_steps: string[];
}

/** The dashboard's view of one row: the board row's figures plus its peer value range. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  range_low_usd: number;
  range_high_usd: number;
  base_multiple: number;
  category_peers: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  confidence: Confidence;
  class: RowClass;
  screen_reason: string | null;
  watchlist: boolean;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  ratio: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the watch list, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  global_multiple: number;
  categories: CategoryStat[];
  counts: {
    protocols: number;
    pre_token: number;
    board: number;
    watchlist: number;
    early: number;
    watch: number;
    live: number;
  };
  rows: RadarRow[];
  watched: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The median of a non-empty list. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A quartile of a non-empty list, by the nearest-rank method on the sorted values. */
function quartile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const at = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[at]!;
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/**
 * The calibration table: one entry per category that has launched peers, plus the global median.
 * Peers are protocols whose token trades (a market cap is recorded), at or above the peer TVL
 * floor, outside the CEX category, whose exchange-token ratios say nothing about a product launch.
 */
export function calibrate(snapshot: Snapshot, model: ModelConstants = MODEL): { globalMultiple: number; byCategory: Map<string, CategoryStat> } {
  const ratiosByCategory = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of snapshot.protocols) {
    if (p.mcap_usd === null || p.tvl_usd < model.peer_min_tvl || p.category === null || p.category === 'CEX') continue;
    const rawRatio = p.mcap_usd / p.tvl_usd;
    if (!Number.isFinite(rawRatio) || rawRatio <= 0) continue;
    const ratio = Math.min(rawRatio, model.ratio_cap);
    all.push(ratio);
    const list = ratiosByCategory.get(p.category) ?? [];
    list.push(ratio);
    ratiosByCategory.set(p.category, list);
  }
  const globalMedian = all.length > 0 ? median(all) : 0.2;
  const byCategory = new Map<string, CategoryStat>();
  for (const [category, ratios] of ratiosByCategory) {
    const med = median(ratios);
    const shrunk = (ratios.length * med + model.shrink_k * globalMedian) / (ratios.length + model.shrink_k);
    byCategory.set(category, {
      category,
      peers: ratios.length,
      median_ratio: round4(med),
      q1_ratio: round4(quartile(ratios, 0.25)),
      q3_ratio: round4(quartile(ratios, 0.75)),
      multiple: round4(Math.min(model.multiple_max, Math.max(model.multiple_min, shrunk))),
    });
  }
  return { globalMultiple: round4(globalMedian), byCategory };
}

/** The multiple one protocol is valued at: its category's calibrated multiple, or the global median. */
function multipleFor(p: SnapshotProtocol, cal: { globalMultiple: number; byCategory: Map<string, CategoryStat> }): { multiple: number; peers: number; stat: CategoryStat | null } {
  if (p.category !== null) {
    const stat = cal.byCategory.get(p.category);
    if (stat !== undefined) return { multiple: stat.multiple, peers: stat.peers, stat };
  }
  return { multiple: cal.globalMultiple, peers: 0, stat: null };
}

/** The confidence grade behind a multiple: peer count first, then the record's completeness. */
function confidenceFor(peers: number, p: SnapshotProtocol): Confidence {
  if (peers === 0) return 'global';
  if (peers >= 10 && p.change_7d !== null && p.listed_at !== null) return 'high';
  if (peers >= 4) return 'medium';
  return 'low';
}

/** The multipliers, the implied value and the peer range one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  cal: { globalMultiple: number; byCategory: Map<string, CategoryStat> },
): { implied: number; rangeLow: number; rangeHigh: number; multiple: number; peers: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null; confidence: Confidence } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const { multiple, peers, stat } = multipleFor(protocol, cal);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * multiple * growthMult * maturityMult));
  const at = (m: number): number => Math.max(1, Math.round(protocol.tvl_usd * m * growthMult * maturityMult));
  const rangeLow = stat !== null ? at(Math.min(stat.q1_ratio, multiple)) : implied;
  const rangeHigh = stat !== null ? at(Math.max(stat.q3_ratio, multiple)) : implied;
  return { implied, rangeLow, rangeHigh, multiple, peers, growthPct, growthMult, maturityMult, age, confidence: confidenceFor(peers, protocol) };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories the house rule keeps off a launch board: products of, or venues for, existing tokens. */
const HOUSE_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Exchange house brands the house rule names: a name opening with one is the exchange's own product. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** A name carrying a whole word that marks a wrapped or staked product of another asset. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/**
 * Ecosystem stems whose token already trades in the world the snapshot was taken from. A candidate
 * whose slug or name grows out of one of these stems is a sub-product of that live token (a lending
 * market of it, a vault of it, its stablecoin), however the snapshot's own record reads. The screen
 * sets the row's class only: it never removes a row and never enters the value arithmetic.
 */
const LIVE_ECOSYSTEM_STEMS = new Set([
  'aave', 'morpho', 'uniswap', 'pancakeswap', 'compound', 'sky', 'spark', 'kamino', 'jupiter',
  'meteora', 'pendle', 'lista', 'sanctum', 'ethena', 'maple', 'kava', 'manta', 'justlend',
  'curve', 'balancer', 'sushiswap', 'raydium', 'orca', 'drift', 'lido', 'frax', 'convex',
  'yearn', 'synthetix', 'gmx', 'hyperliquid', 'hydration', 'across', 'stargate', 'wormhole',
  'flying',
]);

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** The first segment of a slug, lower-cased: the ecosystem stem. */
function stemOf(p: SnapshotProtocol): string {
  return (p.slug.split('-')[0] ?? '').toLowerCase();
}

/** Why the screens set a pre-token record aside, or null when they do not. The first reason that applies. */
export function screenReason(p: SnapshotProtocol): string | null {
  if (p.category !== null && HOUSE_CATEGORIES.has(p.category)) {
    return `${p.category}: a product of, or a venue for, an asset whose token already trades, not a launch of its own`;
  }
  if (VERSIONED.test(p.name)) return 'its name ends in a version marker: a release of another protocol, not a launch of its own';
  if (WRAPPED_WORD.test(p.name)) return 'its name marks it as a wrapped or staked product of an asset that already trades';
  if (EXCHANGE_PREFIXES.some((x) => p.name.startsWith(x))) return 'its name opens with an exchange brand: the exchange\u2019s own product, not an independent launch';
  if (LIVE_ECOSYSTEM_STEMS.has(stemOf(p))) return 'its name grows out of an ecosystem whose token already trades: a sub-product of that live token';
  const firstWord = (p.name.split(' ')[0] ?? '').toLowerCase();
  if (LIVE_ECOSYSTEM_STEMS.has(firstWord)) return 'its name opens with an ecosystem whose token already trades: a sub-product of that live token';
  return null;
}

/** A pre-token record's class: the watchlist first, then the screens, then an early find. */
export function classOf(p: SnapshotProtocol, watchlist: Set<string>): { cls: RowClass; reason: string | null } {
  if (watchlist.has(p.slug)) return { cls: 'watchlist', reason: null };
  const reason = screenReason(p);
  if (reason !== null) return { cls: 'watch', reason };
  return { cls: 'early', reason: null };
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** Every pre-token protocol, valued by the one formula and classed, strongest first. */
function scoreAll(snapshot: Snapshot, model: ModelConstants): { p: SnapshotProtocol; cls: RowClass; reason: string | null; implied: number; rangeLow: number; rangeHigh: number; multiple: number; peers: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null; confidence: Confidence }[] {
  const cal = calibrate(snapshot, model);
  const watchlist = new Set(snapshot.watchlist);
  const scored = snapshot.protocols
    .filter(isPreToken)
    .map((p) => {
      const v = impliedValue(p, snapshot.as_of, model, cal);
      const { cls, reason } = classOf(p, watchlist);
      return { p, cls, reason, ...v };
    });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored;
}

/** One scored protocol as a board-shaped row of the given rank. */
function toBoardRow(s: ReturnType<typeof scoreAll>[number], rank: number): BoardRow {
  return {
    rank,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    class: s.cls,
    screen_reason: s.reason,
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      base_multiple: s.multiple,
      category: s.p.category,
      category_peers: s.peers,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      age_days: s.age,
      confidence: s.confidence,
    },
    farm_steps: farmSteps(s.p, s.age, s.cls).map(stepText),
  };
}

/**
 * The board: the launch candidates among the pre-token records — every watchlist protocol and
 * every early find — ranked by implied value. A ranked board whose first rows were an exchange
 * and two bridges would be ranking venues, not launches, so the watch class is not on it; it
 * stands in the dashboard's own list instead, valued by the same formula, reasons on its face.
 */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  return scoreAll(snapshot, model)
    .filter((s) => s.cls !== 'watch')
    .map((s, i) => toBoardRow(s, i + 1));
}

/** The watch list: the pre-token records the screens set aside, valued and ordered the same way. */
export function buildWatched(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  return scoreAll(snapshot, model)
    .filter((s) => s.cls === 'watch')
    .map((s, i) => toBoardRow(s, i + 1));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** What one transaction costs on a chain, in the plain terms a farmer budgets by. */
function gasNote(chain: string): string {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return 'gas on Ethereum mainnet runs $3-15 a transaction, so batch actions weekly';
  if (c === 'solana') return 'fees on Solana are a few cents a transaction';
  if (c === 'bitcoin') return 'Bitcoin fees run $1-5 a transaction and confirmations take about an hour';
  if (['arbitrum', 'base', 'optimism', 'zksync era', 'linea', 'scroll', 'mantle', 'blast', 'mode', 'taiko'].includes(c)) return `gas on ${chain} is under $0.50 a transaction`;
  return `gas on ${chain} is a small fraction of the position`;
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  if (p.tvl_usd >= 10_000_000) return 50;
  return 25;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's main action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} so the wallet appears as a lender in its markets`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged trade`;
  if (c.includes('dex') || c.includes('liquidity manager')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open`;
  if (c.includes('leveraged farm')) return `Open one $${capital} leveraged yield position on ${name} on ${chain} at its lowest leverage setting`;
  if (c.includes('bridge') || c.includes('chain')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in one app there`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token in the wallet`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares unmoved`;
  if (c.includes('basis') || c.includes('stable')) return `Mint or deposit $${capital} of the protocol's stable asset through ${name} on ${chain} and hold it`;
  if (c.includes('rwa')) return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it in the farming wallet`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy until it expires`;
  if (c.includes('payment') || c.includes('card')) return `Fund ${name} with $${capital} and make one real payment through it on ${chain}`;
  if (c.includes('prediction')) return `Fund $${capital} and place one position in a liquid market on ${name}`;
  if (c.includes('privacy')) return `Deposit $${capital} through ${name} on ${chain} and make one shielded transfer to a second wallet you own`;
  if (c.includes('yield')) return `Deposit $${capital} into ${name}'s main vault on ${chain} and keep the shares unmoved`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open`;
}

/** The category's second action: the one that separates a farmer from a one-off depositor. */
function secondActionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow about $${Math.round(capital / 3)} of USDC against the position on ${name}, then repay it a week later, so the wallet shows both sides of the market`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options')) return `Close the hedge after a week and open a second one, so the wallet builds a trading history on ${name} rather than a single visit`;
  if (c.includes('dex') || c.includes('liquidity manager')) return `Make two or three small swaps through ${name} on ${chain} in separate weeks, so the wallet reads as a regular trader, not a passer-by`;
  if (c.includes('governance') || c.includes('incentive')) return `Claim any incentive the protocol offers on ${chain} and vote or delegate once if ${name} runs governance`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield')) return `Split a second $${Math.round(capital / 2)} into a different ${name} vault or market on ${chain}, so the wallet is diversified inside the protocol`;
  return `Repeat the main action once more with about $${Math.round(capital / 2)} in a later week, so the wallet shows a pattern of use on ${name}, not a single visit`;
}

/** What the protocol's own seven-day TVL move tells the farmer to do differently. */
function trendNote(p: SnapshotProtocol): string {
  if (p.change_7d === null) return `The snapshot records no seven-day TVL move for ${p.name}, so keep the position at its planned size and judge it at the monthly review`;
  if (p.change_7d >= 10) return `${p.name}'s TVL rose ${p.change_7d.toFixed(1)}% in the snapshot's seven days: momentum is strong, so enter at the planned size without chasing it larger`;
  if (p.change_7d >= 0) return `${p.name}'s TVL rose ${p.change_7d.toFixed(1)}% in the snapshot's seven days: steady growth, so build the position in two equal parts a week apart`;
  if (p.change_7d >= -15) return `${p.name}'s TVL fell ${Math.abs(p.change_7d).toFixed(1)}% in the snapshot's seven days: start at half size and add the rest only if TVL stabilises`;
  return `${p.name}'s TVL fell ${Math.abs(p.change_7d).toFixed(1)}% in the snapshot's seven days: outflow is heavy, so farm with the minimum size and review the position every week`;
}

/**
 * A protocol's farm plan: seven steps, each an action with a cost and a time. A launch candidate
 * (watchlist or early) gets a farming schedule. A watch row gets the honest version: the product
 * is a tool or a sub-product, so the plan uses it as one and watches its parent for the launch.
 * Every step is derived from the protocol's own record, never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null, cls: RowClass): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const secondChain = p.chains.length > 1 ? p.chains[1]! : null;
  if (cls === 'watch') {
    return [
      {
        text: `Treat ${p.name} as a tool, not a launch: the radar watches it because any token here belongs to its parent asset or ecosystem, so farm the parent, not this record`,
        cost: 'no capital committed to this record itself',
        time: '2 minutes to note it in the farm log',
      },
      {
        text: actionFor(p, capital, chain),
        cost: `$${capital} of working capital; ${gasNote(chain)}`,
        time: '15 minutes to set up',
      },
      {
        text: `Keep the receipt or position from that action in the farming wallet: if the parent ever rewards product users, a held position is the footprint that counts`,
        cost: 'the capital stays in the position; about $2 of gas a week to maintain',
        time: `${hold} days, 10 minutes a week`,
      },
      {
        text: trendNote(p),
        cost: 'no cost to read the trend before sizing in',
        time: '5 minutes at the weekly check',
      },
      {
        text: `Once a month, check the parent ecosystem's own announcements page for a points program or a launch post that names this product's users`,
        cost: 'nothing to check, and never pay for launch news',
        time: '10 minutes a month',
      },
      {
        text: `If TVL here falls 30% from your entry week, withdraw to the parent asset: a shrinking sub-product is the first thing an ecosystem abandons`,
        cost: gasNote(chain),
        time: '15 minutes when the rule triggers',
      },
      {
        text: `Write the wallet, the dates and every transaction in a farm log, so any future claim can be matched to real use`,
        cost: 'no fee to keep the log',
        time: '15 minutes at the end',
      },
    ];
  }
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm ${p.name} with, and keep its seed phrase offline`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital; ${gasNote(chain)}`,
      time: '15 minutes to set up',
    },
    {
      text: secondChain !== null
        ? `${p.name} also runs on ${secondChain}: repeat the main action there with about $${Math.round(capital / 2)}, so the wallet holds a footprint on two of its chains`
        : secondActionFor(p, capital, chain),
      cost: `about $${Math.round(capital / 2)} of extra capital at most; ${gasNote(secondChain ?? chain)}`,
      time: '10 minutes, one week after the first action',
    },
    {
      text: `Open ${p.name}'s own points or rewards page and enrol the wallet if a program is running; never buy points or pay a third party to farm them`,
      cost: 'no fee to enrol from the official page',
      time: '10 minutes in the first week',
    },
    {
      text: trendNote(p),
      cost: 'no cost to read the trend before sizing in',
      time: '5 minutes at the weekly check',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity counts in more than one snapshot, make one small qualifying action each week, and exit if TVL falls 30% from your entry week`,
      cost: `the $${capital} stays in the position; about $2 of gas a week`,
      time: `${hold} days, 10 minutes a week`,
    },
    {
      text: `Before you withdraw, claim any reward only from the link ${p.name} itself publishes, then write the wallet, the dates and every transaction in a farm log`,
      cost: 'no fee to check, and never pay to claim',
      time: '15 minutes at the end',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Already trading view: the calibration evidence itself. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      ratio: p.mcap_usd !== null && p.tvl_usd > 0 ? round4(Math.min(p.mcap_usd / p.tvl_usd, MODEL.ratio_cap)) : null,
      change_7d: p.change_7d,
    }));
}

/** A board row's form for data.js: every figure the page shows, the peer range and farm plan included. */
export function radarRow(row: BoardRow, v: { rangeLow: number; rangeHigh: number }, watchlist: Set<string>): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    range_low_usd: v.rangeLow,
    range_high_usd: v.rangeHigh,
    base_multiple: row.model.base_multiple,
    category_peers: row.model.category_peers,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    confidence: row.model.confidence,
    class: row.class,
    screen_reason: row.screen_reason,
    watchlist: watchlist.has(row.slug),
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const watchedBoard = buildWatched(snapshot, model);
  const live = liveRows(snapshot);
  const cal = calibrate(snapshot, model);
  const watchlist = new Set(snapshot.watchlist);
  const index = bySlug(snapshot.protocols);
  const toRadar = (r: BoardRow): RadarRow => {
    const p = index.get(r.slug)!;
    const v = impliedValue(p, snapshot.as_of, model, cal);
    return radarRow(r, { rangeLow: v.rangeLow, rangeHigh: v.rangeHigh }, watchlist);
  };
  const preToken = snapshot.protocols.filter(isPreToken).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    global_multiple: cal.globalMultiple,
    categories: [...cal.byCategory.values()].sort((a, b) => b.peers - a.peers),
    counts: {
      protocols: snapshot.protocols.length,
      pre_token: preToken,
      board: board.length,
      watchlist: board.filter((r) => r.class === 'watchlist').length,
      early: board.filter((r) => r.class === 'early').length,
      watch: watchedBoard.length,
      live: live.length,
    },
    rows: board.map(toRadar),
    watched: watchedBoard.map(toRadar),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, classes, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const watchlist = new Set(snapshot.watchlist);
  const candidates = snapshot.protocols.filter((p) => isPreToken(p) && (watchlist.has(p.slug) || screenReason(p) === null)).length;
  if (board.length !== candidates) return `the board holds ${board.length} rows but the snapshot records ${candidates} launch candidates`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.class === 'watch') return `${r.slug} is a watch row on the launch board`;
    if (r.screen_reason !== null) return `${r.slug} is a ${r.class} row carrying a screen reason`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
