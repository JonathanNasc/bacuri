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
test("Aroeira só consulta a pilha escolhida, pode retirar debaixo do topo e não bagunça a ordem",()=>{const [e,j,o]=novo(); const a=animal(7), b=animal(2), c=animal(8), d=animal(4); e.observatorio=[[a,b,c],[d],[],[]]; j.trilhas[C.VERDE].sementes=4; e.executarAcaoExtra(j,o,acao(T.AROEIRA)); assert.deepEqual(e.observatorio[0],[a,c]); assert.deepEqual(e.observatorio[1],[d]); assert.equal(j.trilhas[C.VERDE].animais[0],b);});
test("Jatobá não vê a quinta carta e devolve as demais na mesma ordem",()=>{const [e,j,o]=novo(); const a=animal(4), b=animal(8), c=animal(2), d=animal(7), f=animal(6); e.deck=[a,b,c,d,f]; j.trilhas[C.VERDE].sementes=4; e.executarAcaoExtra(j,o,acao(T.JATOBA)); assert.deepEqual(e.deck,[a,b,d,f]); assert.equal(j.trilhas[C.VERDE].animais[0],c);});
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
test("efeitos de consultar uma pilha seguem a mesma regra da Aroeira", () => {
    const [e,j,o] = novo();
    const bloqueio=animal(7), enterrada=animal(2), outra=animal(4);
    e.observatorio=[[enterrada,bloqueio],[outra],[],[]];
    j.trilhas[C.VERDE].sementes=4;
    e.executarAcaoExtra(j,o,porNome("Vaga-lume").acao);
    assert.deepEqual(e.observatorio,[[bloqueio],[outra],[],[]]);
    assert.equal(j.trilhas[C.VERDE].animais[0],enterrada);
    assert.equal(efeitosRaw.find(efeito=>efeito.descricao.includes("uma das pilhas")).acao.tipo,T.AROEIRA);
});
test("carta de efeito que olha quatro segue a mesma regra do Jatobá", () => {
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
test("todos os textos equivalentes usam a rotina correspondente", () => {
    for (const animal of animaisRaw) {
        if (animal.acao.tipo===T.COMPRAR) assert.match(animal.nome,/^(Perereca-de-vidro|Tatu-galinha|Tamanduá-mirim)/);
    }
    assert.equal(animaisRaw.filter(carta=>carta.acao.tipo===T.COMPRAR).length,3);
    assert.equal(animaisRaw.filter(carta=>carta.acao.tipo===T.AROEIRA).length,4);
    assert.match(mudasRaw.find(carta=>carta.acao.tipo===T.AROEIRA).nome,/^Aroeira/);
    assert.match(mudasRaw.find(carta=>carta.acao.tipo===T.JATOBA).nome,/^Jatobá/);
});
