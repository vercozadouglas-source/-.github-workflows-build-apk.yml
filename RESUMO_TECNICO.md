# Resumo técnico: Só Mais Um

Atualizar a cada etapa concluída.

## Estado (verificado em 13/12/2026 no repositório: commits, código e testes)

Legenda: **implementado** = código no repositório (commit indicado) · **testado (emulação)** = testes automáticos passando no Chromium
headless com GPU por software (não substitui celular) · **validado no celular** = jogado no aparelho real pelo usuário ·
**aprovado** = decisão ou plano aceito pelo usuário · **em andamento** = começado, não terminado · **planejado** = só no plano.

### Visão geral
| Etapa | Commit | Implementado | Testado (emulação) | Celular | Aprovado pelo usuário |
|---|---|---|---|---|---|
| 1 Análise e arquitetura | 8df2cb8 | sim | — | — | sim |
| 2 Movimentação | 41d14e3 | sim | sim | sim (Galaxy A32) | sim |
| 3 Região Lapa | f5db5b3, 971f2a8 | sim | sim | sim (A32, 67,8 FPS no alto) | sim |
| 4 Sobrevivência | a1e717b, d5afcd5 | sim | sim | sim (balanço aprovado) | sim |
| 5 NPCs | 5dd01b1, 30a7a32 | sim | sim | só dentro do APK da etapa 9 ("rodou liso"); sem roteiro próprio | — |
| 6 História e eventos | 7fd08ca | sim | sim | idem | — |
| 7 Interface, áudio, save | a2858b6 | sim (áudio provisório) | sim | idem | — |
| 8 Ritmo 1,5 min/s | f1a841e | sim | sim | idem; equilíbrio no ritmo novo não confirmado | — |
| 9 Otimização e APK | 0279f85 … 5b2a141 | sim | sim | **sim**: APK build 2 instalado, "rodou liso"; sem números de FPS/calor/bateria | sim (validação) |
| 10.1 Várias regiões (Méier provisório) | 1bfa1c5 | sim | sim | **não** | escolha do Méier sim |
| 10.2 Santa Teresa | 8bccf73 | sim | sim | **não** | — |
| 10.3 Pessoas e histórias | 21bb714 | sim | sim (caminhos A e B) | **não** | — |
| 10.4 Atividades | 872dddc | sim | sim | **não** | — |
| 11.0 Auditoria | a875ccd | sim (documento) | — | — | sim (decisões 1-4) |
| 11.1a Ciclo de luz | fda2946 | sim | sim | **não** | pacote liberado |
| 11.1b Sol, Lua, estrelas | 1368148 | sim | sim | **não** | pacote liberado |
| 11.1c Postes e janelas | dd604c9 | sim | sim | **não** | pacote liberado |
| 11.1d Sem relógio | 8ac07c0 | sim | sim | **não** | decisão 1 |
| 11.2a Nuvens | cc8848d | sim | sim | **não** | pacote liberado |
| 11.2b Clima / chuva de dia | 95fcc87 | sim | sim | **não** | plano e números aprovados |
| 11.2c Chuva visível | b91ab05 | sim | sim | **não** | pacote liberado |
| 11.3 Pássaros e aviões | 7adacf7 | sim | sim | **não** | pacote liberado |
| 11.4 Preenchimento do mapa | 11.4a Lapa e 11.4b Santa Teresa/Méier: sim | unidade + regressão 26/26 (emulação) | não | proposta aprovada 13/12/2026; construção ainda não vista pelo usuário | **11.4 implementada** (3c81dd1, 59e4036) |
| 11.5 Dinheiro e ferro-velho | 24cc6f0 | sim | unidade + farming + e2e `economia` (emulação) | não | doc de economia aprovado 13/12/2026 (4 decisões) | **implementada** |
| 11.10 Reaparecimento por zona | f38fb92 | sim | unidade (8) + e2e `respawn` (emulação) | não | decisão 3 do doc de economia | **implementada** |
| 11.9a Piloto de personagem (Seu Jorge) P1-P5 | 7a9711c, 88a7a2e, e21da71, 61028e2 | sim | unidade (120) + e2e `npccount`, `animacao`, `personagem` + regressão 32/32 + FPS (emulação) | não | plano `docs/PLANO_11.9a.md` aprovado (6 decisões); portão visual do P2 aprovado em 13/12/2026 | **piloto implementado (P1-P5)**; aguarda o usuário jogar e aprovar antes da fase B (outros 5 NPCs) |
| 11.9b Fase B: os 6 NPCs com corpo procedural | 0eaeb39 … 12c2a13 | sim | unidade (132) + e2e `animacao`, `personagem`, `npccount` + regressão 32/32 + FPS (emulação) | não | plano `docs/PLANO_11.9b.md` aprovado (7 decisões); portão 1 aprovado; portão 2 visto por capturas | **implementada**; aguarda o usuário jogar |
| 11.6-11.9 (resto) | — | não | — | — | planejados (`docs/AUDITORIA_11.0.md`) |

### Etapa 10 (10.1-10.4): situação real
- **Encerrada no código e testada em emulação; NÃO validada no celular.** Nenhum APK foi gerado depois da 10.1 (ver "Build e Android").
- 10.1: Lapa + Méier (trecho de rua **provisório**, sem gente), ônibus, save com região. 10.2: Santa Teresa (5 setores, a pé pela escadaria).
  10.3: Seu Tião, Neide, Damião e a missão "A pochete da feira" com **dois caminhos** (A: devolver à Neide; B: deixar com o Seu Tião).
  10.4: ajudar na feira, catar latinha/papelão, latinha nas trocas, 2 receitas.
- Os dois caminhos da 10.3 têm teste de unidade (`tests/santaTeresa.test.js`: "caminho A" e "caminho B") e percurso no navegador
  (`tests/e2e/st103.cjs A` e `B`), ambos na regressão (resultado abaixo).

### Etapa 11: onde está
- Especificação `docs/Etapa_11_SO_MAIS_UM_v1.pdf`; **autorizada em 13/12/2026**. Auditoria e plano em `docs/AUDITORIA_11.0.md`.
- Decisões do usuário: 1) tirar o relógio: sim (feito, 11.1d); 2) chuva de dia com efeito moderado: sim (feito, 11.2b);
  3) dinheiro como valor + comprador de recicláveis, números antes do código: sim (feito, 11.5/11.10, depois do doc `docs/ECONOMIA_11.5.md` aprovado);
  4) personagens = alternativa A, em código, prontos para GLB (contrato em `docs/ARQUITETURA_PERSONAGENS.md`; **planejado** para 11.9a, nada construído).
- **A Etapa 11 não está só na 11.1a**: 11.1 (a-d), 11.2 (a-c) e 11.3 estão implementadas e testadas em emulação. Nenhuma foi vista no celular.
- Feito nesta rodada: 11.4 (preenchimento por região, comida grátis da Lapa reduzida), 11.5 (dinheiro, ferro-velho, compras com a Cida e a Neide, trocas com estoque por dia) e 11.10 (reaparecimento por zona). Tudo testado só em emulação; nada visto no celular nem pelo usuário no jogo. Achado de balanço em aberto: o jogador "honesto" (só o chão + 3 h de catação) nunca chega à fome em aviso (detalhe na seção 11.5).
- Pedido de material aberto: medição de linha de base no Galaxy A32 (opcional; ver auditoria).
- Cena antes/depois de cada pacote: `docs/CENA_ATUAL.md`. Referência de personagens: `docs/etapa11_personagens/` (só referência; protocolo v1.1).

### Regressão (estado atual do código, commit 69cb15a)
- Regressão completa forçada (`node scripts/test-runner.mjs --all --jobs=3`), 13/12/2026, sempre 0 falhas e 0 pulados: código da 11.3 26/26 (499 s); 11.4b, commit 59e4036, 26/26 (494 s, `npm test` 93/93); 11.5, commit 24cc6f0, 28/28 (`npm test` 104/104); 11.10, commit f38fb92, 29/29 (507 s, `npm test` 112/112); 11.9a P1, commit 7a9711c, 30/30 (510 s, `npm test` 116/116); 11.9a P4, commit 61028e2, 32/32 (508 s, `npm test` 120/120); **correções do `rebind()` e do teste de fome, commit 69cb15a, 32/32 (0 falhas, 0 pulados; `npm test` 123/123)**. A tabela abaixo é a da 11.9a P1.

| Categoria | unidade | navegador (e2e) | resultado |
|---|---|---|---|
| Críticas | survival, save, clock (20 testes) | ctxtest, flow, savetest | 4/4 |
| Compatibilidade de saves | saveCompat (2) | savecompat | 2/2 |
| NPCs e missões | npc, missions, santaTeresa, characters (28) | npcflow, missionflow A, missionflow B, **st103 A**, **st103 B**, npccount | 7/7 |
| Sistemas do mundo | regions, activities, mapFill (22) | regiontest, sttest, stloop, st104, ratetest | 6/6 |
| Economia 11.5 + reaparecimento 11.10 | economy, farming, respawn (19) | economia, respawn | 3/3 |
| Céu, luz e clima 11.1-11.3 | daylight, clouds, weather, skyLife (25) | daylight, sky, citylights, clouds, weather, rainfx, skylife | 8/8 |

- Etapa 10.3, os dois caminhos da missão da pochete: e2e **st103 A** (devolver a pochete pela Neide) e **st103 B** (pelo Seu Tião) passaram; testes de unidade "Missão da pochete: caminho A" e "caminho B" passaram (`npm test` 87/87).
- Emulação (Chromium headless, GPU por software): **não substitui teste no celular**. FPS impressos pelos testes rodam em paralelo e não são medição.

### Build e Android
- Build web (`npm run build:web`, 13/12/2026, commit 7adacf7): `www/` com 100 arquivos, 2,1 MB; conferência offline: nenhum endereço externo.
- APK: workflow `.github/workflows/somaisum-apk.yml` **só manual** desde 755f23c. Execuções registradas no GitHub:
  build 1 (0279f85) falhou (limite do Maven Central, 429) · build 2 (eb876b3, etapa 9) sucesso, **testado no celular pelo usuário** ·
  build 3 (1bfa1c5, etapa 10.1) sucesso, gerado automaticamente antes do workflow virar manual; **é o APK publicado hoje** no Release `teste-android`, e não foi testado no celular.
- **Não existe APK das etapas 10.2-10.4 nem da Etapa 11.** A versão jogável atual está no artifact HTML (link privado do claude.ai).
- Validação Android pendente: Etapas 5-8 (só dentro do APK da etapa 9, sem roteiro próprio), 10.1-10.4, 11.1-11.3; números de FPS, calor e bateria
  por qualidade (roteiro em `docs/TESTE_ANDROID.md`). Única medição real com números: Galaxy A32, etapa 3.

### Regras de trabalho registradas (do usuário)
- APK só em marcos de validação, pedido pelo usuário. Validação do dia a dia pela versão HTML (artifact).
- Regressão a cada entrega (`npm test` + `npm run test:all`).
- **Não comparar FPS ao final de cada parte concluída** (pedido de 13/12/2026, depois da 11.3). Desempenho volta a ser medido em marcos (etapa de validação/celular).
- **Dar estimativa de tempo** sempre que estiver fazendo tarefas (pedido de 13/12/2026).
- **Recomendar o modelo a cada mudança de fase** (pedido de 13/12/2026): Opus para análise e decisão (plano, auditoria, números, bug difícil, revisão); Sonnet para executar plano aprovado (código com especificação clara, dados, testes, regressão, docs, publicar). Parar na troca de fase e dizer qual usar; quem troca é o usuário (`/model`).
- Numeração das etapas definida pelo usuário: 8 ritmo · 9 otimização e validação · 10 expansão · 11 evolução visual, ambiental e mecânica.

### Registro histórico do estado (texto anterior, mantido)
- Etapa 1 (análise e arquitetura): concluída e aprovada (ver "Decisões").
- Etapa 2 (protótipo de movimentação): **implementada e testada** (emulação + celular real, ver medições).
- Etapa 3 (região inicial Lapa): **implementada e testada** em emulação (percurso automático) e no celular (Galaxy A32, 67,8 FPS no preset alto).
- Etapa 4 (ciclo de sobrevivência): **implementada e testada** em emulação (13 testes unitários + fluxo completo + layout em 3 telas) e jogada no celular (Galaxy A32, 13/12/2026): balanço aprovado pelo usuário.
- Etapa 5 (interação e NPCs): **implementada e testada em emulação** (23 testes unitários + fluxo das 3 conversas em 4 tamanhos de tela). **Falta testar no celular.**
- Etapa 6 (história e eventos): **implementada e testada em emulação** (30 testes unitários + os dois caminhos da missão no navegador em 4 tamanhos de tela). **Falta testar no celular.**
- Etapa 7 (interface, áudio e salvamento): **implementada e testada em emulação** (34 testes unitários + salvar/recarregar/continuar/apagar no navegador em 4 tamanhos de tela). Áudio **provisório** (sintetizado). **Falta testar no celular.**
- Etapa 8 (ritmo do tempo e balanceamento): ritmo padrão passou a **1,5 min de jogo por segundo real** (dia = 16 min reais); o original (1 min/s) segue disponível em Configurações.
  **Implementado e testado em emulação** (36 testes + regressão das etapas 3-7). **Falta jogar no celular para confirmar o equilíbrio.**
- Etapa 9 (otimização e validação): APK de teste com Capacitor 8 compilado no GitHub Actions e publicado no Release `teste-android`;
  validação em emulação (estabilidade longa, perda de contexto gráfico, arquivos do APK sem internet); otimizações medidas. **Testado no celular pelo usuário (13/12/2026): APK instalou e "rodou liso".** Sem números de FPS, calor e bateria registrados; o relatório de desempenho por qualidade segue pendente (roteiro em `docs/TESTE_ANDROID.md`).
- Etapa 10 (expansão), em fatias. **10.1 (várias regiões) implementada e testada em emulação**; falta testar no celular.
  Segunda região escolhida pelo usuário: **Méier** (rua de prédios). Na 10.1 o Méier é só um trecho de rua PROVISÓRIO para testar a troca;
  O Méier fica como está (provisório) e não faz parte das fatias 10.2-10.4, que seguem o planejamento aprovado.
  **10.2 (Santa Teresa / Largo do Guimarães) implementada e testada em emulação**; falta testar no celular.
  **10.3 (pessoas e histórias: Seu Tião, Neide, Damião + missão "A pochete da feira") implementada e testada em emulação**; falta testar no celular.
  **10.4 (atividades: ajudar na feira, catar latinha/papelão, 2 receitas) implementada e testada em emulação**; falta testar no celular.
  **Etapa 10 encerrada no código** (10.1-10.4). Falta a validação no celular; Etapa 11 aguarda autorização explícita.
- Etapa 11 (evolução visual, ambiental e mecânica): especificação em `docs/Etapa_11_SO_MAIS_UM_v1.pdf`. **Autorizada pelo usuário (13/12/2026).**
  **11.0 (auditoria) feita**: `docs/AUDITORIA_11.0.md` (situação, achados, sequência em entregas pequenas, riscos, pedidos de material, decisões).
  Decisões do usuário: tirar o relógio (sim), chuva de dia com efeito moderado (sim), dinheiro + comprador de recicláveis (sim); personagens = alternativa A (em código, pronto para GLB; `docs/ARQUITETURA_PERSONAGENS.md`, implementa no 11.9a).
  Descrição da cena (câmera, luz, céu, terreno, objetos, tempo, dependências; antes e depois da 11.1a): `docs/CENA_ATUAL.md`.
  **11.1a (ciclo de luz), 11.1b (Sol, Lua e fases, estrelas) 11.1c (postes e janelas acesas) 11.1d (sem relógio na tela) 11.2a (nuvens) 11.2b (clima: chuva de dia) 11.2c (chuva visível) e 11.3 (pássaros e aviões) implementadas e testadas em emulação**; falta ver no celular. A Etapa 10 segue sem validação no celular (risco registrado).
  Referência de personagens para a Etapa 11 (recebida durante a 10.4, só registrada): `docs/etapa11_personagens/`
  (prancha conceitual com 6 arquétipos, especificação, protocolo de execução v1.1 e protocolo de testes em escala progressiva:
  piloto com 1 NPC numa área real do mapa → aumento gradual → região completa e regressão). Não é modelo 3D: sem malha, rig nem animação.
  O protocolo antigo dentro do ZIP (`03_PROTOCOLO_EXECUCAO_ETAPA_10.3`) sugeria aplicar já na 10.3; vale o v1.1, mais novo: trabalho visual só na Etapa 11.
  Observação para a 11.0: os NPCs atuais são caixas montadas em `npcView.js` (6 draw calls cada, sem rig/esqueleto); o estado do NPC
  (agenda, posição, pose, memória) já é separado do desenho, então trocar o boneco não mexe em agenda, diálogo nem save.
- APK: desde a 10.1 o workflow só roda manualmente (marcos de validação); a validação do dia a dia é pela versão HTML (artifact).
- Numeração nova das etapas (definida pelo usuário): 8 ritmo e balanceamento · 9 otimização e validação (testes técnicos, FPS, estabilidade, Android, offline) · 10 expansão.


## Decisões (etapa 1)
- Stack: HTML5 + JavaScript + Three.js r187 (WebGL2), tudo local em `vendor/`, sem build obrigatório.
  Alternativas: Babylon.js (pesado demais para o ganho), Godot (exportação web pesada para a 1ª entrega em HTML; segue como plano B).
- Orientação: horizontal, travada quando o navegador permite.
- Estado do jogo em objetos simples (serializáveis para o save); renderização só lê o estado.
- Input vira ações abstratas (`src/input/actions.js`); toque e teclado escrevem nelas.
- Mundo em setores com carregar/descarregar (a partir da etapa 3), para o mapa crescer sem refazer a base.
- Geometria estática mesclada por material (poucos draw calls). Colisão por caixas AABB.
- NPCs (etapa 5): agenda por hora + máquina de estados + memória curta de eventos; NPCs distantes em modo abstrato.
- Teste no celular: link privado de artifact do claude.ai (roda em iframe: tela cheia/trava de orientação podem ser recusadas).

## Arquivos principais
- `index.html`: página, importmap de `three` → `vendor/three/three.module.min.js`
- `css/style.css`: HUD, joystick, telas de início e de "gire o aparelho"
- `package.json`: só para `npm test` (testes da lógica com `node --test`); o jogo não tem build nem dependências npm
- `src/main.js`: inicialização e loop (subpassos fixos de 1/60 s)
- `src/core/clock.js`: relógio do jogo e ritmo (`TIME.rate`: 1,5 min de jogo/s por padrão, dia = 16 min reais; 1 = ritmo original; começa às 7h)
- `src/core/state.js`: estado único serializável (relógio, necessidades, causas de saúde, inventário, itens do mundo) — base do save
- `src/core/survival.js`: avança relógio + necessidades, avisos, desmaio, reaparecimento de itens (sem Three.js)
- `src/core/gameplay.js`: liga o ciclo ao jogo (HUD, ação contextual, mochila, sentar, dormir, desmaio)
- `src/needs/config.js`: todos os números de balanço e textos de aviso · `needs.js`: taxas, níveis, causas · `rest.js`: dormir por lugar
- `src/inventory/items.js`, `inventory.js`: 10 itens, mochila de 8 espaços com pilhas, usar/descartar
- `src/crafting/recipes.js`: 2 receitas (cama de papelão, agasalho improvisado)
- `src/interaction/interaction.js`: alvo à frente (até 1,8 m), rótulo e execução das ações
- `src/world/pickups.js`: itens no mundo (caixinhas provisórias), somem ao pegar e reaparecem
- `src/ui/hud.js`, `icons.js`, `inventoryPanel.js`, `dialog.js`: HUD contextual, ícones SVG, mochila, diálogos
- `tests/survival.test.js`, `tests/npc.test.js`: testes unitários (`npm test`)
- `src/npc/data/cida.js`, `jorge.js`, `bia.js`: um arquivo de dados por NPC (aparência, agenda, personalidade, falas, trocas, ajuda). Novo NPC = novo arquivo + entrada em `src/npc/index.js`
- `src/npc/schedule.js`: agenda por hora (com virada da meia-noite e pontos que alternam)
- `src/npc/relationship.js`: memória de eventos, confiança −100..100 (desconfiado < −15 ≤ neutro < 30 ≤ amigo), ofensas esfriam 40% por dia
- `src/npc/dialogue.js`: diálogos por template, condicionais a hora, confiança, memória dos últimos 2 dias e estado do jogador
- `src/npc/npcs.js`: simulação (perto: anda pelo grafo; longe de 45 m: modo abstrato, só muda de lugar), colisor de cada NPC
- `src/npc/npcView.js`: bonecos provisórios de caixas (em pé, andando, sentado, deitado, malabares) e nomes sobre a cabeça até 7 m
- `src/world/navgraph.js`: grafo de pontos de caminhada da região + busca de rota
- `src/economy/trade.js`: trocas simples de itens (dependem da confiança)
- `src/ui/dialoguePanel.js`: painel de conversa (retrato, humor, fala, opções; opções de missão marcadas em azul)
- `src/missions/missions.js`: junta as missões (objetivo atual, opções extras nas conversas, licença para dormir, depois de dormir, diário)
- `src/missions/noite.js`: missão inicial "Um lugar para a noite" (dados + regras). Nova missão = novo arquivo no mesmo formato + entrada em `MISSIONS`
- `src/events/events.js`: eventos do mundo (garoa, marmita, pão da Dona Cida, Bia divide; ser acordado ao relento)
- `src/core/rng.js`: sorteio determinístico com a semente guardada no estado (save reproduzível, testes fixam a semente)
- `tests/missions.test.js`: missão (2 caminhos, licença revogada) e eventos
- `src/world/regions.js`: registro de regiões (`REGIONS`, padrão Lapa). Nova região = arquivo em `src/world/regions/` + uma linha aqui
- `src/world/regions/lapa.js`: definição da Lapa (setores, pontos de interesse, itens, NPCs, ponto de acordar, ônibus para o Méier)
- `src/world/regions/santaTeresa.js`: Santa Teresa (etapa 10.2): escadinhas, Largo do Guimarães (bonde parado, chafariz), feirinha, ladeira, mirante
- `src/world/regions/santaTeresaNav.js`: grafo de caminhos dos NPCs de Santa Teresa (etapa 10.3)
- `src/npc/data/tiao.js`, `neide.js`, `damiao.js`: NPCs de Santa Teresa (etapa 10.3); retratos em `assets/portraits/` recortados do `world_characters_props_ui_atlas`
- `src/missions/pochete.js`: missão "A pochete da feira" (etapa 10.3, duas formas de resolver)
- `tests/santaTeresa.test.js`: agendas/grafo de Santa Teresa (lugares alcançáveis, sem atravessar paredes, chegam antes da próxima troca) e a missão da pochete
- `src/activities/activities.js`: atividades da etapa 10.4 (ajudar na barraca da Neide, catar em lixeiras); regras em dados nos pontos de interesse `type: 'atividade'`
- `tests/activities.test.js`: atividades, trocas de latinha, receitas novas, save
- `src/world/regions/meier.js`: Méier (etapa 10.1: rua com prédios e ponto de ônibus de volta; PROVISÓRIO)
- `src/world/region.js`: `buildRegion` (monta UMA região, com cena própria) e `disposeRegion` (libera as malhas; texturas compartilhadas ficam)
- `src/world/daylight.js`: luz do dia (11.1a): céu, neblina, luz ambiente e do Sol por hora do jogo (só números; `applyDaylight` em `region.js` aplica)
- `src/world/celestial.js`: posição do Sol e da Lua e fase da Lua (11.1b; só números)
- `src/world/cityLights.js`: halos dos postes (1 Points por região) e luz no chão (1 InstancedMesh), sem luzes reais (11.1c)
- `src/world/sky.js`: cúpula do céu (shader: degradê, Sol, Lua com fase, estrelas), desenhada só onde aparece céu
- `tests/daylight.test.js`: ciclo contínuo, ordem de claridade, piso noturno, direção do Sol
- `src/core/clock.js`: tempo de jogo, ritmo; `periodOf`/`formatDayPeriod` (11.1d); `formatClock` só para depuração
- `src/world/clouds.js`: cobertura de nuvens e efeito na luz (11.2a; puro)
- `src/weather/weather.js`: clima do dia, chuva, cobertura, áreas cobertas, o que cai e chão molhado (11.2b/c; puro)
- `src/world/rain.js`: gotas de chuva e garoa (11.2c; uma malha, movimento no shader)
- `src/world/skyLifeRules.js` (quando) e `src/world/skyLife.js` (desenho): pássaros e aviões (11.3; só visual)
- `tests/clock.test.js`, `tests/clouds.test.js`, `tests/weather.test.js`, `tests/skyLife.test.js`: testes da Etapa 11
- `scripts/test-runner.mjs` (`npm run test:all`): regressão em grupos por prioridade (críticas → saves → NPCs → mundo → iluminação), com progresso
  por categoria, acompanhamento de testes lentos/travados, relatório final (aprovados/falharam/pulados/pendentes) em `tests/e2e/out/relatorio.md`.
  Pula um percurso do navegador só se nada do que ele exercita mudou desde a última aprovação; `flow`, `savetest` e `savecompat` rodam sempre;
  `--all` força tudo; `--only=luz,saves` escolhe grupos; `--jobs=N` paralelo (FPS em paralelo não é medição).
- `tests/e2e/`: 23 scripts no navegador (Playwright; eram 15 na 11.0): 19 na regressão (21 execuções, com os caminhos A e B); `layout`, `offline`, `shots` e `soak` rodam à mão; `tests/fixtures/save-etapa9.json`: save real gerado pelo código da etapa 9
- `tests/saveCompat.test.js` + `tests/e2e/savecompat.cjs`: save da etapa 9 carrega, joga, viaja e salva de novo na versão atual
- `tests/regions.test.js`: portais, ids únicos entre regiões, viagem, NPCs na volta, save com região
- `src/save/save.js`: salvar/carregar/validar/apagar (localStorage, prefixo `somaisum.`); resumo "Dia 2, de manhã · Sob o viaduto" (era "Dia 2 · 06:10 · ..." até a 11.1d)
- `src/audio/audio.js`: áudio PROVISÓRIO sintetizado com Web Audio (sem arquivos): ambiente por setor, carros ao longe, garoa, passos, sons de ação
- `src/ui/dialog.js`: diálogo com confirmação (botão principal + cancelar)
- `tests/save.test.js`: salvar/carregar igual, save corrompido/versão, apagar tudo, sem armazenamento
- `assets/portraits/`: retratos 128 px recortados de `reference_board_02`
- `src/input/actions.js`, `touch.js`, `keyboard.js`: ações abstratas, joystick dinâmico + arrastar para olhar (multitoque), WASD
- `src/player/controller.js`: velocidade, aceleração, gravidade, colisão círculo×AABB, sobe degraus até 0,36 m
- `src/camera/fpCamera.js`: câmera 1ª pessoa, suavização de degraus, balanço leve ao andar
- `src/world/region.js`: região "Lapa" (lista de setores, céu/luz, ponto inicial, pontos de interesse em dados)
- `src/world/sectors/*.js`: um setor por arquivo (`escadaria`, `praca`, `ruaComercial`, `viaduto`, `beco`, `descanso`), cada um `{ id, name, area, build(b) }`
- `src/world/builder.js`: caixas por min/máx, uma malha por material por setor, colisores AABB
- `src/world/props.js`: props provisórios (fachada com janelas/portas/toldo, árvore, banco, poste, caixote, lixeira, papelão, colchonete, palete, mesa de bar, parapeito)
- `src/world/sectorManager.js`: esconde setores além da distância de renderização; informa o setor atual
- `src/world/textures.js`, `geometry.js`: materiais (12 texturas + cores lisas), UV em metros, mescla de geometria
- `src/ui/locationToast.js`: nome do lugar ao entrar em um setor
- `src/settings/settings.js`, `quality.js`: configurações em localStorage, presets baixo/médio/alto
- `src/ui/perfOverlay.js`: FPS, ms/frame (média, p95, pior), draw calls, memória, GPU, aparelho; botão "Copiar relatório"
- `src/ui/orientation.js`: tela cheia + trava em paisagem no toque de "Começar"
- `capacitor.config.json`, `android/`: projeto Android (Capacitor 8.7). `MainActivity.java`: tela cheia imersiva e tela sempre ligada;
  `AndroidManifest.xml`: horizontal (`sensorLandscape`); ícone e abertura próprios; `app/teste-debug.keystore`: chave de TESTE fixa (não é segredo)
  para cada APK novo instalar por cima sem apagar o save; `versionCode` = número da compilação no Actions.
- `scripts/build-web.mjs` (`npm run build:web`): monta `www/` só com o que o jogo usa (78 arquivos, 1,9 MB) e falha se achar endereço externo.
- `.github/workflows/somaisum-apk.yml`: testes → `www/` → `cap sync` → `assembleDebug` → artefato + Release `teste-android` (link fixo). O `build-apk.yml` é de outro projeto e não foi mexido.
  Primeira compilação falhou por limite do Maven Central (HTTP 429), não por erro do projeto; o workflow agora usa cache do Gradle e tenta até 4 vezes.
  Build 2 (13/12/2026): sucesso, APK de 5,4 MB publicado e baixado pelo link público; contém `assets/public/` com 80 arquivos do jogo.
  Link: https://github.com/vercozadouglas-source/-.github-workflows-build-apk.yml/releases/download/teste-android/SoMaisUm-teste.apk
- `assets/icon/`: ícone provisório (pessoa sentada na escadaria sob um poste), SVG + PNG.
- `docs/TESTE_ANDROID.md`: roteiro de teste no celular.
- `vendor/three/`: Three.js r187 (MIT) em arquivo único; como foi gerado está em `vendor/LEIA-ME.txt`

## Implementado
- Região inicial Lapa (~107 x 77 m, x -56..51, z -42..36), 6 setores, formas PROVISÓRIAS:
  - Escadaria: 2 lances de 20 degraus de azulejo + patamar intermediário (3,55 m), topo a 6,95 m com casario; mirantes laterais com parapeito.
  - Praça: calçadão de ondas, bebedouro, canteiro, 7 árvores, 6 bancos, banca de jornal, postes; casario colorido ao norte.
  - Rua comercial: asfalto, faixa de pedestre, calçada com meio-fio, 7 lojas (reboco amarelo/azul/verde e tijolo) com porta de aço, toldos, mesas de bar, lixeiras.
  - Sob o viaduto: tabuleiro a 7 m, 16 pilares, barraco de zinco com porta (dá para entrar), colchonetes, papelão, caixotes.
  - Beco: 3 m de largura, paralelepípedo, prédios de 12-13 m, lixeiras, caixotes; liga a rua à área de descanso.
  - Área de descanso: pátio com marquise, colchonetes, paletes, bancos, árvore, vasos.
- Pontos de interesse: bebedouro, barraco (abrigo), 2 colchonetes da marquise, 2 mirantes; bancos se registram sozinhos.
- Setores fora da distância de renderização ficam ocultos; nome do lugar aparece ao entrar.
- Ciclo de sobrevivência (etapa 4):
  - Relógio: 1 s real = 1 min de jogo, relógio discreto no canto.
  - Necessidades 0-100 por hora de jogo: sede −6, fome −4, energia −4 (×2 correndo, ×1,5 com fome < 25). Saúde só cai com causa:
    sede 0 (−4/h), fome 0 (−2/h), energia 0 (−1/h); recupera +1/h com tudo acima de 50 (+2/h dormindo abrigado).
  - Avisos com causa e solução (ex.: "Tem um bebedouro na praça") quando um nível piora; indicadores só aparecem quando importam.
  - Energia < 20: não corre e anda a 80%.
  - Saúde 0 = desmaio (não morte): 8 h depois acorda na área de descanso com o mínimo, a causa explicada e uma garrafa d'água deixada por alguém.
  - Ação contextual: um botão grande (Beber, Pegar…, Sentar, Dormir, Parar e olhar) quando há algo à frente. Teclado: E.
  - Bebedouro: sede +40 e enche garrafas vazias.
  - 12 itens no mundo (mangas, garrafas, pão, lata de feijão, papelões, pano, curativo) que reaparecem em 4-24 h.
  - Mochila (8 espaços): necessidades em detalhe e efeitos ativos, usar/descartar, receitas, "dormir aqui". Pausa o jogo. Teclado: I.
  - Sentar: câmera baixa, energia +6/h; mexer o joystick levanta.
  - Dormir: até encher a energia (máx. 8 h); abrigo +16/h, cama de papelão +11/h, chão +7/h, agasalho +3/h fora do abrigo; fome e sede caem a 60%.
- NPCs (etapa 5), formas PROVISÓRIAS de caixas com retrato no diálogo:
  - **Dona Cida** (vendedora, calorosa, confiança inicial 10): de dia na barraca de café da praça, à noite vai para casa (some).
    Troca 2 garrafas vazias por pão; amiga dá café de graça.
  - **Jorge** (catador, fechado, começa desconfiado, −20): cata recicláveis pela rua, descansa no beco à tarde, dorme no colchonete sob o viaduto.
    Só negocia a partir de "neutro"; acordar ou ofender pesa muito; lembra no dia seguinte.
  - **Bia** (jovem artista de rua, 5): malabares no sinal da rua comercial, tarde no mirante, dorme na marquise.
    Depois do meio-dia pede água (dar ou negar muda a relação); se o jogador estiver com muita sede e ela não desconfiar, oferece água.
  - Conversa: Cumprimentar, Perguntar sobre o lugar, Pedir ajuda (1×/dia), Oferecer algo, Negociar, Ser grosso (encerra), Tchau.
    NPC dormindo: Deixar dormir ou Acordar. O jogo pausa durante a conversa. Respostas mudam com hora, confiança e memória.
  - NPCs bloqueiam passagem (colisor) exceto deitados; botão "Conversar com X" tem prioridade sobre item quase à mesma distância.
  - Estado dos NPCs (posição, memória, confiança) fica em `state.npcs`, pronto para o save.
- Missão inicial e eventos (etapa 6):
  - **"Um lugar para a noite"**: começa no dia 1. Objetivo: falar com a Dona Cida, que avisa da garoa da madrugada e aponta os dois lugares cobertos.
    O barraco de zinco agora é do Jorge e a marquise é da Bia: dormir lá exige licença (antes era livre).
    - Caminho A (Jorge): desconfiado recusa; ao ficar "neutro" (ex.: dar comida) pede 2 garrafas PET vazias; entregou, libera o barraco. Amigo libera direto.
    - Caminho B (Bia): pede que você leve a própria cama de papelão; com a cama, libera a marquise (e só dorme lá com a cama).
    - Conclui ao dormir à noite (19h-5h) num lugar liberado; epílogo diferente por caminho, presente (café ou manga) e +10 de confiança ("vizinho").
    - A licença cai se a pessoa passar a desconfiar de você (ex.: ser grosso).
    - Falar com a Dona Cida não é obrigatório: dá para ir direto ao Jorge ou à Bia.
  - Objetivo na tela: aparece na faixa de mensagens quando muda; depois fica um botão discreto "Objetivo" ao lado do relógio que mostra de novo.
    Na mochila: seção "Objetivo" com o passo atual e o diário (últimos 4 acontecimentos).
  - Garoa: 22h-5h. Na 1ª noite sempre (a Dona Cida avisa); depois 35% das noites. Aviso às 19h, mensagens de início e fim.
    Dormir ao relento na garoa: a cama de papelão encharca e se perde, dorme como no chão e acorda antes (4 h, 6 h com agasalho). Sem efeito visual de chuva ainda.
  - Ao relento sem garoa, à noite: 35% de chance de ser acordado depois de 2,5-4 h (segurança da loja na rua comercial, barulho do bar na praça, carro de som).
  - Bons: marmita num banco da praça (45% dos dias, 12h-18h; some se ninguém pegar); Dona Cida amiga dá o pão que sobrou ao fechar (11h30-12h, perto dela);
    Bia amiga divide um pão (19h-21h, perto dela). Cada um no máximo 1x por dia.
  - Sono da noite (começando entre 19h e 5h) vai até amanhecer (6h), a não ser que algo acorde antes; de dia continua "até descansar".
  - Item em cima de banco: "Pegar" tem prioridade sobre "Sentar".
- Interface, áudio e salvamento (etapa 7):
  - Menu inicial: a Lapa ao fundo com a câmera passeando devagar pela praça (olhando a escadaria), título com entrada suave; HUD escondido fora da partida.
    Continuar (com resumo do save; desativado sem save ou com save inválido), Novo jogo (pede confirmação se já houver save), Configurações, Apagar progresso.
  - Apagar progresso: explica o que será apagado (partida, relações, missão, configurações), botão "Apagar tudo" em vermelho e "Cancelar";
    remove todas as chaves `somaisum.*`, confere que nenhuma ficou e informa. Configurações voltam ao padrão e só são gravadas de novo se o jogador mudar algo.
  - Salvamento: o estado inteiro (relógio, necessidades, mochila, NPCs com memória, missão e diário, permissões, eventos/garoa, itens do mundo, semente do sorteio)
    + ponto seguro (última posição com os pés no chão, atualizada a cada 1 s) + nome do lugar.
    Quando: ao começar um jogo novo, a cada 60 s jogando, depois de dormir/desmaiar, quando o objetivo muda, ao sair do app (aba escondida/pagehide) e ao voltar ao menu.
  - Save corrompido ou de outra versão: validado antes de usar; o menu mostra o problema e "Novo jogo" segue sem travar.
  - Carregar troca o estado no mesmo objeto (sem recriar o mundo): NPCs religados, missões/eventos reiniciados, HUD limpo.
  - Configurações (no menu e no jogo, pausa o jogo): qualidade, volume, sensibilidade do olhar, painel de desempenho; no jogo também "Salvar e voltar ao menu".
  - Áudio provisório: chiado da cidade com filtro por setor (praça, rua mais aberta, viaduto com ronco grave, beco abafado), mais baixo à noite;
    carros passando ao longe; garoa quando está garoando (mais fraca sob o viaduto); passos ao andar/correr; sons curtos (pegar, beber, avisos, objetivo, recusa).
    Começa no primeiro toque (regra dos navegadores); pausa quando o app vai para o fundo.
- Ritmo do tempo (etapa 8):
  - Tudo o que é balanço já era medido em tempo de JOGO e **não mudou**: necessidades por hora de jogo (sede/fome/energia, saúde e suas causas),
    sono (duração, até amanhecer às 6h, abrigo/papelão/chão/garoa), agendas dos NPCs, eventos (janelas e chances), garoa (22h-5h, 1ª noite + 35%),
    reaparecimento de itens, horários da missão, confiança/memória/decaimento de ofensas. Nenhum sistema foi removido ou simplificado.
  - Mudou só o relógio (`TIME.rate`) e o que anda em tempo real e depende dele: a velocidade dos NPCs escala com o ritmo (1,15 m/s no original,
    1,73 m/s no 1,5), para gastarem os mesmos minutos de jogo nos trajetos, chegarem nos lugares na mesma hora e continuarem parando nas rondas.
    Sem isso, a ronda da Dona Cida (troca de lugar a cada 45 min de jogo = 30 s reais) ficaria mais curta que a caminhada (34 s) e ela nunca pararia.
  - Efeito que sobra, por natureza: o jogador anda na mesma velocidade real, então andar custa 1,5x mais tempo de jogo
    (100 m ≈ 53 s reais = 53 min de jogo no original, 79 min no 1,5: sede −5,3 → −7,9, fome −3,5 → −5,3). A observar no teste no celular.
  - Em tempo real (não mudam): avisos e mensagens na tela, salvamento automático a cada 60 s, velocidade do jogador.
  - Configurações: "Ritmo do tempo: 1,5 min por segundo / 1 min por segundo (original)"; vale na hora e fica guardado.
- Android e estabilidade (etapa 9):
  - Botão voltar (plugin `@capacitor/app`): fecha diálogo/configurações/mochila/conversa; no jogo abre as configurações (pausa); no menu minimiza o app.
  - Perda do contexto gráfico (o Android pode descartar ao ir para o fundo): salva na hora, aviso "Recuperando a tela do jogo…" com o jogo pausado,
    recupera sozinho (texturas voltam); se não voltar em 4 s, botão "Recarregar" e o "Continuar" retoma.
  - Aparelho sem WebGL2: mensagem explicando como atualizar o Android System WebView, em vez de travar.
  - Qualidade ganhou "objetos ativos": distância em que os NPCs andam de verdade (baixo 30 m, médio 45 m, alto 60 m).
  - Otimizações medidas: bonecos dos NPCs com uma malha por parte móvel e cor por vértice (6 desenhos por boneco em vez de ~12);
    itens no mundo numa malha instanciada (1 desenho em vez de 1 por item). Resultado na tabela de emulação (etapa 9).
- Interface reorganizada: botões Mochila e Opções (qualidade/desempenho) no canto superior direito.
- Andar (1,9 m/s) e correr (3,9 m/s, joystick no limite ou Shift), olhar com pitch limitado a ±85°.
- Colisão com paredes (desliza), sobe e desce degraus/meio-fio, cai de bordas.
- Presets de qualidade (resolução interna 0,75/1/até 2; distância 45/70/110 m). Sombras e antialiasing desligados.
- Painel de desempenho com dados do aparelho.

## Etapa 10.1: várias regiões (como funciona)
- Só a região atual fica montada. Ao viajar: tela escura com o texto do trajeto → o tempo passa sentado (40 min, fome/sede caem normalmente)
  → a região nova é montada e a anterior desmontada (geometrias liberadas) → a pessoa aparece no ponto de chegada.
- Texturas são carregadas uma vez (`createMaterials` no `main.js`) e servem a todas as regiões.
- Portal = ponto de interesse `type: 'portal'` com `to`, `minutes`, `label`, `text`, `spot`. Hoje: ponto de ônibus na rua comercial da Lapa ↔ ponto no Méier.
  Passagem sem custo por enquanto (PROVISÓRIO; a 10.2 decide se custa dinheiro/horário).
- `state.region` guarda onde a pessoa está; saves antigos (sem região) carregam na Lapa; região desconhecida volta ao começo da Lapa.
- O menu sempre mostra a praça da Lapa (ao voltar ao menu do Méier, a Lapa é remontada).
- NPCs pertencem à região (`npcs` na definição). Confiança e memória de todos ficam no estado mesmo longe. Ao voltar de viagem,
  cada NPC já está no lugar que a agenda manda (`sim.settle`). Desmaio: acorda no ponto `wake` da região atual.
- Desde a 10.3 cada região tem seu grafo (`createNavGraph` em `navgraph.js`; `LAPA_NAV` é o padrão, o perfil do NPC aponta o seu em `nav`).

## Etapa 10.2: Santa Teresa / Largo do Guimarães
- Região 3, acima da Lapa (~105 x 50 m, 5 setores). Chega-se **a pé**: no alto da escadaria da Lapa foi aberta uma ladeira estreita
  (6 degraus de paralelepípedo, placa de azulejo) com "Subir para Santa Teresa" (15 min de jogo andando; volta: 12 min).
- Setores: **Escadinhas** (chegada, 11 degraus descendo para a Lapa) · **Largo do Guimarães** (paralelepípedo, trilhos, bonde amarelo parado,
  chafariz = ponto de água, 4 bancos, mangueira, casarões com bar/armazém) · **Feirinha** (3 barracas com toldo, caixotes; atividades na 10.4) ·
  **Ladeira** (15 degraus de 15 cm entre casarões em degraus) · **Mirante** (parapeito sobre a cidade, banco, "Parar e olhar", casarão antigo com varanda).
- Itens: 6 (1 manga, 2 garrafas, 2 papelões, 1 pano). Comida é minoria, como pede o documento da Etapa 11 (sem antecipar o balanceamento dela).
- A varanda do casarão virou abrigo na 10.3, só com licença do Seu Tião (ver abaixo). Sem ela: "Dormir aqui" (chão/papelão).
- Viagem a pé (`mode: 'a_pe'`): o tempo passa andando (gasta energia); de ônibus, sentado.
- Região no alto: o chão visual fica 14 m abaixo (`groundY`) e a cidade vista do mirante são quarteirões sem colisão (66 caixas mescladas por material).
- PROVISÓRIO: bonde, barracas e casarões são caixas; sem sons próprios além do ambiente por setor.

## Etapa 10.3: pessoas e histórias (Santa Teresa)
- **Seu Tião** (aposentado, viúvo, mora no casarão do mirante; cuida das samambaias da falecida): varanda de manhã, jornal no banco do largo,
  some na hora do almoço, tarde no mirante/largo, varanda ao anoitecer, dentro de casa à noite. Desconfiado no começo, educado; detesta grosseria.
- **Neide** (feirante, mãe, sempre correndo): barraca das 6h30 às 13h, arruma a feira até 14h30, depois casa. Troca 2 papelões por 1 manga
  (1 papelão se for amiga). Amiga: separa uma manga na hora de fechar a barraca (1 vez por dia).
- **Damião** (mais novo, em situação de rua em Santa Teresa, cata garrafa para vender; desconfiado, mas leal): dorme no pé das escadinhas,
  de manhã ronda lixeiras/chafariz/feira, à tarde a ladeira, de noite o largo. Troca 3 garrafas por 1 pão (2 se amigo). Dormindo: deixar ou acordar.
- Retratos: recortes do `world_characters_props_ui_atlas.png` (128 px), como os da Lapa.
- **Missão "A pochete da feira"** (começa ao achar a pochete na ladeira; item de missão, não dá para jogar fora):
  A) devolver à Neide → ela dá a marmita dela, confiança +, "precisando, aparece na feira" (licença `feira`, usada na 10.4).
  B) deixar com o Seu Tião → ele entrega, oferece a varanda para dormir; a Neide agradece de longe depois (1 vez).
  Sem a missão, a varanda só é liberada quando o Seu Tião vira amigo; uma ofensa que o deixa desconfiado tira a licença.
  Primeira noite na varanda: epílogo (regador, samambaias, café) e o Seu Tião vira "vizinho".
- Eventos novos: Neide amiga separa manga (12h30-13h30); Seu Tião amigo oferece café de manhã na varanda (6h-8h30); agradecimento da Neide (caminho B).
- Diário mostra só missões começadas; o objetivo na tela prefere a missão da região onde a pessoa está.
- Corrigido: a missão da Lapa terminava (com o texto da Bia) ao dormir com licença em qualquer lugar; agora só vale no barraco e na marquise.

## Etapa 10.4: atividades
- Sem sistema novo: ponto de interesse `type: 'atividade'` + `src/activities/activities.js` (regras puras, testáveis); usam inventário, trocas,
  receitas, confiança e agenda dos NPCs. O tempo passa fazendo a atividade (`passTime`, a mesma conta da viagem a pé: fome, sede e energia caem);
  a tela escurece com o que a pessoa fez e depois mostra o resultado. Recusas não gastam tempo.
- **Decisão:** a feira paga em comida/material, não em dinheiro. O jogo não tem dinheiro e "economia complexa" está adiada; a economia de
  reciclagem da Etapa 11.5 não foi antecipada.
- **Ajudar na barraca da Neide** (Santa Teresa, ao lado esquerdo da banca): precisa da licença da feira (missão da pochete, caminho A) ou da Neide amiga,
  e dela na barraca. De manhã: vender, 1 h → 2 mangas. Das 13h às 14h30: desmontar, 40 min → 2 papelões + 1 manga. Uma vez cada por dia;
  conta como ajuda para a confiança da Neide (peso 8). Muito cansado (energia < 20), não dá.
- **Catar** (20 min): lixeira do largo (latinha/garrafa), caixas da feira depois das 14h30 (papelão), lixeiras do beco e da rua comercial na Lapa
  (de manhã, depois da noite dos bares, rendem mais). A lixeira esvazia por 6 h (caixas da feira: 16 h). Se o Damião estiver na lixeira,
  a pessoa deixa para ele. Sorteio com a semente do save (`rand`).
- Item novo **latinha** (até 10 por espaço). Trocas: Damião 4 latinhas → 1 pão (3 se amigo); Jorge 6 → 1 lata de feijão (4 se amigo; ele só negocia com quem conhece).
  Dicas novas nas falas da Neide, do Damião e do Jorge explicam onde e como.
- Receitas novas: **curativo de pano** (pano + garrafa com água → curativo; a garrafa volta vazia) e **suco de manga** (manga + garrafa com água →
  suco: sede +40, fome +15, ocupa um espaço só; a garrafa volta ao beber). Receitas aceitam `returns` (o que sobra).
- Estado salvo: `state.world.atividades` (criado na hora; saves antigos funcionam).

## Etapa 11.1a: ciclo de luz
- Céu (fundo e neblina), luz ambiente (hemisférica) e luz direcional mudam continuamente com `state.time`, por 12 quadros-chave suavizados:
  noite → primeira claridade (5h30) → amanhecer alaranjado (6h20) → manhã → meio-dia alto → tarde dourada → entardecer (17h25) →
  avermelhado (18h20) → crepúsculo (19h10) → noite (20h30). Sol nasce a leste (+x), passa alto e se põe a oeste; à noite a luz vem do alto (luar).
- Piso noturno de luz (0,78) para continuar jogável em tela pequena; ajustado depois das capturas (a primeira versão ficou escura demais).
- Só depende da hora: igual em qualquer dia e nos dois ritmos; **não mexe em fome, sede, energia nem no save**. O menu mostra a praça numa tarde dourada fixa.
- Custo: só troca de cores/intensidades quando o minuto de jogo muda; nenhuma luz, malha ou material novo.
- O relógio saiu da tela na 11.1d (abaixo).

## Etapa 11.1b: Sol, Lua e fases
- Cúpula do céu (`sky.js`): degradê do horizonte (cor do céu da 11.1a, que também é a da neblina) para o topo (mais azul de dia, azul-escuro
  de noite: céu urbano, não preto); Sol com disco e brilho; Lua com fase; estrelas à noite. Um shader simples, uma malha, sem textura.
  Desenhada **depois** da cena na profundidade máxima: o shader só roda nos pixels onde aparece céu.
- Posições (`celestial.js`): Sol nasce a leste às 6h e se põe a oeste às 18h; a Lua segue o mesmo arco atrasada pela fase (nova junto do Sol,
  cheia oposta: nasce ao anoitecer, alta à meia-noite). Fase contínua, ciclo de 29,53 dias de jogo; **o jogo começa com Lua crescente**
  (fase 0,18, escolha de clima). 8 nomes de fase. A parte iluminada sai da geometria (lado virado para o Sol), então a fase e a inclinação batem com a posição real.
- Luar: à noite a luz soma até +0,16 (ambiente) e +0,3 (direcional) com Lua cheia e alta; Lua nova ou abaixo do horizonte: só o piso.
  Lua cheia também apaga parte das estrelas. De dia a Lua aparece clarinha quando está acima do horizonte.
- Tamanho aparente maior que o real (Sol 1,5°, Lua 1,9°) para ler em tela pequena.

## Etapa 11.1c: luzes da cidade
- **Sem luzes reais** do Three.js (cada uma pesa em todos os pixels no Android). No lugar:
  - lâmpada embaixo da cabeça de cada poste (material `bulb` com brilho próprio);
  - halo redondo (um `Points` por região, brilho feito no shader);
  - mancha de luz quente no chão embaixo de cada poste (um `InstancedMesh` por região, degradê no shader).
  Tudo aditivo e sem textura. De dia o conjunto fica invisível (custo zero).
- Janelas: ~1 em 3 usa o material `glassLit` (escolha fixa pela posição; de dia igual às outras) que brilha à noite.
- Horários (`cityLightLevels` em `daylight.js`): postes acendem entre 17h40 e 18h50, **cada um num momento** (atraso fixo por poste),
  apagam entre 5h20 e 6h20. Janelas acendem entre 17h50 e 19h20; metade apaga depois da meia-noite (gente dormindo); apagam no amanhecer.
- Postes registram a lâmpada no builder (`b.light`), então todo `lamp()` de qualquer região (Lapa 20, Santa Teresa 12, Méier) ganha luz sozinho.
- Mais desenhos à noite: +5 draw calls na praça (51 → 56); nenhum de dia.

## Etapa 11.1d: sem relógio na tela (decisão 1 da auditoria)
- O HUD não mostra mais "Dia N · hh:mm". A hora se lê pelo céu, Sol, Lua e luzes (11.1a–c). O tempo do jogo (`state.time`) e todas as regras seguem iguais.
- Onde o tempo ainda aparece, por extenso: resumo do save no menu ("Dia 2, de manhã · Sob o viaduto"; `formatDayPeriod` em `clock.js`:
  madrugada < 5h, manhã < 12h, tarde < 18h, noite).
- Dormir: "Cochilou um pouco" / "Dormiu algumas horas" / "Dormiu boa parte da noite" / "Dormiu a noite toda" / "Dormiu boa parte do dia" no lugar de "Dormiu 5,3 h".
  Desmaio: "Você acordou muitas horas depois".
- Missão da noite: "quando escurecer" no lugar de "depois das 19h" (a regra continua 19h).
- Botão do objetivo foi para o canto (onde ficava o relógio); necessidades descem 10 px para não encostar nele.
- Hora exata continua só no painel de desempenho (depuração, `formatClock`).

## Etapa 11.2a: nuvens
- Nuvens no mesmo shader da cúpula do céu (sem malha, textura ou transparência nova): ruído procedural num plano acima da cidade,
  finas perto do horizonte (fundem na neblina). 3 camadas de detalhe no médio/alto, 2 no baixo (`clouds` nos presets de qualidade).
- Movimento lento pelo tempo do jogo (anda mais rápido no ritmo 1,5 e para quando o jogo pausa); no menu andam sozinhas.
- Cobertura (`src/world/clouds.js`, puro): muda devagar ao longo do dia (sorteio fixo a cada 6 h a partir do número do dia, entre quase limpo e
  parcialmente nublado). **Não usa o sorteio do save e não grava nada.** Nas noites de garoa o céu fecha das 20h30 às 22h (antes de começar a garoar)
  e abre de novo das 5h às 6h30. Só lê a garoa já sorteada pelos eventos (às 19h), nunca sorteia.
- Cores: de dia brancas tingidas pela cor do Sol (douradas no entardecer, borda acesa perto do Sol); à noite marrom-acinzentadas, iluminadas
  pela cidade (céu urbano), escondendo estrelas e Lua.
- Luz: acima de 30% de cobertura o Sol perde força (até -60% com céu fechado) e a luz difusa sobe um pouco; céu, neblina e luz ficam mais cinzentos.
  Com pouca nuvem nada muda. Regras de jogo não mudam (clima com efeito vem na 11.2b).
- Recalculado uma vez por minuto de jogo; por quadro só um número (posição do vento).

## Etapa 11.2b: clima (plano aprovado em 13/12/2026)
- `src/weather/weather.js` (puro): limpo, nublado, chuva (só de dia) e garoa (madrugada, regra antiga intacta em `events.js`).
- Sorteio do dia às 5h, uma vez, pelo sorteio do jogo; guardado em `state.events.clima[d]` (campo novo; saves antigos ganham na hora).
  1º dia sempre limpo. Chuva em 20% dos dias, começa entre 10h e 16h, dura 1 h a 2 h30, sobe e desce em 20 min.
  Dos dias sem chuva, 25% ficam nublados (cobertura 0,7). Céu fecha 2 h antes da chuva e abre em 1 h30 depois.
  Céu, som e neblina só **leem** o que foi sorteado.
- Avisos (`events.js`): 1 h antes ("Vai chover daqui a pouco..."), começo e fim. Nunca chove sem aviso.
- Efeito, só ao relento (intensidade ≥ 0,3), sem dano direto à saúde:
  - andando: energia 1,5× (4 → 6 por hora; `RULES.rainEnergyMult`);
  - cama de papelão na mochila: aviso ao pegar chuva; encharca depois de 30 min **seguidos** ao relento (uma por chuva); entrar na cobertura zera;
  - dormir de dia na chuva (ou logo antes dela) ao relento: igual à garoa (chão, até 4 h, 6 h com agasalho, cama estraga);
  - feira da Neide fechada durante a chuva; catar latinha continua.
- Áreas cobertas registradas pelo construtor (`b.cover`), como as lâmpadas: toldos das lojas e o ponto de ônibus em todas as regiões (automático
  em `building`/`busStop`), viaduto, marquise da área de descanso, toldo da Dona Cida, toldos da feirinha e varanda do Tião. Retângulo + altura do teto
  (em cima do toldo não protege). Lapa: 11 áreas.
- Visual e som: céu fechado (0,95), Sol -30% e luz difusa -15% na chuva, neblina começa mais perto (até metade) e o fundo some 15% antes;
  som de água até 2× o da garoa (garoa igual a antes). Gotas visíveis e diferença garoa × chuva: 11.2c.
- Não mudou: rotinas dos NPCs, missões, regra e sorteio da garoa (inclusive dormir "aqui" sob o viaduto na garoa continua molhando, como antes),
  ritmo do tempo. Observação: o novo sorteio diário usa o mesmo gerador do save, então a sequência de outros sorteios (marmita, acordar) muda a partir do 2º dia.


## Etapa 11.2c: chuva visível
- `src/world/rain.js`: **uma** malha de riscos (LineSegments) numa caixa de 24×14×24 m em volta da câmera; queda, vento e volta ao topo calculados
  no shader (por quadro só 3 uniformes; nada de dados novos). Sem textura e sem luz; um desenho transparente, depois do céu.
- Garoa × chuva: garoa = 55% das gotas, riscos curtos (0,14 m), lentos (2,6 m/s), quase retos, névoa fina; chuva = todas, riscos longos (0,6 m),
  rápidos (10 m/s), inclinados pelo vento. Cor vem do céu (escura à noite; garoa um pouco mais visível contra as luzes).
- Não cai gota debaixo de cobertura (viaduto, toldo, marquise): o shader esconde as gotas abaixo de um teto (até 32 coberturas, as mais próximas).
- Quantidade pela qualidade: baixo 0, médio 1.600, alto 2.800. Opção nova "Gotas de chuva" nas configurações (desliga só o visual; clima, avisos e efeitos continuam).
- Chão molhado (`wetnessAt`): molha em 15 min de chuva (garoa molha 60%) e seca em 2 h. Calçamento, asfalto, concreto e paralelepípedo
  escurecem ~27% na tela; paredes ~10%. Materiais são Lambert: **sem brilho nem reflexo** (escolha de custo; o documento pede evitar reflexo de tela inteira).
  Limitação: os materiais são compartilhados, então o chão debaixo do viaduto também escurece.
- Garoa agora também aproxima um pouco a neblina e tira um pouco de luz (metade do efeito da chuva), como pede o 11.2 ("fog leve").
- Som: chuva mais grave e encorpada (filtro em 1.100 Hz) que o chiado fino da garoa (2.500 Hz).

## Etapa 11.3: pássaros e aviões
- Só visual: fora do save e das regras. Raros e sutis (`src/world/skyLifeRules.js`, puro):
  - passagem de bando (5-9 aves batendo asa, cruzando o céu a 16-30 m): só de dia, intervalo médio de 75 s real no amanhecer/fim da tarde e 150 s no resto;
  - urubus (2-4, planando em círculo a 50-75 m, quase sem bater asa, inclinados na curva): 9h30-16h, a cada ~180 s, não com céu fechado;
  - avião (~300-600 m de lado, 300-420 m de altura, ~65 m/s): dia e noite, a cada ~240 s; de dia só a silhueta clara, à noite só as luzes (vermelha, verde, pisca branco); some com céu muito fechado.
  - Chuva ou garoa: nenhum pássaro. Intervalo mínimo = 1/3 da média (nunca colados); um bando e um avião por vez. Jogo pausado não sorteia novos.
- `src/world/skyLife.js`: pássaros numa malha instanciada (até 12 aves, 5 triângulos cada), bando anda e bate asa no shader (1 número por quadro);
  avião = 1 malha pequena + 3 pontos. Sem textura, sem luz, sem transparência; nada no céu = nada desenhado.
  Ficam além da distância de desenho: a profundidade é presa logo antes do fundo (prédios tampam, o céu não pinta por cima). Surgem e somem encolhendo, longe.
- Cores pela luz do céu (silhueta escura dos pássaros; avião claro de dia).
## Etapa 11.4a: preenchimento da Lapa (proposta aprovada em 13/12/2026)
- Auditoria: `node scripts/audit-map.mjs a.json` (vazio por setor, manchas, comida/recicláveis por dia) e `scripts/audit-map-draw.py` (mapas). Proposta e imagens em `docs/PROPOSTA_11.4.md` e `docs/proposta_11.4/` (`depois-lapa.png` = mesmas vistas depois).
- Peças novas em `src/world/props.js`, todas PROVISÓRIAS (caixas mescladas por material): saco de lixo, contêiner, caçamba, cartaz/lambe-lambe, varal, carrinho de catador, vaso, orelhão, carrinho de ambulante, pertences (colchão + papelão + caixote + rádio + sacola). Cores novas: `cacamba`, `posterA/B/C`; roupas, sacos e rodas reaproveitam cores existentes para gastar menos desenhos.
- Onde: sob o viaduto (2 cantos de outras pessoas com varal, cartazes no muro e pilares, caçamba na ponta norte, contêiner + carrinho de catador na ponta sul); praça (leste: bancos, lixeira, árvore, ambulante; norte: orelhão, vasos, sacos, cartazes); alto da escadaria (banco, vasos, sacos, lixeira) e mirante oeste (banco, vaso); rua comercial (cartazes entre lojas, caixotes, papelão, sacos; calçada com 1,9 m livres); beco (sacos).
- Pertences de outras pessoas: ponto novo `alheio` (`src/interaction/interaction.js`): botão "Olhar", só texto, não mexe na mochila. Furto fica para 11.7/11.8.
- Vazio por setor (auditoria): viaduto 43% → 14%, escadaria 24% → 7%, praça 21% → 7%; rua comercial, beco e descanso iguais. O que sobra sob o viaduto é o corredor dos NPCs.
- Comida no chão (fome reposta/dia): ≈ 261 → ≈ 126 (1,5× o consumo de ≈ 83). Manga a cada 20/20/24 h (era 8/8/10), pão 24 h (era 12), feijão 24 h (era 16). Recicláveis 26 → 42/dia (5 pontos novos de garrafa/papelão). Saves antigos: tempos novos valem para o futuro; itens novos aparecem disponíveis.
- Custo (emulação, não é FPS): Lapa 113 → 131 malhas, 9.330 → 11.022 triângulos, 44 → 48 materiais; vista praça → viaduto 25 → 34 draw calls.
- Teste novo `tests/mapFill.test.js` (categoria "mundo" da regressão): comida da Lapa entre 1,3× e 1,7× o consumo, ST abaixo de 1×; recicláveis ≥ 40/dia; nada novo com colisão nas ligações do grafo dos NPCs (2 encostos antigos listados); "Olhar" não muda a mochila.
- Correção de teste: `tests/e2e/clouds.cjs` falhava às vezes quando o dia 2 era sorteado nublado/chuva (8h ficava ≥ 0,7). Agora fixa o dia 2 limpo nesse trecho. Era instabilidade do teste desde 11.2b, não da 11.4.

### 11.4b: Santa Teresa e Méier (mesma proposta aprovada)
- Santa Teresa: ponto do bonde coberto (também abriga da chuva) e canteiro com árvore no Largo, orelhão, vasos; fundo da feirinha com caixotes, sacos, contêiner e carrinho guardado (lugar da futura "xepa" do 11.5); lixeira e vaso na ladeira; banco virado para a vista e vasos no mirante. Tudo conferido contra o grafo dos NPCs (teste `mapFill`, sem encostos novos).
- Méier (provisório, preenchimento leve): banca de jornal, camelô (pano com mercadoria), lixeiras e sacos nas calçadas; 4 recicláveis.
- Vazio medido (mesma regra, auditoria atualizada para contar cobertura pequena como marco): Largo 19% → 8%, feirinha 18% → 2%, ladeira 13% → 1%, mirante 11% → 2%, Méier 9% → 1%. As metas da proposta (~12%) foram superadas; sobra só o miolo do largo, onde passam os NPCs.
- Recicláveis/dia: Santa Teresa 14 → 23; Méier 0 → 6. Comida inalterada (ST ≈ 36 de fome/dia, Méier 0). Itens novos: `st-papelao-3/4`, `st-garrafa-3/4`, `me-garrafa-1/2`, `me-papelao-1/2`.
- Nota de método: a auditoria da 11.4a contava só peças grossas; a regra nova (cobertura ≤ 12 m² conta) muda o "antes" do Méier de 24% para 9% e a rua comercial da Lapa de 5% para 0%. Comparações da 11.4b usam a regra nova nos dois lados.
- Capturas: `docs/proposta_11.4/depois-santaTeresa-meier.png`.
- Ainda não medido: draw calls/triângulos de Santa Teresa e Méier antes/depois (medi só a Lapa).

## Etapa 11.5: dinheiro, ferro-velho e compras (doc de economia aprovado em 13/12/2026)
- Números e decisões em `docs/ECONOMIA_11.5.md` (seção 9 = resultado e desvios). Todos os preços e limites em `src/economy/config.js`.
- `src/economy/money.js`: saldo em centavos (`state.money`; save antigo abre com 0; `validate` recusa valor não numérico), `fmtMoney` ("R$ 2,10"),
  venda no ferro-velho (8h-17h; por dia, 10 unidades de cada a preço cheio e mais 10 pela metade, depois não compra: latinha R$ 0,10, garrafa R$ 0,12, papelão R$ 0,20),
  compras com estoque diário (`flags.vendaN`). `src/economy/trade.js`: trocas com estoque por dia (`flags.trocaN`, 1/dia; Cida amiga 2 pães; Jorge 2/dia).
- Ferro-velho: banca provisória sob o viaduto (`scrapStand`, x 46,4 z 34,2), ação "Vender recicláveis". Saldo aparece só no cabeçalho da mochila (sem HUD nova).
- Diálogos: opção "Comprar" com a Cida e a Neide (não com desconfiança), "(acabou por hoje)" quando a troca esgota, falas novas de estoque.
- Testes: `tests/economy.test.js` (9), `tests/farming.test.js` (2), e2e `tests/e2e/economia.cjs` (venda fechada às 7h e aberta às 10h por R$ 1,80,
  saldo na mochila, pão comprado da Cida, troca esgotada, save com dinheiro). Categoria nova "economia" na regressão.
- Farming ganancioso (7 dias, Lapa): R$ 2,76 no 1º dia e R$ 4,14-4,60 nos seguintes, saldo final R$ 24,23; comida grátis 119-184/dia (limite 208).
  A mochila de 8 espaços é o que segura o acúmulo.
- **Achado do jogador honesto (resolvido em 13/12/2026, sem mudar números do jogo):** o robô do teste comia aos 50, acima do aviso (40), então nunca via o aviso. Medido com 3 limiares de comer (5 dias, só chão + 3 h de catação): come aos 50 → fome mínima 50, 0 h em aviso, saldo R$ 6,54; aos 40 → mínima 40, 0 h; aos 35 → mínima 35, **12 h em aviso**, saldo R$ 0,70; aos 30 → mínima 30, 25 h em aviso, saldo R$ 0,70. Saúde 100 em todos. Conclusão: a comida do chão dá folga a quem come cedo, mas quem espera o aviso passa por ele e nunca chega ao crítico (20); nada a rebalancear. O teste agora tem duas versões (proativo e reativo) em `tests/farming.test.js`.

## Etapa 11.9a P1: desenho dos NPCs separado do comportamento (feito, sem mudança visual)
- `src/npc/npcView.js` foi removido. Agora: `src/npc/view/characterView.js` (diretor por região: posição no chão, nome flutuante, estado de animação), `animationState.js` (função pura: pose da simulação → postura + `talking`; fase do balanço pelo id), `looks.js` (leitura do `look` com padrões; `look.rig` escolhe o corpo, padrão `boxes`) e `rigs/boxes.js` (o boneco de caixas de antes, movido sem mudar).
- Interface do rig: `object3d`, `height`, `setAnimation(postura, { talking })`, `update(dt, t)`, `setLOD(n)`, `dispose()`. Posturas: `idle`, `walk`, `sit`, `lie`, `juggle`. Conversa não é postura (quem está sentado conversa sentado).
- O desenho passa a receber o `talkingId` (antes só a simulação recebia). `SMU.game.npcView.stats()` expõe contagens para testes.
- Mudança pequena e intencional: a fase do balanço de cada NPC vem do id (antes era sorteada a cada carga da região).
- **Contagens (emulação, Lapa, mesma hora e câmera, antes = depois):** 3 NPCs, 18 malhas visíveis, 420 triângulos, 18 geometrias, 1 material. Não é FPS (decisão do usuário: FPS só no portão final do piloto).
- **Imagens (Jorge sentado no beco e deitado no viaduto, mapa real):** código antigo × novo sem diferença além de ruído de renderização (±1 de nível de cor em 377 pixels, o mesmo número que aparece entre duas rodadas do mesmo código; faixa do céu varia com pássaros/nuvens). Capturas "antes" em `docs/piloto_11.9a/` e script `tests/e2e/capturas-jorge.cjs`.
- Testes: `tests/characters.test.js` (4) e e2e `tests/e2e/npccount.cjs` (contagens + contrato do rig), na categoria "NPCs". `npm test` 116/116; regressão completa **30/30** (8 min 30 s), commit 7a9711c.
- **Não feito (P2-P5):** rig procedural, animações novas, o Seu Jorge com corpo novo, medição de FPS no portão final.

## Etapa 11.9a P2: corpo procedural do Seu Jorge (feito, parado; aguardando portão visual)
- `src/npc/view/rigs/procedural.js`: malha única com esqueleto (`SkinnedMesh`, 18 ossos com nomes fixos para um GLB futuro), partes arredondadas (torno e elipsoides), pesos só nas juntas (cotovelo e joelho), cor por vértice, 1 material compartilhado, recorte de visibilidade desligado.
- Aparência do Jorge (aprovada no plano): chapéu de aba mole cor de areia, cabelo e barba curta grisalhos, jaqueta de trabalho com a gola da camiseta aparecendo, calça cinza, sapatos, sacola de ráfia atrás do quadril com alça cruzada. Campos novos no `look` dele: `hatColor`, `beard`, `beardColor`, `bag` (o rig de caixas ignora).
- Posturas **paradas** (o movimento é do P3): em pé, andando (um quadro do passo), sentado no chão com joelhos e cotovelos dobrados, deitado de costas. Sentado e deitado assentam no chão pela forma já dobrada (caixa da malha com os ossos aplicados).
- **Medido (emulação):** 1.498 triângulos (orçamento 1.500), 1 malha, 18 ossos; altura 1,775 m com chapéu (corpo 1,72); pé no chão em pé, sentado (0 a 1,185 m) e deitado (0 a 0,46 m); geometrias liberadas no dispose. Contra o boneco de caixas (6 malhas, ~176 triângulos): menos desenhos, mais triângulos.
- **O Jorge continua com caixas para quem joga.** O corpo novo só aparece com `SMU.setRig('jorge', 'procedural')` (gancho de teste); vira padrão depois do portão visual.
- Capturas no mapa real (praça ao meio-dia, viaduto à noite, beco, cama, andando): `docs/piloto_11.9a/p2-jorge-folha.jpg`, `p2-jorge-rosto.jpg`, `antes-depois-sentado.jpg`, `antes-depois-deitado.jpg`. Scripts: `tests/e2e/piloto.cjs`, `tests/e2e/capturas-jorge.cjs`.
- 3 rodadas de ajuste visual: mancha da camiseta (cor interpolada em triângulos grandes) virou gola; transição jaqueta/calça nítida (anel duplo no perfil); ombros mais baixos; olhos menores; barba cinza; sacola para trás; braços ao longo do corpo deitado.
- Testes: contrato do corpo procedural no e2e `npccount`. `npm test` 116/116; regressão completa **30/30** (8 min 28 s), commit 88a7a2e.
- Limites conhecidos: parece boneco estilizado, longe da prancha (esperado, registrado no plano); a pelve fica um pouco mais clara que as pernas com sol baixo; sentar é sempre no chão (banco fica para a fase B, Tião e Damião).

## Etapa 11.9a P3-P5: animação, testes e medição do piloto (feito, em emulação)
- `src/npc/view/gait.js` (puro): passo por **distância andada** (1,5 m por ciclo, escalado pela altura), velocidade medida pelo diretor (salto > 6 m/s ignorado), "andar sem sair do lugar" (pausa, conversa) vira parado, mistura de posturas em 0,25 s, LOD (> 15 m atualiza a ~15 Hz).
- `rigs/procedural.js`: pose = base estática + variações animadas. Andar (coxa/braço opostos, joelho, quadril desce, torção do tronco), parado (respirar, apoiar o peso, olhar em volta), sentar, deitar, conversa (cabeça para o jogador até ±0,6 rad, aceno, gesto da mão direita; deitado não gesticula).
- O Seu Jorge usa o corpo procedural por padrão (`rig: 'procedural'` no look). Os outros 5 NPCs seguem com caixas até o usuário aprovar o piloto.
- **Medido (emulação):** 10 cruzamentos de coxa em 10,2 esperados (ciclo segue a distância); amplitude da coxa 0,46 rad; pé no chão (tornozelo 0,062-0,088 m, parado 0,080); pausa com sacola aberta = coxa 0,000; conversa: braço direito 0,50-0,75 rad; sentar sem salto (maior variação de osso 0,26 rad).
- **Ida e volta Lapa⇄Santa Teresa ×4 sem vazamento:** geometrias estáveis em 96, 1 malha com esqueleto, 1 esqueleto, 3 rótulos. Salvar e continuar: o save não guarda nada de desenho. Custo do `update` do rig 0,001-0,005 ms por chamada (só CPU, não é o custo de skinning na GPU).
- **Contagens (Lapa, mesma hora e câmera), caixas × procedural:** malhas de NPC 27 × 19; triângulos de NPC 528 × 1.846; draw calls 90 × 85; triângulos da cena 10.454 × 11.808.
- **FPS (portão final, emulação SwiftShader, 860x400, qualidade média, 3 rodadas alternadas):** câmera fixa 60,0 × 59,7; girando 59,9 × 59,7; pior quadro 22,3 × 27,8 ms (ruído de vsync, 1 quadro de 33 ms em cada). **Sem diferença mensurável em emulação. O custo real de skinning em GPU de celular NÃO foi medido** (precisa do APK, só se o usuário pedir). Script: `tests/e2e/fps-piloto.cjs`.
- Pendente: o usuário jogar o piloto e aprovar; só então a fase B.

## Etapa 11.9b B1: gerador de corpo com parâmetros (feito; plano 11.9b aprovado em 13/12/2026, 7 decisões)
- `src/npc/view/rigs/procedural.js` agora lê parâmetros opcionais do `look` (lista no cabeçalho do arquivo): `body` (multiplicadores `shoulder`, `chest`, `waist`, `hip`, `depth`), `sleeve` (`longa`/`curta`/`regata`), `apron`, `suspenders`, `collar`, `hairStyle` (`curto`/`crespo`/`preso`/`nenhum`), `hat` (`chapeu`/`turbante`/`capuz`), `bag` (`rafia`/`tiracolo`/`mochila`), `bagColor`, `strapColor`, `sleeveColor`, `hoodColor`, `shoe`. Mesmo esqueleto de 18 ossos para todos.
- **Jorge idêntico ao piloto:** teste confere o hash SHA-1 da geometria (posição, normal, cor, ossos, pesos, índices) e os 1.498 triângulos. Sem parâmetros o código gera byte a byte o mesmo corpo.
- Testes: `tests/bodyGenerator.test.js` (7): o Jorge igual; 5 combinações dentro do orçamento (≤ 1.500; medido: Cida 1.460, Bia 1.394, Tião 1.294, Neide 1.472, Damião 1.434), pesos somam 1, pé no chão, altura e largura razoáveis; parâmetros mudam o corpo só quando pedidos. Ajuda nova `tests/helpers/useThree.js` deixa o Node importar o Three.js empacotado (testes de geometria sem navegador).
- Folha de teste visual (fora do mapa, só para ver a geometria): `tests/e2e/variantes.cjs`. **Ainda não é o aceite visual**: as aparências finais e o mapa real vêm no B2/B3.
- Regressão completa **32/32** (0 falhas, 0 pulados; `npm test` 130/130), commit 0eaeb39.
- Nenhum NPC além do Jorge usa o corpo novo ainda (os looks da Cida, Bia, Tião, Neide e Damião não mudaram).
- Pendente de ajuste no B3: o capuz vê-se alto de frente (a gola caída sobre os ombros), a mochila da Bia é um bloco liso.

## Etapa 11.9b B2: Dona Cida e Bia com corpo procedural (feito; aguardando portão visual 1)
- Looks em `src/npc/data/cida.js` e `bia.js` (`rig: 'procedural'`). Cida: corpo feminino maduro, turbante azul e lilás com nó atrás (`hatColor2`), blusa lilás de manga curta, avental claro de alças. Bia: corpo jovem e magro, cabelo crespo, regata marrom, jeans, tênis claro, mochila cinza.
- **Malabares** (`look.juggle`): braços à frente, mãos subindo e descendo alternadas, cabeça para cima; 3 bolinhas num só desenho (`InstancedMesh`, material compartilhado) que seguem as mãos de verdade (posição do osso), em arco de uma mão à outra. Só aparecem na pose. **Na conversa ela para** (postura parada) e volta depois.
- Capturas no mapa real (Lapa, com luz e chão de verdade): `docs/fase_b_11.9b/b2-cida.jpg`, `b2-bia.jpg`. Script genérico `tests/e2e/capturas-npc.cjs NPC` (volta de câmera, rosto, cada lugar da agenda, andando; a câmera acompanha o chão sob o NPC).
- 2 rodadas de ajuste: turbante (era uma touca lisa; ficou mais alto, duas cores e nó); câmeras do roteiro (barraca, mirante elevado).
- **Contagens na Lapa (emulação):** 3 NPCs procedurais = 4 desenhos (3 corpos + bolinhas), 4.366 triângulos de gente (caixas: 528; piloto: 1.846). Orçamento por corpo mantido (medido: Cida 1.438, Bia 1.394; corrigido em 14/12: o B2 dizia "Cida 1.490", que era estimativa, não medição).
- Testes: `characters` (Jorge, Cida e Bia procedurais; os outros de caixas); e2e `animacao` com a Bia (bolinhas visíveis, acima das mãos, em movimento; somem na conversa e voltam).
- **Teste do estalo trocado (era instável):** a medida antiga do Jorge sentando (salto de osso amostrado de fora da página) variou 0,31-0,84 rad no mesmo código. Agora amostra dentro da página a cada quadro e mede velocidade em janela de ≥ 50 ms: 9,4-12,8 rad/s em 3 rodadas (previsto ~12 para a mistura de 0,25 s); sem a mistura dá 34 (o teste pega o estalo).
- **Teste `personagem` corrigido:** contava 1 corpo com esqueleto (só valia para o piloto); agora conta um por NPC procedural da região. A folga "+3 geometrias contra o início" era frágil: o contador da GPU só conta o que já foi desenhado (medido com a cena idêntica: 98→96 antes da 11.9b, 88→92 depois). Vazamento agora = cena mudou, ou geometrias/**texturas** crescem entre voltas. Achado ao testar o teste: sem liberar os corpos, as geometrias não vazam (a troca de região descarta a cena), mas a **textura dos ossos de cada esqueleto vaza** (3 por volta); a checagem nova pega isso (conferido desligando a liberação numa cópia).
- Regressão completa **32/32** (0 falhas, 0 pulados; `npm test` 130/130), commit b280fbd.
- Notado, não mexido: no mirante a Bia fica de costas para a vista (direção do nó vem da etapa 5, igual no boneco de caixas).

## Etapa 11.9b B3: Damião, Seu Tião e Neide com corpo procedural; sentar em banco (feito; aguardando portão visual 2)
- **Sentar em banco, decidido pelo desenho** (`gait.js: seatHeight`, `characterView.js`): desnível entre o chão sob o corpo e o chão 0,5 m à frente; de 0,3 a 0,6 m é assento, fora disso senta no chão. Medido no mapa: os 4 bancos de Santa Teresa dão 0,48 m; beco do Jorge, escadinhas e varanda do Tião, 0. Agenda, simulação e save não mudam.
- Corpo (`procedural.js`): postura `sitSeat` com canela na vertical e coxa num ângulo achado por bisseção para cada corpo e altura de assento: nádega (junta do quadril menos a espessura da coxa) no assento, sola no chão; recua 10 cm no assento para a coxa não entrar na borda. Medido: coxa 1,26 (1,58 m) a 1,38 rad (1,74 m); sola a 0,000 m do chão e nádega a 0,000 m do assento nas 5 alturas; no mapa real, Damião no banco do largo: tornozelo 0,081 m (esperado 0,081), nádega 0,000.
- **Erro achado e corrigido no caminho:** a medida misturava coordenadas do mundo (osso) e locais (vértice com esqueleto, que o Three.js devolve no espaço local depois que o renderizador atualiza a malha). No teste de unidade a malha nunca tinha passado pelo renderizador, e por isso o teste não via o erro (no jogo a coxa ia ao limite, 2,05 rad). O teste agora atualiza a malha como o renderizador antes de medir, e falhava antes da correção.
- Aparências (looks nos arquivos de cada NPC): **Damião** moletom com capuz levantado (calota fechada em cima e abertura do rosto na frente; a primeira versão, um torno cortado de cima a baixo, deixava o topo da cabeça descoberto), barba escura, saco de ráfia, ombro direito machucado (`stiffArm`: ombro mais baixo, braço balança 40%); **Seu Tião** cabelo branco `rente` (o `curto` é feito para ficar sob o chapéu e deixava o topo à mostra), regata clara, suspensório, calça social, um pouco curvado (`stoop`); **Neide** coque, regata escura, avental verde, bolsa a tiracolo.
- Triângulos medidos dos 6: Jorge 1.498, Neide 1.472, Damião 1.442, Cida 1.438, Bia 1.394, Tião 1.294 (orçamento 1.500). Santa Teresa: 3 desenhos, 4.158 triângulos de gente.
- Capturas no mapa real: `docs/fase_b_11.9b/b3-damiao.jpg`, `b3-tiao.jpg`, `b3-neide.jpg` (`tests/e2e/capturas-npc.cjs` agora carrega a região e o grafo de cada NPC).
- Testes: `characters` (os 6 procedurais; regra do assento: banco, chão plano, varanda, degrau baixo, muro alto, pés acima); `bodyGenerator` (banco em 4 alturas, corpo girado e deslocado como no jogo); e2e `animacao` (Damião no banco do largo).
- Regressão completa **32/32** (0 falhas, 0 pulados; `npm test` 132/132), commit 50b6f70.
- **Limite conhecido (resolvido em 14/12/2026):** a varanda do Tião não tinha cadeira. Agora há uma cadeira simples (`chair()` em `src/world/props.js`, colocada em `varandaSent`); às 18h ele senta nela em `sitSeat` (captura `docs/fase_b_11.9b/b6-tiao-cadeira.jpg`). Sem POI de assento: é a cadeira dele.

## Etapa 11.9b B4/B5: carga com os 6 corpos, viagens, save e FPS final (feito, em emulação)
- **Save e continuar em Santa Teresa** (e2e `personagem`): o Seu Tião sentado no banco volta sentado no banco, com o mesmo ângulo de coxa (1,34 rad). O Damião salvo no **meio da rota** (a 13 m do banco, destino já gravado) retoma o caminho e chega ao banco depois de continuar. O teste falha sem a correção do `rebind()` (Damião parado a 13 m do destino), então ele prova a correção, não só o corpo.
- Ida e volta Lapa ⇄ Santa Teresa ×4 com 3 corpos por região: sem vazamento (cena, geometrias e texturas iguais a cada volta). Custo do `update` dos corpos: 0,0005 a 0,0011 ms por chamada (só CPU).
- **Contagens, 6 NPCs, mesma cena (3 NPCs em fila a 4 m da câmera), caixas × procedural:**

| | Lapa caixas | Lapa corpo novo | Santa Teresa caixas | Santa Teresa corpo novo |
|---|---|---|---|---|
| malhas de NPC | 27 | 4 | 27 | 3 |
| triângulos de NPC | 528 | 4.366 | 504 | 4.208 |
| draw calls (cena) | 110 | 93 | 79 | 64 |
| triângulos da cena | 10.934 | 14.916 | 7.946 | 11.758 |

- **FPS (portão final da fase B; emulação SwiftShader, 860x400, qualidade média, 3 rodadas alternadas):** 60,1 a 60,2 fps nos quatro casos, fixo e girando. O FPS trava em 60 (vsync) e não mostra diferença. Para ter um sinal mais sensível medi também o **tempo de um quadro sem vsync** (40 renders seguidos, cada um terminado por leitura de 1 pixel): **Lapa 11,8 → 12,7 ms (+0,9 ms, +8%)**; **Santa Teresa 14,8 → 15,9 ms (+1,1 ms, +7%)**. Esse tempo é de um renderizador de **software** (CPU), então inclui a pele dos vértices na CPU; **não é o custo numa GPU de celular, que continua NÃO medido** (precisa do APK, só se o usuário pedir). Pior quadro isolado 16,8 a 27,8 ms: ruído de vsync (um quadro de 33 ms por rodada).
- Uma 1ª versão da medida sem vsync dava 0,1 ms por quadro: `gl.finish()` não esperava o rasterizador no ANGLE/SwiftShader. Trocado por leitura de 1 pixel (`fps-fase-b.cjs`); o 0,1 ms foi descartado.
- Regressão completa **32/32** (0 falhas, 0 pulados; `npm test` 132/132), commit 12c2a13.
- **Estado da fase B:** implementada e testada em emulação; **portões visuais 1 (Cida, Bia) e 2 (Damião, Tião, Neide) vistos pelo usuário só por capturas**; não jogada por ele ainda; **nenhuma medição em celular**. Pendente: o usuário jogar; decidir a cadeira na varanda do Tião; APK de marco só se pedir (protocolo v1.1 exige validação Android antes de aprovar a integração completa).
- **Atenção para a 11.6 (mais gente na rua):** cada NPC procedural custa ~1.400 triângulos e 1 desenho; 20 pedestres a mais seriam ~28 mil triângulos, quase o dobro da cena inteira hoje. Não decidido; medir no aparelho antes (reduzir para ~500 triângulos ou compartilhar geometria por tipo de corpo).

## Etapa 11.6 P1/P2: figurantes e o piloto do catador (feito em emulação; aguardando portão 1 do usuário)
Plano aprovado em `docs/PLANO_11.6.md`. **Implementado e testado só em emulação; nada testado no celular.**
- **P1, corpo leve** (`look.detail = 'leve'`, `src/npc/view/rigs/procedural.js`): mesmo esqueleto de 18 ossos e mesma animação, com 6 lados nos tornos, menos anéis em tronco/braço/perna, sem pescoço, gola, pupila, sobrancelha, orelha, boca e polegar. Medido: 548 a 644 triângulos (pleno: 1.294 a 1.498), 1 desenho. O caminho padrão não mudou (Jorge pleno: SHA-1 `9f6eaf27…`, 1.498 triângulos). Prancha pleno × leve: `tests/e2e/variantes-leve.cjs`.
- **P2, figurante na arquitetura existente:**
  - Perfil com `kind: 'figurante'` (`src/npc/data/catador.js`): mesma agenda, mesma simulação (`createNpcSim`), mesmo `rel` e mesmo save dos personagens. `lookOf` dá `detail: 'leve'` por padrão a figurante.
  - Conversa curta (`src/npc/figurante.js`): sem retrato (`dialoguePanel` esconde a imagem), 4 opções (cumprimentar uma vez por dia, perguntar, ser grosso, tchau), sem pedir/oferecer/negociar/comprar/missão. A fala varia por memória (ofensa ou ajuda recente), chuva, hora do dia e estado do jogador.
  - Limite de desenho (`src/npc/view/figLimits.js`, preset de qualidade): só os mais próximos são desenhados e animados. Baixo 25 m / 3, médio 35 m / 5, alto 45 m / 6. Os demais continuam na simulação.
  - Piloto: **Welington, catador da Lapa** (nome, aparência e falas provisórios). Agenda 13h-17h pelas ruas (`ruaO/ruaC/ruaL`), 17h-18h30 `viaS` (ferro-velho), 18h30-20h `sinal`, de 20h às 13h em casa (`saidaO`, escondido). Não recolhe itens do mundo.
- **Desvio do plano (D6):** o estado do figurante em `state.npcs` nasce junto com o dos outros (`initNpcState`, ~100 bytes), em vez de só na primeira conversa. A posição precisa estar no save para ele continuar a rota. Saves antigos continuam válidos (testado).
- **Testes:** `tests/figurantes.test.js` (10), mais 8 de corpo leve em `tests/bodyGenerator.test.js`; e2e `tests/e2e/figurante.cjs` (conversa pela interface, memória após salvar/continuar, limite de desenho por distância e qualidade, agenda dia/noite) e capturas no mapa real (`capturas-npc.cjs ... catador`).
- **Ainda não feito:** FPS/render com figurantes (só no portão final P5, regra do usuário); celular real; os outros figurantes (P3 Lapa, P4 Santa Teresa).

## Etapa 11.6 P3/P4: população, transeuntes de balão e animais (feito em emulação; nada no celular)
Escopo ampliado a pedido do usuário (mapa "muito vazio"). Detalhes e desvios em `docs/PLANO_11.6.md`.
- **Três tipos de figurante** (`src/npc/data/figurantes/base.js`): `falante` (conversa curta, como o catador), `passante` (`talk:'balao'`: um toque mostra uma fala numa mensagem do HUD, sem painel e sem memória) e `animal` (`kind:'animal'`, `speed:1.25`, não sólido, não é alvo de conversa, sem rótulo). `dia(inicio, lista)` monta a agenda do dia com janelas escondidas e `depois`.
- **Elenco:** Lapa (`figurantes/lapa.js`): gari Raimundo, ambulante Lúcia, Tônico e Rosângela (em situação de rua, com rotina), 6 transeuntes, cão Pipoca e gata Mingau. Santa Teresa (`figurantes/santaTeresa.js`): carteiro Valdir, feirante Lourdes, 6 transeuntes, cães Caramelo e Pretinha. Nomes, aparências e falas provisórios.
- **Rig de animal** (`src/npc/view/rigs/animal.js`): um SkinnedMesh, 8 ossos, cor por vértice, posturas parado/andando/sentado/deitado, ~372 triângulos (cão e gato). Usa `assemble` do rig procedural.
- **Limites de desenho** (`figLimits.js`, `quality.js`): gente 4/8/10 e animais 2/3/4 (baixo/médio/alto), distância 25/35/45 m. `npcView.stats()` devolve `figurantes` e `animais` (total/desenhados). A simulação continua cobrindo todos (NPCs longe só teleportam ao fim da rota).
- **Restrição de agenda:** cada trecho de um laço (`spots` + `every`) precisa caber em `every × velocidade` (1,15 m/min; animal 1,44). Há teste de dados que verifica todos os trechos.
- **Testes:** `npm test` 158/158 (novos: `animais.test.js`, `figurantes.test.js` ampliado com densidade por hora e trechos); e2e `populacao.cjs` (elenco, rua em várias horas, conversa de balão, animal não conversável), `figurante.cjs` adaptado. Densidade medida: 4 a 10 pessoas visíveis na Lapa de dia; Santa Teresa ≥ 3.
- **Ferramenta nova:** `tests/e2e/planta.cjs` (planta ortográfica do mapa real, com grade em Python) para marcar lugares com coordenadas.
- **P5, custo da multidão (emulação SwiftShader, 860×400, NÃO é celular):** `tests/e2e/fps-populacao.cjs`, 3 rodadas por qualidade, às 12h, três condições: sem figurantes desenhados, com (cena normal) e pico (todos num leque de 3 a 12 m à frente, tetos de desenho atingidos). Resultados brutos em `docs/fase_11.6/fps-populacao-*.txt`.
  - Tempo de render sem vsync (mediana, ms), Lapa sem → com → pico: baixo 9,4 → 9,5 → 9,1; médio 13,6 → 14,2 → 14,4; alto 12,8 → 13,9 → 14,2. Santa Teresa: baixo 8,3 → 9,6 → 9,2; médio 13,5 → 13,7 → 14,2; alto 13,4 → 13,3 → 14,0. O custo no pico fica em +0 a +1,4 ms; parte é ruído (a medição varia ~1 ms entre rodadas).
  - FPS ficou em 57 a 60 em todas as condições (o pior: Lapa médio no pico, 57,9 parado e 56,7 girando; a emulação trava em 60). Chamadas de desenho: Lapa 93 → 98–105; Santa Teresa 63 → 65–73.
  - Simulação: `sim.update` custa ~0,005 a 0,008 ms por chamada com 16 NPCs (Lapa), desprezível.
  - Limite honesto: software não mede GPU de celular, e o pior quadro isolado (33 a 72 ms) aparece também sem figurantes (carregamento/GC). **Nada disso prova desempenho no celular intermediário.** Falta medir no aparelho.
- **Ainda não feito:** celular real (FPS/memória no aparelho) e o portão 1 explícito do usuário sobre o padrão dos figurantes. Com o elenco completo a folha de elenco soma ~11,3 mil triângulos de NPCs. Tudo que é multidão, rota e fala é provisório.
- **Backlog (não implementar sem plano aprovado):** `docs/BACKLOG_IDEIAS.md`.

## Etapa 11.7a V1/V2: o vão e a Kelly (feito em emulação; nada no celular)
Plano aprovado em `docs/PLANO_11.7a.md` (14/12/2026). Tudo provisório (formas simples; nome, aparência e falas da Kelly).
- **V1, o vão** (`src/world/sectors/viaduto.js`): recuo de 7 × 5 m atrás da caçamba, ao norte do viaduto da Lapa (x 37–46, z −48 a −41), entrada por uma fresta de 1,2 m no canto noroeste (x 38–39,2). Piso, paredes, telhado de zinco baixo (cobertura contra chuva), colchão limpo, caixote com garrafa térmica, varal, caixa laranja e sacos pretos ao fundo, ponto `vao-kelly` ('Olhar'). A área do setor passou a [37, −48, 50, 36].
- **Correção de mapa:** havia um buraco em que dava para sair do mapa pelo canto noroeste (fresta de 1 m entre o viaduto e o prédio azul, em z −41 a −40, levando ao vazio ao norte). A parede oeste do vão fecha a fresta. `tests/e2e/vao.cjs` busca por área (grade de 0,1 m, raio 0,3 m) o que o jogador alcança e confirma que o vão é acessível e que nada ao norte é alcançável fora dele; foi conferido que o teste FALHA no mapa antigo.
- **V2, Kelly** (`src/npc/data/kelly.js`, personagem completa, corpo procedural pleno, sem retrato): 27 anos, de Queimados, manda dinheiro à mãe. Agenda: 3h45–5h volta ao vão (~1 h de caminhada, medido no teste), 5–12h dorme no colchão, 12–15h almoça na barraca da Dona Cida, 15–19h praça, 19–21h perto do sinal (conversa com a Bia), 21h–3h45 esquina da rua comercial (`busy`). Nós novos no grafo (`viaFim`, `vaoPorta`, `vaoFresta`, `vaoDentro`, `vaoCama`, `esquina`).
- **Conversa de quem trabalha** (`src/npc/dialogue.js`, `slot.busy`): atende curto, só "Tchau", e pede para voltar de dia. Falar de novo na mesma noite é **ronda**: grava `rel.flags.rondou` (a V3 usa isso para ela recusar o vão naquela noite). Noite seguinte recomeça sem rancor. O trabalho dela não aparece em fala nem em tela (teste de texto).
- **Testes:** `npm test` 165/165 (`tests/kelly.test.js`: 7); e2e `vao.cjs` e `kelly.cjs` (dorme no vão, conversa pela interface em 4 situações, save/continuar, volta ao vão). Regressão completa de V1: 35/35. Contagens de NPC da Lapa agora 17.
- **V3, cigarro e a noite no vão** (feito em emulação):
  - **Cigarro** (item `cigarro`, verbo "Fumar"): +4 energia, −3 sede, −0,3 saúde por cigarro (causa "cigarro" aparece no desmaio), fome cai 40% mais devagar por 1 h, dependência +6 (cai 10 por dia sem fumar). Acima de 30 de dependência, 8 h sem fumar dá **fissura**: cansa 15% mais, com aviso antes. Números em `SUBST` (`src/needs/config.js`); lógica em `src/needs/substances.js` (a V4 estende para maconha e cocaína).
  - **Lúcia vende** cigarro a R$ 1,00, até 3 por dia (conversa de figurante ganhou "Comprar", `src/npc/figurante.js`). Dá para **dar** cigarro à Kelly e ao Jorge (sobe a confiança; `wants`). Desvio do plano: o Tônico é figurante e não tem "Oferecer"; não dá cigarro a ele por enquanto.
  - **O convite** (`src/missions/vao.js`, mesmo formato das missões, sem objetivo): de dia (12h–21h), "Perguntar se dá para passar a noite no vão". Confiança neutra: ela pede **um cigarro**; amiga: de graça; desconfiada: não. A licença vale **só a noite em que foi pedida** (a "noite k" vai de 12h a 12h). Dormir só das 21h às 4h, no papelão do hóspede (ponto `vao-kelly`, tipo abrigo: ninguém acorda o jogador).
  - **Ronda derruba:** falar com ela duas vezes na mesma noite no trabalho dela ("ronda") faz o vão ficar negado naquela noite, com o motivo dito; no pedido do dia seguinte ela também lembra.
  - **Manhã:** ela volta "quase de manhã", se ajeita do outro lado do colchão por causa do frio e serve o café da térmica (energia +12, sede +4), e a confiança sobe como vizinha. O texto não mostra nada além de frio, café e conversa (teste de texto).
  - **Testes:** `npm test` 173/173 (`tests/vao.test.js`: 8); e2e `vaonoite.cjs` (convite, 14h negado, noite inteira pela interface, ronda, compra na Lúcia, fumar).
- **V4, maconha, cocaína, Rafa e reações** (feito em emulação; nada no celular; tudo provisório):
  - **Baseado** (`baseado`, "Fumar"): 2 h de onda (anda a 90%, tinta quente, dormir rende +2 de energia/h); depois 3 h de **larica** (fome cai 1,8×), com aviso antes. Sem dependência modelada. A Dona Cida comenta o cheiro (uma vez por dia, só fala, não mexe na confiança).
  - **Papelote** (`papelote`, "Cheirar"; R$ 20 com o Rafa): +35 de energia na hora, 40 min de onda (pode correr cansado, sem fome, FOV +5, tinta clara); depois 4 h de **queda**: −40 de energia, −4 de saúde (causa "cocaína" no desmaio), fome 1,5× (escurece a tela). **Dependência** +25 por dose (cai 8/dia): acima de 40, de 6 h a 24 h depois há **fissura** (cansa 1,3×) com aviso que cita o CAPS AD. **Risco com aviso antes:** segunda dose em 2 h pede confirmação (usar de novo em 20 min) e custa −15 de saúde; terceira em 4 h pede confirmação e zera a saúde (desmaio, causa explicada). O aviso nunca gasta o item.
  - **Rafa** (figurante falante, só 22h–3h na Lapa): só vende se perguntado; baseado de graça uma vez por noite; primeira dose por conta dele (uma vez); depois R$ 20 (máx. 2 por dia); desconfiado não vende; mochila cheia desliga a oferta. Não é morador de rua. Lapa agora tem 18 NPCs.
  - **Reações:** Kelly recusa quem está alterado (cocaína nas últimas 6 h) e derruba a licença do vão; amigos (Bia, Neide) comentam o CAPS AD se a dependência passa de 40 (uma vez por dia, só fala).
  - **Tela:** `<div id="efeito">` + classes `t-maconha/t-coca/t-queda`; FOV via `camera.fov` em `gameplay.update`.
  - **Regra de balanço:** toda onda custa mais do que dá (`tests/substancias.test.js`: em 12 h, acordado ou dormindo, com substância nunca fica melhor do que sem) e nenhuma receita, troca, missão ou atividade exige substância. Corrigido nesta fase: a queda gerava NaN de saúde (causa sem dano em `RULES.damage`).
  - Testes: `tests/substancias.test.js` (9), e2e `tests/e2e/substancias.cjs` (Rafa, tintas, FOV, aviso do papelote, Kelly). Capturas em `docs/fase_11.7a/subst-*.png`. FPS/render não medidos nesta fase.
- **V5, Padre Anselmo** (feito em emulação; provisório): figurante falante da Lapa (`anselmo` em `src/npc/data/figurantes/lapa.js`), padre velho. 6h30–10h30 prega no patamar da escadaria (começa no tom "o fim está próximo", mas quem conversa ouve dúvida e cansaço), 16h–18h descansa em `topoL`, à noite recolhido. **Domingo** (dia 7, 14…; o jogo não mostra calendário) divide pão da paróquia: um por domingo, de graça, sem exigir nada, não para quem está desconfiado dele (`profile.domingo` + opção `partilha` em `src/npc/figurante.js`). Ofendido ele só responde com paz. Lapa agora tem 19 NPCs. Testes: `tests/anselmo.test.js` (4), e2e `tests/e2e/anselmo.cjs`; capturas em `docs/fase_11.7a/anselmo-*.png`.
- **Ainda não feito:**  FPS/render e celular real não medidos nesta fase. O vão não conta como solução da missão "Um lugar para a noite" (ela segue com Jorge e Bia).

## Etapa 11.10: reaparecimento por zona (decisão 3 do doc de economia)
- `src/world/respawn.js` (puro, sem Three.js). Recicláveis e mangas têm 1-2 lugares alternativos no mesmo setor (26 dos 31 itens que voltam);
  ao serem pegos, voltam num deles (hash do id + hora, sem gastar o gerador do save: os outros sorteios não mudam).
- Janelas: `garrafa-1` (rua comercial) só das 5h às 11h, reaparece a cada 2 h; papelão da feira (`st-papelao-1/2`) só das 14h30 à meia-noite, a cada 3 h.
  Totais por dia mantidos: Lapa 41 recicláveis, Santa Teresa 23, Méier 6; comida inalterada.
- Cota por zona (setor) e categoria por dia, igual à soma dos itens da zona: cheia, o próximo só volta às 6h do dia seguinte.
- Na hora de voltar: a menos de 12 m do jogador adia 15 min; na chuva (ao relento ou não) pausa 30 min. Pular tempo (dormir, viajar) não passa por essa regra.
- Save: `world.lugar` (índice do lugar) e `world.zonas` (conta do dia), opcionais; save antigo abre com tudo no lugar original.
- Itens desenhados: uma matriz por lugar no mesmo InstancedMesh (nenhum draw call novo).
- Testes: `tests/respawn.test.js` (8: janelas, cota, sorteio sem gastar o gerador, adiar perto/chuva, coleta pelo jogo, todos os lugares no setor certo,
  em cima de chão e fora de colisores, save antigo) e e2e `tests/e2e/respawn.cjs` (manga pega, adia com o jogador perto, pausa na chuva, volta no lugar novo
  e só lá dá para pegar). `mapFill`, `economy` e `scripts/audit-map.mjs` passaram a contar por dia com as janelas (`perDay`).
- Correção achada pelo teste de lugares: `st-garrafa-4` (11.4b) estava dentro da área de uma lixeira; foi para x 29,4.
- Diferenças do plano: lugares por item em vez de um "pool" comum da zona; sem teste de linha de visão (só distância); manga por estação não feita (não há estação).

## Testes feitos
- Chromium headless (Playwright), viewport 860x400 com toque emulado, GPU por software (SwiftShader):
  joystick + olhar com dois dedos ao mesmo tempo, subida da escada até y = 2,19 m, parada na parede do patamar e na parede oeste, aviso em retrato. Sem erros no console.
- Offline (13/12/2026): navegador em modo offline com toda requisição fora do projeto bloqueada e registrada.
  28 requisições, todas locais (index.html, css, src, vendor, assets); 0 externas; 0 fontes web; jogo inicia e anda.
  Busca no código: nenhuma URL, CDN, fonte remota, @import, fetch/XHR/WebSocket. Fontes = do sistema (system-ui).
  Único "http://" no Three.js é o namespace XHTML usado em createElementNS (não faz requisição).
- Números da emulação (SwiftShader, não representam celular): 12 draw calls, 624 triângulos, 12 texturas, ~10 MB de heap JS.

- Etapa 3, percurso automático (Playwright, 13/12/2026): 32 waypoints passando pelos 6 setores, incluindo subir/descer a escadaria,
  os dois mirantes, entrar e sair do barraco, beco e marquise: todos alcançados. Tentativas de sair do mapa em 7 direções: todas barradas.
  Offline com bloqueio de rede: 0 requisições externas, 0 erros.
  Falha encontrada e corrigida: poste no eixo da escadaria bloqueava a subida.

- Etapa 4 (13/12/2026):
  - `npm test`: 13 testes da lógica, todos passam.
  - Fluxo no navegador (offline): pegar garrafa → beber e encher no bebedouro → pegar manga, 2 papelões, pano → comer na mochila →
    fazer cama de papelão → sentar (energia sobe) → dormir no barraco (5,3 h, energia 20 → 100) → desmaio forçado por sede (acorda na área de
    descanso, causa explicada, ganha água). 0 erros, 0 requisições externas.
  - Layout com o pior caso (4 necessidades críticas + aviso + nome do lugar + botão de ação + joystick) em 836x323 (janela real do A32 no app),
    640x360 e 915x412: sem sobreposições, nada fora da tela; mochila cabe (rola em telas baixas).
    Corrigido: em telas baixas os indicadores encostavam no joystick (agora em grade 2x2) e o aviso cobria os indicadores (desceu).

- Etapa 5 (13/12/2026):
  - `npm test`: 23 testes (13 sobrevivência + 10 NPCs: agenda, confiança, decaimento de ofensa, memória, pedido de água, trocas, dormindo/acordar).
  - Fluxo no navegador (offline) em 860x400, 836x323, 640x360 e 915x412: 8h Cida na barraca → cumprimentar, perguntar, trocar 2 garrafas por pão;
    13h Bia no sinal pede água (opção bloqueada sem água, liberada com água) → dar água; 14h Jorge no beco desconfiado → recusa negociar,
    "ser grosso" encerra, no dia 2 lembra ("A rua tem memória"); 23h Jorge dormindo → deixar dormir; jogador não atravessa a Bia.
    0 erros, 0 requisições externas. Painel de conversa cabe nas 4 telas.
  - Corrigido: plural nas trocas ("2 garrafas PET vazias"); NPC a caminho da cama era tratado como dormindo.
  - Regressão: percurso da etapa 3 e fluxo da etapa 4 continuam passando.

- Etapa 6 (13/12/2026):
  - `npm test`: 30 testes (13 sobrevivência + 10 NPCs + 7 missão/eventos: dois caminhos, licença revogada, garoa determinística, cama encharcada, aviso, pão da Dona Cida, marmita).
  - Navegador (offline), caminho A em 860x400, 836x323, 640x360 e 915x412: objetivo inicial → Dona Cida → barraco recusado sem licença → Jorge recusa (desconfiado)
    → dar feijão → pede garrafas (botão desativado sem elas) → entregar → dormir às 21h → 9 h até 6h → epílogo → "Objetivo concluído", botão some, diário na mochila.
  - Caminho B (860x400): marquise recusada → Bia pede cama → fazer cama na mochila → liberada → marmita no banco (evento forçado) → aviso de garoa às 19h30
    → dormir na marquise → epílogo + manga; noite seguinte ao relento na garoa: cama encharcada, 4 h de sono.
  - 0 erros, 0 requisições externas. Regressão: percurso da etapa 3, fluxo da etapa 4 (com licença do barraco) e conversas da etapa 5 passam.
  - Corrigido: objetivo antigo ficava na fila de mensagens; mensagem aparecia atrás do painel de conversa; dormir à noite com energia alta acordava 1 h depois.

- Etapa 7 (13/12/2026):
  - `npm test`: 34 testes (+4 do salvamento).
  - Navegador (offline) em 860x400, 836x323, 640x360 e 915x412: menu sem save (Continuar desativado, nenhuma chave gravada) → Novo jogo (save criado, áudio rodando)
    → jogar (itens, missão, memória do Jorge, item pego, posição) → configurações no jogo pausam → volume 40% → Salvar e voltar ao menu → recarregar a página
    → Continuar: dia, necessidades, mochila, missão, memória, item pego, posição e lugar iguais → Novo jogo com save pede confirmação; Cancelar mantém
    → Apagar: confirmação, 0 chaves restantes, recarregar sem save e volume padrão → save corrompido: menu avisa, Novo jogo funciona → sair do app salva.
  - 0 erros, 0 requisições externas. Regressão: etapas 3, 4, 5 e 6 passam (testes agora entram pelo "Novo jogo").
  - Corrigido: o jogo regravava as configurações ao abrir mesmo depois de apagar tudo; HUD e mensagens apareciam atrás do menu.

- Etapa 8 (13/12/2026):
  - `npm test`: 36 testes. Novos: as necessidades depois de 6 h de jogo são iguais nos dois ritmos (parado, correndo, sentado, com fome e sede no limite);
    a Dona Cida cruza a rua nos mesmos minutos de jogo nos dois ritmos e chega antes da próxima troca de lugar. Ajustado o teste do relógio (40 s reais = 1 h).
  - Navegador: 4 s reais = 6,02 min de jogo no 1,5 e 4,02 no original; o botão troca na hora, grava e o ritmo continua depois de recarregar
    (860x400, 836x323, 640x360). Regressão das etapas 3-7 (percurso, sobrevivência, conversas, missão A e B, salvar/apagar): passam. 0 erros, 0 externas.

- Etapa 9 (13/12/2026):
  - Teste longo (8 min reais, 12 dias de jogo, 51 ciclos andando/correndo por todos os setores, 12 ciclos salvar → menu → continuar):
    memória JS estável (8-15 MB, sem crescer), 99 geometrias, 12 texturas, 145 objetos de cena e 3 nomes de NPC do começo ao fim. 0 erros.
    FPS (SwiftShader) 60 na maior parte; quedas para 15-40 sempre olhando a escadaria de perto (preenchimento de pixels na GPU por software; conferir no celular).
  - Perda de contexto simulada (`WEBGL_lose_context`): salvou, mostrou o aviso, recuperou com texturas; perda sem volta: ofereceu recarregar e o "Continuar" retomou.
  - `www/` (só os arquivos do APK) rodado no navegador offline: missão completa e salvar/continuar funcionam; conferência offline sem endereços externos.
  - Regressão completa (etapas 3-8) com 0 erros. Corrigido durante a etapa: erro de shader nos itens instanciados (cor por instância é vec4 no Three r187).

- Etapa 10.1 (13/12/2026):
  - `npm test`: 42 testes (6 novos em `tests/regions.test.js`).
  - Navegador (860x400 e 640x360): Lapa → ônibus → Méier → salvar e voltar ao menu → recarregar → Continuar (volta no Méier) → ônibus → Lapa
    (NPCs nos lugares da agenda). Viagem = 40 min de jogo. 10 viagens seguidas de ida e volta: geometrias, texturas (11), objetos de cena (134)
    e nomes de NPC (3) iguais antes e depois, heap 15-17 MB. 0 erros, 0 endereços externos.
  - Regressão das etapas 3-9 (percurso, sobrevivência, conversas, missão A e B, salvar/apagar, ritmo, perda de contexto): passam, 0 erros.
  - Méier provisório: 21 draw calls (Lapa: 51-56). FPS não medido à parte (cena bem mais leve que a Lapa).

- Etapa 10.2 (13/12/2026):
  - `npm test`: 44 testes (2 novos: viagem a pé x ônibus; Santa Teresa ligada à Lapa, com água, mirante e pouca comida).
  - Navegador (860x400), andando de verdade (sem teletransporte): Lapa praça → escadaria → ladeira nova → Santa Teresa; escadinhas → largo
    (contornando o bonde) → chafariz ("Beber") → feirinha → ladeira (15 degraus) → mirante ("Parar e olhar") → escadinhas → Lapa. 0 erros.
    Corrigido no teste: vão entre o fim da ladeira (x 50) e o mirante (x 52) fazia cair; o mirante agora começa em x 50.
  - 12 viagens Lapa ↔ Santa Teresa: geometrias/objetos iguais a cada volta (Lapa 135 objetos, Santa Teresa 77), texturas 12, heap 15 MB.
  - Regressão das etapas 3-10.1 (percurso, sobrevivência, conversas, missão A e B, salvar/apagar, ritmo, perda de contexto, Méier): 0 erros.
  - FPS emulação (médio, 860x400, girando a câmera 5 s): largo 60,1 (37 draw calls, 3,7 mil triângulos); mirante 60,3 (13 calls);
    praça da Lapa 59,4 (68 calls) na mesma sessão.

- Etapa 10.3 (13/12/2026):
  - `npm test`: 50 testes (6 novos em `tests/santaTeresa.test.js`: lugares da agenda no grafo e grafo conexo; nenhuma aresta atravessa parede
    (colisores reais, raio 0,25 m, degraus ≤ 0,4 m); NPCs chegam a cada lugar antes da próxima troca, 2 dias, ritmos 1,5 e 1; missão caminho A;
    caminho B + agradecimento da Neide + epílogo da varanda à noite (sem encerrar a missão da Lapa); licença da varanda só com amizade e revogada por ofensa).
  - Navegador (860x400), andando de verdade: achar a pochete na ladeira, levar à Neide na feira (caminho A, ganhou marmita, missão concluída) /
    levar ao Seu Tião no banco do largo (caminho B), dormir na varanda (epílogo certo), Neide agradece no dia seguinte; Damião dormindo de noite
    (deixar/acordar); posições às 19h batem com as agendas. 0 erros nos dois caminhos.
  - Corrigido no teste: Neide ficava a 3,6 m (fora do alcance) atrás da barraca → ponto dela mais perto do balcão; agendas do Damião e do Tião
    refeitas pela distância (1,15 m por minuto de jogo).
  - FPS emulação (médio, 860x400, girando 5 s no largo com os 3 NPCs): 60,0-60,1, 53 draw calls, 5,4 mil triângulos.
  - Regressão (percurso, conversas, missão da Lapa A e B, salvar/apagar, ritmo, perda de contexto, Méier, Santa Teresa, 12 viagens): 0 erros, heap 13-15 MB.

- Etapa 10.4 (13/12/2026):
  - `npm test`: 58 testes (8 novos em `tests/activities.test.js`).
  - Navegador (860x400), mapa real, botões de verdade: barraca sem licença (recusa) → com licença (1 h, 2 mangas; não repete no dia) →
    conversa com a Neide continua acessível de frente para o balcão → desmontar 13h40 → papelão da feira 15h → lixeira do largo (e "revirada há pouco")
    → Damião na lixeira (deixa para ele) → receitas pela mochila → desce para a Lapa → lixeiras da rua (7h: 3-4 latinhas) e do beco → Jorge recusa
    troca como desconhecido e troca 4 latinhas por feijão como amigo. 0 erros.
  - Corrigido no teste: com o Damião ao lado da lixeira o botão vira "Conversar com Damião" (NPC tem prioridade, comportamento esperado).
  - Regressão (percurso, conversas, missão da Lapa A e B, salvar/apagar, ritmo, perda de contexto, Méier, Santa Teresa, 12 viagens, missão da pochete A e B):
    0 erros. FPS emulação sem mudança (largo com 3 NPCs 60,0-60,2; praça da Lapa 60,0): atividades não acrescentam geometria.

- Etapa 11.1a (13/12/2026):
  - `npm test`: 62 testes (4 novos em `tests/daylight.test.js`: sem saltos de minuto em minuto em 2 dias, inclusive na virada; meio-dia > tarde >
    entardecer > noite; piso noturno; amanhecer/entardecer quentes; Sol a leste de manhã, a oeste à tarde; independe do dia).
  - Navegador (`tests/e2e/daylight.cjs`): capturas da praça da Lapa em 8 horas e do mirante ao entardecer e à noite. Brilho médio da imagem
    (0-255): 6h20 87 · 9h 115 · 12h 124 · 15h30 112 · 17h25 86 · 18h20 54 · 19h10 32 · 23h 26 (era 22 antes do ajuste do piso).
  - FPS emulação na praça: 59,7 ao meio-dia (45 draw calls), 60,0 à noite (42): sem custo mensurável.
  - Regressão completa (`tests/e2e/run.sh`, 14 percursos): 0 erros.

- Etapa 11.1b (13/12/2026):
  - `npm test`: 67 testes (3 novos: ciclo da Lua e nomes das fases; Lua cheia alta à meia-noite e nova junto do Sol; luar mais claro na cheia,
    sem passar do entardecer e sem saltos). Teste antigo "igual em qualquer dia" passou a valer só de dia (à noite muda com a Lua).
  - Navegador (`tests/e2e/sky.cjs`): câmera apontada para o Sol (7h, 12h, 17h20) e para a Lua em 4 fases (dia e hora calculados pelo próprio
    `celestial.js`), estrelas com Lua nova. Quarto crescente aparece com metade de baixo iluminada (Sol abaixo do horizonte): correto.
    Ajustes depois das capturas: Lua e Sol maiores; topo do céu noturno azul-escuro em vez de quase preto.
  - FPS emulação: olhando o céu (muito céu na tela) 60,2; praça 54-57,5 (mesma faixa de antes; varia com a carga da máquina).
  - Regressão completa (`npm run test:all`): 21/21 aprovados.

- Etapa 11.1c (13/12/2026):
  - `npm test`: 69 testes (2 novos: horários das luzes sem saltos; postes registram lâmpada e chão nas duas regiões).
  - Navegador (`tests/e2e/citylights.cjs`): rua comercial às 15h, 18h12 (acendendo um a um), 19h, 23h, 3h; praça às 21h; largo de Santa Teresa às 21h.
  - FPS emulação: praça 58,2 ao meio-dia (51 draw calls) e 59,2 às 22h (56); largo às 21h 57,3 (32).
  - Regressão completa (`npm run test:all`): 22/22 aprovados.

- Etapa 11.1d (13/12/2026):
  - `npm test`: 71 testes (2 novos em `tests/clock.test.js`: períodos do dia e resumo sem hora exata; `save.test.js` atualizado para o novo resumo).
  - e2e: `flow`, `soak` liam o `#clock` e agora leem `state.time`; `layout` confere sobreposição com o botão do objetivo no lugar do relógio.
  - Regressão completa (`npm run test:all`): 23/23 aprovados (save da etapa 9 continua abrindo).

- Etapa 11.2a (13/12/2026):
  - `npm test`: 74 testes (3 novos em `tests/clouds.test.js`: cobertura sem saltos e igual ao recarregar; garoa fecha antes e abre de manhã,
    garoa não sorteada conta como não; céu fechado tira o Sol sem escurecer a luz difusa).
  - Navegador (`tests/e2e/clouds.cjs`): meio-dia com pouca, média e muita nuvem; entardecer; noite média e fechada; nuvens andam com o tempo;
    1ª noite (garoa garantida): cobertura 0,44 às 21h → 0,88 às 22h30 → 0,21 às 8h. Ajuste depois das capturas: nuvens noturnas mais claras
    (reflexo da cidade), antes ficavam pretas e sumiam no céu.
  - FPS emulação (rodando sozinho, 2 vezes): olhando o céu (pior caso) 57,8-57,9 com nuvens e 60 sem, no médio; 60,5 no baixo.
    Praça 46-54 com e sem nuvens (variação da máquina maior que a diferença). Draw calls: nenhum a mais.
  - Regressão completa (`npm run test:all`): 23/23 aprovados.

- Etapa 11.2b (13/12/2026):
  - `npm test`: 83 testes (9 novos em `tests/weather.test.js`: sorteio guardado e repetível, proporções 20%/25% em 4000 dias, horários e duração;
    ler o clima não sorteia; rampas; aviso ≥ 1 h antes, começo e fim; energia 1,5× sem dano à saúde; cama só depois de 30 min seguidos, cobertura zera;
    sono de dia na chuva; feira fechada; cobertura por altura; save antigo sem `clima`).
  - Navegador (`tests/e2e/weather.cjs`): chuva marcada no dia 2; mensagens aviso → começo → fim na ordem; energia medida no jogo:
    6,00/h na praça × 4,00/h sob o viaduto (razão 1,50); capturas da praça e do viaduto na chuva (legível).
    FPS emulação na praça (2 vezes): 40,1-43,5 sem chuva × 44,6-46,1 com chuva, mesmos 51 draw calls (sem custo medível; máquina mais carregada que nas medições anteriores).
  - Regressão completa (`npm run test:all`): 24/24 aprovados (saves da etapa 9 continuam abrindo).

- Etapa 11.2c (13/12/2026):
  - `npm test`: 84 testes (1 novo: o que cai, garoa × chuva, chão molha e seca aos poucos, sem saltos).
  - Navegador (`tests/e2e/rainfx.cjs`): capturas da chuva na praça e olhando o céu, debaixo do viaduto (sem gotas embaixo do tabuleiro, chuva visível lá fora),
    garoa à noite e de dia; calçamento d8d2c8 seco × 9e9a92 molhado; gotas 1.600 (médio), 880 (garoa), 2.800 (alto), 0 (baixo); opção liga/desliga.
    Ajuste depois das capturas: garoa noturna quase invisível e chão pouco escuro (o fator era aplicado em cor linear) → reforçados.
  - FPS emulação na praça, rodando sozinho, 2 vezes: médio 50,6-52,9 com gotas × 52,7-54,8 sem (~2 fps, ~0,7 ms); alto 51,6-52,2; +1 draw call.
  - Regressão completa (`npm run test:all`): 25/25 aprovados.

- Etapa 11.3 (13/12/2026):
  - `npm test`: 87 testes (3 novos em `tests/skyLife.test.js`: horários e clima; avião some com céu fechado; em 30 min, quantidade perto da média, nunca colados, um por vez).
  - Navegador (`tests/e2e/skylife.cjs`): bando às 7h e 17h36, urubus ao meio-dia, avião às 11h (a ~600 m, 363 m de altura) e às 22h (só luzes); 90 s sem forçar às 7h:
    2 bandos e 1 avião. Ajustes depois das capturas: avião estava longe/baixo demais (quase invisível) → mais perto e com volume; luzes só à noite; intervalos maiores (mais raro).
  - FPS emulação, mesma vista, 2 vezes: 55,6 e 51,1 com pássaros e avião × 56,9 e 49,1 sem (sem diferença medível).
  - Regressão completa (`npm run test:all`): 26/26 aprovados (576 s; perto do limite do comando de 10 min — usar `--jobs=3` se crescer).

## Medições em emulação (não representam celular)
Chromium headless, GPU por software (SwiftShader, Vulkan), CPU Xeon 2,1 GHz 4 núcleos, janela 860x400, dpr 1.
Caminhando e girando na praça por 12 s (todos os 6 setores visíveis):

| Etapa | Qualidade | Buffer | FPS | ms médio | p95 ms | Draw calls | Triângulos | Heap JS |
|---|---|---|---|---|---|---|---|---|
| 3 | baixo | 645x300 | 60,0 | 16,7 | 16,7 | 34 | 4.226 | 11 MB |
| 3 | médio | 860x400 | 55,7 | 17,9 | 33,3 | 45 | 5.222 | 11 MB |
| 3 | alto (= médio com dpr 1) | 860x400 | 55,1 | 18,1 | 33,3 | 44 | 5.210 | 11 MB |
| 3 | alto, mirante (vista geral) | 860x400 | 44,8 | — | 33,4 | 40 | 4.454 | — |
| 4 | baixo | 645x300 | 60,0 | 16,7 | 16,8 | 36 | 4.250 | 10 MB |
| 4 | médio | 860x400 | 56,1 | 17,8 | 33,3 | 49 | 5.270 | 10 MB |
| 4 | alto (= médio com dpr 1) | 860x400 | 56,3 | 17,8 | 33,3 | 49 | 5.270 | 10 MB |
| 4 | alto, mirante (vista geral) | 860x400 | 46,9 | — | 33,4 | 42 | 4.478 | — |
| 5 | baixo | 645x300 | 60,0 | 16,7 | 16,8 | 49 | 4.478 | 12 MB |
| 5 | médio | 860x400 | 60,0 | 16,7 | 16,7 | 52 | 4.526 | 12 MB |
| 5 | alto (= médio com dpr 1) | 860x400 | 60,0 | 16,7 | 16,8 | 52 | 4.526 | 12 MB |
| 5 | alto, mirante (vista geral) | 860x400 | 48-54,5 | — | 33,4 | 64-66 | 4.838 | — |
| 6 | baixo | 645x300 | 60,0 | 16,7 | 16,7 | 49 | 4.478 | 10 MB |
| 6 | médio | 860x400 | 59,3 | 16,9 | 16,7 | 53 | 4.550 | 10 MB |
| 6 | alto (= médio com dpr 1) | 860x400 | 60,0 | 16,7 | 16,7 | 51 | 4.514 | 10 MB |
| 6 | alto, mirante (vista geral) | 860x400 | 52,1 | — | 33,4 | 64 | 4.814 | — |
| 7 (com áudio) | baixo | 645x300 | 60,0 | 16,7 | 16,8 | 50 | 4.490 | 11 MB |
| 7 (com áudio) | médio | 860x400 | 59,2 | 16,9 | 16,8 | 55 | 5.234 | 11 MB |
| 7 (com áudio) | alto (= médio com dpr 1) | 860x400 | 58,5 | 17,1 | 16,8 | 45 | 5.198 | 11 MB |
| 7 (com áudio) | alto, mirante (vista geral) | 860x400 | 47,9 | — | 33,4 | 66 | 4.838 | — |
| 9 (NPCs e itens agrupados) | baixo | 645x300 | 60,0 | 16,7 | 16,8 | 42 | 4.610 | 12 MB |
| 9 (NPCs e itens agrupados) | médio | 860x400 | 59,1 | 16,9 | 16,8 | 45 | 4.658 | 12 MB |
| 9 (NPCs e itens agrupados) | alto (= médio com dpr 1) | 860x400 | 60,0 | 16,7 | 16,7 | 37 | 4.490 | 12 MB |
| 9 (NPCs e itens agrupados) | alto, mirante (vista geral) | 860x400 | 53,3 | — | 33,4 | 63 | 5.138 | — |

Etapa 9: draw calls no médio 55 → 45 (−18%); a estimativa inicial (30-35) não se confirmou: o resto é o cenário (malhas por material por setor) e os NPCs.

Leitura: geometria leve (≤ 45 draw calls, ~5 mil triângulos). Os frames de 33 ms vêm da GPU por software;
no celular o gargalo provável é a resolução (preenchimento de pixels), que o preset controla.

## Medições em aparelho real
| Data | Aparelho | Navegador | Qualidade | FPS | p95 ms | Condições |
|---|---|---|---|---|---|---|
| 13/12/2026 | Samsung Galaxy A32 (SM-A325M), Mali-G52 MC2, 8 núcleos, 4 GB, Android 13 | WebView do app Claude (Chrome 158), link de artifact | alto (pixelRatio 2, buffer 1672x646) | 67,8 (média 10 s) | 16,7 (pior 56,8) | Etapa 3, na praça, 6/6 setores visíveis, 47 draw calls, 6.542 triângulos, heap JS 26 MB, bateria 19% |

Conclusão: no celular intermediário de referência a etapa 3 roda acima de 60 FPS no preset mais alto.
O critério da etapa 2 (desempenho do Three.js no celular) está atendido; a stack fica (Godot não é necessário).

## Problemas conhecidos
- Texturas em baixa resolução e não seamless: emendas visíveis em pisos grandes.
- Sem rampas/superfícies inclinadas (só caixas).
- Sem sombras projetadas (decisão de custo). Sol, Lua, estrelas e postes acesos existem desde 11.1b/c.
- Colisão testa todos os colisores a cada subpasso (lista única); se a região crescer muito, filtrar por setor.
- Props sem variação: mesmas formas repetidas. Peças da 11.4 também são caixas provisórias; cartazes são retângulos lisos (sem imagem).
- Os dois cantos de outras pessoas sob o viaduto ainda não têm dono no jogo (NPC); fica para 11.6.
- 11.5: o ferro-velho é uma banca provisória (caixas), sem dono visível. Passagem de ônibus e curativo seguem grátis (decisão 4).
- 11.5: quem come cedo (aos 50) nunca vê o aviso de fome; quem espera o aviso vê (12 h em 5 dias). Medido só em simulação; confirmar com o jogo no celular.
- 11.10: item adiado só pela distância (12 m), sem linha de visão; dá para ver um item aparecer a 13 m.
- Itens no mundo são caixinhas coloridas (provisório), desenhadas juntas num só InstancedMesh (etapa 9).
- Os 6 NPCs têm corpo procedural (11.9a/b), feito em código: estilizado, longe da prancha (esperado; GLB de artista é o caminho para chegar perto). O boneco de caixas fica no código como reserva.
- Desde a etapa 9 cada NPC custa 6 draw calls (antes ~12).
- NPCs andam pelo grafo sem desviar do jogador (o jogador é que é barrado). Animação de verdade só no Seu Jorge (piloto).
- Bug antigo do `rebind()` (etapa 5, achado no P4): **corrigido em 13/12/2026**. Salvo no meio da rota, o NPC agora retoma o caminho até o destino ao continuar (antes ficava parado onde estava e, na hora de dormir, dormia na rua). Testes novos em `tests/npc.test.js` (o primeiro falha sem a correção).
- Chão molhado sem brilho nem reflexo (materiais Lambert, escolha de custo); materiais compartilhados: o chão sob o viaduto também escurece na chuva (11.2c).
- Na garoa, dormir "aqui" sob o viaduto continua molhando (regra antiga mantida); na chuva de dia o viaduto protege. Diferença conhecida, não corrigida.
- O sorteio diário do clima (11.2b) usa o gerador do save: a partir do 2º dia, outros sorteios (marmita, acordar) caem em momentos diferentes de antes.
- Duas missões (uma por região com NPCs); o Méier segue sem gente (provisório).
- Grafo da Lapa: a aresta praça → barraca roça o poste da barraca (-12,3; 5,3); o NPC passa por dentro do poste por um instante. Não corrigido (vem da etapa 5);
  o teste de paredes cobre só Santa Teresa.
- Regressão completa leva ~10 min com 2 em paralelo; usar `--jobs=3`.
- Áudio sintetizado é provisório: sem trilha, sem vozes, sem gravações reais do Rio. Não testado no alto-falante do celular.
- No link de artifact (iframe) o localStorage pode ser separado ou limpo pelo app; no APK (etapa 9) o armazenamento é do próprio app.
- Save só local (um espaço de save). Sem nuvem, por definição (jogo offline).
- Mudança de balanço: o barraco e a marquise deixaram de ser livres. Sem licença, a opção é dormir ao relento ("Dormir aqui" na mochila).
- Balanço das necessidades aprovado no primeiro teste no celular; números em `src/needs/config.js` se precisar ajustar.
- No link de artifact (iframe), tela cheia e trava de orientação podem não funcionar.
- `file://` não funciona (módulos ES exigem HTTP); no APK (Capacitor) não será problema.

## Próximos passos
1. Usuário ver no jogo a 11.4, 11.5 e 11.10 (link do artifact) e jogar o piloto do Seu Jorge (11.9a).
2. Depois, na ordem da auditoria: 11.9a (piloto de personagem, alternativa A) → 11.6 → 11.7/11.8 (só documentos). **Plano da 11.9a aprovado (6 decisões, 13/12/2026): `docs/PLANO_11.9a.md`**; P1-P5 feitos (abaixo); **aguardando o usuário jogar o piloto (Seu Jorge) e aprovar** antes da fase B (outros 5 NPCs). Plano da fase B em `docs/PLANO_11.9b.md`: **aprovado (7 decisões) em 13/12/2026**; **B1-B5 feitos** (portão 1 aprovado; B3 enviado); cadeira do Tião feita (14/12/2026). `rebind()` e balanço da fome resolvidos (ver Problemas conhecidos). Usuário seguiu para a 11.6 sem marco de APK.
   **11.6 População: plano aprovado (`docs/PLANO_11.6.md`); P1 (corpo leve) e P2 (figurante + piloto Welington) feitos em emulação, aguardando o portão 1 do usuário** antes de P3 (Lapa) e P4 (Santa Teresa).
3. **Validação no celular (pendente, depende do usuário pedir o APK)**: gerar APK novo (workflow manual) com o código atual e jogar o roteiro:
   Etapa 10 (Santa Teresa, pochete A e B, atividades, Méier, viagens, salvar/continuar) e Etapa 11 (luz do dia à noite, Lua, postes,
   relógio fora, nuvens, chuva com aviso e abrigo, gotas e opção de desligar, pássaros/avião). Registrar FPS por qualidade, calor e bateria
   (botão "Copiar relatório") nesse marco.
4. Pendências antigas que seguem valendo: jogar no ritmo 1,5 e comparar com o original; testar som no alto-falante do celular.

### Próximos passos (registro anterior, mantido)
1. Jogar no celular no ritmo 1,5 e comparar com o original (fome/sede ao andar, tempo para a missão do 1º dia, NPCs andando a 1,73 m/s);
   testar também conversas, missão, menu, salvar/fechar o app/continuar, apagar, som e FPS com NPCs visíveis.
2. Etapa 9: APK validado no celular ("rodou liso"). Falta registrar FPS por qualidade, calor e bateria (botão "Copiar relatório") para fechar a medição.
3. Etapa 10 no celular (10.1 a 10.4): subir para Santa Teresa pelo alto da escadaria, andar até o mirante, voltar. Também: pegar o ônibus na rua comercial (perto da esquina leste, ponto com placa amarela), ver o Méier, salvar lá, fechar e continuar, voltar.
   Em Santa Teresa: achar a pochete na ladeira, conversar com a Neide (feira, manhã) e o Seu Tião (largo/mirante), dormir na varanda.
   Atividades: ajudar na barraca da Neide de manhã, juntar papelão da feira depois das 14h30, catar latinha nas lixeiras (Lapa de manhã rende mais),
   trocar latinha com o Damião, fazer suco de manga e curativo de pano na mochila. O Méier segue provisório.
   Depois da validação e com autorização: Etapa 11, começando pela auditoria 11.0 (`docs/Etapa_11_SO_MAIS_UM_v1.pdf` e `docs/etapa11_personagens/`).
4. Etapa de arte (pedido do usuário, depois da parte jogável): personagens com formas arredondadas e rosto simples; depois avaliar modelos .glb locais. Medir FPS a cada passo.

## Etapa 11.7a V6: portão final (feito em emulação; nada no celular)
- **Balanço de 7 dias** (`tests/balanco117a.test.js`, robô que come/bebe a 35, dorme à noite em abrigo): sem substância saúde mínima 100 e nenhum desmaio. Cigarro (8 usos): saúde 99,4, sem vantagem real em recursos. Baseado (7 usos): média das necessidades igual à base. **Cocaína (uma dose a cada 6 h acordado, respeitando o aviso):** saúde mínima 72,8 (base 100), mais comida gasta, média das necessidades menor, dependência 63, e ninguém desmaia por overdose. Parar compensa: após 5 dias a fissura acaba; em 9 dias a dependência zera. Os números mostram o robô, não uma pessoa real: o balanço fino depende de jogar.
- **Saves antigos:** estado sem o campo `subst` (etapa 9 até a V2) valida, vale "nunca usou", nenhum efeito/aviso quebra; o primeiro uso cria o campo; `subst` volta igual do JSON. Os saves reais da etapa 9 e de antes da etapa 10 seguem passando em `saveCompat` (unit e e2e).
- **FPS (emulação SwiftShader, 3 rodadas, preset médio; arquivo `docs/fase_11.7a/fps-populacao-v6.txt`):** Lapa sem multidão 51,0 fps (render 17,6 ms), com multidão 49,5 fps (17,4 ms), pico 45,6 fps (19,2 ms); Santa Teresa 60 fps nos três. Esta máquina estava mais lenta que na P5 (58 fps): para separar máquina de código, rodei o **commit anterior ao vão** (`6814a7f`) na mesma máquina: 51,7 fps / 17,6 ms sem multidão e 45,4 fps / 20,4 ms no pico (`fps-populacao-antes-do-vao.txt`). Ou seja, vão, Kelly, Rafa, Anselmo e tinta de tela **não mudaram o custo medido** (+1,8 mil triângulos de cena na Lapa, dentro do ruído). Não é medida de celular.
- Regressão completa: 39/39 na V5; rodada de novo na V6 (ver abaixo no commit). Falta: portão 1 (jogar uma noite no vão), celular real, e as decisões D10 (álcool, CAPS no jogo, polícia, furto) continuam planejadas.

## Próximo: plano 11.7 + 11.8 (escolhas, reputação e furto)
Documento `docs/PLANO_11.7_11.8.md` (14/12/2026), escrito com Opus, **aprovado com mudanças (revisão 2); nenhum código ainda.** Fama local por região, marcas de longo prazo, portas com motivo, fiado da Dona Cida, furto em banca, de bolso e de quem vive na rua (balanceado), devolver ou correr com risco de agressão (piso de saúde 5, aviso antes), Guarda Municipal com registro e tempo passando (nunca aborda quem não tem registro nem fama); ~23 h em 10 fases e 2 portões. Execução começa pela R1.

### R1, fama local (feito em emulação; nada no celular)
`src/npc/fama.js` + `src/npc/data/rede.js`. A rua sabe o que o jogador fez por **fatos** (`state.fama[regiao]`, até 12, com prazo: 5 a 14 dias, reincidente dura mais; save antigo sem o campo = a rua não sabe de nada). Quem viu e a vítima sabem na hora; os conhecidos de quem viu ou da vítima, **no dia seguinte**; fatos `mesmoDia` (furto da rua, suspeito: ainda sem gerador) chegam a toda a rua no mesmo dia. Cada pessoa tem `conhece` e `valores` (honestidade, lealdade, discrição, bondade) na rede; o fato ajusta só a **faixa de humor** (−30 a +30, sem gravar confiança) em `dialogue.js` e `figurante.js`, e a pessoa faz **um comentário por fato** na abertura da conversa (quem não dá peso ao assunto não comenta; vítima e testemunha não ouvem da rua, essas marcas são da R2). Primeiro gerador: a missão da pochete registra `devolveu-pochete` nos dois caminhos (Neide e Tião); Damião, que conhece os dois, comenta no dia seguinte. Testes: `tests/fama.test.js` (9), e2e `tests/e2e/fama.cjs`, captura em `docs/fase_11.7/`. As portas (R2) e o fiado (R3) ainda usam as regras antigas.
