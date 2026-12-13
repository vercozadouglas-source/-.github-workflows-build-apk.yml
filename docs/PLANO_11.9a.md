# Plano 11.9a: piloto de personagem (1 NPC com corpo arredondado, feito em código)

Situação: **revisado (Opus), aguardando as 6 decisões do usuário.** Nenhum código foi alterado. Rascunho escrito em 13/12/2026 pelo Sonnet;
revisão do Opus no mesmo dia (correções na seção 13).
Base: decisão 4 (alternativa A, `docs/ARQUITETURA_PERSONAGENS.md`), protocolo v1.1 (`docs/etapa11_personagens/`), prancha de referência, código atual (`src/npc/npcView.js`).

## 1. Escopo
**Entra (11.9a):**
1. Separar o desenho do comportamento: `characterView` (diretor) + rig de caixas (o atual, sem mudança visual) + rig procedural novo.
2. **1 NPC-piloto** com o rig procedural, no mapa real da Lapa, passando por todas as poses e trajetos da agenda dele.
3. Medição de custo antes e depois (draw calls, triângulos, memória), sem comparar FPS (ver seção 7).

**Não entra:** os outros 5 NPCs (fase B), regiões completas (fase C), GLB, expressões faciais animadas, roupas modulares trocáveis,
mais gente na rua (11.6). O NPC-piloto não muda agenda, falas, trocas, colisão nem save.

## 2. Como está hoje (medido no código)
- 6 NPCs (Lapa: Cida, Jorge, Bia; Santa Teresa: Tião, Neide, Damião). Cada um é um boneco de caixas: **6 draw calls**, sem rosto, juntas rígidas.
- O desenho só **lê** a simulação (`e.s.x/z/yaw`, `e.pose`, `e.hidden`, `e.profile.name`, `e.profile.look`). A simulação não lê o desenho (confirmado: só `gameplay.js` usa `createNpcView`).
- Poses em uso: `em_pe`, `andando`, `sentado`, `deitado`, `malabares` (só a Bia). A pose `andando` vem de `e.moving`; "conversa" hoje só vira o NPC para o jogador (`talkingId` vai para a simulação, não para o desenho).
- `look` hoje: `skin, top, legs, extra, hair, height, hat` (cores + 3 chapéus).
- Colisão do NPC já independe da malha (caixa de raio 0,3 m). Isso não muda.

## 3. Escolha do piloto: **Seu Jorge (Lapa)**
| Candidato | Prós | Contras |
|---|---|---|
| **Jorge** (recomendado) | Passa por 4 poses numa agenda só: anda (rua comercial, 6-12h), senta (beco, 12-17h), fica em pé (viaduto norte, 17-20h30), deita (cama, 20h30-6h). É o arquétipo "catador de recicláveis" da prancha. Tudo no mesmo trecho (rua comercial → beco → viaduto). | Mora sob o viaduto: o desenho precisa ter dignidade e cuidado (ver seção 8). |
| Cida | Fica 6,5 h parada na barraca (fácil de ver de perto); arquétipo "comerciante". | Só anda e fica em pé: testa pouco. |
| Damião (Santa Teresa) | Quatro poses. | Outra região: o piloto mexeria em transição de regiões, que é fase C. |

**Área real reduzida (fase A do protocolo):** o protocolo permite carregar só o trecho; aqui a Lapa real é carregada **inteira** (mais rigoroso, sem custo extra), com todos os sistemas ligados (luz, clima, colisão, navegação, save, diálogo), mas
o jogador testa só **rua comercial, beco e viaduto**, onde o Jorge vive. Os outros NPCs seguem com o rig de caixas **ao mesmo tempo**: isso
prova a convivência dos dois rigs e que a troca é reversível (basta tirar uma linha do `look`).

## 4. Arquitetura (segue o contrato do `ARQUITETURA_PERSONAGENS.md`)
```
src/npc/view/
  characterView.js    diretor: um por região; cria o rig de cada NPC, decide o estado de animação a partir da simulação, posição no chão, nome flutuante, LOD
  rigs/boxes.js       o boneco de caixas atual, movido sem mudança visual (continua o padrão dos outros 5 NPCs)
  rigs/procedural.js  corpo arredondado em código, com esqueleto
  looks.js            aparência por NPC (dados), separada do perfil de comportamento
```
- Escolha do rig por NPC: `look.rig: 'procedural'` (ausente = `'boxes'`). Trocar o visual de um NPC = mexer nessa linha, sem tocar em agenda, falas ou save.
- Interface `CharacterRig`: `create(look)`, `object3d`, `setAnimation(state, { speed })`, `update(dt)`, `setLOD(n)`, `dispose()`.
- **Estados de animação decididos no diretor** (a simulação nunca chama animação): `idle` (em pé), `walk` (`e.moving`), `sit`, `lie`, `talk` (conversa aberta com esse NPC; o diretor passa a saber o `talkingId`), `juggle` (só rig de caixas por enquanto; no procedural cai em `idle`).
- `characterView.js` mantém o que `npcView.js` faz hoje: altura do chão por colisores estáticos, nome flutuante só de perto, `dispose` ao trocar de região.
- Conversa: o jogo pausa a simulação durante a conversa, mas o desenho continua sendo atualizado (`gameplay.js`). Basta passar o `talkingId` para o diretor.
- Pausa sem conversa (mochila, diálogo): hoje um NPC que estava andando fica "andando no lugar". O diretor passa a usar `idle` nessa situação (correção pequena, no P3).

## 5. O corpo procedural: decisões técnicas
**Meta visual:** formas arredondadas, proporções humanas (cabeça ≈ 1/7 da altura, ombros e quadril marcados), mãos e pés simples, rosto simples,
silhueta legível de longe; **nada de caixa aparente**. Estilo da prancha: cartunesco, não infantil, não fotorrealista.

**Decisão A: como fazer as juntas.**
| Opção | Draw calls por NPC | Juntas | Caminho para GLB |
|---|---|---|---|
| (a) Partes rígidas em hierarquia (cápsulas/esferas, uma malha por parte, como hoje) | 6-8 | aparecem frestas ou bolhas no cotovelo e no joelho | outro código de animação: precisa reescrever |
| **(b) Uma única malha com esqueleto (`SkinnedMesh`)**, ossos criados em código (~16) e pesos calculados por distância ao osso | **1-2** | contínuas, sem frestas | **igual ao GLB**: mesmos nomes de osso e de animação; trocar é só carregar o arquivo |
Recomendação: **(b)**. Mais trabalho no começo (pesos por código), mas é a única opção em que o GLB futuro entra "sem refazer nada" e que baixa os draw calls. Risco: custo de skinning no celular fraco (16 ossos × 1 NPC no piloto é desprezível; com 6 NPCs também; mede-se na fase B).

**Decisão B: rosto.** Olhos, sobrancelhas, nariz e boca como pequenas peças com cor por vértice, juntas na malha da cabeça (sem textura, sem material novo). Sem expressões animadas no piloto (a prancha as traz só como referência). Alternativa: textura pequena desenhada em canvas na hora (offline, mas 1 material por NPC). Recomendação: cor por vértice.

**Orçamento por NPC:** ≤ 1.500 triângulos, 1 draw call (2 se o chapéu/sacola precisar de material à parte), 1 material compartilhado com cor por vértice.
Forma, pesos e ossos podem ser compartilhados entre NPCs do mesmo tipo de corpo, mas **a cor não**: a cor por vértice mora na geometria. Cada NPC terá a sua
geometria, que reaproveita os mesmos atributos de posição/normal/pesos e só tem o atributo de cor próprio. No piloto (1 NPC) isso não pesa; vale para a fase B.

**Como os pesos são feitos (método):** o corpo é montado por partes arredondadas (cápsula, esfera, torno) já posicionadas em pose "T" relaxada; cada parte
pertence a um osso (antebraço → osso do antebraço). Só os vértices perto de uma junta (cotovelo, joelho, ombro, quadril, pescoço) misturam os dois ossos,
com peso pela distância ao longo do eixo do membro. Esferas nas juntas cobrem a dobra. Tudo junto numa malha só.

**Recorte de visibilidade:** a esfera de contorno de uma malha com esqueleto não acompanha a pose (deitado, o corpo sai da esfera e pode sumir na borda da tela).
Com 1-6 NPCs, desligar o recorte (`frustumCulled = false`, como já é feito nos itens do chão) é barato e evita o problema. Altura 1,55-1,85 m (a do `look`); colisão continua a caixa da simulação.

**Animações em código (rotações de osso por função de tempo), mesmos nomes de um clipe GLB futuro:**
- `idle`: respiração leve, troca de peso, cabeça olhando em volta (como hoje, mas suave);
- `walk`: ciclo de perna/braço/quadril ligado à **velocidade real** (`e.moving`; sem deslizar o pé);
- `sit`: quadril baixa, pernas dobram, mãos no joelho; `lie`: deitado de lado/costas com a cabeça apoiada;
- `talk`: gesto leve de mão e cabeça virada para o jogador (só quando a conversa está aberta);
- transição entre estados com mistura curta (~0,2 s), sem estalo.

**LOD:** de perto (< 15 m) animação completa a 60 Hz; de 15 a 45 m, animação a ~15 Hz e sem olhar em volta; além de 45 m a simulação já os deixa em modo abstrato e o diretor não atualiza o rig.

### Expectativa realista (importante para a decisão)
A prancha mostra personagens no nível de um filme de animação. **Um corpo feito em código, sem modelador, não chega lá.** O resultado esperado é um boneco
estilizado de formas lisas e arredondadas, com proporção humana, rosto simples (olhos, sobrancelhas, nariz, boca) e roupa por cor, legível de longe.
Bem melhor que as caixas e coerente com o cenário atual (também de formas simples), mas **longe da prancha**. Chegar perto da prancha exige modelo GLB
feito por artista (a arquitetura já fica pronta para isso). O portão visual do P2 existe para você ver isso cedo, antes de gastar tempo com animação.

## 6. Aparência do Jorge (para você aprovar ou ajustar)
Hoje: pele 0x7a5236, camisa bege 0xa08a68, calça cinza, cabelo grisalho, chapéu, altura 1,72 m.
Proposta (arquétipo catador/morador da prancha, sem estereótipo): homem de uns 60 anos, magro e firme, **chapéu de aba mole** (balde, cor de areia),
**cabelo e barba curta grisalhos**, **jaqueta de trabalho gasta** (bege) sobre camiseta, **bermuda cargo** ou calça cinza, tênis surrado, **sacola/saco de ráfia a tiracolo**
(é o que ele usa para juntar recicláveis). Sem sujeira exagerada, sem rasgos de caricatura. Vive e trabalha; a roupa é de quem trabalha.
Peça sua opinião aqui: é a decisão mais sensível do plano.

## 7. Medição e testes
**Regra do usuário:** não comparar FPS ao fim de cada parte. Mantenho: nas partes intermediárias só meço **contagens objetivas** (draw calls, triângulos, geometrias, texturas, tempo de montar o rig e custo de `update` por quadro, em ms), que não são FPS. Uma **comparação de FPS antes/depois** só no portão final do piloto, e só se você quiser (o protocolo pede). Tudo em emulação (Chromium sem GPU real); **nada disso vale como medição de celular**.

**Testes novos:**
- Unidade (`tests/characters.test.js`): função pura "estado de animação a partir da simulação" (andando, sentado, deitado, conversa, escondido); contrato do rig (os dois rigs cumprem `create/object3d/setAnimation/update/setLOD/dispose`); altura e triângulos dentro do orçamento; nomes dos ossos; `look` sem `rig` cai em caixas; save antigo abre igual (nada novo no save).
- e2e `tests/e2e/personagem.cjs` no mapa real: Jorge às 8h (andando na rua comercial), 13h (sentado no beco), 18h (em pé no viaduto), 22h (deitado); capturas de cada pose; conversa aberta (estado `talk`, vira para o jogador); salvar e continuar; Lapa → Santa Teresa → Lapa (o rig sai e volta sem vazar geometrias; compara `renderer.info.memory`); os outros NPCs com caixas continuam iguais; zero erros no console.
- Regressão completa (29 hoje) a cada passo que muda código.
- **Capturas lado a lado (rig de caixas × procedural)**, para você julgar a aparência.

## 8. Cuidados de tom
Pessoa em situação de rua desenhada como indivíduo: sem caricatura, sem piada visual, sem associar a crime ou droga. O desenho não define a história; a agenda e as falas dele (já escritas) continuam.

## 9. Passos, estimativas e portões
| Passo | O que entra | Estimativa | Modelo sugerido | Portão |
|---|---|---|---|---|
| **P1** | Refatorar `npcView.js` em `characterView` + `rigs/boxes.js`, **sem mudança visual**; testes de unidade do diretor | ~45 min | Sonnet | regressão 29/29; mesmas contagens (draw calls, triângulos, geometrias) na mesma cena. Não dá para comparar pixel a pixel: o balanço de cada boneco começa num ponto sorteado; passa a vir do id do NPC (determinístico), mudança imperceptível |
| **P2** | Rig procedural estático (esqueleto, malha única, pesos, rosto, aparência do Jorge) + capturas de frente/lado/costas, de dia e de noite, e em poses extremas (sentado, deitado, joelho e cotovelo dobrados) | ~2 h 30 min (inclui 2 rodadas de ajuste) | **Opus** (julgamento visual e proporções) | **você vê as capturas e aprova ou pede ajuste** |
| **P3** | Animações (`idle`, `walk`, `sit`, `lie`, `talk`), mistura, LOD, ligação ao diretor | ~60 min | Sonnet | e2e das 4 poses |
| **P4** | Testes (unidade e e2e `personagem`), medição de contagens, conversa, save, ida e volta de região | ~50 min | Sonnet | regressão completa |
| **P5** | RESUMO, doc do piloto com o que foi medido e **não** medido, publicar no artifact, relatório | ~25 min | Sonnet | você joga e aprova o piloto |
Total aproximado: **5 h 30 min a 6 h de trabalho** (mais ~9 min por regressão completa). O rascunho dizia 4 h 30; a revisão aumentou o P2, que era otimista para corpo + pesos + rosto + 2 rodadas de ajuste visual. Só depois da sua aprovação do piloto entram os outros 5 NPCs (fase B).

## 10. Riscos
- **Aparência "boneco" mesmo arredondado**: código gera formas simples. Mitigação: portão visual no P2, antes de gastar tempo em animação; se não ficar bom, voltar a opção para você decidir (por exemplo esperar GLB).
- **Pesos do esqueleto em código**: juntas feias se mal calculados. Mitigação: poucos ossos, mistura só nos cotovelos/joelhos/quadril; capturas em pose extrema no P2.
- **Vazamento de memória** ao trocar de região (já cuidado hoje no `dispose`): teste e2e confere geometrias.
- **Celular fraco**: skinning custa mais que caixas. Mitigação: orçamento de triângulos e LOD; medir de verdade só com aparelho real (pedido de material abaixo).
- **Escopo**: a tentação de já fazer os 6. Não entra sem o seu "sim" no piloto.

## 11. Decisões pedidas
1. **Piloto: Seu Jorge?** (recomendado) ou Cida / Damião.
2. **Esqueleto com malha única (b)?** (recomendado) ou partes rígidas (a).
3. **Rosto por cor de vértice, sem expressões animadas no piloto?** (recomendado)
4. **A aparência do Jorge da seção 6:** aprovada, ou o que mudar.
5. **Medição:** só contagens nos passos, e uma comparação de FPS antes/depois no portão final, **ou** nenhuma comparação de FPS?
6. **Portão visual no P2** (você vê as capturas antes de eu animar): de acordo?

## 12. Material necessário
- O QUE PRECISO: nenhum arquivo agora (o corpo é feito em código).
- PARA QUÊ: —
- FORMATO: —
- PRIORIDADE: —
- ALTERNATIVA: se, depois do piloto, você preferir modelos GLB, o formato e os limites estão em `ARQUITETURA_PERSONAGENS.md` (≤ 3 mil triângulos, 1 material, textura ≤ 512 px, licença documentada).
- IMPACTO: sem material, o piloto segue normalmente.
- Opcional (medição): rodar o botão "Copiar relatório" no celular antes e depois do piloto, para ter números reais além da emulação.

## 13. Revisão do Opus (13/12/2026): o que mudou em relação ao rascunho
1. **Cor por NPC**: o rascunho dizia "geometria compartilhada, cor por instância via atributo". Errado para malha com esqueleto: a cor mora na geometria. Corrigido (seção 5): cada NPC tem a sua geometria com atributos de forma compartilhados.
2. **Método dos pesos** explicitado (partes por osso, mistura só nas juntas). Sem isso o P2 não tinha como ser estimado.
3. **Recorte de visibilidade** de malha com esqueleto (sumiria deitado na borda da tela): desligado, como nos itens do chão.
4. **Conversa e pausa**: o desenho já roda durante a conversa (conferido em `gameplay.js`); falta passar o `talkingId`. NPC "andando no lugar" com a mochila aberta: corrigido no P3.
5. **P1 sem mudança visual**: a verificação é por contagens, não pixel a pixel (o balanço começa num ponto sorteado). Passa a ser determinístico.
6. **Expectativa visual** registrada (seção 5): código não chega no nível da prancha; o portão do P2 é a proteção.
7. **Estimativa**: 4 h 30 → 5 h 30 a 6 h.
Recomendações mantidas: Jorge como piloto; malha única com esqueleto; rosto por cor de vértice; portão visual no P2.
