const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm"), assert=require("node:assert/strict"), {test}=require("node:test");
const root=path.resolve(__dirname,"..");
const source=fs.readFileSync(path.join(root,"simulator.js"),"utf8").replace(/\nrodarFinal\(\);\s*$/,"\n");
let seed=19;
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const box=vm.createContext({Math:math,console,module:{exports:{}}, exports:{}, require:key=>key==="fs"?{...fs, readFileSync:(p,...args)=>fs.readFileSync(path.join(root,"gerador_de_cartas",p),...args)}:require(key)});
box.exports=box.module.exports;
vm.runInContext(source+'\nthis.api={Engine,Jogador,Cor,TipoAcao,animaisRaw,mudasRaw,efeitosRaw};',box);
const {Engine,Jogador,Cor:C,TipoAcao:T,animaisRaw,mudasRaw,efeitosRaw}=box.api;
const animal=(numero,cor=C.VERDE,bonusSementes=0)=>({numero,cor,bonusSementes,acao:{tipo:T.NADA,quantidade:0}});
const acao=tipo=>({tipo,quantidade:1});
const novo=(efeitos=[])=>[new Engine({animais:[],mudas:[],efeitos},0),new Jogador(0),new Jogador(1)];
test("só a maior sequência numa mesma trilha, mínimo de dois",()=>{const [,j]=novo(); j.trilhas[C.AMARELO].animais=[animal(1,C.AMARELO),animal(2,C.AMARELO),animal(3,C.AMARELO)]; j.trilhas[C.VERDE].animais=[animal(4),animal(5)]; assert.equal(j.calcularPontos(),16); j.trilhas[C.AMARELO].animais=[animal(3,C.AMARELO)]; assert.equal(j.calcularPontos(),15); j.trilhas[C.VERDE].animais=[animal(5)]; assert.equal(j.calcularPontos(),13);});
test("11 mudas no conjunto; quatro distintas por partida de duas pessoas",()=>{assert.equal(mudasRaw.length,11); const amostra=new Set(); for(let i=0;i<20;i++){const e=new Engine({animais:[],mudas:mudasRaw,efeitos:[]},0); assert.equal(e.mudas.length,4); assert.equal(new Set(e.mudas).size,4); e.mudas.forEach(m=>amostra.add(m.nome));} assert.equal(amostra.size,11);});
test("migração pela carta de efeito exige quatro sementes para animal nº 4",()=>{const def=[{descricao:"migração",usada:false,acao:acao(T.MIGRAR)}]; const [e,j,o]=novo(def); const b=animal(4,C.VERDE,2); j.trilhas[C.VERDE].sementes=3; o.trilhas[C.VERDE].animais=[b]; assert.equal(e.ativarEfeito(j,o),true); assert.equal(j.trilhas[C.VERDE].animais.length,0); assert.equal(o.trilhas[C.VERDE].animais[0],b); const [e2,j2,o2]=novo(def); j2.trilhas[C.VERDE].sementes=4; o2.trilhas[C.VERDE].animais=[b]; assert.equal(e2.ativarEfeito(j2,o2),true); assert.equal(j2.trilhas[C.VERDE].animais[0],b); assert.equal(o2.trilhas[C.VERDE].animais.length,0); assert.equal(def[0].usada,false);});
test("efeitos contam para o limite e o bônus só pontua uma vez",()=>{const def=Array.from({length:4},()=>({descricao:"um ponto de vitória para cada presa",usada:false,acao:acao(T.PONTOS_EXTRA)})); const [e,j,o]=novo(def); j.trilhas[C.VERDE].animais=[{...animal(1),isPresa:true}]; assert.equal(e.ativarEfeito(j,o),true); assert.equal(j.calcularPontos(),3); assert.equal(e.ativarEfeito(j,o),true); assert.equal(j.calcularPontos(),4); assert.equal(e.ativarEfeito(j,o),false); assert.equal(e.ativarEfeito(o,j),true); assert.ok(def.every(x=>!x.usada));});
test("a última carta pode ser posicionada ou ir ao observatório",()=>{for (let sementes of [3,4]){const [e,j,o]=novo(); const b=animal(4); e.deck=[b]; j.trilhas[C.VERDE].sementes=sementes; assert.equal(e.revelarAnimais(j,o),true); assert.equal(e.deck.length,0); assert.equal((sementes===4?j.trilhas[C.VERDE].animais:e.observatorio[0])[0],b); assert.equal(e.revelarAnimais(j,o),false);}});
test("Efeito especial de consultar uma pilha está restrito à pilha escolhida, pode retirar debaixo do topo e não bagunça a ordem",()=>{const [e,j,o]=novo(); const a=animal(7), b=animal(2), c=animal(8), d=animal(4); e.observatorio=[[a,b,c],[d],[],[]]; j.trilhas[C.VERDE].sementes=4; e.executarAcaoExtra(j,o,acao(T.AROEIRA)); assert.deepEqual(e.observatorio[0],[a,c]); assert.deepEqual(e.observatorio[1],[d]); assert.equal(j.trilhas[C.VERDE].animais[0],b);});
test("Efeito especial de olhar quatro não vê a quinta carta e devolve as demais na mesma ordem",()=>{const [e,j,o]=novo(); const a=animal(4), b=animal(8), c=animal(2), d=animal(7), f=animal(6); e.deck=[a,b,c,d,f]; j.trilhas[C.VERDE].sementes=4; e.executarAcaoExtra(j,o,acao(T.JATOBA)); assert.deepEqual(e.deck,[a,b,d,f]); assert.equal(j.trilhas[C.VERDE].animais[0],c);});
test("derivados têm as classes e os dispersores corrigidos",()=>{const obter=nome=>animaisRaw.find(a=>a.nome.startsWith(nome)); assert.equal(obter("Rato-do-campo").classe,"Mamífero"); assert.equal(obter("Lagarto pequeno").classe,"Réptil"); for(const n of ["Capivara","Lobo-guará","Cervo-do-pantanal"]) assert.equal(obter(n).isDispersor,true); assert.equal(efeitosRaw.length,12);});

const porNome = prefixo => animaisRaw.find(carta => carta.nome.startsWith(prefixo));
test("habilidade sem origem usa só o topo e respeita classe e sementes", () => {
    const [e,j,o] = novo();
    const aveEnterrada = {...animal(1), classe:"Ave"};
    const aveCara = {...animal(5), classe:"Ave"};
    const aveVisivel = {...animal(2), classe:"Ave"};
    const aveNoBaralho = {...animal(4), classe:"Ave"};
    const bloqueio = {...animal(3), classe:"Inseto"};
    j.trilhas[C.VERDE].sementes=4;
    e.observatorio=[[aveEnterrada,bloqueio],[aveCara],[aveVisivel],[]];
    e.deck=[aveNoBaralho];
    e.executarAcaoExtra(j,o,porNome("Peixe-lápis").acao);
    assert.deepEqual(e.observatorio,[[aveEnterrada,bloqueio],[aveCara],[],[]]);
    assert.deepEqual(e.deck,[aveNoBaralho]);
    assert.equal(j.trilhas[C.VERDE].animais[0],aveVisivel);
});
test("compra de uma carta nunca vasculha o baralho", () => {
    for (const sementes of [3,4]) {
        const [e,j,o] = novo();
        const carta = animal(4), deBaixo = animal(2);
        j.trilhas[C.VERDE].sementes=sementes;
        e.deck=[deBaixo,carta];
        e.executarAcaoExtra(j,o,porNome("Perereca-de-vidro").acao);
        assert.deepEqual(e.deck,[deBaixo]);
        assert.equal((sementes===4?j.trilhas[C.VERDE].animais:e.observatorio[0])[0],carta);
    }
});
test("efeito especial de pilha mantém seu escopo", () => {
    const [e,j,o] = novo();
    const bloqueio=animal(7), enterrada=animal(2), outra=animal(4);
    e.observatorio=[[enterrada,bloqueio],[outra],[],[]];
    j.trilhas[C.VERDE].sementes=4;
    e.executarAcaoExtra(j,o,efeitosRaw.find(efeito=>efeito.descricao.includes("uma das pilhas")).acao);
    assert.deepEqual(e.observatorio,[[bloqueio],[outra],[],[]]);
    assert.equal(j.trilhas[C.VERDE].animais[0],enterrada);
    assert.equal(efeitosRaw.find(efeito=>efeito.descricao.includes("uma das pilhas")).acao.tipo,T.AROEIRA);
});
test("carta de efeito que olha quatro continua separada", () => {
    const [e,j,o] = novo();
    const quinta=animal(4), a=animal(8), b=animal(2), c=animal(9), d=animal(6);
    e.deck=[quinta,a,b,c,d];
    j.trilhas[C.VERDE].sementes=4;
    const efeito=efeitosRaw.find(carta=>carta.descricao.includes("4 próximas"));
    e.executarAcaoExtra(j,o,efeito.acao);
    assert.deepEqual(e.deck,[quinta,a,c,d]);
    assert.equal(j.trilhas[C.VERDE].animais[0],b);
});
test("atração normal esvazia a pilha sem puxar do baralho", () => {
    const [e,j,o] = novo();
    const a=animal(2), b=animal(3);
    e.observatorio=[[a],[],[],[]];
    e.deck=[b];
    j.trilhas[C.VERDE].sementes=3;
    assert.equal(e.atrairDoObservatorio(j,o),true);
    assert.deepEqual(e.observatorio,[[],[],[],[]]);
    assert.deepEqual(e.deck,[b]);
    assert.equal(e.atrairDoObservatorio(j,o),false);
});
test("33 animais e 11 mudas: seis famílias, cinco cartas em cada uma salvo topo", () => {
    const counts={};
    for (const c of [...animaisRaw,...mudasRaw]) counts[c.acao.tipo]=(counts[c.acao.tipo]??0)+1;
    assert.deepEqual(counts,{NADA:1,PLANTAR_SEMENTE:5,QUALQUER_OBSERVATORIO:5,JOGAR_EFEITO:5,POSICIONAR:18,COMPRAR:5,PREDAR:5});
    assert.equal(porNome("Macaco-aranha").acao.tipo,T.COMPRAR);
    assert.equal(mudasRaw.find(c=>c.nome.startsWith("Jatobá")).acao.tipo,T.COMPRAR);
    assert.equal(mudasRaw.find(c=>c.nome.startsWith("Embaúba")).acao.tipo,T.JOGAR_EFEITO);
    assert.equal(efeitosRaw.filter(c=>c.acao.tipo===T.MIGRAR).length,1);
    assert.equal(efeitosRaw.filter(c=>c.acao.tipo===T.JATOBA).length,1);
});
test("qualquer animal: pode pegar enterrado em outra pilha, mas respeita sementes e ordem", () => {
    const [e,j,o]=novo();
    const primeiro=animal(2), alvo=animal(4), caro=animal(7), topo=animal(2);
    e.observatorio=[[primeiro,animal(9),animal(8),animal(6)],[alvo,caro,topo],[],[]];
    j.trilhas[C.VERDE].sementes=4;
    e.executarAcaoExtra(j,o,porNome("Vaga-lume").acao);
    assert.equal(j.trilhas[C.VERDE].animais[0],alvo);
    assert.deepEqual(e.observatorio[1],[caro,topo]);
    assert.equal(e.observatorio[0][0],primeiro);
});
test("ação extra joga a migração especial disponível sem repetir ou furar o limite", () => {
    const migracao=efeitosRaw.find(c=>c.acao.tipo===T.MIGRAR);
    const [e,j,o]=novo([migracao]);
    const a=animal(4), b=animal(2);
    j.trilhas[C.VERDE].sementes=4;
    o.trilhas[C.VERDE].animais=[a,b];
    const extra=mudasRaw.find(c=>c.nome.startsWith("Embaúba")).acao;
    e.executarAcaoExtra(j,o,extra);
    e.executarAcaoExtra(j,o,extra);
    assert.equal(j.efeitosAtivos.length,1);
    assert.equal(j.trilhas[C.VERDE].animais[0],a);
    assert.deepEqual(o.trilhas[C.VERDE].animais,[b]);
    const [e2,j2,o2]=novo([migracao]);
    j2.efeitosAtivos=[migracao,migracao];
    o2.trilhas[C.VERDE].animais=[a];
    j2.trilhas[C.VERDE].sementes=4;
    e2.executarAcaoExtra(j2,o2,extra);
    assert.equal(e2.poolEfeitos[0].usada,false);
    assert.deepEqual(o2.trilhas[C.VERDE].animais,[a]);
});

// Casos da auditoria de predação (2026-12-07): cartas retiradas voltam ao topo.
const montarPredacao = () => {
    const [e,j,o] = novo();
    const criar = (cor,classe,isPresa) => ({...animal(1,cor),classe,isPresa});
    const alvos = {
        presaAmarela:criar(C.AMARELO,"Ave",true),
        insetoVerde:criar(C.VERDE,"Inseto",false),
        naoPresaVerde:criar(C.VERDE,"Ave",false),
        presaVerde1:criar(C.VERDE,"Ave",true),
        presaVerde2:criar(C.VERDE,"Mamífero",true),
        presaVerde3:criar(C.VERDE,"Réptil",true),
        presaAzul:criar(C.AZUL,"Anfíbio",true),
    };
    for (const a of Object.values(alvos)) o.trilhas[a.cor].animais.push(a);
    const propria = criar(C.AMARELO,"Inseto",true);
    j.trilhas[C.AMARELO].animais.push(propria);
    const base = [0,1,2,3].map(() => animal(7));
    e.observatorio = base.map(a=>[a]);
    return {e,j,o,alvos,propria,base};
};
for (const [carta,quantidade,escolhiveis] of [
    ["Lagartixa",1,["insetoVerde"]],
    ["Lagarto pequeno",1,["insetoVerde"]],
    ["Lobo-guará",1,["presaVerde1","presaVerde2","presaVerde3"]],
    ["Onça-pintada",1,["presaAzul"]],
    ["Sucuri-verde",2,["presaVerde1","presaVerde2","presaVerde3"]],
]) {
    test(carta+": preda somente alvos válidos, na quantidade indicada",()=>{
        const {e,j,o,alvos,propria,base}=montarPredacao();
        const todos=Object.values(alvos);
        e.executarAcaoExtra(j,o,porNome(carta).acao);
        const restantes=Object.values(o.trilhas).flatMap(t=>t.animais);
        const retirados=todos.filter(a=>!restantes.includes(a));
        assert.equal(retirados.length,quantidade);
        assert.ok(retirados.every(a=>escolhiveis.some(nome=>alvos[nome]===a)));
        assert.equal(j.trilhas[C.AMARELO].animais[0],propria);
        const devolvidos=e.observatorio.flatMap((pilha,i)=>{
            assert.equal(pilha[0],base[i]);
            return pilha.slice(1);
        });
        assert.equal(devolvidos.length,quantidade);
        assert.ok(devolvidos.every(a=>retirados.includes(a)));
        assert.equal(new Set(devolvidos).size,quantidade);
    });
}
test("predação sem alvos válidos não altera trilha nem observatório",()=>{
    const {e,j,o,alvos,base}=montarPredacao();
    o.trilhas[C.AZUL].animais=[];
    e.executarAcaoExtra(j,o,porNome("Onça-pintada").acao);
    assert.equal(o.trilhas[C.AMARELO].animais[0],alvos.presaAmarela);
    assert.deepEqual(e.observatorio,base.map(a=>[a]));
});

test("Sucuri-verde preda a única presa verde válida quando falta uma segunda",()=>{
    const {e,j,o,alvos,propria,base}=montarPredacao();
    o.trilhas[C.VERDE].animais=[alvos.naoPresaVerde,alvos.presaVerde1];
    e.executarAcaoExtra(j,o,porNome("Sucuri-verde").acao);
    assert.deepEqual(o.trilhas[C.VERDE].animais,[alvos.naoPresaVerde]);
    assert.equal(o.trilhas[C.AMARELO].animais[0],alvos.presaAmarela);
    assert.equal(o.trilhas[C.AZUL].animais[0],alvos.presaAzul);
    assert.equal(j.trilhas[C.AMARELO].animais[0],propria);
    assert.deepEqual(e.observatorio.flatMap((pilha,i)=>{
        assert.equal(pilha[0],base[i]);
        return pilha.slice(1);
    }),[alvos.presaVerde1]);
});
test("baralho e efeitos são embaralhados de forma uniforme", () => {
    // Conta qual carta fica na base de cada pilha (posição 0, que a montagem não retira)
    // em muitas partidas. Com Fisher-Yates cada carta cai ali ~1/n das vezes; com
    // sort(() => Math.random() - 0.5) a distribuição fica muito concentrada.
    seed = 20261209;
    const partidas = 33000;
    const baseBaralho = new Map(), baseEfeitos = new Map();
    for (let i = 0; i < partidas; i++) {
        const e = new Engine({animais: animaisRaw, mudas: mudasRaw, efeitos: efeitosRaw}, 0);
        baseBaralho.set(e.deck[0].nome, (baseBaralho.get(e.deck[0].nome) || 0) + 1);
        baseEfeitos.set(e.efeitos[0].descricao, (baseEfeitos.get(e.efeitos[0].descricao) || 0) + 1);
    }
    for (const [contagem, cartas] of [[baseBaralho, animaisRaw.map(a => a.nome)], [baseEfeitos, efeitosRaw.map(x => x.descricao)]]) {
        const esperado = partidas / cartas.length;
        for (const carta of cartas) {
            const desvio = Math.abs((contagem.get(carta) || 0) - esperado) / esperado;
            assert.ok(desvio < 0.2, `${carta}: ${contagem.get(carta) || 0} vezes, esperado ~${Math.round(esperado)}`);
        }
    }
});
test("cadeias de ações extras não são cortadas por profundidade", () => {
    // Sete animais na mesma pilha, cada um com "posicionar um animal" sem filtro.
    // Atrair o topo deve encadear todos, pois o manual não limita o encadeamento.
    const [e,j,o] = novo();
    const encadeia = n => ({...animal(n), acao: {tipo: T.POSICIONAR, quantidade: 1, alvos: [], corAlvo: 'QUALQUER'}});
    const pilha = [1,2,3,4,5,6,7].map(encadeia);
    e.observatorio = [pilha.slice(), [], [], []];
    j.trilhas[C.VERDE].sementes = 4;
    j.trilhas[C.VERDE].mudas = [{nome: "teste", bonusSementes: 3, acao: {tipo: T.NADA, quantidade: 0}}];
    assert.equal(e.atrairDoObservatorio(j,o), true);
    assert.equal(j.trilhas[C.VERDE].animais.length, 7);
    assert.deepEqual(e.observatorio[0], []);
});
test("predação escolhe o alvo válido que mais tira pontos do adversário", () => {
    const [e,j,o] = novo();
    const presa = n => ({...animal(n), isPresa: true, classe: "Mamífero"});
    const pequena = presa(1), grande = presa(5);
    o.trilhas[C.VERDE].animais = [pequena, grande];
    e.executarAcaoExtra(j,o,porNome("Lobo-guará").acao);
    assert.deepEqual(o.trilhas[C.VERDE].animais, [pequena]);
    assert.ok(e.observatorio.some(pilha => pilha.includes(grande)));
});
test("migração escolhe o animal elegível que mais muda a diferença de placar", () => {
    const def=[{descricao:"migrar um animal de um adversario para sua trilha",usada:false,acao:acao(T.MIGRAR)}];
    const [e,j,o] = novo(def);
    const verde = animal(2, C.VERDE), azul = animal(3, C.AZUL);
    o.trilhas[C.VERDE].animais = [verde];
    o.trilhas[C.AZUL].animais = [azul];
    j.trilhas[C.VERDE].sementes = 4; j.trilhas[C.AZUL].sementes = 3;
    assert.equal(e.ativarEfeito(j,o), true);
    // A trilha azul de j é um array do contexto do simulador: compare tamanho e referência.
    assert.equal(j.trilhas[C.AZUL].animais.length, 1);
    assert.equal(j.trilhas[C.AZUL].animais[0], azul);
    assert.equal(j.trilhas[C.VERDE].animais.length, 0);
    assert.deepEqual(o.trilhas[C.VERDE].animais, [verde]);
    assert.deepEqual(o.trilhas[C.AZUL].animais, []);
});
