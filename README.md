# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/narida11/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/narida11/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

**Token Radar (model radar-2).** A Node program that reads the sealed DefiLlama snapshot of 14 November 2026 (758 protocols), finds the ones whose record shows no token, ranks them by what their token would be worth if it launched on those figures, and renders a static dashboard: the ranked board, a detail view for every protocol with the model's own arithmetic, and a six-step farm plan per protocol.

How radar-2 differs from the kit's house model:

- **The base multiple is calibrated per category from the snapshot itself.** The program reads every protocol whose token already trades, takes its market-cap/TVL ratio (read at most at 2x), and summarises each category by its peers' median, shrunk toward the global median (0.246) by peer count. A pre-token lending protocol is valued at the multiple launched lending protocols actually trade at — no multiple is hand-set, and no protocol name is special-cased in the value arithmetic.
- **Two screens run before ranking.** The house screen (wrapped/staked/bridged products, versioned releases, exchange house brands) plus an ecosystem screen that sets aside sub-products of tokens that already trade — a lending market, vault or stablecoin of a live token — however the snapshot record reads.
- **Early finds are picked by implied value, not raw TVL**, so a smaller protocol with momentum and a strong category multiple can outrank a larger stagnant one.

The board ranks 174 protocols: all 40 watchlist protocols plus 134 early finds below the $50M floor. The 24 largest live-token protocols are shown separately at the market's own values. Implied value = TVL x category multiple x growth factor (7-day TVL change, clamped) x maturity factor (time running untokenised). Pre-token means the snapshot records no token; the record is not proof, and every row is a claim to investigate, not a promise of an airdrop.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot.json>
```

Node 22 or later, standard library only. The program writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory (`/output` by default, as the grader mounts it). Open `dashboard/index.html` from the output directory to read the board; the page runs with no network.

## Screenshots

- `screenshots/1-board.png` — the ranked board
- `screenshots/2-detail.png` — one protocol's detail view, with its farm plan
- `screenshots/3-filtered.png` — the board filtered to early Lending finds

---

<sub>Entered on [make.fun](https://make.fun/?ref=dcw7e6fc&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
