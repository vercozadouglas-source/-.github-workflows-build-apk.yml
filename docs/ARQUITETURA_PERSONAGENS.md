# Personagens: arquitetura visual (decisão 4, registrada em 13/12/2026)

## Decisão do usuário
- Solução inicial: alternativa **A**, personagens 3D estilizados **construídos por código**:
  - formas arredondadas, proporções humanas e rostos simples;
  - aparência cartunesca premium;
  - **sem** aspecto de boneco quadrado nem de primitivas geométricas aparentes.
- A arquitetura deve estar **pronta para receber modelos GLB** no futuro. Trocar o visual **não pode** exigir refazer a inteligência dos NPCs, as rotinas, os diálogos, as interações, as colisões nem outros sistemas.
- Representação visual separada do comportamento. Animações estruturadas para evoluir.
- **Não antecipar** a produção dos personagens. A implementação entra no **11.9a** (NPC-piloto, protocolo v1.1: área real reduzida → aumento gradual → regiões completas).

## Como está hoje (base da separação)
O comportamento já é independente do desenho:

| Camada | Onde | O que tem | Depende do desenho? |
|---|---|---|---|
| Perfil (dados) | `src/npc/data/*.js` | nome, agenda, falas, trocas, ajuda, retrato | não |
| Simulação | `src/npc/npcs.js`, `schedule.js` | posição, direção, lugar da agenda, `moving`, `hidden`, pose da agenda | não |
| Memória/diálogo | `relationship.js`, `dialogue.js` | confiança, memória, conversa por template | não |
| Colisão do NPC | `npcs.js` (`box` por NPC, raio 0,3 m) | caixa simples calculada da posição | **não** (não vem da malha) |
| Save | `state.npcs[id]` | rel, x, z, yaw, spot | não |
| **Desenho** | `src/npc/npcView.js` | bonecos de caixas, poses, balanço ao andar, nome flutuante | é a única parte a trocar |

O `npcView` só **lê** a simulação (`e.s.x/z/yaw`, `e.slot.pose`, `e.moving`, `e.hidden`, `e.profile.name`). Nada da simulação lê o `npcView`.

## Contrato planejado (a implementar no 11.9a)
```
src/npc/view/
  characterView.js   ← "diretor": um por região; para cada NPC da simulação cria um CharacterRig, decide o estado de animação, aplica posição, cuida de nome e distância
  rigs/procedural.js ← alternativa A: corpo arredondado feito em código (cápsulas/esferas suavizadas, juntas em hierarquia, rosto simples)
  rigs/glb.js        ← futuro: carrega .glb local (GLTFLoader empacotado, sem internet), usa esqueleto e clipes do arquivo
  looks.js           ← aparência por NPC (dados): tipo de corpo, altura, paleta, cabelo, roupa, acessórios
```

**Interface `CharacterRig`:** qualquer visual implementa estas funções, e o resto do jogo só conhece esta interface.
- `create(look)`: monta o personagem a partir dos dados de aparência.
- `object3d`: o que vai para a cena (pivô nos pés, frente = −z, 1 unidade = 1 m).
- `setAnimation(postura, { talking })`: posturas `idle`, `walk`, `sit`, `lie`, `juggle` (a Bia). **Conversa não é postura** (11.9a P1): quem está sentado ou deitado conversa assim; `talking` vai à parte e o rig sem gesto de conversa só ignora. `turn` e `react` ficam para depois.
- `update(dt)`: avança a animação.
- `setLOD(nível)`: de perto completo; de longe simplificado ou parado.
- `dispose()`

**Regras:**
- O **estado de animação** é decidido no diretor a partir da simulação (`src/npc/view/animationState.js`, função pura testada): andando → `walk`; pose `sentado` → `sit`; em conversa → `talking: true`. A simulação nunca chama animação.
- **Aparência em dados** (`look`) separada do perfil de comportamento. Trocar o visual de um NPC = trocar o `look` ou o tipo de rig, sem tocar na agenda nem nas falas.
- **Animações por nome**, com o mesmo conjunto nos dois tipos:
  - no procedural, são funções que mexem as juntas;
  - no GLB, são clipes do arquivo com os mesmos nomes (`AnimationMixer`).
  - Um estado sem clipe cai em `idle`.
- **Escala e colisão fixas:** altura 1,55–1,85 m. A colisão continua a caixa da simulação (raio 0,3 m), nunca a malha.
- **Desempenho (Android):**
  - geometrias e materiais compartilhados entre NPCs com o mesmo tipo de corpo;
  - poucos materiais por personagem (cor por vértice ou atlas pequeno);
  - meta de draw calls por NPC menor que hoje (6);
  - LOD por distância; os NPCs longe já estão em modo abstrato na simulação.
- **GLB futuro:**
  - local, offline, origem e licença documentadas;
  - teto de ~3 mil triângulos, 1 material e textura de até 512 px por personagem;
  - entra por `rigs/glb.js` sem mudar `characterView.js` nem a simulação.

## Ordem no cronograma
1. **11.9a**:
   - refatorar `npcView.js` no diretor + rig de caixas, sem mudança visual (prova de que a separação funciona; regressão completa);
   - criar o rig procedural arredondado para **1 NPC-piloto** numa área real;
   - medir antes e depois.
2. Aprovado o piloto: os outros NPCs, um a um, medindo (fase B), e depois as regiões completas, as transições e os saves (fase C).
3. **11.6** (mais gente) usa o mesmo diretor e rigs compartilhados.
4. GLB: quando houver arquivo com licença, só se adiciona `rigs/glb.js` e um teste de troca em 1 NPC.

## Estado de implementação
- **11.9a P1 (feito, 13/12/2026)**: `src/npc/view/` com `characterView.js` (diretor), `animationState.js`, `looks.js` e `rigs/boxes.js` (o boneco de caixas de antes, sem mudança visual). `npcView.js` foi removido. Escolha do corpo por NPC: `look.rig` (padrão `boxes`). Fase do balanço agora vem do id (determinística).
- **11.9a P2 (feito)**: `rigs/procedural.js`, malha única com 18 ossos (`root, hips, spine, chest, neck, head, upperArm/foreArm/hand L/R, upLeg/leg/foot L/R`), 1.498 triângulos. Orçamento conferido por teste.
- **11.9a P3 (feito)**: `gait.js` (puro) + animações do rig procedural: respirar e olhar em volta (idle), passo ligado à **distância andada** (1,5 m por ciclo; amplitude pela velocidade; quadril desce com as pernas abertas), sentar e deitar assentados pela forma dobrada, gesto de conversa (mão direita, cabeça virada para o jogador), mistura de 0,25 s entre posturas, nível de detalhe por distância (15 Hz além de 15 m). O diretor mede o passo real (pausa e conversa = 0; pulo da simulação não conta) e rebaixa "andando" sem se mover para parado. O Seu Jorge usa este corpo por padrão; os outros 5 seguem de caixas.
- **11.9a P4/P5 (feito, emulação)**: e2e `personagem` (ida e volta ×4 sem vazar, salvar/continuar, custo do update), regressão 32/32, FPS final caixas × procedural (60,0 × 59,7 fixo; 59,9 × 59,7 girando; 90 × 85 draw calls; NPC 528 × 1.846 triângulos). Custo de skinning em GPU de celular **não medido**. Resultados completos no `RESUMO_TECNICO.md`.
- Fase B (outros 5 NPCs): **não feita**, depende da aprovação do piloto pelo usuário.
- **11.9b (fase B, feita em emulação)**: os 6 NPCs usam o corpo procedural. O gerador aceita parâmetros no `look` (tronco, mangas, avental, suspensório, cabelos, turbante, capuz, bolsas, malabares, postura curvada, ombro rígido; lista no cabeçalho de `rigs/procedural.js`). Sentar em banco é decidido pelo desenho (`gait.js: seatHeight`; pose `sitSeat` com ângulo de coxa por corpo e altura). Bolinhas dos malabares: `InstancedMesh`. Contagens e FPS finais no `RESUMO_TECNICO.md` (seção 11.9b B4/B5). Custo em GPU de celular **não medido**.
