**Kóga has a promising core: preparing habitat, attracting animals, and chaining their abilities could feel very satisfying. The biggest risks are a slow ending, blocked access to useful animals, and scoring that rewards diversity less clearly than the theme promises.** I would address those before changing animal numbers.

I read the rules, simulator, card data, and previous balance report. I ran the existing simulator’s 10,000 games, then **80,000 additional diagnostic games** with reproducible randomness and different bot priorities. The [full review](analysis/design_review.md) includes the experiments, implementation problems, and proposed playtests.

One important assumption: I used **total seeds ≥ animal number**, as the simulator does. The manual currently says the reverse. That changes the entire game and needs correcting or confirming.

**The simulations reveal useful warning signs, but cannot establish balance yet.**

The simulator never initializes the effect-use counter, so players never take the normal effect action. Several animal abilities do nothing, some abilities search the entire hidden deck, and predation ignores restrictions. It also scores sequences differently from my reading of the manual.

These were the reproducible results from the original engine and bot:

| Observation | Average |
|---|---:|
| Individual player turns per game | 49.5 |
| Turns spent planting one seed | 19.2 |
| Reveal actions that add no animal | 67.5% |
| Consecutive seed-planting turns at the very end | 6.9 |
| Affordable animals buried in the observatory at game end¹ | 8.9 |
| Normal effect-card activations | 0 |

¹ Affordable by at least one player, but covered by other cards.

These figures describe the **implemented model**, with its bugs and limited strategy. They identify what to investigate at the table.

**What works**

- **Animals can create progress beyond points.** Printed seeds and extra actions let a small animal prepare something bigger. That supports satisfying moments where players recognize an opportunity and execute a combination. This is the feature I would protect most.
- **The seed staircase creates meaningful investment choices.** Developing later trails takes preparation, while seedlings offer shortcuts limited to two per player. There is room for a real choice between improving habitat and taking an opportunity before someone else does.
- **The observatory creates shared tactical decisions.** Where you place a revealed animal can expose or bury another opportunity. Players can influence each other without every interaction being an attack.
- **Predated animals return to circulation.** That provides a possible recovery route and fits the ecosystem theme.
- **The color multipliers have a sensible structure.** Maximum animal scores are yellow 14, green 16, blue 18, and black 20. The x4 multiplier alone does not establish that black is overpowered.

**What concerns me most**

**1. The game may continue after its interesting decisions have finished.**

Because planting remains a legal action, players may have to keep adding single seeds before the ending can trigger. One recorded game finished with **14 consecutive seed-planting turns**.

That risks turning a satisfying engine-building experience into maintenance. Points still change, but the choices may no longer feel interesting.

My first prototype would allow passing after the deck runs out, ending after everyone passes consecutively. An actual action resets the pass count. Test whether players really use this to finish earlier; if single-seed points still prolong play, separately test a short, equal-turn countdown.

**2. The observatory can turn tactical denial into frustration.**

Burying one desirable animal creates tension. Having several affordable animals inaccessible after the deck empties can make habitat investment feel wasted.

The buried-card results justify testing a limited recovery option—for example, once per player after deck exhaustion, cycle a pile’s top card to its bottom. Measure whether this creates worthwhile placements without making pile-inspection abilities irrelevant.

Fix the missing abilities first: they may already provide some of the intended relief.

**3. Revealing may feel unrewarding for new players.**

A reveal that gains no animal can still be useful because the player controls placement in the market. Nevertheless, repeated unsuccessful reveals can feel like spending turns creating opportunities for opponents.

The original bot contributes heavily to this problem: it draws before investing in habitat. In diagnostic variants, earlier investment reduced unsuccessful reveals from about **67% to 45–53%**.

Start by observing beginners and improving the teaching example. If sensible play still produces frustrating reveals, test a consolation seed when **neither revealed animal is legally placeable**. Check that this does not make ordinary planting redundant.

**4. The scoring does not consistently reward the advertised “diverse and balanced ecosystem.”**

The highest animal in each trail supplies most animal points. Smaller animals can matter through abilities, seed bonuses, sequences, and effects—but diversity itself is not universally valuable.

That can work for a game about timing and combinations. If diversity is central to the intended experience, first restore the existing ecological-role scoring effects in the simulator. Only then consider one simple additional incentive, such as a modest bonus for populating all four trails.

I would avoid adding several new scoring categories.

**5. Migration could produce an unpleasantly large late swing.**

Consider moving a sole black 5 from an opponent into your empty black trail: the difference between your scores changes by **40 points**, before sequences and effects.

That is a conditional example, not an observed average. But it deserves testing because one late action could overshadow many earlier decisions.

Clarify placement requirements and whether migration retriggers abilities. If players find the swing excessive, test moving the animal into the observatory instead of directly stealing it, or restrict eligible targets.

**Two conclusions from the previous report should not guide changes yet.**

First, high yellow animals are **not mathematically impossible**. In the current original-model runs, yellow animals numbered 10–14 each finished in play in roughly **23–32% of games**. Their seed bonuses enable progression. I would not lower their numbers based on the old report.

Second, near-equal win rates between identical bots do not prove strategic balance. A seedlings-first bot beat the original priorities about **90% of the time from either seat** in the diagnostic model. Hidden-deck searching inflates that advantage, so this is evidence against the benchmark—not proof of a dominant tabletop strategy.

The simulator also only supports two players. With just five black animals and 33 animals overall, three- and four-player games need separate testing.

My priority would be: **align the rules and simulator, improve the ending, then test market access and attack recovery.** During human playtests, record which turn felt best, which felt pointless, and when players wished the game had ended. Those answers will tell you whether the promising combinations are delivering the experience the numbers alone cannot measure.

I saved the [reproducible audit script](analysis/audit_simulator.cjs) and [results with sample turn traces](analysis/simulation_results.json). The existing rules, simulator, and card data are unchanged.
