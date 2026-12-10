import * as fs from 'fs';

// --- CONSTANTES E TIPOS ---

export enum Cor {
    AMARELO = 'Amarelo', VERDE = 'Verde', AZUL = 'Azul', PRETO = 'Preto'
}

export enum TipoAcao {
    PLANTAR_SEMENTE = 'PLANTAR_SEMENTE', REMOVER_SEMENTE = 'REMOVER_SEMENTE',
    POSICIONAR = 'POSICIONAR', PREDAR = 'PREDAR', COMPRAR = 'COMPRAR',
    MIGRAR = 'MIGRAR', PONTOS_EXTRA = 'PONTOS_EXTRA', DOBRAR_SLOTS = 'DOBRAR_SLOTS',
    AROEIRA = 'AROEIRA', JATOBA = 'JATOBA', QUALQUER_OBSERVATORIO = 'QUALQUER_OBSERVATORIO',
    JOGAR_EFEITO = 'JOGAR_EFEITO', NADA = 'NADA'
}

interface AcaoExtra {
    tipo: TipoAcao; quantidade: number; alvos?: string[];
    corAlvo?: Cor | 'QUALQUER';
}

const LIMITE_CADEIA = 200;

const MULTIPLICADORES = { [Cor.AMARELO]: 1, [Cor.VERDE]: 2, [Cor.AZUL]: 3, [Cor.PRETO]: 4 };

interface Animal {
    numero: number; cor: Cor; nome: string; classe: string; 
    bonusSementes: number; // Agora suporta múltiplos ícones (0, 1, 2, etc)
    isPresa: boolean; isPredador: boolean; isPolinizador: boolean; isDispersor: boolean;
    acao: AcaoExtra;
}

interface Muda { nome: string; bonusSementes: number; acao: AcaoExtra; }
interface Efeito { descricao: string; acao: AcaoExtra; usada: boolean; }

// --- PARSER ---

function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(cur.trim());
            cur = "";
        } else {
            cur += char;
        }
    }
    result.push(cur.trim());
    return result;
}

function mapearTextoParaAcao(texto: string): AcaoExtra {
    const t = (texto || "").toLowerCase();
    const acao: AcaoExtra = { tipo: TipoAcao.NADA, quantidade: 0 };
    if (!t || t === "nenhuma") return acao;

    // Efeitos explícitos têm prioridade sobre palavras genéricas como
    // "posicionar" ou "sementes" no texto da mesma carta.
    if (/^comprar uma carta\b/.test(t)) return { tipo: TipoAcao.COMPRAR, quantidade: 1 };
    if (t.startsWith("escolha qualquer animal do observatório"))
        return { tipo: TipoAcao.QUALQUER_OBSERVATORIO, quantidade: 1 };
    if (t.startsWith("jogar uma carta de efeito"))
        return { tipo: TipoAcao.JOGAR_EFEITO, quantidade: 1 };
    if (/\b(?:uma (?:das )?pilha(?:s)?|uma das pilhas) do observatório\b/.test(t))
        return { tipo: TipoAcao.AROEIRA, quantidade: 1 };
    if (/\b(?:as )?(?:próximas (?:quatro|4)|(?:quatro|4) próximas) cartas do baralho\b/.test(t))
        return { tipo: TipoAcao.JATOBA, quantidade: 1 };

    if (t.includes("dobrar slot") || t.includes("aumentar dois slots")) {
        acao.tipo = TipoAcao.DOBRAR_SLOTS;
        return acao;
    }
    if (t.includes("ponto de vitória")) {
        acao.tipo = TipoAcao.PONTOS_EXTRA;
        return acao;
    }
    if (t.includes("semente") || t.includes("plantar")) {
        acao.tipo = t.includes("remover") || t.includes("come") ? TipoAcao.REMOVER_SEMENTE : TipoAcao.PLANTAR_SEMENTE;
        acao.quantidade = t.includes("3") ? 3 : 1;
        return acao;
    }
    if (t.includes("posicionar") || t.includes("escolher") || t.includes("atrair")) {
        acao.tipo = TipoAcao.POSICIONAR;
        acao.quantidade = 1;
        const alvos = ["inseto", "ave", "mamífero", "anfíbio", "réptil", "peixe", "polinizador", "dispersor", "predador", "presa"];
        const textoSemAcento = t.normalize("NFD").replace(/\p{M}/gu, "");
        acao.alvos = alvos.filter(a => textoSemAcento.includes(a.normalize("NFD").replace(/\p{M}/gu, "")));
        acao.corAlvo = t.includes("amarelo") ? Cor.AMARELO : t.includes("verde") ? Cor.VERDE : t.includes("azul") ? Cor.AZUL : t.includes("preto") ? Cor.PRETO : 'QUALQUER';
        return acao;
    }
    if (t.includes("predar")) {
        acao.tipo = TipoAcao.PREDAR;
        acao.quantidade = t.includes("2") ? 2 : 1;
        acao.alvos = t.includes("presa") ? ["presa"] : ["inseto"];
        acao.corAlvo = t.includes("azul") ? Cor.AZUL : t.includes("verde") ? Cor.VERDE : 'QUALQUER';
        return acao;
    }
    if (t.includes("migrar")) {
        acao.tipo = TipoAcao.MIGRAR;
        return acao;
    }
    return acao;
}

// --- JOGADOR ---

class Jogador {
    id: number;
    trilhas: Record<Cor, { sementes: number, animais: Animal[], mudas: Muda[], maxSementes: number }>;
    efeitosAtivos: Efeito[] = [];
    // Mantido para compatibilidade com os diagnósticos; a regra usa efeitosAtivos.length.
    efeitosAtivados: number = 0;
    pontosBonusManual: number = 0;
    
    constructor(id: number, pontosBonus: number = 0) {
        this.id = id;
        this.pontosBonusManual = pontosBonus;
        this.trilhas = {
            [Cor.AMARELO]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
            [Cor.VERDE]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
            [Cor.AZUL]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 },
            [Cor.PRETO]: { sementes: 0, animais: [], mudas: [], maxSementes: 4 }
        };
    }

    getSementesTotais(cor: Cor): number {
        const t = this.trilhas[cor];
        return t.sementes + t.animais.reduce((acc, an) => acc + an.bonusSementes, 0) + 
               t.mudas.reduce((acc, m) => acc + m.bonusSementes, 0);
    }

    getMaiorSequencia(cor: Cor): number {
        const nums = this.trilhas[cor].animais.map(a => a.numero).sort((a, b) => a - b);
        let seqMax = 0, seqAtual = 0;
        for (let i = 0; i < nums.length; i++) {
            if (i > 0 && nums[i] === nums[i-1] + 1) seqAtual++;
            else seqAtual = 1;
            seqMax = Math.max(seqMax, seqAtual);
        }
        return seqMax >= 2 ? seqMax : 0;
    }

    getMaiorSequenciaGlobal(): number {
        return Math.max(...Object.values(Cor).map(cor => this.getMaiorSequencia(cor as Cor)));
    }

    calcularGanhoPotencial(animal: Animal): number {
        const t = this.trilhas[animal.cor];
        const atualMaior = t.animais.reduce((m, a) => Math.max(m, a.numero), 0);
        const ganhoMaior = Math.max(0, animal.numero - atualMaior) * MULTIPLICADORES[animal.cor];
        const seqAntes = this.getMaiorSequenciaGlobal();
        const backup = t.animais;
        t.animais = [...backup, animal];
        const seqDepois = this.getMaiorSequenciaGlobal();
        t.animais = backup;
        return ganhoMaior + (seqDepois - seqAntes);
    }

    calcularPontos(): number {
        let total = this.pontosBonusManual;
        const todosAnimais = Object.values(this.trilhas).flatMap(t => t.animais);

        for (const cor of Object.values(Cor)) {
            const t = this.trilhas[cor as Cor];
            total += t.sementes;
            const maior = t.animais.reduce((m, a) => Math.max(m, a.numero), 0);
            total += maior * MULTIPLICADORES[cor as Cor];
        }
        // A sequência vale uma única vez: a maior sequência de uma única trilha.
        total += this.getMaiorSequenciaGlobal();

        for (const e of this.efeitosAtivos) {
            const d = e.descricao.toLowerCase();
            if (d.includes("ponto de vitória para cada presa")) total += todosAnimais.filter(a => a.isPresa).length;
            if (d.includes("ponto de vitória para cada predador")) total += todosAnimais.filter(a => a.isPredador).length;
            if (d.includes("um ponto de vitória para cada dispersor + um ponto para cada polinizador")) {
                total += todosAnimais.filter(a => a.isDispersor || a.isPolinizador).length;
            }
            if (d.includes("dois pontos de vitória para cada dispersor")) total += todosAnimais.filter(a => a.isDispersor).length * 2;
            if (d.includes("três pontos de vitória para cada polinizador")) total += todosAnimais.filter(a => a.isPolinizador).length * 3;
            if (d.includes("um ponto de vitória para cada mamífero")) total += todosAnimais.filter(a => a.classe.toLowerCase().includes("mamífero")).length;
            if (d.includes("um ponto de vitória para cada inseto e um ponto de vitória para cada réptil")) {
                total += todosAnimais.filter(a => a.classe.toLowerCase().includes("inseto") || a.classe.toLowerCase().includes("réptil")).length;
            }
        }
        return total;
    }
}

// --- ENGINE ---

class Engine {
    deck: Animal[]; mudas: Muda[]; efeitos: Efeito[];
    observatorio: Animal[][] = [[], [], [], []];
    poolEfeitos: Efeito[] = [];
    pontosBonusP2: number;

    constructor(dados: { animais: Animal[], mudas: Muda[], efeitos: Efeito[] }, pontosBonusP2: number) {
        this.deck = embaralhar([...dados.animais]);
        // Em 2 jogadores, ficam disponíveis exatamente 2 mudas por pessoa.
        this.mudas = embaralhar([...dados.mudas]).slice(0, 4);
        // Cada partida recebe seus próprios objetos de efeito e suas próprias flags.
        this.efeitos = embaralhar(dados.efeitos.map(e => ({
            ...e,
            usada: false,
            acao: { ...e.acao, alvos: e.acao.alvos ? [...e.acao.alvos] : undefined }
        })));
        this.pontosBonusP2 = pontosBonusP2;
        for (let i = 0; i < 4; i++) if (this.deck.length > 0) this.observatorio[i].push(this.deck.pop()!);
        for (let i = 0; i < 4; i++) if (this.efeitos.length > 0) this.poolEfeitos.push(this.efeitos.pop()!);
    }

    distribuirSementesIniciais(j: Jogador, total: number) {
        let restantes = total;
        const trilhas = [Cor.AMARELO, Cor.VERDE, Cor.AZUL, Cor.PRETO];
        while (restantes > 0) {
            for (let i = 0; i < trilhas.length; i++) {
                const cor = trilhas[i];
                const sEsquerda = i === 0 ? j.trilhas[cor].maxSementes : j.trilhas[trilhas[i-1]].sementes;
                if (restantes > 0 && j.trilhas[cor].sementes < sEsquerda && j.trilhas[cor].sementes < j.trilhas[cor].maxSementes) {
                    if (Math.random() > 0.4 || i === 0) { j.trilhas[cor].sementes++; restantes--; }
                }
            }
        }
    }

    executarAcaoExtra(j: Jogador, oponente: Jogador, acao: AcaoExtra, profundidade = 0, efeitoOriginario?: Efeito) {
        // O manual não limita o encadeamento. Cada passo consome uma carta, uma
        // semente ou um efeito, então a cadeia termina; o limite só acusa um laço.
        if (profundidade > LIMITE_CADEIA) throw new Error("cadeia de ações extras não terminou");
        if (acao.tipo === TipoAcao.NADA) return;
        
        if (acao.tipo === TipoAcao.PONTOS_EXTRA && efeitoOriginario) {
            // A carta já foi registrada por ativarEfeito; não a conte duas vezes.
            return;
        }

        switch (acao.tipo) {
            case TipoAcao.DOBRAR_SLOTS:
                j.trilhas[Cor.AMARELO].maxSementes = 8;
                j.trilhas[Cor.VERDE].maxSementes = 6;
                break;

            case TipoAcao.MIGRAR: {
                // O bot escolhe, entre os animais que cumprem a condição de sementes,
                // o que mais aumenta a diferença de placar.
                const elegiveis = Object.values(Cor).flatMap(cor => oponente.trilhas[cor].animais
                    .filter(an => j.getSementesTotais(an.cor) >= an.numero));
                const migrado = melhorPor(elegiveis, an =>
                    perdaAoRemover(oponente, an) + ganhoAoReceber(j, an));
                if (migrado) {
                    const t = oponente.trilhas[migrado.cor].animais;
                    t.splice(t.indexOf(migrado), 1);
                    j.trilhas[migrado.cor].animais.push(migrado);
                }
                break;
            }

            case TipoAcao.PLANTAR_SEMENTE:
                for (let i = 0; i < acao.quantidade; i++) {
                    const corS = [Cor.AMARELO, Cor.VERDE, Cor.AZUL, Cor.PRETO].find(c => this.podePlantarSemente(j, c));
                    if (corS) j.trilhas[corS].sementes++;
                }
                break;

            case TipoAcao.POSICIONAR: {
                const an = this.retirarTopoElegivel(j, animal => {
                    const matchAlvo = !acao.alvos?.length || acao.alvos.some(al =>
                        (animal.classe ?? '').toLowerCase().includes(al) ||
                        (al === 'polinizador' && animal.isPolinizador) ||
                        (al === 'dispersor' && animal.isDispersor) ||
                        (al === 'predador' && animal.isPredador) ||
                        (al === 'presa' && animal.isPresa));
                    return matchAlvo && (!acao.corAlvo || acao.corAlvo === 'QUALQUER' || animal.cor === acao.corAlvo);
                });
                if (an) this.posicionarAnimal(j, oponente, an, profundidade);
                break;
            }

            case TipoAcao.COMPRAR: {
                const an = this.deck.pop();
                if (an) {
                    if (j.getSementesTotais(an.cor) >= an.numero) this.posicionarAnimal(j, oponente, an, profundidade);
                    else this.observatorio[0].push(an);
                }
                break;
            }

            case TipoAcao.QUALQUER_OBSERVATORIO: {
                const candidatos = this.observatorio.flatMap((pilha, numPilha) =>
                    pilha.map((animal, indice) => ({ animal, indice, numPilha })));
                const escolhido = this.escolherMelhorAnimal(j, candidatos);
                if (escolhido) {
                    const [animal] = this.observatorio[escolhido.numPilha].splice(escolhido.indice, 1);
                    this.posicionarAnimal(j, oponente, animal, profundidade);
                }
                break;
            }

            case TipoAcao.JOGAR_EFEITO:
                this.ativarEfeito(j, oponente, profundidade + 1);
                break;

            case TipoAcao.AROEIRA:
                this.executarAroeira(j, oponente, profundidade);
                break;

            case TipoAcao.JATOBA:
                this.executarJatoba(j, oponente, profundidade);
                break;

            case TipoAcao.PREDAR: {
                const candidatos = Object.values(Cor)
                    .filter(cor => !acao.corAlvo || acao.corAlvo === 'QUALQUER' || acao.corAlvo === cor)
                    .flatMap(cor => oponente.trilhas[cor].animais
                        .filter(an => acao.alvos?.some(alvo => alvo === 'presa'
                            ? an.isPresa
                            : an.classe.trim().toLowerCase() === alvo))
                        .map(an => ({ cor, an })));
                // Se faltarem alvos válidos, resolva apenas com os disponíveis.
                // O bot escolhe, um por vez, o alvo que mais tira pontos do adversário.
                for (let n = 0; n < acao.quantidade && candidatos.length > 0; n++) {
                    const alvo = melhorPor(candidatos, c => perdaAoRemover(oponente, c.an))!;
                    candidatos.splice(candidatos.indexOf(alvo), 1);
                    const { cor, an } = alvo;
                    const trilha = oponente.trilhas[cor].animais;
                    trilha.splice(trilha.indexOf(an), 1);
                    // O bot mantém sua política de escolher qualquer pilha.
                    this.observatorio[Math.floor(Math.random() * this.observatorio.length)].push(an);
                }
                break;
            }
        }
    }

    private retirarTopoElegivel(j: Jogador, filtro: (animal: Animal) => boolean = () => true): Animal | undefined {
        const candidatos = this.observatorio.flatMap((pilha, indice) => {
            const animal = pilha[pilha.length - 1];
            return animal && filtro(animal) ? [{ animal, indice }] : [];
        });
        const escolhido = this.escolherMelhorAnimal(j, candidatos);
        // Não repõe a pilha do baralho mesmo se ela esvaziar.
        return escolhido ? this.observatorio[escolhido.indice].pop() : undefined;
    }

    atrairDoObservatorio(j: Jogador, oponente: Jogador): boolean {
        const animal = this.retirarTopoElegivel(j);
        if (!animal) return false;
        j.trilhas[animal.cor].animais.push(animal);
        this.executarAcaoExtra(j, oponente, animal.acao);
        return true;
    }

    private posicionarAnimal(j: Jogador, oponente: Jogador, animal: Animal, profundidade: number) {
        j.trilhas[animal.cor].animais.push(animal);
        this.executarAcaoExtra(j, oponente, animal.acao, profundidade + 1);
    }

    private escolherMelhorAnimal<T extends { animal: Animal, indice: number }>(j: Jogador, candidatos: T[]) {
        return candidatos
            .filter(c => j.getSementesTotais(c.animal.cor) >= c.animal.numero)
            .sort((a, b) => j.calcularGanhoPotencial(b.animal) - j.calcularGanhoPotencial(a.animal))[0];
    }

    private executarAroeira(j: Jogador, oponente: Jogador, profundidade: number) {
        // Escolhe a pilha usando só seu tamanho, que é público. Só então
        // escolhe o animal dentro dela. Esta restrição vale somente para o efeito especial.
        const pilha = this.observatorio.reduce<Animal[]>((melhor, atual) =>
            atual.length > melhor.length ? atual : melhor, []);
        const escolhido = this.escolherMelhorAnimal(j,
            pilha.map((animal, indice) => ({ animal, indice })));
        if (!escolhido) return;
        const animal = pilha.splice(escolhido.indice, 1)[0];
        this.posicionarAnimal(j, oponente, animal, profundidade);
    }

    private executarJatoba(j: Jogador, oponente: Jogador, profundidade: number) {
        // O topo é o fim do array. Só os quatro cartões superiores entram na consulta.
        const inicio = Math.max(0, this.deck.length - 4);
        const candidatos: { animal: Animal, indice: number }[] = [];
        for (let indice = inicio; indice < this.deck.length; indice++) {
            candidatos.push({ animal: this.deck[indice], indice });
        }
        const escolhido = this.escolherMelhorAnimal(j, candidatos);
        if (!escolhido) return;
        const animal = this.deck.splice(escolhido.indice, 1)[0];
        this.posicionarAnimal(j, oponente, animal, profundidade);
    }

    revelarAnimais(j: Jogador, oponente: Jogador): boolean {
        if (this.deck.length === 0) return false;
        const reveladas: Animal[] = [this.deck.pop()!];
        if (this.deck.length > 0) reveladas.push(this.deck.pop()!);
        // Mantém a política anterior: o bot usa a primeira carta elegível.
        const escolhido = reveladas.findIndex(animal => j.getSementesTotais(animal.cor) >= animal.numero);
        if (escolhido !== -1) {
            const [animal] = reveladas.splice(escolhido, 1);
            j.trilhas[animal.cor].animais.push(animal);
            this.executarAcaoExtra(j, oponente, animal.acao);
            reveladas.forEach(animal => this.observatorio[0].push(animal));
        } else if (reveladas.length === 1) {
            // A ação continua válida quando resta uma única carta no baralho.
            this.observatorio[0].push(reveladas[0]);
        } else {
            this.observatorio[0].push(reveladas[0]);
            this.observatorio[1].push(reveladas[1]);
        }
        return true;
    }

    ativarEfeito(j: Jogador, oponente: Jogador, profundidade = 0): boolean {
        if (j.efeitosAtivos.length >= 2) return false;
        const eIdx = this.poolEfeitos.findIndex(e => !e.usada);
        if (eIdx === -1) return false;
        const efeito = this.poolEfeitos[eIdx];
        efeito.usada = true;
        j.efeitosAtivos.push(efeito);
        j.efeitosAtivados = j.efeitosAtivos.length;
        this.executarAcaoExtra(j, oponente, efeito.acao, profundidade, efeito);
        return true;
    }

    podePlantarSemente(j: Jogador, cor: Cor): boolean {
        const ordem = [Cor.AMARELO, Cor.VERDE, Cor.AZUL, Cor.PRETO];
        const idx = ordem.indexOf(cor);
        const s = j.trilhas[cor].sementes;
        const max = j.trilhas[cor].maxSementes;
        return s < max && (idx === 0 || j.trilhas[ordem[idx-1]].sementes >= s + 1);
    }

    podePlantarMuda(j: Jogador): boolean {
        const totalMudas = Object.values(j.trilhas).reduce((acc, t) => acc + t.mudas.length, 0);
        return totalMudas < 2 && this.mudas.length > 0;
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
            let agiu = this.atrairDoObservatorio(j, oponente);

            if (!agiu && this.deck.length > 0) {
                this.revelarAnimais(j, oponente);
                agiu = true;
            }

            if (!agiu && this.ativarEfeito(j, oponente)) agiu = true;

            if (!agiu && this.podePlantarMuda(j)) {
                const m = this.mudas.pop()!;
                const corAlvo = [Cor.PRETO, Cor.AZUL, Cor.VERDE, Cor.AMARELO].find(c => j.trilhas[c].mudas.length === 0);
                if (corAlvo) {
                    j.trilhas[corAlvo].mudas.push(m);
                    this.executarAcaoExtra(j, oponente, m.acao);
                    agiu = true;
                }
            }

            if (!agiu) {
                const corS = [Cor.AMARELO, Cor.VERDE, Cor.AZUL, Cor.PRETO].find(c => this.podePlantarSemente(j, c));
                if (corS) { j.trilhas[corS].sementes++; agiu = true; }
            }

            if (!agiu) break;
            turno++;
        }
        return jogadores;
    }
}

// Primeiro item de maior valor (empates ficam com o primeiro), ou undefined se vazio.
function melhorPor<T>(itens: T[], valor: (item: T) => number): T | undefined {
    let melhor: T | undefined, melhorValor = -Infinity;
    for (const item of itens) {
        const v = valor(item);
        if (v > melhorValor) { melhor = item; melhorValor = v; }
    }
    return melhor;
}

// Quantos pontos o jogador perderia se o animal saísse da trilha dele.
function perdaAoRemover(dono: Jogador, animal: Animal): number {
    const t = dono.trilhas[animal.cor].animais;
    const antes = dono.calcularPontos();
    const i = t.indexOf(animal);
    t.splice(i, 1);
    const depois = dono.calcularPontos();
    t.splice(i, 0, animal);
    return antes - depois;
}

// Quantos pontos o jogador ganharia se o animal entrasse na trilha dele.
function ganhoAoReceber(j: Jogador, animal: Animal): number {
    const t = j.trilhas[animal.cor].animais;
    const antes = j.calcularPontos();
    t.push(animal);
    const depois = j.calcularPontos();
    t.pop();
    return depois - antes;
}

function embaralhar<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

function parseCSV<T>(f: string, m: (r: string[]) => T): T[] {
    const c = fs.readFileSync(f, 'utf-8');
    return c.split('\n').filter(l => l.trim() !== '').slice(1).map(l => m(parseCSVLine(l)));
}

const animaisRaw = parseCSV<Animal>('animais.csv', r => ({
    numero: parseInt(r[0]), cor: r[1] as Cor, nome: r[2], classe: r[4],
    bonusSementes: parseInt(r[5] || "0"), 
    isPresa: (r[10] || "").toUpperCase() === 'TRUE',
    isPredador: (r[11] || "").toUpperCase() === 'TRUE',
    isPolinizador: (r[12] || "").toUpperCase() === 'TRUE',
    isDispersor: (r[13] || "").toUpperCase() === 'TRUE',
    acao: mapearTextoParaAcao(r[7] || "")
}));
const mudasRaw = parseCSV<Muda>('mudas.csv', r => ({ nome: r[0], bonusSementes: parseInt(r[1].replace('+', '')), acao: mapearTextoParaAcao(r[2] || "") }));
const efeitosRaw = parseCSV<Efeito>('efeitos.csv', r => ({ descricao: r[0], usada: false, acao: mapearTextoParaAcao(r[0]) }));

// EXECUÇÃO FINAL
function rodarFinal() {
    let v1 = 0, v2 = 0, emp = 0;
    const statsUso = new Map<string, number>();

    for (let i = 0; i < 10000; i++) {
        const engine = new Engine({ animais: animaisRaw, mudas: mudasRaw, efeitos: efeitosRaw }, 2);
        const [j1, j2] = engine.simularPartida();
        const p1 = j1.calcularPontos(), p2 = j2.calcularPontos();
        if (p1 > p2) v1++; else if (p2 > p1) v2++; else emp++;

        [j1, j2].forEach(j => {
            j.trilhas[Cor.AMARELO].animais.forEach(an => {
                if (an.numero >= 10) statsUso.set(an.nome, (statsUso.get(an.nome) || 0) + 1);
            });
        });
    }

    console.log(`=== SIMULAÇÃO COM NOVOS ÍCONES DE SEMENTE (BÔNUS P2:2) ===`);
    console.log(`Vitórias P1: ${((v1/10000)*100).toFixed(1)}% | Vitórias P2: ${((v2/10000)*100).toFixed(1)}%`);
    
    console.log("\nUso de Animais Amarelos de Elite (Nível 10+):");
    const sorted = [...statsUso.entries()].sort((a,b) => b[1] - a[1]);
    if (sorted.length === 0) console.log("- Nenhum animal amarelo 10+ foi jogado.");
    else sorted.forEach(([nome, qtd]) => console.log(`- ${nome}: ${(qtd/10000).toFixed(4)} vezes/partida`));
}

rodarFinal();
