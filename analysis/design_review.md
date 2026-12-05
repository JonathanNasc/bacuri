Kóga V3 — gameplay and simulation review, 2026-10-04

The core is promising: build habitat, attract animals, and turn their abilities into combinations. The main design risks are an ending that requires low-value maintenance turns, a market that can conceal useful cards behind inaccessible ones, and scoring that may reward a few high numbers more clearly than a diverse ecosystem. The current simulator is useful for finding these risks, but it cannot establish that the tabletop game is balanced.

This review assumes total seeds in a trail must be at least the animal's number, as implemented by the simulator. The placement paragraph in manual_v3.md says the reverse. Resolve that before applying numerical tuning. Under the literal manual wording, large animals are immediately affordable on empty trails and planting can prevent smaller animals from entering; this produces a fundamentally different game.

**What was read and run**

Read manual_v3.md, simulator.ts, simulator.js, the three current card CSVs in gerador_de_cartas/, and relatorio_balanceamento_v3.md. Ran the existing JavaScript simulator for its default 10,000 games, then ran eight reproducible diagnostic scenarios of 10,000 two-player games each. Seeds were 1–10,000 per scenario. An additional 100 paired checks established that instrumentation produces exactly the same final player states as the original engine for those seeds.

Run the stock simulator from gerador_de_cartas with `node ../simulator.js`. Run the diagnostics from the project root with `node analysis/audit_simulator.cjs 10000`. Full results and the first three turn traces per scenario are in analysis/simulation_results.json. Existing rules, simulator files, and card data were left unchanged.

“Partial corrections” means initializing effect-use counters, fresh effect objects per game, Fisher–Yates shuffling, limiting the public seedling pool to four, removing unspecified automatic market refill, and scoring only the single longest sequence. It is deliberately NOT a rules-complete engine. Ability parsing, hidden-deck searches, targeting, recursion limits, and other problems remain. All experiments use four starting seeds per player and +2 victory points for P2, not extra starting seeds. No three- or four-player simulation was performed.

**Measured behavior**

All turn counts below are individual player turns, not rounds. “Empty reveals” means that the reveal action added no animal to the active player's tableau. “Seed tail” means the uninterrupted run of seed-planting main actions at the end of the game.

| Scenario | P1 wins | P2 wins | Ties | Turns/game | Empty reveals | Final seed tail |
|---|---:|---:|---:|---:|---:|---:|
| Original engine and bot | 48.79% | 49.26% | 1.95% | 49.5 | 67.5% | 6.9 |
| Fair shuffle only | 48.87% | 49.36% | 1.77% | 50.2 | 66.9% | 6.6 |
| Effect counter initialized, fresh effects | 49.27% | 49.30% | 1.43% | 55.4 | 67.5% | 5.8 |
| Partial corrections, original priorities | 49.37% | 48.93% | 1.70% | 54.5 | 67.3% | 6.3 |
| Partial corrections, both plant seedlings first | 52.26% | 46.11% | 1.63% | 52.0 | 53.3% | 6.4 |
| Partial corrections, both build to eight physical seeds first | 53.41% | 44.74% | 1.85% | 53.7 | 45.0% | 5.1 |

In asymmetric diagnostics, a seedlings-first bot won 89.76% from P1 and 90.97% from P2 against the original action priorities. This is evidence that the original bot is an inadequate balance benchmark. It does not prove seedlings-first is the optimal tabletop strategy: early seedling abilities benefit especially from the engine's unrestricted search of the remaining hidden deck, which the generic placement text does not explicitly authorize.

In the original engine, players averaged 9.12 animals and 15.38 physical seeds each. Across both players, 19.22 of 49.47 main actions were single-seed planting, and 14.71 animals remained in the observatory at the end. On average, 8.94 of those were buried animals affordable by at least one player. The partially corrected model still left 8.05 affordable animals buried on average. This is a warning about access, not proof those cards would be accessible under faithful ability handling.

The original model produced 2.52 turns per game that added at least two animals. Seedlings-first on both sides raised this to 3.79 in the partially corrected model. Exact combo rates are unreliable because multiple real abilities are missing, others are too permissive, and the engine cuts off long chains.

The seeded original-model runs ended with yellow animals numbered 10–14 in play in 32.12%, 28.56%, 26.10%, 23.74%, and 22.73% of games respectively. These are end-of-game presence rates, not the probability of ever playing a card. They contradict the old report's claim that high yellow animals are never playable. A simple reachability witness is four physical yellow seeds plus a +2 seedling, followed by yellow animals 2, 3, 4, 7, 10, 11, 13, and 14. Their printed seed bonuses make each next placement affordable. Obtaining that selection is uncertain; mathematical impossibility is not the issue.

**What works and should be preserved**

1. Habitat growth and animal abilities create a satisfying progression. An animal can improve future access, trigger another placement, and contribute to scoring. This makes small animals potential foundations rather than mere low-point prizes. Players can feel clever for preparing an actual sequence of actions.

2. The seed staircase gives spatial investment a purpose. Reaching the right-hand trails through physical seeds competes with developing the left-hand trails. Seedlings offer an alternate route, and the limit of two per player prevents unlimited shortcuts. Keep the restriction while testing whether the early seedling decisions offer several credible choices.

3. Four shared observatory piles offer interaction through access and timing. Choosing where to deposit a reveal can expose, protect, or bury an opportunity. That is a useful source of decisions beyond simply taking the largest number. The original bot largely ignores this: it deposits reveals in piles 0 and 1.

4. Predated animals return to the common market. That supports recovery and creates stories about animals moving between ecosystems. It is more promising than permanently deleting another player's card, provided recovering it is realistically possible.

5. The colors' scoring ceilings are fairly close despite their different multipliers: yellow 14, green 16, blue 18, black 20 before other scoring. This suggests a coherent reason for the multipliers. Do not assume x4 alone makes black overpowered. Availability, investment, and abilities determine the actual efficiency.

**What is likely to feel bad, and what to try**

1. The game can finish after its interesting decisions have finished. A player cannot end the game while a seed action remains legal, even if it mainly adds one point. In the original seed-3 trace, the final fourteen turns were all seed planting. An endgame full of arithmetic maintenance undermines the earlier combo payoff.

   First test: after the deck is exhausted, allow a player to pass; end after everyone passes consecutively. A real action resets the pass count. This allows meaningful market play to continue while offering an exit. Passing still has scoring consequences, so measure whether it actually removes the tail. Compare with a separate prototype that starts a short, equal-turn countdown at deck exhaustion. Do not combine both changes in the same test, and check that a countdown leaves enough opportunity to use developed engines.

2. Buried access can become frustration rather than tactical tension. Denying one attractive card is interesting. Being unable to recover several affordable cards after the deck runs out can make previous investment feel wasted. The measured buried-card counts justify a focused test, although the missing abilities could materially change the problem.

   First test: offer a limited late-game way to cycle a pile's top card to its bottom. Test a once-per-player allowance after deck exhaustion, so cycling cannot create an unlimited endgame. Track how many meaningful animal placements it enables, and whether it erases too much value from the existing pile-inspection abilities. Also settle whether players can inspect covered cards or must remember them.

3. Revealing may too often feel like helping the next player. A failed reveal still lets a human influence the observatory, so “no animal gained” is not automatically a wasted turn. Nevertheless, a failure rate around two-thirds under the original bot is concerning for inexperienced players who choose the exciting draw action before developing habitat.

   First test: teach habitat investment explicitly and watch new players before changing the rule. If reveals still feel punishing under sensible play, trial a consolation seed when neither revealed card is legally placeable, obeying normal planting limits. Using legal impossibility rather than a voluntary refusal avoids rewarding players for deliberately declining an available animal. Check that this does not make the ordinary planting action obsolete.

4. “Most diverse and balanced ecosystem” is not what scoring directly measures. Most animal scoring comes from each trail's highest number. Extra animals can still be valuable for capacity, actions, sequences, and effect cards, but diversity itself is not consistently rewarded. In the partial-corrections scenario, the average player scored about 32.68 from maxima, 15.61 from seeds, 4.41 from the longest sequence, and 3.05 from effects, plus the seat bonus where applicable. That model understates some diversity effects because their parsing is broken.

   First decide whether diversity is the intended victory criterion or thematic framing for a tempo-and-combo game. If it is central, fix the existing role-scoring effects before adding new scoring. Then trial ONE universal diversity incentive if it is still needed—for example a small bonus for at least one animal in every trail. That rewards breadth but does not establish balance of population, so describe its purpose accurately. Avoid piling on several extra scoring systems.

5. Unrestricted migration may create a disproportionate late swing. Moving a sole black 5 from an opponent with no other black animal to a player with no black animal changes the maxima score difference by 40 points: minus 20 for one player, plus 20 for the other, before sequences and effects. That is a conditional rules scenario, not an observed average. It can overwhelm the sense that earlier habitat work mattered.

   Clarify whether migration must satisfy normal placement conditions and whether entering animals trigger their abilities again. Test migration into the observatory instead of direct theft, or a clearly bounded target restriction, if players report that a late steal decides the game too abruptly. Keep some meaningful predation; conflict itself is not the problem. At three and four players, specifically observe retaliation and attacks that decide which other player wins.

6. Four-player support needs its own validation. There are 33 animals, including only five black animals. Even if all animals are in players' ecosystems, the average at four players is only 8.25 animals each. Scarcity can make competition engaging, but it also makes long sequences and access to key engine pieces harder. The existing two-player results provide no evidence that the advertised player-count range or 20–45 minute duration works. Never extrapolate the old report's escalating starting-seed proposal to three and four players without separate tests.

**Why the current simulator cannot certify balance**

The following are implementation or specification findings, not proposed design changes:

- `efeitosAtivados` is never initialized. `undefined < 2` is false, so no player uses the normal effect action. Effect-triggering animals also parse as doing nothing.
- Seven animals with actual printed abilities parse as `NADA`, in addition to the legitimately ability-free mosquito. These include four effect activators and three single-card draws. Seed removal is parsed but has no execution branch.
- The two-points-per-dispersor and three-points-per-pollinator effects parse as `NADA` because the parser only recognizes singular “ponto de vitória.”
- Many placement abilities search the entire hidden deck. “Look at the next four” does not limit the search to four. Observatory searches scan all piles even when the ability specifies choosing one pile.
- Predation ignores the parsed target color and removes only one animal even for “predar 2 presas verdes.” Migration selects the first available opposing animal without checking placement affordability.
- The seed-slot effect always sets yellow to eight and green to six, rather than implementing its printed choice.
- Random-comparator sorting is not an unbiased shuffle. Seedlings are drawn from all eleven CSV entries rather than a public pool of two per player. Empty observatory piles refill automatically despite no such rule in the manual.
- The engine scores a sequence in every trail; the objective describes the single largest sequence. The bot also values local sequence gains even when they would not increase the globally scored sequence.
- Action chains are cut off after a fixed recursion depth, which suppresses precisely the elaborate plays that may be most enjoyable.
- Effect objects are shared across games. Once the counter is fixed, the `usada` flag must also be reset or cloned per game to avoid one game's choices disabling effects in later games.
- The simulator models only two players and does not enforce the physical supply of 64 seed tokens.

The bot chooses an available observatory animal first, then reveals while it can, then effects, then seedlings, then seeds. It does not evaluate the five actions against each other. It neither forecasts combinations nor makes meaningful pile-denial or attack-targeting decisions. A near-50/50 result between two copies mainly measures seat symmetry under that policy.

**Rules and data cleanup before further tuning**

Correct the reversed placement inequality and include a numerical example; define the source of generic “position an animal” abilities; define where unchosen cards from one-card and four-card looks go; state what happens with one card left in the deck; clarify the single-longest-sequence scoring; explain mandatory abilities with no legal target, migration, and ability reactivation; specify the consequences of losing printed seed capacity and of removing a physical seed from the staircase; and settle inspection of covered cards and refill of empty piles.

The manual lists eight seedlings while the current CSV has eleven, and references a component map and icon table absent from this file. The animal CSV labels Rato-do-campo as a reptile and Lagarto pequeno as a mammal. Capivara, Lobo-guará, and Cervo have dispersal wording in their role fields but their dispersor booleans are false. Resolve these against the intended cards: they affect targeting and scoring, not just presentation.

**Recommended order of work**

First align the manual, card data, and simulator, especially effect cards and legal information access. Then evaluate the same positions with multiple simple policies and both seat assignments before tuning compensation. In parallel, playtest the original tabletop rules while recording the point at which players feel the game should have ended. Change endgame and market access one at a time. Defer changes to yellow animal numbers and the +2-point seat bonus until the corrected game has been tested.

For human playtests, record actual elapsed time, turns after the last interesting decision, reveals that produce no animal, combinations adding multiple animals, affordable cards still buried at the end, recovery after attacks, and whether players can explain a tradeoff on their turn. Ask which turn felt best, which felt pointless, and whether the winner's advantage felt earned. Track these separately at two, three, and four players. The aim is a game where preparation produces memorable combinations and the ending arrives while players still care about their next decision.
