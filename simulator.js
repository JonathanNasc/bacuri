var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// simulator.ts
var simulator_exports = {};
__export(simulator_exports, {
  Cor: () => Cor,
  TipoAcao: () => TipoAcao
});
module.exports = __toCommonJS(simulator_exports);
var fs = __toESM(require("fs"));
var Cor = /* @__PURE__ */ ((Cor2) => {
  Cor2["AMARELO"] = "Amarelo";
  Cor2["VERDE"] = "Verde";
  Cor2["AZUL"] = "Azul";
  Cor2["PRETO"] = "Preto";
  return Cor2;
})(Cor || {});
var TipoAcao = /* @__PURE__ */ ((TipoAcao2) => {
  TipoAcao2["PLANTAR_SEMENTE"] = "PLANTAR_SEMENTE";
  TipoAcao2["REMOVER_SEMENTE"] = "REMOVER_SEMENTE";
  TipoAcao2["POSICIONAR"] = "POSICIONAR";
  TipoAcao2["PREDAR"] = "PREDAR";
  TipoAcao2["COMPRAR"] = "COMPRAR";
  TipoAcao2["MIGRAR"] = "MIGRAR";
  TipoAcao2["PONTOS_EXTRA"] = "PONTOS_EXTRA";
  TipoAcao2["DOBRAR_SLOTS"] = "DOBRAR_SLOTS";
  TipoAcao2["NADA"] = "NADA";
  return TipoAcao2;
})(TipoAcao || {});
var MULTIPLICADORES = { ["Amarelo" /* AMARELO */]: 1, ["Verde" /* VERDE */]: 2, ["Azul" /* AZUL */]: 3, ["Preto" /* PRETO */]: 4 };
function parseCSVLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += char;
    }
  }
  result.push(cur.trim());
  return result;
}
function mapearTextoParaAcao(texto) {
  const t = (texto || "").toLowerCase();
  const acao = { tipo: "NADA" /* NADA */, quantidade: 0 };
  if (!t || t === "nenhuma") return acao;
  if (t.includes("dobrar slot") || t.includes("aumentar dois slots")) {
    acao.tipo = "DOBRAR_SLOTS" /* DOBRAR_SLOTS */;
    return acao;
  }
  if (t.includes("ponto de vit\xF3ria")) {
    acao.tipo = "PONTOS_EXTRA" /* PONTOS_EXTRA */;
    return acao;
  }
  if (t.includes("semente") || t.includes("plantar")) {
    acao.tipo = t.includes("remover") || t.includes("come") ? "REMOVER_SEMENTE" /* REMOVER_SEMENTE */ : "PLANTAR_SEMENTE" /* PLANTAR_SEMENTE */;
    acao.quantidade = t.includes("3") ? 3 : 1;
    return acao;
  }
  if (t.includes("posicionar") || t.includes("escolher") || t.includes("atrair")) {
    acao.tipo = "POSICIONAR" /* POSICIONAR */;
    acao.quantidade = 1;
    acao.origem = t.includes("observat\xF3rio") ? "OBSERVATORIO" : t.includes("baralho") || t.includes("pr\xF3ximas") ? "DECK" : "QUALQUER";
    const alvos = ["inseto", "ave", "mam\xEDfero", "anf\xEDbio", "r\xE9ptil", "peixe", "polinizador", "dispersor", "predador", "presa"];
    acao.alvos = alvos.filter((a) => t.includes(a));
    acao.corAlvo = t.includes("amarelo") ? "Amarelo" /* AMARELO */ : t.includes("verde") ? "Verde" /* VERDE */ : t.includes("azul") ? "Azul" /* AZUL */ : t.includes("preto") ? "Preto" /* PRETO */ : "QUALQUER";
    return acao;
  }
  if (t.includes("predar")) {
    acao.tipo = "PREDAR" /* PREDAR */;
    acao.quantidade = t.includes("2") ? 2 : 1;
    acao.alvos = t.includes("presa") ? ["presa"] : ["inseto"];
    acao.corAlvo = t.includes("azul") ? "Azul" /* AZUL */ : t.includes("verde") ? "Verde" /* VERDE */ : "QUALQUER";
    return acao;
  }
  if (t.includes("migrar")) {
    acao.tipo = "MIGRAR" /* MIGRAR */;
    return acao;
  }
  return acao;
}
var Jogador = class {
  id;
  trilhas;
  efeitosAtivos = [];
  pontosBonusManual = 0;
  constructor(id, pontosBonus = 0) {
    this.id = id;
    this.pontosBonusManual = pontosBonus;
    this.trilhas = {
      ["Amarelo" /* AMARELO */]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
      ["Verde" /* VERDE */]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
      ["Azul" /* AZUL */]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
      ["Preto" /* PRETO */]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 }
    };
  }
  getSementesTotais(cor) {
    const t = this.trilhas[cor];
    return t.sementes + t.animais.reduce((acc, an) => acc + an.bonusSementes, 0) + t.mudas.reduce((acc, m) => acc + m.bonusSementes, 0);
  }
  getMaiorSequencia(cor) {
    const nums = this.trilhas[cor].animais.map((a) => a.numero).sort((a, b) => a - b);
    let seqMax = 0, seqAtual = 0;
    for (let i = 0; i < nums.length; i++) {
      if (i > 0 && nums[i] === nums[i - 1] + 1) seqAtual++;
      else seqAtual = 1;
      seqMax = Math.max(seqMax, seqAtual);
    }
    return nums.length === 0 ? 0 : seqMax;
  }
  calcularGanhoPotencial(animal) {
    const t = this.trilhas[animal.cor];
    const atualMaior = t.animais.reduce((m, a) => Math.max(m, a.numero), 0);
    const ganhoMaior = Math.max(0, animal.numero - atualMaior) * MULTIPLICADORES[animal.cor];
    const seqAntes = this.getMaiorSequencia(animal.cor);
    const backup = t.animais;
    t.animais = [...backup, animal];
    const seqDepois = this.getMaiorSequencia(animal.cor);
    t.animais = backup;
    return ganhoMaior + (seqDepois - seqAntes);
  }
  calcularPontos() {
    let total = this.pontosBonusManual;
    const todosAnimais = Object.values(this.trilhas).flatMap((t) => t.animais);
    for (const cor of Object.values(Cor)) {
      const t = this.trilhas[cor];
      total += t.sementes;
      const maior = t.animais.reduce((m, a) => Math.max(m, a.numero), 0);
      total += maior * MULTIPLICADORES[cor];
      total += this.getMaiorSequencia(cor);
    }
    for (const e of this.efeitosAtivos) {
      const d = e.descricao.toLowerCase();
      if (d.includes("ponto de vit\xF3ria para cada presa")) total += todosAnimais.filter((a) => a.isPresa).length;
      if (d.includes("ponto de vit\xF3ria para cada predador")) total += todosAnimais.filter((a) => a.isPredador).length;
      if (d.includes("um ponto de vit\xF3ria para cada dispersor + um ponto para cada polinizador")) {
        total += todosAnimais.filter((a) => a.isDispersor || a.isPolinizador).length;
      }
      if (d.includes("dois pontos de vit\xF3ria para cada dispersor")) total += todosAnimais.filter((a) => a.isDispersor).length * 2;
      if (d.includes("tr\xEAs pontos de vit\xF3ria para cada polinizador")) total += todosAnimais.filter((a) => a.isPolinizador).length * 3;
      if (d.includes("um ponto de vit\xF3ria para cada mam\xEDfero")) total += todosAnimais.filter((a) => a.classe.toLowerCase().includes("mam\xEDfero")).length;
      if (d.includes("um ponto de vit\xF3ria para cada inseto e um ponto de vit\xF3ria para cada r\xE9ptil")) {
        total += todosAnimais.filter((a) => a.classe.toLowerCase().includes("inseto") || a.classe.toLowerCase().includes("r\xE9ptil")).length;
      }
    }
    return total;
  }
};
var Engine = class {
  deck;
  mudas;
  efeitos;
  observatorio = [[], [], [], []];
  poolEfeitos = [];
  pontosBonusP2;
  constructor(dados, pontosBonusP2) {
    this.deck = [...dados.animais].sort(() => Math.random() - 0.5);
    this.mudas = [...dados.mudas].sort(() => Math.random() - 0.5);
    this.efeitos = [...dados.efeitos].sort(() => Math.random() - 0.5);
    this.pontosBonusP2 = pontosBonusP2;
    for (let i = 0; i < 4; i++) if (this.deck.length > 0) this.observatorio[i].push(this.deck.pop());
    for (let i = 0; i < 4; i++) if (this.efeitos.length > 0) this.poolEfeitos.push(this.efeitos.pop());
  }
  distribuirSementesIniciais(j, total) {
    let restantes = total;
    const trilhas = ["Amarelo" /* AMARELO */, "Verde" /* VERDE */, "Azul" /* AZUL */, "Preto" /* PRETO */];
    while (restantes > 0) {
      for (let i = 0; i < trilhas.length; i++) {
        const cor = trilhas[i];
        const sEsquerda = i === 0 ? j.trilhas[cor].maxSementes : j.trilhas[trilhas[i - 1]].sementes;
        if (restantes > 0 && j.trilhas[cor].sementes < sEsquerda && j.trilhas[cor].sementes < j.trilhas[cor].maxSementes) {
          if (Math.random() > 0.4 || i === 0) {
            j.trilhas[cor].sementes++;
            restantes--;
          }
        }
      }
    }
  }
  executarAcaoExtra(j, oponente, acao, profundidade = 0, efeitoOriginario) {
    if (profundidade > 3 || acao.tipo === "NADA" /* NADA */) return;
    if (acao.tipo === "PONTOS_EXTRA" /* PONTOS_EXTRA */ && efeitoOriginario) {
      j.efeitosAtivos.push(efeitoOriginario);
      return;
    }
    switch (acao.tipo) {
      case "DOBRAR_SLOTS" /* DOBRAR_SLOTS */:
        j.trilhas["Amarelo" /* AMARELO */].maxSementes = 8;
        j.trilhas["Verde" /* VERDE */].maxSementes = 6;
        break;
      case "MIGRAR" /* MIGRAR */:
        for (const cor of Object.values(Cor)) {
          const t = oponente.trilhas[cor];
          if (t.animais.length > 0) {
            const an = t.animais.pop();
            j.trilhas[an.cor].animais.push(an);
            break;
          }
        }
        break;
      case "PLANTAR_SEMENTE" /* PLANTAR_SEMENTE */:
        for (let i = 0; i < acao.quantidade; i++) {
          const corS = ["Amarelo" /* AMARELO */, "Verde" /* VERDE */, "Azul" /* AZUL */, "Preto" /* PRETO */].find((c) => this.podePlantarSemente(j, c));
          if (corS) j.trilhas[corS].sementes++;
        }
        break;
      case "POSICIONAR" /* POSICIONAR */:
        const fonte = acao.origem === "OBSERVATORIO" ? this.observatorio.flat() : this.deck;
        const matches = fonte.filter((an) => {
          const matchAlvo = acao.alvos?.length ? acao.alvos.some((al) => an.classe.toLowerCase().includes(al) || al === "polinizador" && an.isPolinizador || al === "dispersor" && an.isDispersor || al === "predador" && an.isPredador || al === "presa" && an.isPresa) : true;
          const matchCor = acao.corAlvo === "QUALQUER" || an.cor === acao.corAlvo;
          return matchAlvo && matchCor && j.getSementesTotais(an.cor) >= an.numero;
        }).sort((a, b) => j.calcularGanhoPotencial(b) - j.calcularGanhoPotencial(a));
        if (matches.length > 0) {
          const an = matches[0];
          if (acao.origem === "OBSERVATORIO") this.removerDoObservatorio(fonte.indexOf(an));
          else this.deck.splice(this.deck.indexOf(an), 1);
          j.trilhas[an.cor].animais.push(an);
          this.executarAcaoExtra(j, oponente, an.acao, profundidade + 1);
        }
        break;
      case "PREDAR" /* PREDAR */:
        let predado = null;
        for (const cor of Object.values(Cor)) {
          const t = oponente.trilhas[cor];
          const pIdx = t.animais.findIndex((an) => acao.alvos?.some((al) => an.classe.toLowerCase().includes(al) || al === "presa" && an.isPresa));
          if (pIdx !== -1) {
            predado = t.animais.splice(pIdx, 1)[0];
            break;
          }
        }
        if (predado) this.observatorio[Math.floor(Math.random() * 4)].push(predado);
        break;
    }
  }
  podePlantarSemente(j, cor) {
    const ordem = ["Amarelo" /* AMARELO */, "Verde" /* VERDE */, "Azul" /* AZUL */, "Preto" /* PRETO */];
    const idx = ordem.indexOf(cor);
    const s = j.trilhas[cor].sementes;
    const max = j.trilhas[cor].maxSementes;
    return s < max && (idx === 0 || j.trilhas[ordem[idx - 1]].sementes >= s + 1);
  }
  podePlantarMuda(j) {
    const totalMudas = Object.values(j.trilhas).reduce((acc, t) => acc + t.mudas.length, 0);
    return totalMudas < 2 && this.mudas.length > 0;
  }
  removerDoObservatorio(idx) {
    let count = 0;
    for (let i = 0; i < 4; i++) {
      if (idx < count + this.observatorio[i].length) return this.observatorio[i].splice(idx - count, 1)[0];
      count += this.observatorio[i].length;
    }
  }
  simularPartida() {
    const p1 = new Jogador(0);
    const p2 = new Jogador(1, this.pontosBonusP2);
    const jogadores = [p1, p2];
    this.distribuirSementesIniciais(p1, 4);
    this.distribuirSementesIniciais(p2, 4);
    let turno = 0;
    while (true) {
      const j = jogadores[turno % 2];
      const oponente = jogadores[(turno + 1) % 2];
      let agiu = false;
      const opcoesC = [];
      for (let i = 0; i < 4; i++) {
        const topo = this.observatorio[i][this.observatorio[i].length - 1];
        if (topo && j.getSementesTotais(topo.cor) >= topo.numero)
          opcoesC.push({ an: topo, pilha: i, ganho: j.calcularGanhoPotencial(topo) });
      }
      if (opcoesC.length > 0) {
        opcoesC.sort((a, b) => b.ganho - a.ganho);
        const esc = opcoesC[0];
        this.observatorio[esc.pilha].pop();
        j.trilhas[esc.an.cor].animais.push(esc.an);
        if (this.observatorio[esc.pilha].length === 0 && this.deck.length > 0) this.observatorio[esc.pilha].push(this.deck.pop());
        this.executarAcaoExtra(j, oponente, esc.an.acao);
        agiu = true;
      }
      if (!agiu && this.deck.length >= 2) {
        const c1 = this.deck.pop(), c2 = this.deck.pop();
        if (j.getSementesTotais(c1.cor) >= c1.numero) {
          j.trilhas[c1.cor].animais.push(c1);
          this.executarAcaoExtra(j, oponente, c1.acao);
          this.observatorio[0].push(c2);
        } else if (j.getSementesTotais(c2.cor) >= c2.numero) {
          j.trilhas[c2.cor].animais.push(c2);
          this.executarAcaoExtra(j, oponente, c2.acao);
          this.observatorio[0].push(c1);
        } else {
          this.observatorio[0].push(c1);
          this.observatorio[1].push(c2);
        }
        agiu = true;
      }
      if (!agiu && j.efeitosAtivados < 2) {
        const eIdx = this.poolEfeitos.findIndex((e) => !e.usada);
        if (eIdx !== -1) {
          const efeito = this.poolEfeitos[eIdx];
          efeito.usada = true;
          j.efeitosAtivados++;
          this.executarAcaoExtra(j, oponente, efeito.acao, 0, efeito);
          agiu = true;
        }
      }
      if (!agiu && this.podePlantarMuda(j)) {
        const m = this.mudas.pop();
        const corAlvo = ["Preto" /* PRETO */, "Azul" /* AZUL */, "Verde" /* VERDE */, "Amarelo" /* AMARELO */].find((c) => j.trilhas[c].mudas.length === 0);
        if (corAlvo) {
          j.trilhas[corAlvo].mudas.push(m);
          this.executarAcaoExtra(j, oponente, m.acao);
          agiu = true;
        }
      }
      if (!agiu) {
        const corS = ["Amarelo" /* AMARELO */, "Verde" /* VERDE */, "Azul" /* AZUL */, "Preto" /* PRETO */].find((c) => this.podePlantarSemente(j, c));
        if (corS) {
          j.trilhas[corS].sementes++;
          agiu = true;
        }
      }
      if (!agiu) break;
      turno++;
    }
    return jogadores;
  }
};
function parseCSV(f, m) {
  const c = fs.readFileSync(f, "utf-8");
  return c.split("\n").filter((l) => l.trim() !== "").slice(1).map((l) => m(parseCSVLine(l)));
}
var animaisRaw = parseCSV("animais.csv", (r) => ({
  numero: parseInt(r[0]),
  cor: r[1],
  nome: r[2],
  classe: r[4],
  bonusSementes: parseInt(r[5] || "0"),
  isPresa: (r[10] || "").toUpperCase() === "TRUE",
  isPredador: (r[11] || "").toUpperCase() === "TRUE",
  isPolinizador: (r[12] || "").toUpperCase() === "TRUE",
  isDispersor: (r[13] || "").toUpperCase() === "TRUE",
  acao: mapearTextoParaAcao(r[7] || "")
}));
var mudasRaw = parseCSV("mudas.csv", (r) => ({ nome: r[0], bonusSementes: parseInt(r[1].replace("+", "")), acao: mapearTextoParaAcao(r[2] || "") }));
var efeitosRaw = parseCSV("efeitos.csv", (r) => ({ descricao: r[0], usada: false, acao: mapearTextoParaAcao(r[0]) }));
function rodarFinal() {
  let v1 = 0, v2 = 0, emp = 0;
  const statsUso = /* @__PURE__ */ new Map();
  for (let i = 0; i < 1e4; i++) {
    const engine = new Engine({ animais: animaisRaw, mudas: mudasRaw, efeitos: efeitosRaw }, 2);
    const [j1, j2] = engine.simularPartida();
    const p1 = j1.calcularPontos(), p2 = j2.calcularPontos();
    if (p1 > p2) v1++;
    else if (p2 > p1) v2++;
    else emp++;
    [j1, j2].forEach((j) => {
      j.trilhas["Amarelo" /* AMARELO */].animais.forEach((an) => {
        if (an.numero >= 10) statsUso.set(an.nome, (statsUso.get(an.nome) || 0) + 1);
      });
    });
  }
  console.log(`=== SIMULA\xC7\xC3O COM NOVOS \xCDCONES DE SEMENTE (B\xD4NUS P2:2) ===`);
  console.log(`Vit\xF3rias P1: ${(v1 / 1e4 * 100).toFixed(1)}% | Vit\xF3rias P2: ${(v2 / 1e4 * 100).toFixed(1)}%`);
  console.log("\nUso de Animais Amarelos de Elite (N\xEDvel 10+):");
  const sorted = [...statsUso.entries()].sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) console.log("- Nenhum animal amarelo 10+ foi jogado.");
  else sorted.forEach(([nome, qtd]) => console.log(`- ${nome}: ${(qtd / 1e4).toFixed(4)} vezes/partida`));
}
rodarFinal();
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Cor,
  TipoAcao
});
