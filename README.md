# Chaos Zero Nightmare Gear Calculator

**Live site:** https://konradgladala.github.io/czn-gearrarity-calculator/

Rate Chaos Zero Nightmare memory fragments by how well their substats rolled.

## Use

- Pick the fragment **rarity** and **upgrade level**, choose a **tier (I–VI)**, then pick the main stat and enter the substats.
- The **Rating** card shows how many perfect rolls the substats add up to, a % score against the best possible fragment and a grade (S ≥ 85, A ≥ 70, B ≥ 55, C ≥ 40, D below).
- **Settings**
  - *Stats Weight Distribution*: pick a stat and type its weight (default 1, 0 = ignore). Weights are saved.
  - *Use Flat Stat Distribution*: every stat counts as weight 1.
  - *Show Max Rolls Per Stat* / *Show Score Per Stat*: extra columns, plus a "max" hint in the value boxes.
- **Rate Entire Character** rates all six tiers together.
- Everything you enter is saved in your browser.

## How the rating works

Total rolls = starting substats (Legendary 3, Rare 2, Uncommon 1) + upgrade level.
Each substat's roll value is `value ÷ max single roll`, multiplied by its weight.
The best possible score puts perfect rolls on the highest-weighted stats, with every boost roll on the top one.
Rating = score ÷ best possible.

## Roll data (needed for ratings)

`data/substats.json` holds the max value of **one** roll for each substat and rarity.
Fill each `null` with a number, or `{ "min": x, "max": y }`.
Stats left `null` show as "no data" and are left out of the rating.

> **Note:** the values in the file now are **example numbers**, not real game data (`"placeholder": true`). The Rating card shows a notice while that flag is on. Replace the numbers with real ones and set `"placeholder": false`.

## Agents

`data/agents.json` lists 35 agents with their attribute icon. These 9 don't have a portrait yet and show their name over the placeholder: Anika, Blazebell, Diana, Heidemarie, Nine, Rita, Rossweisse, Tenebria, Tiphera. To add a portrait, drop a `.webp` in `elements/characters/` and add `"img": "elements/characters/<file>.webp"` to that agent.

Agents in `data/agents.json` can also have an optional `"weights": { "critDamage": 1.5, "hp+": 0 }` object. Weights you type in Settings take priority over these.

## Development

```bash
npm install
npm run dev     # rebuilds index.html from partials on change and serves the site
npm run build   # one-off build of index.html from index.template.html + partials/
npm test        # unit tests for the rating math (ui/rating.js)
```

Edit `index.template.html` and `partials/`, not `index.html`: the build overwrites it.
