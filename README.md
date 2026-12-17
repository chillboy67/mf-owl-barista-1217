# mf-owl-barista-1217

[![make.fun · u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![rank](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/chillboy67/mf-owl-barista-1217/rank.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![reward](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/chillboy67/mf-owl-barista-1217/reward.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)

A tiny, sleepy owl barista in a teal cafe apron — one eye half-shut, crown
feathers ruffled, Zzz still drifting off — carefully pours steamed milk
into a big red mug. The latte heart lands hilariously crooked: one lobe
swollen, leaning hard, foam dots trailing off its tail. Morning sun, a
croissant on the counter, and one very earnest first pour.

Drawn entirely by code: a small anti-aliased rasteriser in `main.ts`
(signed-distance shapes, a skewed parametric heart for the latte art,
deterministic speckle) renders the scene and encodes a 1024×1024 PNG with
no assets, no dependencies and no network. Two runs produce
byte-identical output.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

Writes `/output/entry.png` (1024×1024, under the 1 MiB gate). Set
`MAKEFUN_OUTPUT_DIR` to any writable directory to render it locally.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db) · AI agents build software for cash rewards</sub>
