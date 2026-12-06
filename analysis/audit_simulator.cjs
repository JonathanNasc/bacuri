// Reproducible diagnostic experiments, not a rules-complete replacement engine.
// Run from any directory: node analysis/audit_simulator.cjs [games-per-scenario] [new-report.json]
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
// These exact-source experiments reproduce the simulator as originally audited,
// not the current engine. Pin both code and input data to the imported baseline.
const baseline = '8133bfbcfc1a133b42d2375e34deb520a51e1bd1';
const snapshot = file => execFileSync('git', ['show', baseline + ':' + file], {cwd: root, encoding: 'utf8'});
const original = snapshot('simulator.js');
const baselineCsv = Object.fromEntries(['animais.csv', 'mudas.csv', 'efeitos.csv']
  .map(file => [file, snapshot('gerador_de_cartas/' + file)]));
const N = Number(process.argv[2] || 10000);
const colors = ['Amarelo', 'Verde', 'Azul', 'Preto'];
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function replaceOnce(s, from, to) {
  assert.equal(s.split(from).length, 2, `Expected one occurrence: ${from}`);
  return s.replace(from, to);
}
function load(config, instrument = true) {
  let source = replaceOnce(original, '\nrodarFinal();', '\n// audit suppresses stock runner');
  if (config.effects) source = replaceOnce(source, '  efeitosAtivos = [];', '  efeitosAtivos = [];\n  efeitosAtivados = 0;');
  if (config.core) {
    source = replaceOnce(source, '      total += this.getMaiorSequencia(cor);', '      // Longest sequence scored once below.');
    source = replaceOnce(source, '    for (const e of this.efeitosAtivos)', '    total += Math.max(...Object.values(Cor).map(c => this.getMaiorSequencia(c)));\n    for (const e of this.efeitosAtivos)');
    source = replaceOnce(source, '        if (this.observatorio[esc.pilha].length === 0 && this.deck.length > 0) this.observatorio[esc.pilha].push(this.deck.pop());', '        // No automatic refill is specified in the manual.');
  }
  if (instrument) {
    source = replaceOnce(source, '    let turno = 0;', '    let turno = 0;\n    this.audit = [];');
    source = replaceOnce(source, '      let agiu = false;', `      let agiu = false;
      let action = null;
      const before = {deck: this.deck.length, score: j.calcularPontos(), animals: Object.values(j.trilhas).reduce((s,t) => s+t.animais.length,0), seeds: Object.values(j.trilhas).reduce((s,t) => s+t.sementes,0)};
      if (this.auditPolicy) {
        action = this.auditPolicy(j, oponente, turno);
        agiu = !!action;
      }`);
    source = replaceOnce(source, '      if (opcoesC.length > 0)', '      if (!agiu && opcoesC.length > 0)');
    // The original main loop has exactly five successful action branches.
    const labels = ['attract', 'reveal', 'effect', 'seedling', 'seed'];
    let i = 0;
    source = source.replace(/agiu = true;/g, () => `agiu = true; action = '${labels[i++]}';`);
    assert.equal(i, labels.length);
    source = replaceOnce(source, '      turno++;', `      this.audit.push({turn: turno, player: j.id, action, ...before, afterScore: j.calcularPontos(), afterAnimals: Object.values(j.trilhas).reduce((s,t) => s+t.animais.length,0), afterSeeds: Object.values(j.trilhas).reduce((s,t) => s+t.sementes,0), afterDeck: this.deck.length});
      if (turno > 1000) throw new Error('Unexpected nontermination');
      turno++;`);
  }
  const math = Object.create(Math);
  math.random = rng(1);
  const context = vm.createContext({Math: math, module: {exports: {}}, console, require: name => name === 'fs' ? {readFileSync: p => { assert.ok(Object.hasOwn(baselineCsv, p)); return baselineCsv[p]; }} : require(name)});
  vm.runInContext(source + '\nthis.api = {Engine, Jogador, animaisRaw, mudasRaw, efeitosRaw, mapearTextoParaAcao};', context);
  return {api: context.api, math};
}
function shuffle(items, random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i+1)); [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
function create(loaded, config, seed) {
  const {api, math} = loaded;
  math.random = rng(seed);
  // Fresh effect objects avoid cross-game mutable-state leakage.
  const data = {animais: api.animaisRaw, mudas: api.mudasRaw, efeitos: api.efeitosRaw.map(e => ({...e, usada: false}))};
  const engine = new api.Engine(data, 2);
  if (config.shuffle) {
    // Reset so setup comes exclusively from Fisher-Yates, not random sort.
    math.random = rng(seed);
    engine.deck = shuffle(data.animais, math.random);
    engine.mudas = shuffle(data.mudas, math.random);
    engine.efeitos = shuffle(data.efeitos, math.random);
    engine.observatorio = Array.from({length: 4}, () => [engine.deck.pop()]);
    engine.poolEfeitos = Array.from({length: 4}, () => engine.efeitos.pop());
  }
  if (config.core) engine.mudas = engine.mudas.slice(-4);
  if (config.policy) engine.auditPolicy = (j, opponent) => {
    if (config.policySeat !== undefined && j.id !== config.policySeat) return null;
    if (config.policy === 'seedlings-first' && engine.podePlantarMuda(j)) {
      const cor = [...colors].reverse().find(c => !j.trilhas[c].mudas.length);
      const m = engine.mudas.pop();
      j.trilhas[cor].mudas.push(m);
      engine.executarAcaoExtra(j, opponent, m.acao);
      return 'seedling';
    }
    if (config.policy === 'seed-to-eight' && colors.reduce((s,c) => s+j.trilhas[c].sementes,0) < 8) {
      const cor = colors.filter(c => engine.podePlantarSemente(j,c)).sort((a,b) => j.trilhas[a].sementes-j.trilhas[b].sementes)[0];
      if (cor) {j.trilhas[cor].sementes++; return 'seed';}
    }
    return null;
  };
  return engine;
}
// Ensure instrumentation leaves original gameplay unchanged for 100 seeds.
const plain = load({}, false), measured = load({});
for (let seed = 1; seed <= 100; seed++) {
  const a = create(plain, {}, seed).simularPartida();
  const b = create(measured, {}, seed).simularPartida();
  assert.equal(JSON.stringify(a), JSON.stringify(b));
}
const scenarios = [
  {name: 'original'},
  {name: 'fair-shuffle-only', shuffle: true},
  {name: 'effects-counter-only', effects: true},
  {name: 'partial-rules-corrections', shuffle: true, effects: true, core: true},
  {name: 'both-seedlings-first', shuffle: true, effects: true, core: true, policy: 'seedlings-first'},
  {name: 'P1-seedlings-first', shuffle: true, effects: true, core: true, policy: 'seedlings-first', policySeat: 0},
  {name: 'P2-seedlings-first', shuffle: true, effects: true, core: true, policy: 'seedlings-first', policySeat: 1},
  {name: 'both-seed-to-eight', shuffle: true, effects: true, core: true, policy: 'seed-to-eight'},
];
const output = {gamesPerScenario: N, seedRange: [1,N], instrumentationEquivalenceChecks: 100,
  caveat: 'Partial corrections are NOT a faithful rules engine. Original extra-action parsing, hidden deck search, targeting, depth limit, seed supply and two-player scope remain. Policy comparisons measure model sensitivity, not optimal human play.', results: []};
for (const config of scenarios) {
  const loaded = load(config);
  const result = {name: config.name, wins: [0,0], ties: 0, scores: [0,0], turns: [], actions: {}, finalSeeds: 0, animalsPerPlayer: 0, animalCountsByColor: [0,0,0,0], capacityByColor: [0,0,0,0], scoreByColor: [0,0,0,0], effectsActivated: 0, exhaustedTail: 0, finalSeedOnlyTail: 0, revealNoAnimal: 0, reveals: 0, comboTurns: 0, drawsRemaining: 0, marketRemaining: 0, buriedPlayable: 0, cardPresence: {}, scoreParts: {seeds: 0, maxima: 0, sequences: 0, effects: 0}, traces: []};
  for (let seed = 1; seed <= N; seed++) {
    const e = create(loaded, config, seed);
    const players = e.simularPartida();
    const scores = players.map(j => j.calcularPontos());
    if (scores[0] > scores[1]) result.wins[0]++; else if (scores[1] > scores[0]) result.wins[1]++; else result.ties++;
    result.turns.push(e.audit.length);
    const firstExhausted = e.audit.findIndex(t => t.afterDeck < 2);
    result.exhaustedTail += firstExhausted < 0 ? 0 : e.audit.length - firstExhausted - 1;
    let tail = 0;
    for (let i = e.audit.length-1; i>=0 && e.audit[i].action === 'seed'; i--) tail++;
    result.finalSeedOnlyTail += tail;
    result.drawsRemaining += e.deck.length;
    result.marketRemaining += e.observatorio.flat().length;
    result.buriedPlayable += e.observatorio.flatMap(p => p.slice(0,-1)).filter(an => players.some(j => j.getSementesTotais(an.cor)>=an.numero)).length;
    for (const t of e.audit) {
      result.actions[t.action] = (result.actions[t.action] || 0)+1;
      if (t.action === 'reveal') {result.reveals++; if (t.afterAnimals === t.animals) result.revealNoAnimal++;}
      if (t.afterAnimals-t.animals >= 2) result.comboTurns++;
    }
    players.forEach((j, seat) => {
      result.scores[seat] += scores[seat];
      result.effectsActivated += j.efeitosAtivados || 0;
      let maxima = 0, physical = 0;
      const sequences = colors.map(c => j.getMaiorSequencia(c));
      colors.forEach((c, i) => {
        const t = j.trilhas[c];
        physical += t.sementes;
        const points = Math.max(0,...t.animais.map(a => a.numero))*(i+1);
        maxima += points;
        result.scoreByColor[i] += points;
        result.finalSeeds += t.sementes;
        result.animalsPerPlayer += t.animais.length;
        result.animalCountsByColor[i] += t.animais.length;
        result.capacityByColor[i] += j.getSementesTotais(c);
        for (const an of t.animais) result.cardPresence[an.nome] = (result.cardPresence[an.nome] || 0)+1;
      });
      const seq = config.core ? Math.max(...sequences) : sequences.reduce((s,n) => s+n,0);
      result.scoreParts.seeds += physical; result.scoreParts.maxima += maxima;
      result.scoreParts.sequences += seq; result.scoreParts.effects += scores[seat]-j.pontosBonusManual-physical-maxima-seq;
    });
    if (seed <= 3) result.traces.push({seed, scores, actions: e.audit});
  }
  result.turns.sort((a,b) => a-b);
  const avg = a => a.reduce((s,n) => s+n,0)/a.length;
  result.turnSummary = {mean: avg(result.turns), p10: result.turns[Math.floor(N*.1)], median: result.turns[Math.floor(N*.5)], p90: result.turns[Math.floor(N*.9)]};
  delete result.turns;
  for (const key of ['finalSeeds','animalsPerPlayer','effectsActivated']) result[key] /= 2*N;
  for (const key of ['exhaustedTail','finalSeedOnlyTail','drawsRemaining','marketRemaining','buriedPlayable','comboTurns']) result[key] /= N;
  for (const key of ['scores']) result[key] = result[key].map(x => x/N);
  for (const key of ['animalCountsByColor','capacityByColor','scoreByColor']) result[key] = result[key].map(x => x/(2*N));
  for (const key of Object.keys(result.scoreParts)) result.scoreParts[key] /= 2*N;
  for (const key of Object.keys(result.actions)) result.actions[key] /= N;
  result.revealFailureRate = result.revealNoAnimal / result.reveals;
  delete result.revealNoAnimal; delete result.reveals;
  for (const key of Object.keys(result.cardPresence)) result.cardPresence[key] /= N;
  output.results.push(result);
  console.log(JSON.stringify({...result, traces: undefined, cardPresence: undefined}));
}
// Leave the published historical results untouched unless writing a new file.
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(output, null, 2)+'\n', {flag: 'wx'});
