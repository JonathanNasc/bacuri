# Bacuri - Geração de Cartas

Este projeto visa automatizar a geração de cartas para o jogo Bacuri, utilizando arquivos CSV para definições e um arquivo SVG como template.

## Objetivos
- Ler dados de `animais.csv` (e futuramente outros como `efeitos.csv` e `mudas.csv`).
- Manipular o arquivo `template.svg` para gerar versões individuais de cada carta.
- Exportar as cartas em formato SVG (e futuramente PNG/PDF).

## Fluxo de Trabalho
1. **Leitura de Dados:** O script lê o CSV de animais.
2. **Mapeamento de Camadas:** Identificação das camadas no SVG que correspondem aos elementos visuais (fundo, ícones, textos).
3. **Transformação:**
   - Alteração de textos (Nome, Nome Científico, Número).
   - Visibilidade de camadas (Cores de fundo, Naipes, Papéis Ecológicos).
4. **Geração:** Criação de um novo arquivo SVG para cada linha do CSV.

## Estrutura de Arquivos
- `gerador_de_cartas/`: Pasta contendo o script e recursos.
  - `animais.csv`: Dados dos animais.
  - `template.svg`: Template mestre em Inkscape SVG.
  - `gerador.js`: Script de processamento (Node.js).

## Convenções de Mapeamento (Dedução Inicial)
### Cores de Fundo (`frame_fundo_cores`)
- Amarelo: `fundo amarelo`
- Verde: `fundo verde`
- Azul: `fundo azul`
- Preto: `fundo preto`

### Naipes (`frame_naipe`)
- Amarelo: `frame_naipe_amarelo`
- Verde: `frame_naipe_verde`
- Azul: `frame_naipe_azul`
- Preto: `frame_naipe_cartas_preto`

### Papéis Ecológicos (`icones` e `papel_ecologico_1`)
- Polinizador: `polinizadores_2`
- Dispersor: `dispensores_2`
- Predador: `predador_2`
- Presa: `presa_2`

### Classes (`classe`)
- Inseto: `inseto`
- Peixe: `peixe`
- Réptil: `reptil`
- Anfíbio: `anfibio`
- Ave: `aves`
- Mamífero: `vaca`

### Ações Extras (`acao_extra`)
- "semente": `semente_extra`
- "remover": `-`
- "adicionar": `+`
- "carta de efeito": `carta_efeito`
- "carta de animal": `carta_animal`
- "observatório": `carta_observatório`

### Textos
- Nome: `tspan107`
- Nome Científico: `tspan596-2`
- Número: `tspan43`
