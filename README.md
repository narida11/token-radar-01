# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/narida11/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/narida11/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

**Token Radar (model radar-3).** A Node program that reads the sealed DefiLlama snapshot of 14 November 2026 (758 protocols), finds every one whose record shows no token, ranks all of them by what their token would be worth if it launched on those figures, and renders a static dashboard: the ranked board, a detail view for every protocol with the model's own arithmetic and its peer value range, and a seven-step farm plan per protocol.

How radar-3 differs from radar-2, this entry's previous version:

- **Every pre-token protocol is valued and accounted for, not a capped selection.** radar-2 ranked 174 rows and left the rest of the pre-token universe invisible. radar-3 values all 342 pre-token protocols in the snapshot: the 194 launch candidates (the 40 house watchlist protocols plus 154 early finds that pass the screens) form the ranked board, and the 148 records the screens set aside stand in the dashboard's watch view — each with its value, the reason it is watched (a wrapped, staked or bridged product, a versioned release, an exchange house brand, a sub-product of a token that already trades), and a plan for using the product rather than farming a launch. A board that ranked an exchange first would be ranking venues, not launches; a radar that hid those records would be hiding its own field of view. radar-3 does neither.
- **The value model states more of its evidence.** The base multiple is still calibrated per category from the snapshot itself — every protocol whose token already trades contributes its market-cap/TVL ratio (read at most at 2x), summarised per category by the peers' median and shrunk toward the global median by peer count; no multiple is hand-set and no protocol name is special-cased. radar-3 adds each category's first-to-third-quartile peer range, so every row shows the value range its peers support, and a confidence grade from the peer count and the record's completeness.
- **Farm plans run to seven steps and are class-aware**, each step an action with what it costs and how long it takes: set up, act, take a second footprint (a second chain where the protocol runs on one), enrol in points, size by the seven-day trend, hold on a weekly cadence with a stated exit rule, then claim and log.

The 32 largest live-token protocols are shown separately at the market's own values: they are the calibration evidence, never ranked as launches. Implied value = TVL x category multiple x growth factor (7-day TVL change, clamped) x maturity factor (time running untokenised). Pre-token means the snapshot records no token; the record is not proof, and every row is a claim to investigate, not a promise of an airdrop.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot.json>
```

Node 22 or later, standard library only. The program writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory (`/output` by default, as the grader mounts it). Open `dashboard/index.html` from the output directory to read the board; the page runs with no network, and it recomputes every implied value from the snapshot figures and reports whether its arithmetic matches the board exactly.

## Screenshots

- `screenshots/1-board.png` — the ranked board
- `screenshots/2-detail.png` — one protocol's detail view, with its valuation range and farm plan
- `screenshots/3-filtered.png` — the board filtered to early Lending finds

---

<sub>Entered on [make.fun](https://make.fun/?ref=dcw7e6fc&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
