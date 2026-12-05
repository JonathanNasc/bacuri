# Relatório de Balanceamento - Kóga V3 (Simulação Monte Carlo)

Este relatório apresenta os resultados de 20.000 partidas simuladas (10.000 por rodada) utilizando um motor de jogo em TypeScript/JavaScript para validar o equilíbrio estratégico, handicap e utilidade das cartas.

---

## 📊 1. Resultados das Simulações

### Rodada 1: Handicap Padrão (+1 semente para P2)
*   **Configuração:** Jogador 1 (4 sementes) vs Jogador 2 (5 sementes).
*   **Vitórias P1:** 51.3%
*   **Vitórias P2:** 46.0%
*   **Empates:** 2.8%
*   **Insight:** O acesso antecipado ao Observatório pelo P1 supera a vantagem de 1 semente extra do P2.

### Rodada 2: Handicap Ajustado (+2 sementes para P2)
*   **Configuração:** Jogador 1 (4 sementes) vs Jogador 2 (6 sementes).
*   **Vitórias P1:** 49.6%
*   **Vitórias P2:** 47.3%
*   **Empates:** 3.0%
*   **Insight:** **Equilíbrio estatístico quase perfeito.** A diferença de ~2% entra na margem de variação natural das pilhas do Observatório.

---

## 🔍 2. Análise de Gargalos (Bottlenecks)

### Média de Sementes por Trilha (Fim de Jogo)
A média de sementes totais (plantadas + ícones) no fim da partida revela a maturidade de cada ecossistema:
*   **Amarelo:** 5.5 sementes
*   **Verde:** 4.7 sementes
*   **Azul:** 5.9 sementes
*   **Preto:** 6.0 sementes

**Observação:** A trilha **Verde** é a que menos se desenvolve, provavelmente por ser o "degrau" intermediário na regra da escada, enquanto os jogadores focam na **Azul (x3)** e **Preto (x4)** para maximizar pontos de multiplicador.

---

## ⚠️ 3. Cartas "Mortas" (Críticas para Revisão)

Identificamos 4 cartas que **nunca foram posicionadas** em nenhuma das 20.000 partidas. Todas pertencem à Trilha Amarela:

1.  **Beija-flor (Augastes lumachella):** Número 10 (Amarelo)
2.  **Lagarto pequeno (Heterodactylus lundii):** Número 12 (Amarelo)
3.  **Lagartixa (Hemidactylus mabouia):** Número 13 (Amarelo)
4.  **Rato-do-campo (Akodon cursor):** Número 13 (Amarelo)

**Diagnóstico:** Como a trilha amarela raramente passa de 6 sementes (média 5.5), cartas com custo 10+ são matematicamente impossíveis de jogar. Elas travam as pilhas do Observatório, prejudicando o fluxo do jogo.

---

## 💡 4. Recomendações de Design

1.  **Handicap Sugerido:** Adotar a regra de **+2 sementes** para o segundo jogador (P1: 4, P2: 6, P3: 8, etc.) para compensar a prioridade de escolha no Observatório.
2.  **Ajuste na Trilha Amarela:** Reduzir o custo (número) das cartas amarelas de elite (atualmente 10-14) para o intervalo de **5-7**. Isso permitirá que animais maiores da cor amarela entrem em jogo sem quebrar a regra da escada.
3.  **Revisão da Trilha Verde:** Avaliar se as cartas extras ou mudas poderiam dar um incentivo maior para a trilha verde, que atualmente é a menos "povoada" do jogo.

---

*Relatório gerado automaticamente via Simulador Bacuri-Kóga v3 em 08/03/2026.*
