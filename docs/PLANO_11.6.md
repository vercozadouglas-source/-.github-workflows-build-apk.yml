# Plano 11.6: População (NPCs e figurantes)

Status: **aprovado (14/12/2026). P1 a P4 feitos em emulação (P3/P4 sem o portão 1 explícito: o usuário pediu "executar P3 e P4"). P5 feito em emulação: regressão 33/33 (após corrigir o teste `personagem`), FPS/render com e sem a multidão em `docs/fase_11.6/` (resumo no `RESUMO_TECNICO.md`). Falta medir no celular.**
Mudança de escopo na P3/P4 (pedido do usuário: "o jogo está muito vazio"): **transeuntes de balão** (uma fala num balão do HUD, sem painel, sem memória) e **animais** (cães e gatos, rig próprio `animal`, não conversáveis, não sólidos). Tetos de desenho por qualidade: gente 4/8/10 e animais 2/3/4 (baixo/médio/alto), em vez de 3/5/6. Lapa: 16 NPCs (3 personagens + catador + 4 falantes + 6 transeuntes + 2 animais). Santa Teresa: 13 (3 personagens + 2 falantes + 6 transeuntes + 2 animais).
Desvios na P2: o estado do figurante nasce com o dos outros NPCs (não só na primeira conversa), porque a posição precisa estar no save; a conversa tem 4 opções (cumprimentar, perguntar, ser grosso, tchau), como os demais NPCs. Corpo leve medido: 548 a 644 triângulos.
Escrito em 14/12/2026, depois do 11.9b (os 6 personagens já usam o corpo procedural).

## 1. O que a especificação pede (Etapa 11, pacote 11.6)

- Preencher as áreas com personagens e bots a mais, com rotinas simples e críveis, e não NPCs parados repetidos.
- Papéis variados: moradores, trabalhadores, comerciantes, pessoas em situação de rua, transeuntes, catadores e gente ligada às atividades locais.
- Rotas curtas, pontos de permanência, horários ou condições de presença, diálogos contextuais e reações compatíveis com os sistemas atuais.
- **Reaproveitar** agenda, memória, diálogo e persistência da Etapa 10, sem arquitetura concorrente.
- Controlar quantidade ativa, distância de atualização e frequência de decisão, para manter FPS e memória.
- Evitar multidão artificial: densidade por setor, variação de aparência e horários. A ideia é uma cidade viva com poucos agentes ao mesmo tempo.
- Pedir referências ao responsável quando for preciso uma identidade narrativa específica.

Auditoria 11.0: a 11.6 depende do boneco barato (11.9a/b). Isso já existe: o corpo procedural é **1 draw call por NPC**, contra 6 no boneco de caixas.

## 2. O que já existe e será reaproveitado

| Sistema | Onde | Como a 11.6 usa |
|---|---|---|
| Agenda por horário (`from/to/spot/spots/every/hidden/pose/act`) | `src/npc/schedule.js`, perfis em `src/npc/data/` | Mesmo formato para os figurantes |
| Simulação barata: anda perto, abstrato longe (NEAR 30/45/60 por qualidade) | `src/npc/npcs.js` | A mesma `createNpcSim`, com os figurantes na lista |
| Grafo de caminhos por região | `src/world/navgraph.js`, `santaTeresaNav.js` | Alguns nós a mais onde faltar ponto de permanência |
| Confiança e memória (`rel`: ajuda/ofensa) | `src/npc/relationship.js` | Memória curta para os figurantes |
| Diálogo por template | `src/npc/dialogue.js` | Um modo curto para figurantes (ver D4) |
| Salvamento (`state.npcs[id]`) | `src/save/` | Só o que o figurante precisa lembrar |
| Corpo procedural com parâmetros e LOD 15 Hz | `src/npc/view/rigs/procedural.js` | Mais uma variante "leve" para figurantes (ver D3) |
| Clima e lugares cobertos (11.2) | `src/world/` | Condição de presença: com chuva, quem não precisa estar na rua não vem |

## 3. Decisões para aprovar

**D1. Duas camadas, uma só arquitetura.**
Os 6 atuais continuam como **personagens**: missão, ajuda, retrato, conversa completa.
Os novos são **figurantes**: o mesmo perfil e a mesma simulação, com `kind: 'figurante'` e sem missão, ajuda ou troca.
Não é um sistema paralelo: é um campo no perfil e um caminho mais curto no diálogo.

**D2. Elenco fixo por região, sem geração aleatória.**
Cada figurante tem nome, papel e agenda própria. A densidade por setor e hora sai das agendas: cada um tem janelas de presença e some em casa, no trabalho ou no ônibus.
Isso é determinístico, salvável, testável e sem clones. Nada de "spawn" sorteado.

Proposta inicial (nomes e detalhes provisórios, ajustáveis):

- **Lapa (7):**
  - catador com carrinho, que percorre ruas e beco de manhã e à tarde;
  - gari, de madrugada e cedo;
  - dono do bar, que abre à tarde e fecha de madrugada;
  - vendedor ambulante na rua comercial, de dia;
  - duas pessoas em situação de rua com rotina própria: dormem sob o viaduto, vão ao bebedouro, circulam, têm seus lugares;
  - transeunte da noite, à noite e sem chuva.
- **Santa Teresa (5):**
  - feirante ao lado da Neide, nos horários da feira;
  - moradora com sacola, entre a ladeira e a feira;
  - turista no mirante, à tarde e sem chuva;
  - carteiro, de manhã;
  - morador que passeia com o cachorro (o cachorro fica para depois; aqui só a pessoa).
- **Méier:** nenhum por enquanto. A região ainda é provisória (10.1).

**Teto ao mesmo tempo:** no máximo cerca de 5 figurantes visíveis por região em qualquer hora (medido nas agendas por um teste unitário). Somados aos personagens, isso dá no máximo 8 a 9 pessoas na região.

**D3. Corpo "leve" para figurantes.**
Uma opção do gerador (`detail: 'leve'`) com menos segmentos no torno e nas esferas. Meta: **≤ 650 triângulos**, contra cerca de 1.400 hoje. Continua sendo 1 draw call.
A variação vem dos parâmetros que já existem: corpo, roupa, cabelo, chapéu, bolsa e cores. Nenhum figurante repete combinação.
- O Jorge e os 6 personagens não mudam: o hash do Jorge continua igual.
- Instanciar malhas com esqueleto (vários bonecos num draw) **não** entra. O Three r187 não tem isso pronto, e com cerca de 5 figurantes visíveis não compensa a complexidade.

**D4. Conversa curta e contextual.**
Com figurante, "Conversar" não abre o painel com retrato. Mostra **uma fala curta** (balão ou aviso), escolhida por papel, hora, clima, condição do jogador (fome, cansaço, chuva) e memória.
São 2 ou 3 opções no máximo (cumprimentar, perguntar, despedir).
Reações compatíveis com o que existe:
- quem foi ofendido fica frio e responde seco;
- quem foi cumprimentado varia a fala;
- de vez em quando dão informação útil do mundo, como onde tem água ou que a feira fecha às 13h.
Falas por template local, sem geração online.

**D5. Pessoas em situação de rua entre os figurantes não são cenário.**
Pela premissa, as duas da Lapa têm nome, um pedaço de história que se revela ao conversar algumas vezes, lugar próprio e rotina com necessidades (água, comida, abrigo da chuva).
Não associam a situação de rua a crime ou droga. Um pode virar personagem completo numa etapa futura se você quiser.

**D6. Memória e salvamento mínimos.**
- O figurante só ganha entrada em `state.npcs` quando o jogador interage. Até lá, posição e lugar vêm da agenda (o mesmo que `settle()` já faz).
- Saves antigos continuam válidos: `initNpcState` já completa o que falta.

**D7. Custo controlado (desempenho).**
- **Simulação:** a mesma lógica barata. Longe = abstrato, perto = anda.
  Novidade só para figurantes: escondidos pela agenda ou além da distância de desenho saem do cálculo de visão. Não ganham boneco ativo, e o boneco volta ao chegar perto.
- **Desenho:** figurante só é desenhado até uma distância por qualidade (proposta: baixo 25 m, médio 35 m, alto 45 m) e com LOD 15 Hz depois de 15 m (já existe).
- **Teto por qualidade** para figurantes visíveis: baixo 3, médio 5, alto 6. Se passar do teto, os mais distantes não são desenhados.
- Mede-se só no **portão final** (regra sua): FPS emulado e tempo de render sem vsync, com e sem figurantes, no horário de pico de cada região, mais o tempo da simulação por quadro. É emulação: **não** substitui teste no celular.

**D8. Piloto antes de escalar (protocolo de personagens v1.1).**
Primeiro **1 figurante** no mapa real: o **catador da Lapa**.
- Ele anda por vários setores, conversa e liga com a reciclagem da 11.5.
- Ele **não** recolhe itens do mundo, para não competir com o jogador na economia.

Você vê, aprova (portão 1) e só então vêm os outros.

## 4. Fases, estimativas e modelo

| Fase | Entrega | Estimativa | Modelo |
|---|---|---|---|
| P1 | Corpo leve (`detail: 'leve'`), testes de orçamento e hash do Jorge | ~1,5 h | Sonnet |
| P2 | Figurante na arquitetura: `kind`, distância e teto de desenho, conversa curta, memória mínima, compatibilidade de save. **Piloto: catador da Lapa** com capturas reais | ~3 h | Sonnet |
| **Portão 1** | Você vê o catador no jogo (artifact) e aprova o padrão | n/a | n/a |
| P3 | População da Lapa (mais 6): agendas, falas, aparências, teste de densidade por hora | ~3 h | Sonnet |
| P4 | População de Santa Teresa (5) | ~2,5 h | Sonnet |
| P5 | Portão final: regressão completa, FPS/render emulado com e sem figurantes no pico, custo da simulação, docs, `RESUMO_TECNICO.md`, artifact | ~1,5 h | Sonnet (Opus se algum número pedir análise) |

**Total estimado: ~11,5 h de trabalho**, em 4 entregas com commit e push em cada uma. Cada fase roda `npm test` e a regressão e2e completa.

## 5. Riscos

- **Tela cheia de bonecos parecidos.** Mitigado pelo D3 (variação de parâmetros) e pelo D2 (teto e horários). Se ficar repetitivo, a solução é menos gente, não mais.
- **Figurante atrapalhar o jogador** (bloquear porta, escada ou bebedouro). Pontos de permanência fora das passagens, colisor só quando parado, e um teste que verifica que nenhum ponto fica sobre um POI.
- **Custo no celular real desconhecido.** O render emulado subiu ~7–8% com os 6 procedurais. Com o corpo leve e o teto, a previsão é ficar perto disso, mas só o portão final mede, e só o celular confirma.
- **Falas rasas ou caricatas.** Revisão de tom em cada fase, seguindo a premissa: dignidade, humor, sem espetáculo do sofrimento.

## 6. Material

Para figurantes genéricos **não preciso de nada**: uso as cores e os parâmetros do gerador e, como no 11.9b, mostro uma prancha para você aprovar.

| | |
|---|---|
| **O QUE PRECISO** | (Opcional) ficha ou referência visual de algum figurante que você queira com identidade específica, por exemplo as duas pessoas em situação de rua da Lapa |
| **PARA QUÊ** | Dar rosto e história a quem pode virar personagem depois |
| **FORMATO** | Texto curto (nome, idade, história, jeito de falar) e, se tiver, imagem de referência |
| **PRIORIDADE** | Baixa: não bloqueia nenhuma fase |
| **ALTERNATIVA** | Eu proponho nome, aparência e falas, e você ajusta na prancha |
| **IMPACTO** | Sem a ficha, eles saem com identidade simples, que pode ser aprofundada depois |

## 7. Fora do escopo da 11.6

Cachorro e animais, multidão em evento, figurantes no Méier, furto ou reputação (11.7–11.8), troca ou comércio novo com figurantes, vozes ou áudio.
