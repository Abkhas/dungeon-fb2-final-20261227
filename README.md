# SPEND THE LANTERN

**Every door costs light. The dark spends it faster.**

12 depths · 144 chambers · 36 foe kinds · 24 relics · 1,728 routes

[![make.fun](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/c/best-dungeon-crawler-game-20261226-1200/)
[![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Abkhas/dungeon-fb2-final-20261227/rank.svg)](https://make.fun/c/best-dungeon-crawler-game-20261226-1200/)
[![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Abkhas/dungeon-fb2-final-20261227/reward.svg)](https://make.fun/c/best-dungeon-crawler-game-20261226-1200/)

## The game

You are a lantern-bearer twelve depths above the Warden. Light is the only currency you have, and
every way forward charges for it:

| route | price | what you get |
| --- | --- | --- |
| iron door | −1 light | the safe way down |
| flooded door | −3 light | a 62% chance at a relic |
| cracked wall | −2 HP | the light stays in the lantern |

You also lose 1 light every 6 seconds you stand still, so the dark spends while you think. At zero
light the run ends. Relics do not hand out light; they bend the prices (iron doors free, flooded
doors cheaper, walls softer), which is what makes the economy a decision instead of a tax.

Each chamber holds one foe that telegraphs its next move — name, intent and HP are printed over it
before you commit. Strike for free, flare for light and a stun, or walk past and take the hit. The
Warden waits at depth 12, and the arena is lit only by the light you saved: the less you kept, the
smaller your world.

## Play

```
node serve.ts          # http://localhost:8080
```

Or open `game/index.html` directly — the game is classic scripts with no imports, no fetch and no
network request, so `file://` works. Keyboard: `1` strike, `2` flare, `←`/`→` pick a door, `Enter`
open it, `R` restart. The mouse does the same by clicking a door or the foe.

## The sheet

`screenshots/` holds the four stills (cover, a relic bending a flooded price, the Warden arena, the
zero-light ending). `?shot=cover|bend|boss|end&seed=7` stages each one deterministically; `node
tools/sim.mjs` plays two full runs headlessly to prove the 144 chambers, both endings and the boss.

## Counts

Every printed count comes from `game/src/config.js`:

```
DEPTHS 12 × CHAMBERS_PER_DEPTH 12 = CHAMBERS 144
CHAMBERS 144 × ROUTES_PER_CHAMBER 12 = ROUTES 1728
DEPTHS 12 × FOES_PER_DEPTH 3 = FOE_KINDS 36
DEPTHS 12 × RELICS_PER_DEPTH 2 = RELIC_KINDS 24
```

`auditCounts()` and `auditContent()` run at boot and log any drift.

## Hand-in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

MIT licensed.
