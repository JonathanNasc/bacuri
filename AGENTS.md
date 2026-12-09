# Kóga — card game project (guide for AI agents)

Kóga is an original tabletop card game (2–4 players, 20–45 min, ages 12+) about building a
Brazilian ecosystem: players plant seeds and native seedlings in four coloured trails, then
attract animals whose abilities chain into combos. The project contains the rules, card data,
a Monte Carlo **simulator** used to measure balance, and a pipeline that renders printable
card SVGs.

**The goal is not only balance.** Work here should move the game toward a design that is
**fun, clear to teach, and strong enough for future commercial success** (publisher pitch /
crowdfunding / retail). Balance numbers are a tool for that, not the end product.

Naming: **Kóga** and **Bacuri** are aliases for the same game, and either may become the final
title — treat them as interchangeable. The local folder is `koga`; the GitHub repo is
`JonathanNasc/bacuri`. An earlier prototype was called "Potys" (its code, `poty.ts`, lives in
this repo's git history before the v3 import commit). Content (rules, card data, code identifiers, reports)
is written in **Brazilian Portuguese**; keep card text and rules in Portuguese, code comments
may be in either language. Talk to the user in the language they use.

## Repository map

| Path | What it is |
|---|---|
| `manual_v3.md` | Current rulebook (v3). Source of truth for rules — but see "Known inconsistencies". |
| `gerador_de_cartas/animais.csv` | 33 animal cards: number (cost), colour/trail, class, seed icons, ecological role, extra action. |
| `gerador_de_cartas/mudas.csv` | 8 seedling (muda) cards. |
| `gerador_de_cartas/efeitos.csv` | 12 effect cards. |
| `simulator.ts` / `simulator.js` | Monte Carlo simulator (2-player, heuristic bots). `.js` is the runnable compiled copy — keep both in sync. Reads the CSVs above. |
| `analysis/design_review.md` | Most recent design + simulation review (2026-10-04). Read this before proposing changes. |
| `analysis/audit_simulator.cjs` | Reproducible diagnostic harness (seeded RNG, bot variants) wrapping the simulator. |
| `analysis/simulation_results.json` | Output of the audit, including sample turn traces. |
| `feedback.md` | Summary of the design review's conclusions and priorities. |
| `relatorio_balanceamento_v3.md` | Older balance report (2026-03-08). Some conclusions are **superseded** by the design review (see below). |
| `gerador_de_cartas/gerador.js` | Generates one SVG per animal from `template.svg` + `animais.csv` into `gerador_de_cartas/output/`. |
| `gerador_de_cartas-bkp-estavel/` | Last known-stable snapshot of the generator. Do not edit; reference only. |
| `vetores_finais/` | Final card art SVGs (animais, efeitos, mudas, trilhas). |
| `*_template.svg`, `imprimir/` | Print layout templates and A4 print-ready PDFs. |
| `GEMINI.md` | Older notes on the SVG layer/ID mapping used by the card generator. |

`gerador_de_cartas/A última pergunta da jornalista a Daniel` is an unrelated prose text that
lives in this folder; ignore it.

## Commands

```sh
# Run the stock simulator (10,000 games). Must run from gerador_de_cartas/ — CSV paths are relative.
cd gerador_de_cartas && node ../simulator.js

# Rebuild simulator.js after editing simulator.ts (no package.json here; use npx).
# tsc currently reports type errors but still emits JS. One of them is a real bug:
# `efeitosAtivados` vs `efeitosAtivos` (simulator.ts ~line 327) — the uninitialized
# effect counter described under "Known inconsistencies".
npx -p typescript -p @types/node tsc simulator.ts --target es2022 --module commonjs --types node

# Reproducible diagnostics, run from project root
node analysis/audit_simulator.cjs 10000

# Generate card SVGs (requires Inkscape on PATH for text-to-path)
cd gerador_de_cartas && node gerador.js
```

There is no test suite and no package.json. Node ≥ 18 works.

## Game in one paragraph

Each player has four trails left to right: yellow (×1), green (×2), blue (×3), black (×4).
On a turn you take one action: plant a seed, plant a seedling, attract an animal from the
4-pile observatory, reveal two animals, or activate an effect card. An animal can be placed in
its colour's trail when trail seeds (planted + printed seed icons on cards there) ≥ the animal's
number. Seeds follow a "staircase": a trail cannot have more planted seeds than the trail to its
left; max 4 per trail. Animal/seedling extra actions resolve immediately and can chain. The game
ends when someone cannot act. Score = planted seeds + Σ(highest animal per trail × multiplier)
+ longest consecutive-number run in a trail + effect points (+2 for P2 in 2-player games).

## Known inconsistencies and open problems (start here)

Ranked roughly by priority, from `analysis/design_review.md`:

1. **Placement rule direction.** The manual's wording reads as the reverse of what the simulator
   implements (simulator: total seeds ≥ animal number). Confirm with the user before any tuning.
2. **Simulator does not match the rules.** Effect-use counter is never initialized (normal
   effect action never happens), several animal abilities are no-ops, some abilities search the
   whole hidden deck, predation ignores restrictions, sequence scoring differs from the manual,
   shuffle was non-uniform, 2-player only. Results are warning signs, not proof of balance.
3. **Slow ending.** Games end with long runs of single-seed planting turns (avg ~7, up to 14).
   Candidate fix: allow passing once the deck is empty.
4. **Observatory burying.** ~9 affordable animals end the game buried under other cards.
5. **Empty reveals** (~67% with the stock bot) can feel unrewarding to new players.
6. **Scoring vs theme.** Scoring rewards a few high numbers more than a "diverse ecosystem".
7. **Migration effect** can swing ~40 points in one late action.
8. **Bot quality.** Identical bots giving ~50/50 is not balance; a seedlings-first bot beats the
   stock bot ~90% of the time. Better/varied strategies are needed before trusting win rates.

Superseded claims in `relatorio_balanceamento_v3.md`: yellow 10–14 animals are *not* unplayable
(they land in ~23–32% of games); do not lower their numbers on that basis.

## How to work on this project

- **Rules first, then simulator, then numbers.** Align the simulator with the (confirmed) rules
  before drawing balance conclusions. Don't tune card numbers to fit a buggy model.
- **Changing the rules is a design decision for the user.** Propose changes with rationale and
  simulator evidence; don't silently edit `manual_v3.md` or the CSVs. When a change is agreed,
  update the manual, CSVs and simulator together so they don't drift.
- **Keep simulations reproducible:** seeded RNG, report N games, seat, bot strategy, and the
  rule variant used. Save new reports under `analysis/` with a date.
- **Measure feel, not only win rate:** game length, dead/maintenance turns, empty actions,
  buried cards, comeback potential, decision count per turn, score spread, first-player advantage,
  and 3–4 player behaviour.
- **Design lens for commercial viability:** fast teach (one-page core rules), meaningful choice
  every turn, satisfying combo moments, low downtime, a tense finish, strong theme–mechanic fit
  (Brazilian fauna/flora and ecological roles), reasonable component count/cost
  (currently 69 cards + 64 seed tokens), and replayability.
- The card art, print files and `gerador_de_cartas-bkp-estavel/` are production assets: don't
  regenerate or overwrite them unless asked.
- The game is an original design by the user; it is not a recreation of any existing game.
