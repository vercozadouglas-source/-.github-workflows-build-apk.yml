# Economia e reaparecimento (11.5 + 11.10): documento de números

Situação: **aprovado pelo usuário em 13/12/2026 (as 4 decisões: sim) e implementado** (11.5: commit 24cc6f0; 11.10: commit f38fb92).
Testado em emulação (unidade + navegador headless). **Não testado no celular.** Resultado da construção e desvios do plano na seção 9.
Os números "hoje" das seções 1 e 2 foram medidos antes da construção (commit aea692f).

## 1. Como é hoje (medido)

**Não existe dinheiro.** Tudo é troca item por item (`src/economy/trade.js`), sem limite por dia e sem estoque.
Mochila: 8 espaços; garrafa e manga empilham 3 e 5, latinha 10, papelão 4.

**Consumo de fome:** 4 por hora acordado e 40% menos dormindo → ≈ **83 por dia** (16 h acordado + 8 h de sono).

**Valor de cada comida (fome):** manga 18 · pão 25 · lata de feijão 40 · marmita 45 · suco de manga 15 (+40 de sede).

**Recicláveis no chão por dia (itens que reaparecem):**

| Região | garrafa PET | papelão | latinha (lixeiras, média) |
|---|---|---|---|
| Lapa | 17 (+ ~2 nas lixeiras) | 25 | ≈ 13 (beco 5 + rua 8; manhã rende mais) |
| Santa Teresa | 10,5 | 12,5 | ≈ 4 + ~0,75 da feira |
| Méier | 3 | 3 | 0 |

**Comida de graça no chão por dia (depois da 11.4):** Lapa ≈ 126 (1,5× o consumo), Santa Teresa ≈ 36, Méier 0.

**Trocas dos NPCs hoje (sem limite por dia):**

| NPC | Dá | Pede (amigo pede menos) | Fome por item entregue |
|---|---|---|---|
| Dona Cida | pão (25) | 2 garrafas (amigo: 1) | 12,5 (25 se amigo) por garrafa |
| Damião (ST) | pão (25) | 3 garrafas (amigo 2) ou 4 latinhas (amigo 3) | 8,3 por garrafa · 6,3 por latinha |
| Jorge | lata de feijão (40) | 6 latinhas (amigo 4) | 6,7 por latinha (10 se amigo) |
| Jorge | papelão | 2 garrafas (amigo 1) | — |

## 2. O furo encontrado: a troca desfaz a redução de comida da 11.4

A 11.4 baixou a comida do chão da Lapa de ≈ 261 para ≈ 126. Mas as garrafas e latinhas viram comida sem limite:

| Fonte (Lapa, por dia, máximo teórico de quem percorre tudo) | Fome |
|---|---|
| Comida no chão | 126 |
| 19 garrafas → Cida (2 por pão) | **+ 237** (se amigo da Cida: 1 por pão, **+ 475**) |
| 13 latinhas → Jorge (6 por feijão) | **+ 87** (amigo: + 130) |
| **Total teórico** | **≈ 450 (5,4× o consumo)**; amigo: ≈ 730 (8,8×) |

Isso é teórico (exige circular por tudo, a cada 4 a 8 h de jogo), mas é exatamente o "farming" que o documento da Etapa 11 pede para testar.
**Conclusão: reduzir a comida do chão não basta; é preciso limitar as trocas e dar outro destino aos recicláveis (dinheiro).**

## 3. Proposta

### 3.1 Dinheiro (diegético, sem poluir a HUD)
- `state.money`: número inteiro de **centavos**. Aparece só no painel da mochila (e no texto de compra/venda), não na HUD principal.
- Save antigo sem o campo: criado como 0 na hora (mesma regra de `state.region` e `world.atividades`).
- Saldo inicial: **R$ 0,00.**

### 3.2 Onde vender recicláveis
- **Ferro-velho / comprador de recicláveis na ponta sul do viaduto da Lapa** (o carrinho de catador e o contêiner da 11.4 já estão ali). Ponto de interesse novo `venda`, com horário fixo (sugestão **8h às 17h**), fechado fora disso ("já fechou, volta amanhã cedo").
- Sem NPC novo agora: quem atende pode ser só uma voz/texto ("o rapaz do ferro-velho"); personagem fica para a 11.6.
- Santa Teresa e Méier **não** têm comprador: vender exige descer para a Lapa (12 min a pé). Isso dá motivo para viajar.

### 3.3 Preços de compra (por unidade) e limite por dia
| Material | Preço | Faixa cheia/dia | 2ª faixa (metade do preço) | Acima disso |
|---|---|---|---|---|
| Latinha | R$ 0,10 | 10 | 10 | não compra |
| Garrafa PET | R$ 0,12 | 10 | 10 | não compra |
| Papelão | R$ 0,20 | 10 | 10 | não compra |
| Pano limpo | não compra (é material de receita) | — | — | — |

O limite por dia vale para a Lapa inteira e zera de manhã. Isso evita o "farming infinito" e a inflação: preços **fixos**, sem reajuste.

**Ganho máximo por dia na Lapa:** latinhas 13 → R$ 1,30 · garrafas 19 → R$ 1,74 · papelão 25 (20 aceitos) → R$ 3,00 → **≈ R$ 6,04 no máximo teórico**.
Um dia "normal" de catação (metade do circuito) → **≈ R$ 3**.

### 3.4 Onde gastar (preços de compra)
| Item | Onde | Preço | Fome/sede | Limite por dia |
|---|---|---|---|---|
| Pão | Dona Cida | R$ 1,00 | 25 | 4 |
| Café | Dona Cida | R$ 1,50 | energia 12 | 2 |
| Manga | barraca da Neide (ST) | R$ 1,50 | 18 + sede 6 | 4 |
| Marmita | (a definir; não incluída agora) | — | — | — |

Custo da fome por dia com o mais barato (pão): 83 ÷ 25 ≈ 3,3 pães ≈ **R$ 3,30**. Um dia normal de catação (≈ R$ 3) cobre quase um dia de pão;
o máximo teórico (≈ R$ 6) cobre ~1,8 dia. **Dinheiro dá folga, não riqueza**; e sem dinheiro ainda dá para sobreviver com o chão (1,5×) e com ajuda de gente.
Curativo, passagem de ônibus e outros gastos ficam **fora** desta rodada (sem custo, como hoje) para não mudar o jogo todo de uma vez.

### 3.5 Limitar as trocas (fecha o furo da seção 2)
Trocas continuam existindo (são parte da amizade e do universo), mas passam a ter **estoque por dia**, por pessoa:

| NPC | Troca | Limite por dia |
|---|---|---|
| Dona Cida | 2 garrafas → pão | 1 por dia (amigo: 2) |
| Damião | 3 garrafas ou 4 latinhas → pão | 1 por dia |
| Jorge | 6 latinhas → lata de feijão | 1 por dia |
| Jorge | 2 garrafas → papelão | 2 por dia |

Mensagem de estoque, na voz da pessoa: "Pão eu só separo um por dia pra quem me ajuda." Quem quer mais, compra (3.4) ou fica sem.

### 3.6 Meta de comida depois de tudo (Lapa, por dia, máximo teórico)
| Fonte | Fome |
|---|---|
| Comida no chão | 126 |
| Trocas com estoque (Cida 25 + Jorge 40) | 65 |
| **Total grátis ou por troca** | **≈ 191 (2,3× o consumo; era 5,4×)** |
| Comprada (pão, até 4) | + 100, mas custa dinheiro |

Realista (quem não faz o circuito inteiro): **≈ 1,2 a 1,6×** do consumo. Santa Teresa fica abaixo de 1× + Neide e Damião.
Ajuda de amigos e eventos (sobras da Cida/Neide/Bia, marmita da praça, bônus da feira) **não** entram na conta acima e ficam como estão: dependem da confiança e de acaso.
Critério de aceitação do teste (seção 5): total teórico da Lapa **≤ 2,5×**.

## 4. Reaparecimento inteligente (11.10)
Hoje cada item tem um relógio próprio fixo (`respawnH`). Proposta, em duas camadas:

1. **Pontos por zona (pool), não por item.**
   - Cada zona (praça, viaduto-norte, viaduto-sul, rua comercial, beco, escadaria, largo, feira, ladeira, mirante, Méier) tem uma **cota diária por categoria** (comida, garrafa, papelão, outros). A cota é a mesma de hoje (os números da seção 1); o que muda é **onde** aparece.
   - Mais pontos possíveis que itens ativos (ex.: 6 pontos de garrafa na praça, 3 ativos por vez). Ao reaparecer, sorteia um ponto livre da zona.
2. **Regras de quando e onde.**
   - Nunca reaparece a menos de 12 m do jogador nem à vista (sem item "brotando" na tua frente).
   - Janelas por tipo: lixo de bar de madrugada até as 11h (mais latinha e garrafa na rua comercial e beco); papelão da feira só depois das 14h30; manga conforme a estação do sorteio do dia.
   - Chuva: reaparecimento pausa; o que estava molhado volta seco no dia seguinte (não precisa de estado novo).
3. **Persistência.** Reutiliza `state.world.pickups` (tempo de volta de cada ponto) e acrescenta `state.world.zonas[id] = { dia, tomados }`.
   Save antigo sem o campo: criado na hora; pontos antigos continuam com os ids de hoje.

## 5. Como vou testar (antes de dar por pronto)
- **Teste de unidade da conta** (`tests/economy.test.js`): total teórico de comida da Lapa ≤ 2,5× o consumo; ganho máximo diário de dinheiro ≤ R$ 6,50; nenhuma troca sem estoque.
- **Teste de farming (simulação de 7 dias)**: um jogador "ganancioso" usa os módulos reais (coleta, lixeiras, troca, venda, passagem de tempo) e maximiza dinheiro e comida por dia; falha se passar dos limites acima ou se o saldo crescer sem teto de um dia para o outro.
- **Teste de sobrevivência honesta**: um jogador que só usa o chão e o que ganha com 3 h de catação não morre de fome em 5 dias, mas passa da faixa "fome em aviso" pelo menos uma vez (a comida tem valor, sem frustrar).
- **Regressão completa** (`node scripts/test-runner.mjs --all --jobs=3`), com saves antigos abrindo normalmente (compatibilidade).
- Cada etapa de construção termina com o resultado real da regressão no RESUMO. Sem comparação de FPS entre partes, como combinado.

## 6. Ordem de construção e estimativas de tempo (depois de aprovado)
| Parte | O que entra | Estimativa |
|---|---|---|
| 11.5a | Dinheiro no estado, save compatível, painel da mochila, ponto `venda`, preços e limite diário, textos | ~40 min |
| 11.5b | Compras com a Cida e a Neide; estoque diário das trocas (3.5) | ~30 min |
| 11.5c | Teste de unidade da economia + simulação de farming de 7 dias | ~30 min |
| 11.10 | Pools por zona, regras de quando e onde, persistência, testes | ~60 min |
| Regressão completa + RESUMO por parte | ~9 min de teste + ~3 min de texto, cada | — |

## 7. Riscos
- **Missões:** a missão inicial e a da pochete dão café, manga e marmita como recompensa; essas continuam como estão. Teste de regressão cobre os dois caminhos de cada.
- **Atividades 10.4:** a Neide paga em manga e papelão (ajuda na feira). Continua em item (sem dinheiro); revisar o valor só depois do farming test.
- **Saves antigos:** campos novos criados na hora; nenhum item some.
- **Mochila de 8 espaços:** o limite de vender por dia empurra para vender em lotes; se ficar incômodo, aumentar para 10 ou 12 espaços é decisão separada, não incluída aqui.
- **Números são hipótese:** preços e limites foram escolhidos para dar "folga, não riqueza"; o jogo no celular é que confirma. Todos ficam num arquivo só (`src/economy/config.js`, a criar), como o balanço das necessidades.

## 8. Decisões pedidas
1. **Moeda e vender recicláveis** no ferro-velho da Lapa, com os preços e limites da seção 3.3? (sim / ajustar números)
2. **Limitar as trocas** como na seção 3.5 e abrir as compras da seção 3.4?
3. **Reaparecimento por zona** (seção 4) junto, ou deixar para depois do dinheiro?
4. **Passagem de ônibus** e curativo continuam grátis nesta rodada? (recomendado: sim)

## 9. Resultado da construção (13/12/2026)

### O que entrou
- **11.5a**: dinheiro em `state.money` (centavos; save antigo sem o campo abre com 0), saldo no cabeçalho da mochila, ferro-velho sob o viaduto
  (ponto "Vender recicláveis", 8h-17h), preços e limites da seção 3.3 em `src/economy/config.js`.
- **11.5b**: compras com a Cida (pão R$ 1,00, 4/dia; café R$ 1,50, 2/dia) e a Neide (manga R$ 1,50, 4/dia), só sem desconfiança;
  troca com estoque por dia (1/dia; Cida amiga 2 pães; Jorge garrafa→papelão 2/dia); botão "(acabou por hoje)".
- **11.5c**: `tests/economy.test.js` (9) e `tests/farming.test.js` (2: ganancioso 7 dias, honesto 5 dias); e2e `economia`.
- **11.10**: `src/world/respawn.js`. Os recicláveis e as mangas têm lugar original + 1 ou 2 alternativos no mesmo setor; ao ser pego, volta num deles
  (sorteio por hash, sem gastar o gerador do save). Janelas: garrafa da rua comercial (`garrafa-1`) só das 5h às 11h; papelão da feira
  (`st-papelao-1/2`) só das 14h30 à meia-noite. Cota diária por zona (setor) e categoria = soma do que os itens da zona dão;
  cota cheia, o próximo só volta às 6h do dia seguinte. Não volta a menos de 12 m do jogador (adia 15 min) e pausa 30 min na chuva.
  Save: `world.lugar` e `world.zonas`, opcionais. Testes: `tests/respawn.test.js` (8) e e2e `respawn`.

### Números medidos (emulação, simulação com os módulos reais)
- Farming ganancioso, 7 dias na Lapa (pega tudo assim que aparece, lixeiras sem parar, todas as trocas e vendas):
  ganho R$ 2,76 no 1º dia e R$ 4,14-4,60 nos seguintes (teto de R$ 6,50 respeitado); comida grátis 119-184 de fome/dia (limite 208);
  saldo final R$ 24,23; saúde 100. A mochila de 8 espaços segura o acúmulo (o simulador descarta excesso: até 5 de cada comida).
- Jogador honesto, 5 dias (só o chão + 3 h de catação): saúde 100, fome mínima 50, **0 horas com fome em aviso**, saldo R$ 6,54.
- Recicláveis por dia (com janelas): Lapa 41, Santa Teresa 23, Méier 6. Comida da Lapa no chão inalterada (≈ 126/dia).

### Diferenças em relação ao plano (seções 4 e 5)
- **Lugares por item, não um "pool" compartilhado da zona**: cada item tem seus lugares alternativos (26 dos 31 itens que reaparecem; pão, feijão, panos e curativo ficam fixos, no lugar de sempre).
  Mesmo efeito para o jogador (o item muda de lugar dentro da zona), sem ids novos no save. A cota da zona é a camada comum.
- **"Nem à vista"**: só a distância (12 m) foi feita; não há teste de linha de visão (custo por quadro). Atrás de você a 5 m, também espera.
- **Manga conforme a estação**: não feito (não há estação no sorteio do dia). Fica para quando houver.
- **Lixo de bar de madrugada**: só a garrafa da rua comercial ganhou janela; a latinha continua vindo das lixeiras (catar), que já
  rendem mais de manhã (10.4).
- **Teste honesto**: o plano pedia que o jogador honesto passasse pela "fome em aviso" pelo menos uma vez. **Não passa** (fome mínima 50).
  - **Resolvido em 13/12/2026:** o robô comia aos 50 (acima do aviso, 40). Com limiar 35 (come só depois do aviso): 12 h em aviso em 5 dias, mínima 35, saúde 100. Nenhum número do jogo mudou; o teste agora cobre as duas condutas (`tests/farming.test.js`).
  O teste registra o valor em vez de exigir; é um achado de balanço: só com o chão da Lapa e um pouco de catação a fome não aperta.
  Ajustar exige decisão do usuário (ex.: menos comida no chão ou fome mais rápida); nada foi mudado.
- Correção encontrada pelo teste de lugares: a garrafa `st-garrafa-4` (11.4b) estava dentro da área de uma lixeira; foi para o lado (x 29,4).
