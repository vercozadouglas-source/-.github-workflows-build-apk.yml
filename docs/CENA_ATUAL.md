# Como a cena é construída (registro para a Etapa 11)

Levantamento pedido antes de mexer na cena. **Atenção de registro:** a 11.1a foi implementada (commit `fda2946`) antes deste
documento ser pedido; abaixo está o estado **antes** da 11.1a (commit `a875ccd`) e o que a 11.1a mudou. A mudança é pequena e
reversível com `git revert fda2946`.

## 1. Câmera
- `THREE.PerspectiveCamera` com campo de visão de 70°, perto 0,05 m. O "longe" vem do preset de qualidade: baixo 45 m, médio 70 m, alto 110 m (`src/settings/quality.js`).
- Primeira pessoa (`src/camera/fpCamera.js`):
  - olhos a 1,60 m (1,12 m sentado);
  - suaviza os degraus;
  - balanço leve ao andar, que pode ser desligado;
  - ordem de rotação `YXZ`.
- A câmera só lê o estado do jogador (`src/player/controller.js`: cápsula de 1,7 m, colisão círculo × caixas); nunca altera esse estado.
- No menu, a câmera passeia pela praça da Lapa (`menuCamera` em `main.js`).

## 2. Renderizador
- `WebGLRenderer` WebGL2, sem antialiasing, `powerPreference: high-performance`, sem sombras e sem pós-processamento.
- A resolução interna vem do preset: 0,75×, 1× ou até 2× o pixel do aparelho.
- Painel de desempenho: `src/ui/perfOverlay.js`.

## 3. Iluminação e céu
| | Antes da 11.1a | Depois da 11.1a |
|---|---|---|
| Céu | `scene.background` cor fixa `#c8c2b8` ("fim de tarde nublado") | cor muda com a hora (12 quadros-chave suavizados) |
| Neblina | `THREE.Fog` com a mesma cor fixa; perto/longe seguem o preset (35%–100% do "longe"). Serve para esconder o fim da distância de desenho; **não é clima** | mesma neblina de distância; só a cor acompanha o céu |
| Luz ambiente | `HemisphereLight` céu `#e6ebef` / chão `#5b5046`, intensidade 2,1 | cores e intensidade por hora; piso noturno de 0,78 |
| Luz direcional | `DirectionalLight` `#ffe2bd` 1,9, posição fixa (-30, 40, 20) | cor, intensidade e direção por hora: Sol de leste (+x) a oeste; luar alto à noite |
| Sol, Lua, estrelas | não existem | **11.1b**: cúpula `sky.js` (Sol, Lua com fase, estrelas); nuvens só na 11.2a |
| Luzes da cidade | postes são caixas de ferro sem lâmpada; janelas com cor escura única | **11.1c**: lâmpada, halo e luz no chão (sem luz real); 1/3 das janelas acende |

- Onde fica: as luzes são criadas em `buildRegion` (`src/world/region.js`), uma vez por região.
- A 11.1a guarda as luzes em `world.lights` e as atualiza em `applyDaylight(world, minutos)`. Essa função é chamada a cada quadro por `main.js`, mas só recalcula quando muda o minuto de jogo.
- Os valores vêm de `src/world/daylight.js`, que é só cálculo, sem Three.js.

## 4. Terreno e objetos
- **Regiões em dados:**
  - `src/world/regions/*.js` define cada região: setores, pontos de interesse, itens, NPCs, portais, ponto de acordar e `groundY`.
  - O registro de regiões está em `src/world/regions.js`.
  - Só a região atual fica montada; `disposeRegion` libera as malhas.
- **Setores:** cada setor tem `build(b)` e monta caixas por mínimo/máximo (`src/world/builder.js`).
  - As caixas são mescladas numa malha por material por setor.
  - Cada caixa gera um colisor AABB (caixa alinhada aos eixos).
  - `src/world/sectorManager.js` esconde os setores além da distância de render.
- **Chão:** caixas texturizadas (paralelepípedo, pedra portuguesa, asfalto…) mais um plano de segurança de 300 × 300 m abaixo de tudo, a 14 m abaixo em Santa Teresa.
- **Materiais:**
  - Lambert (barato), criados uma vez em `src/world/textures.js` (`createMaterials`) e compartilhados entre regiões.
  - 12 texturas de 287 × 390 px, repetidas por metro (UV em metros, `geometry.js`).
- **Props (todos provisórios):**
  - `src/world/props.js`: fachadas com janelas, portas e toldos; árvores; bancos; postes; caixotes; lixeiras; ponto de ônibus; mesas de bar; parapeito.
  - Os bancos e abrigos viram pontos de interesse sozinhos.
- **Itens no chão:** um único `InstancedMesh` de caixinhas coloridas (`src/world/pickups.js`).
- **NPCs:**
  - Bonecos de caixas em `src/npc/npcView.js`, com 6 malhas por boneco (cada parte móvel é uma malha com cor por vértice).
  - O nome aparece como `div` HTML sobre a tela.
  - Poses (em pé, sentado, deitado) e o andar são animados por código.
- **Santa Teresa:** a vista do mirante é feita de quarteirões sem colisão (66 caixas mescladas).

## 5. Ciclo temporal
- `state.time` conta os minutos de jogo, e o dia tem 1440 minutos. `TIME.rate` é 1,5 min de jogo por segundo real (ou 1). Funções em `src/core/clock.js`: `dayOf`, `hourOf`, `formatClock`.
- O relógio avança em `createSurvival().update` (`src/core/survival.js`). Dormir, viajar e as atividades avançam o tempo em blocos (`passTime`, `sleep`).
- Quem usa a hora:
  - agendas dos NPCs (`src/npc/schedule.js`, `npcs.js`);
  - eventos e garoa da noite (`src/events/events.js`);
  - missões (noite para dormir);
  - atividades (horários da feira);
  - áudio (ambiente de noite);
  - HUD (relógio "Dia N · hh:mm", removido na 11.1d);
  - e, desde a 11.1a, a luz (`daylight.js`).
- A luz só **lê** a hora. Não muda taxas, agenda nem save.

## 6. Dependências
```
state.time ──► daylight.js (cálculo) ──► region.applyDaylight ──► céu / neblina / luzes da cena
          ├─► npcs.js / schedule.js ──► npcView (desenho)
          ├─► events.js (garoa, eventos) ──► audio.js
          └─► hud.js (relógio removido na 11.1d)
settings.quality ──► quality.js ──► pixelRatio, camera.far, fog near/far, alcance dos NPCs ativos
buildRegion(def, mats) ──► scene, colliders, sectors, pois, pickups, npcs, lights
```
- O que a 11.1 pode mexer sem tocar em regras: céu, neblina (cor), luzes, materiais emissivos (11.1c) e HUD (11.1d).
- O que não deve mexer: colisores, agenda, save, taxas de necessidades.

## 7. Arquivos alterados pela 11.1a
- novo `src/world/daylight.js`;
- `src/world/region.js`: luzes guardadas e `applyDaylight`;
- `src/main.js`: chama `applyDaylight` a cada quadro e mantém o menu numa tarde fixa;
- novos `tests/daylight.test.js` e `tests/e2e/daylight.cjs`.

## 8. Arquivos alterados pela 11.1b
- novos `src/world/celestial.js` (posições e fase) e `src/world/sky.js` (cúpula);
- `src/world/daylight.js`: luar soma luz à noite conforme fase e altura da Lua;
- `src/world/region.js`: cria a cúpula e atualiza com a luz; `src/main.js`: cúpula segue a câmera;
- testes: 3 novos em `tests/daylight.test.js`, `tests/e2e/sky.cjs`.

## 9. Arquivos alterados pela 11.1c
- novo `src/world/cityLights.js` (halos + luz no chão);
- `src/world/textures.js`: materiais `bulb` e `glassLit`; `builder.js`: `b.light()`; `props.js`: lâmpada no poste e janelas que acendem;
- `src/world/daylight.js`: `cityLightLevels`; `region.js`: junta os postes, aplica níveis; `main.js`: escala do halo por quadro;
- testes: 2 novos em `tests/daylight.test.js`, `tests/e2e/citylights.cjs`.

## 10. Arquivos alterados pela 11.1d
- `index.html`: sai o `#clock`; `css/style.css`: sai a regra do relógio, objetivo vai para o canto, necessidades descem 10 px;
- `src/ui/hud.js`: não atualiza mais relógio; `src/core/clock.js`: `periodOf` e `formatDayPeriod` (`formatClock` só para depuração);
- `src/save/save.js`: resumo "Dia N, período · lugar"; `src/core/gameplay.js`: textos de sono e desmaio sem horas;
- `src/missions/noite.js`: "quando escurecer"; `src/main.js`: hora exata no painel de desempenho;
- testes: `tests/clock.test.js` (novo), `save.test.js`, e2e `flow`, `layout`, `soak`.

## 11. Arquivos alterados pela 11.2a
- novo `src/world/clouds.js` (cobertura e efeito na luz, puro);
- `src/world/sky.js`: camada de nuvens no shader, `setCloudTime`, `setCloudDetail` (2 ou 3 camadas de ruído);
- `src/world/region.js`: `applyDaylight(world, minutos, cobertura)` aplica `cloudyLight`; `src/main.js`: cobertura por minuto de jogo
  (lê a garoa sorteada), `SMU.setCover` para testes; `src/settings/quality.js`: `clouds` por preset;
- testes: `tests/clouds.test.js`, `tests/e2e/clouds.cjs`.

## 12. Arquivos alterados pela 11.2b
- novo `src/weather/weather.js` (clima do dia, chuva, cobertura de nuvens, áreas cobertas);
- `src/world/builder.js`: `b.cover()`; `props.js`: toldos e ponto de ônibus registram cobertura; `viaduto.js`, `descanso.js`, `praca.js`, `santaTeresa.js`: coberturas;
- `src/world/region.js`: junta `covers`; luz com chuva; `src/world/clouds.js`: `cloudyLight(L, cobertura, chuva)`;
- `src/events/events.js`: sorteio, avisos, cama encharcada, sono na chuva; `src/needs/*`: `rainEnergyMult`; `src/core/gameplay.js`: coberto/chuva;
- `src/activities/activities.js`: feira fecha; `src/audio/audio.js`: nível de chuva 0..2; `src/settings/quality.js`: neblina com chuva; `src/main.js`; `src/core/state.js`;
- testes: `tests/weather.test.js`, `tests/e2e/weather.cjs`.

## 13. Arquivos alterados pela 11.2c
- novo `src/world/rain.js` (gotas); `src/weather/weather.js`: `precipAt`, `wetnessAt`;
- `src/world/region.js`: cria a chuva, `applyWeatherFx`, chão molhado; `src/main.js`: gotas e chão por minuto, chuva segue a câmera, opção "Gotas de chuva";
- `src/settings/quality.js`: `rain` por preset; `settings.js`: `rainFx`; `index.html`: botão; `src/audio/audio.js`: chuva mais grave;
- testes: 1 novo em `tests/weather.test.js`, `tests/e2e/rainfx.cjs`.

## 14. Arquivos alterados pela 11.3
- novos `src/world/skyLifeRules.js` (quando aparecem) e `src/world/skyLife.js` (pássaros e avião);
- `src/world/region.js`: cria a vida no céu, cores pela luz; `src/main.js`: atualiza por quadro com hora/chuva/nuvens, tamanho das luzes pela resolução;
- testes: `tests/skyLife.test.js`, `tests/e2e/skylife.cjs`.
