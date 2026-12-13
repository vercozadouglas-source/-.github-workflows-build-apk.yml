# Só Mais Um: Auditoria 11.0 e plano da Etapa 11

13/12/2026. Feita sobre o código pós-Etapa 10 (commit `872dddc`), a especificação `docs/Etapa_11_SO_MAIS_UM_v1.pdf` e a referência de
personagens `docs/etapa11_personagens/` (protocolo v1.1). Auditoria = leitura do código + medição em emulação. **Nada da Etapa 11 foi programado.**

## 1. Situação de partida

| Área | Como está hoje | Arquivos |
|---|---|---|
| Código | ~4.400 linhas em 19 módulos (`src/`); estado do jogo separado do desenho; regiões em dados | `src/` |
| Testes | 58 testes de unidade (`npm test`) + 13 percursos no navegador (`tests/e2e/run.sh`, ≈10 min) | `tests/` |
| Regiões | Lapa (6 setores), Santa Teresa (5), Méier (provisório, 1 rua). Só a região atual fica montada | `src/world/regions/` |
| NPCs | 6 (3 Lapa, 3 Santa Teresa), agenda + memória + diálogo por template; bonecos de caixas, 6 draw calls cada | `src/npc/` |
| Tempo | `state.time` em minutos; dia = 1440; ritmo 1,5 min de jogo/s (16 min reais por dia). Calendário só "Dia N" | `src/core/clock.js` |
| Clima | Garoa só à noite (22h-5h), sorteada por noite e guardada no save; **só existe nas regras e nos textos** | `src/events/events.js` |
| Luz/céu | **Fixos**: cor de "fim de tarde nublado", 1 luz hemisférica + 1 direcional, sem sombras. Meio-dia e meia-noite são iguais na tela | `src/world/region.js` |
| Neblina | Neblina de distância fixa (acompanha a distância de renderização do preset). Não é efeito de clima | `src/settings/quality.js` |
| Materiais | Lambert (barato), 12 texturas compartilhadas entre regiões, malhas mescladas por material por setor | `src/world/textures.js`, `builder.js` |
| HUD | Mostra relógio "Dia 1 · 09:52" no canto; resumo do save no menu também mostra dia e hora | `src/ui/hud.js`, `src/save/save.js` |
| Comida | Itens no chão: Lapa 6 de 13 (3 mangas, pão, feijão, marmita da missão); Santa Teresa 1 de 7. Mais comida por eventos (Cida, Bia, marmita, Neide, Tião), trocas e atividades | regiões, `events.js` |
| Dinheiro | Não existe. Economia = troca item por item com NPCs | `src/economy/trade.js` |
| Reaparecimento | Cada item tem ponto fixo e intervalo fixo (`respawnH`) | `src/core/survival.js`, regiões |
| Save | ~0,8 KB num jogo novo (localStorage, formato 1, validado ao carregar) | `src/save/save.js` |

### Desempenho registrado
- Emulação (Chromium headless, GPU por software, 860x400, preset médio): 58-60 FPS na praça da Lapa (56-68 draw calls), 60 no largo de
  Santa Teresa com 3 NPCs (53 draw calls, 5,4 mil triângulos), heap JS 12-16 MB, memória estável em 12 viagens.
- **Aparelho real: só uma medição, da etapa 3** (Galaxy A32, 67,8 FPS no alto). As etapas 4-10 não têm número medido no celular
  (o APK "rodou liso", sem relatório). Para a Etapa 11, que é visual, falta essa linha de base.

## 2. Achados da auditoria

1. **Não há ciclo dia/noite visual.** A luz e o céu nunca mudam. O 11.1 é a base de tudo o que vem depois (nuvens, chuva, postes, pássaros).
2. **A garoa não aparece.** O documento da Etapa 11 diz que "a garoa já utiliza fog"; no código, a neblina é fixa e só serve para esconder o
   fim da distância de desenho. O 11.2 parte do zero no visual, mas aproveita a regra e o sorteio da garoa.
3. **O relógio está na tela.** O 11.1 pede que não haja relógio, hora nem calendário. Tirar o relógio muda a interface já aprovada
   (decisão sua, ver seção 5).
4. **Os postes não acendem.** São caixas de ferro sem lâmpada. Janelas são uma cor escura única (`glass`).
5. **Testes do navegador só existiam na pasta temporária da sessão.** Foram guardados em `tests/e2e/` nesta auditoria (sem mexer no jogo):
   13 percursos rodando a partir do repositório, todos sem erro.
6. **Bonecos dos NPCs custam 6 draw calls cada.** Com 6 NPCs é aceitável; para o 11.6 (mais gente), o desenho precisa ficar mais barato
   antes de multiplicar NPCs. Isso conversa com o 11.9 (modelo-base e NPC-piloto do protocolo de personagens).
7. **Não há modelos 3D, rig nem animação** no projeto, e a prancha de personagens é só referência (sem malha). O 11.9 depende de uma decisão
   de pipeline (seção 5).
8. **Comida no chão já é rara em Santa Teresa e farta na Lapa** (3 mangueiras com respawn de 8-10 h). O 11.5/11.10 vai mexer nisso; o
   balanço precisa de números de partida (registrados acima).
9. **Etapa 10 sem validação no celular.** Você autorizou a Etapa 11; fica registrado como risco: um problema da Etapa 10 só aparecerá no aparelho.

## 3. Sequência proposta (entregas pequenas)

Cada entrega: plano curto → código → testes (`npm test` + `tests/e2e/run.sh`) → medição antes/depois → RESUMO → commit → HTML (artifact).
Tamanho: P (uma sessão curta), M (uma sessão), G (mais de uma sessão).

| Entrega | O que faz | Tam. | Depende de |
|---|---|---|---|
| **11.1a Ciclo de luz** | Cor do céu, neblina, luz ambiente e direcional mudando continuamente com `state.time` (amanhecer laranja → meio-dia → tarde dourada → entardecer → noite). Noite escura com piso mínimo de visibilidade. Sem custo extra de desenho | M | — |
| **11.1b Sol e Lua** | Sol e Lua no céu (cúpula com shader simples, não sprite solto), posição pela hora; 8 fases da Lua pelo dia do calendário (ciclo de ~29,5 dias); a fase muda um pouco a claridade da noite | M | 11.1a |
| **11.1c Luzes da cidade** | Lâmpada nos postes e janelas acesas à noite, acendendo aos poucos. Brilho por material emissivo e halo barato, **sem luzes reais** (cada luz real pesa em todos os pixels no Android) | M | 11.1a |
| **11.1d Sem relógio** | Tirar o relógio do HUD; resumo do save sem hora (ex.: "Dia 3, de manhã · Feirinha", ver decisão); relógio só no painel de desempenho (depuração) | P | decisão 1 |
| **11.2a Nuvens** | Camada de nuvens no shader do céu (ruído procedural), cobertura variável e movimento lento | M | 11.1b |
| **11.2b Clima** | Estados limpo / nublado / garoa / chuva com começo e fim graduais, ampliando o sorteio atual da garoa; regras de jogo (ver decisão 2) | M | 11.2a, decisão 2 |
| **11.2c Chuva visível** | Gotas numa malha única em volta da câmera, céu e luz mais fechados, chão levemente mais escuro/brilhante, som de chuva (sintetizado, como o da garoa); garoa e chuva diferentes; desligável na qualidade baixa | M | 11.2b |
| **11.3 Pássaros e aviões** | Bandos pequenos (uma malha instanciada) e avião distante ocasional; raros, de dia, somem na chuva | P | 11.1b |
| **11.4 Preenchimento** | Proposta por região com mapa e capturas antes de construir; depois props com lógica do lugar (lixo, sacos, cartazes) | M | — |
| **11.10 + 11.5 Coleta, respawn e economia** | Primeiro um documento com números (preços, quantidades, reaparecimento, ganho por dia, teste de farming). Depois: pontos de reaparecimento por zona e categoria, comida mais rara que reciclável, dinheiro e comprador de recicláveis (ferro-velho) | G | decisão 3 |
| **11.9a NPC-piloto** | Modelo-base + 1 NPC-piloto numa área real (protocolo v1.1, fase A), medindo antes/depois; só depois os outros 5 (fase B) e as regiões (fase C) | G | decisão 4 |
| **11.6 População** | Mais gente com as agendas que já existem (transeuntes, trabalhadores), densidade por setor e horário; só depois do 11.9a (boneco barato) | G | 11.9a |
| **11.7 / 11.8 Escolhas e furto** | Só documento de design (exemplos, consequências, impacto no save) para aprovação; nada de código antes | M | 11.5 |

Mudança em relação à ordem sugerida no documento: **11.10 junto com o 11.5** (o reaparecimento é parte do balanço de comida) e **11.9a antes
do 11.6** (com bonecos de 6 draw calls, mais NPCs pesariam; o protocolo de personagens já pede o piloto primeiro).

### Riscos
- **Desempenho no celular sem linha de base** (ver pedido 1). Ciclo de luz e Lua devem custar quase nada; chuva e nuvens são o maior risco.
- **Noite escura demais** atrapalha jogar em tela pequena: piso mínimo de luz e teste no celular à noite.
- **Saves antigos**: clima novo e economia acrescentam campos. Regra: tudo criado na hora se faltar (como `state.region` e `world.atividades`).
- **Equilíbrio**: noite visual pode mudar o comportamento do jogador (procurar abrigo antes). As taxas de fome, sede e energia não mudam no 11.1.

## 4. Pedidos de material

**Pedido 1**
- O QUE PRECISO: medição no Galaxy A32 (APK ou link HTML): botão de desempenho → "Copiar relatório", na praça da Lapa e no largo de Santa Teresa, qualidade alta e média.
- PARA QUÊ: linha de base antes do 11.1 e do 11.2.
- FORMATO: o texto copiado do painel.
- PRIORIDADE: melhora (forte).
- ALTERNATIVA: seguir só com emulação, marcando cada número como "emulação".
- IMPACTO: sem isso, não dá para afirmar que o visual novo não pesa no celular.

**Pedido 2**
- O QUE PRECISO: modelo-base de personagem em GLB com esqueleto e animações (parado, andar, sentar, deitar, conversar), licença conhecida.
- PARA QUÊ: 11.9a (NPC-piloto).
- FORMATO: .glb, até ~3 mil triângulos, 1 material, textura ≤ 512 px.
- PRIORIDADE: opcional.
- ALTERNATIVA: boneco-base feito em código (formas arredondadas, rosto simples, juntas animadas por código), no estilo da prancha, sem asset externo.
- IMPACTO: sem GLB, o visual fica mais simples, mas sem risco de licença.

**Pedido 3**
- O QUE PRECISO: sons de chuva e pássaros gravados, com licença conhecida.
- PARA QUÊ: 11.2c e 11.3.
- FORMATO: .ogg, mono, 10-30 s, em laço.
- PRIORIDADE: opcional.
- ALTERNATIVA: sons sintetizados (como o resto do áudio provisório).
- IMPACTO: nenhum bloqueio.

## 5. Decisões que dependem de você
1. **Relógio**: tirar de vez o relógio do HUD (como pede o 11.1)? Proposta: tirar; no menu, o save mostra "Dia 3, de manhã · Feirinha";
   o relógio só aparece no painel de desempenho (depuração).
2. **Chuva de dia muda o jogo?** Proposta: sim, de forma moderada. Ao relento na chuva: a cama de papelão molha (como a garoa hoje) e a
   energia cai um pouco mais rápido; abrigo protege. Sem dano de saúde direto.
3. **Economia (11.5)**: o dinheiro entra como valor no estado (não ocupa espaço na mochila), com comprador de recicláveis num ponto fixo
   da Lapa. Os números vêm num documento antes do código.
4. **Personagens (11.9)**: boneco-base feito em código (sem asset externo), ou esperar um GLB?

### Respostas do usuário (13/12/2026)
1. Relógio: **sim**, tirar do HUD (entra no 11.1d).
2. Chuva de dia muda o jogo de forma moderada: **sim** (11.2b).
3. Dinheiro como valor no estado + comprador de recicláveis, números antes do código: **sim** (11.5).
4. Personagens: **alternativa A** (feitos em código, arredondados, cartunesco premium), com arquitetura pronta para GLB e visual separado
   do comportamento. Contrato em `docs/ARQUITETURA_PERSONAGENS.md`; implementação só no 11.9a.

## 6. Proposta de início
Começar pela **11.1a (ciclo de luz)**: não depende de decisão nem de material, não mexe em regras nem em save, e é a base dos pacotes seguintes.
