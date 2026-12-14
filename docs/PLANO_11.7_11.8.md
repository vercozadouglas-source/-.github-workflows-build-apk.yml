# Só Mais Um: Plano 11.7 + 11.8 (escolhas, reputação e furto)

Status: **proposta para aprovação (14/12/2026). Nenhum código escrito.** A especificação da Etapa 11 pede design aprovado antes de codar (11.7: exemplos, consequências e impacto no save; 11.8: fluxo, regras, estados, exceções e testes).
Modelo: Opus escreveu o plano; a execução, depois de aprovada, é Sonnet.

## 1. O que já existe (e serve de base)
- **Confiança por pessoa** (`src/npc/relationship.js`): soma dos últimos 8 eventos, ofensas perdem peso com os dias, personalidade por `mult`. Faixas desconfiado / neutro / amigo mudam falas, trocas e ajudas.
- **Licenças** em `state.world.permissoes`: barraco do Jorge, varanda do Tião, licença da feira da Neide, vão da Kelly. Cada uma abre e fecha por regras próprias, espalhadas pelas missões.
- **Missões com dois caminhos** (noite, pochete), **economia com limite por dia** (11.5), **substâncias com custo e aviso** (11.7a), **eventos com aviso antes** (etapa 6).

**O que falta, e a 11.7 pede:**
1. **A rua não sabe de nada.** O que você faz com a Dona Cida só a Dona Cida sabe. Não existe reputação local.
2. **Memória curta.** Um favor grande some depois de 8 cumprimentos.
3. **Portas sem regra comum.** Cada licença é um caso à parte, e o jogador nem sempre sabe por que uma porta fechou.
4. **Sem dívida e sem caminho moralmente questionável.** O jogo ainda não tem furto.

## 2. Princípios
- **Sem barra moral e sem rótulo "bom/mau".** As consequências são locais e sociais: quem viu, quem ficou sabendo, que porta abriu ou fechou. Cada pessoa reage pelos próprios valores. O Padre perdoa, o Rafa não liga para banca de rico, o Jorge não perdoa quem rouba de quem dorme na rua.
- **Toda variável nova muda algo visível:** uma fala, um preço, uma porta, um aviso. Nada de número escondido sem efeito.
- **O jogo explica.** Quando uma porta fecha, o jogador lê o porquê, na fala de alguém ou no diário.
- **Sem recompensar crueldade.** O furto nunca rende mais do que trabalhar ao longo de uma semana, e o que se perde (pessoas, portas) pesa mais.
- **Sem caricatura.** Ninguém vira "o ladrão" para sempre: dá para reparar, devagar.
- **Não associar situação de rua a crime** (CLAUDE.md). Furto é escolha do protagonista, possível e nunca necessária. Nenhum NPC em situação de rua furta por padrão.

## 3. Decisões da 11.7 (escolhas e reputação)

**E1. Fama local, por região, feita de fatos.** `state.fama[regiao]` guarda uma lista curta de fatos que a rua sabe (no máximo 12 por região), por exemplo `{ fato: 'devolveu-pochete' | 'furtou-banca' | 'ajudou' | 'brigou' | 'pagou-fiado' | 'calote', t, quem }`.
- **Como o fato se espalha:** por quem conhece quem, com o campo `conhece: [...]` no perfil. Testemunhas sabem na hora. Quem conhece a vítima fica sabendo no dia seguinte, num passo barato por dia, sem simulação contínua.
- **Como cada um reage:** pelo campo `valores` do perfil, que dá um peso por tipo de fato (Dona Cida pesa honestidade, Jorge pesa lealdade entre quem vive na rua, Padre pesa pouco o que é ruim e muito o que é bom).
- **Prazo:** o fato some da fama em 7 dias. Se repetir dentro do prazo, vira "conhecido por…" e dura 14.
- **Efeito visível:** fala de comentário ("Tão dizendo que…"), confiança inicial com quem ainda não te conhece, e acesso às portas (E3).

**E2. Marcas de longo prazo por pessoa.** `rel.marcas` guarda até 6 marcas que não somem com os 8 eventos: `salvou`, `devolveu`, `furtou-de-mim`, `traiu-confianca`, `pagou`, `calote`. Cada marca muda a confiança enquanto existir. `furtou-de-mim` só sai com **reparação** (devolver ou pagar e pedir desculpa) e vira `reparou`, que pesa metade.

**E3. Portas.** As licenças viram um registro comum, `state.portas[id] = { aberta, motivo, desde }`, com regras declaradas por porta: como abre, o que fecha, como reabrir.
- **Leitura do estado:** o diário mostra as portas abertas e, quando uma fecha, por quê.
- **Saves antigos:** as quatro licenças de hoje migram ao carregar (`permissoes` continua lido para compatibilidade).
- **Portas novas desta fase:** fiado da Dona Cida (E4) e "a feira confia" (diária da Neide, que já existe pela licença).

**E4. Uma dívida só: fiado na Dona Cida.**
- **Como abre:** com confiança neutra ou melhor, ela vende pão e café fiado até R$ 3, com prazo de 3 dias.
- **Pagar em dia:** marca `pagou`, e o limite sobe para R$ 5.
- **Atrasar:** ela lembra com uma fala. Passado o prazo, vira `calote`: o fiado fecha e o fato entra na fama.
- **Limites:** nunca há cobrança violenta e nunca há juros.
- **Por que só uma:** é a forma mais simples de "dívida" com efeito real, que é acesso a comida em dia ruim.

**E5. "Caminhos de vida" são arcos, não barras.**
- **Caminho questionável (esta fase):** furto (11.8), ficar com o que é dos outros (a pochete ganha esse dilema; ver exemplos abaixo) e calote.
- **Caminho de estabilidade (fica para a 11.7c, plano próprio):** segunda via de documento, Centro POP / abordagem social, diária fixa.
- **Por que a estabilidade fica para depois:** pede pesquisa de como funciona no Rio de verdade, para não inventar serviço público. Fica registrado, sem código.

### Exemplos de escolhas e consequências (pedido da especificação)
| Escolha | Curto prazo | Longo prazo |
|---|---|---|
| Devolver a pochete à Neide | Comida e licença da feira (já existe) | Fato `devolveu-pochete` na fama de Santa Teresa: Tião e Damião chegam mais abertos; a marca `devolveu` na Neide não some |
| **Ficar com a pochete** (opção nova: "Ver o que tem dentro e ficar") | R$ 6 e o RG (sem uso) | Se alguém viu, ou se a Neide reconhece a pochete com você: marca `traiu-confianca`, a feira fecha. Ninguém viu: ninguém sabe, mas a missão fica sem final bom e a Neide comenta a perda na feira por dias |
| Pagar o fiado no prazo | Limite sobe | Dona Cida passa a guardar um pão para você na garoa (fala) |
| Dar calote | Ficou com o pão | Fiado fecha; fato `calote` chega ao Jorge e à Lúcia (conhecem a Cida); preço igual, mas sem fiado |
| Furtar pão na barraca e ser pego | Devolve o pão, ouve o que não quer | Cida: marca `furtou-de-mim`, não vende por 3 dias; a fama chega ao Jorge e à Kelly. A Kelly recusa o vão enquanto o fato durar ("não traz problema pra cá") |
| Furtar e não ser pego | Ficou com o pão | A Cida dá falta e fica "de olho" por 3 dias: comenta, e o risco do próximo furto sobe. Ninguém é acusado |
| Reparar (voltar, pagar, pedir desculpa) | Custa o valor e um dia de espera | Marca vira `reparou`; a fala muda ("Tá bom. Não repete."); a porta reabre aos poucos |
| Bater carteira de turista e achar documento | R$ 2 a 8 | Dilema igual ao da pochete: jogar fora, entregar ao Padre (ele devolve, fato bom) ou ficar |

## 4. Decisões da 11.8 (furto)

**F1. O que pode e o que não pode.**
| Alvo | Pode? | O que rende | Limite |
|---|---|---|---|
| Banca com o dono distraído (Dona Cida, Neide, Lúcia) | Sim | 1 unidade do que ela vende (pão, café, manga, água) | 1 por banca por dia; sai do estoque do dia (não duplica) |
| Bolso/bolsa de transeunte distraído (turista, moça com sacolas, homem de terno) | Sim (recomendo; ver Q4) | R$ 2 a 8; às vezes um documento | 1 por região por dia |
| Coisas de quem vive na rua (cantos `alheio`, colchão da Kelly) | **Não** (recomendo; ver Q1) | — | "Olhar" continua: "São as coisas de alguém. Melhor não mexer." |
| Assalto, ameaça, arma, criança, quem dorme | **Nunca** | — | — |

**F2. Como acontece (fluxo).** Perto de um alvo distraído aparece o botão contextual **"Pegar escondido"**, com o risco em palavras (baixo / médio / alto), nunca em número.
- **Quando não aparece:** com o dono olhando, a opção não existe. Ninguém é tentado a "testar a sorte" onde é impossível.
- **Confirmação:** o primeiro uso de cada sessão pede confirmação explícita, no padrão do papelote ("Se te pegarem, a Dona Cida não esquece. Quer mesmo?").
- **Quando o dono está distraído:** de costas, atendendo alguém, desmontando a banca (atos da agenda que já existem) ou longe da banca mais de 4 m. O mesmo vale para o transeunte: distraído quando está parado ou no telefone/olhando a vista (ato da agenda).

**F3. Risco (determinístico pelo sorteio do save, `state.rng`).**
- **Fatores:**
  - **Base:** 25%.
  - **Testemunhas:** +15% por pessoa a até 8 m de frente para você (distância + ângulo de visão; teste novo e barato, sem raio contra paredes nesta fase).
  - **Luz:** +10% de dia claro; −10% à noite, pela luz da 11.1.
  - **Chuva:** −10%.
  - **Fama:** +20% se a fama tem furto recente.
  - **Vigilância:** +20% se a vítima está "de olho" (F5).
  - **Limites:** a soma fica entre 10% e 80%.
- **Rótulo mostrado:** até 30% "baixo", até 55% "médio", acima disso "alto".

**F4. Pego (consequências na hora, sem violência).**
- **Na hora:** o item volta e a vítima reage com fala própria, que muda por pessoa e por faixa de confiança. Você se afasta: +energia gasta como numa corrida curta, sem dano de saúde (Q3).
- **Na vítima:** marca `furtou-de-mim`, −40 de confiança e 3 dias sem vender nem trocar com você.
- **Na região:** o fato `furtou-*` entra na fama. As testemunhas sabem na hora, quem conhece a vítima sabe no dia seguinte.
- **Portas:** fecham as que dependem da vítima ou de quem dá muito peso a furto. Exemplos: feira, se a vítima é a Neide; varanda, se o Tião ficou sabendo; vão, enquanto o fato durar.

**F5. Não pego.**
- **O que fica:** o item fica com você.
- **Como a vítima reage:** ela dá falta e fica **"de olho" por 3 dias** (+20% de risco ali e uma fala: "sumiu pão hoje, viu"). Ninguém é acusado sem testemunha. O mundo reage ao furto, não ao jogador.
- **Sem castigo escondido:** não há sorteio posterior de "descobriram".

**F6. Limites e anti-exploração.**
- **Por vítima e por região:** 1 furto por banca por dia e 1 bolso por região por dia, saindo do estoque do dia.
- **Revenda:** o item furtado não pode ser vendido de volta à mesma pessoa.
- **Dinheiro de bolso:** limitado a R$ 8 por dia, menos de 1,5 dia de catação.
- **Teste de balanço:** em 7 dias, quem furta sempre que pode termina com menos acesso a comida do que quem trabalha, porque perde portas, fiado e trocas.

**F7. Reparação.**
- **Quando aparece:** depois de 1 dia, perto da vítima, surge "Pedir desculpa e devolver/pagar" (custa o item ou o valor).
- **O que muda:** a marca vira `reparou`, o fato sai da fama 3 dias antes e as portas reabrem pela regra normal de cada uma.
- **O Padre Anselmo:** quem conta a ele ouve conselho, sem sermão. Ele não apaga nada, mas guarda o documento achado e devolve ao dono (fato bom).

**F8. Quem reage como (valores, provisórios):**
- **Dona Cida:** honestidade pesa muito.
- **Jorge:** lealdade; furto de banca pesa médio ("sobra pra todo mundo da rua").
- **Kelly:** discrição; qualquer furto recente fecha o vão.
- **Bia:** desconfia, mas dá segunda chance.
- **Padre:** perdoa sempre e aconselha.
- **Rafa:** indiferente a banca, contra furto de gente da rua.
- **Neide e Tião:** honestidade e comunidade.
- **Lúcia:** a vítima mais provável; fica "de olho" mais tempo.

## 5. Impacto no save
Tudo opcional, como na 11.5 e na 11.7a: save antigo sem os campos vale "rua não sabe de nada / sem marcas / sem dívida".
- `state.fama = { lapa: [...], santaTeresa: [...], meier: [...] }`: até 12 fatos por região, cerca de 1 KB no pior caso.
- `rel.marcas`: até 6 por pessoa.
- `state.portas`: as licenças de hoje são migradas na carga; `permissoes` continua aceito.
- `state.divida = { cida: { valor, vence } }`.
- `state.world.furto = { dia, bancas: {}, bolsos: {}, deOlho: { id: ateMinuto } }`.
- Sem mudança de formato do save e sem bump de versão. O `saveCompat` ganha um caso: save da V6 sem esses campos.

## 6. Testes previstos
- **Unitários:** espalhamento da fama (testemunha na hora, conhecido no dia seguinte, some em 7 dias, "conhecido por" em 14); marcas não caem com 8 eventos; portas (abre, fecha com motivo, reabre, migração das licenças); fiado (limite, prazo, calote, pagar).
- **Furto:** opção ausente com o dono olhando; risco por fator; pego e não pego; "de olho"; limites por dia; estoque não duplica; reparação.
- **Balanço de 7 dias:** robô que trabalha × robô que furta sempre que pode × robô que furta e repara.
- **Texto:** nenhuma fala chama alguém de "ladrão" de forma caricata, nenhum NPC de rua furta por padrão, nenhuma opção de violência.
- **e2e:** furto na barraca pela interface (pego e não pego), fala da Kelly recusando o vão, reparação, save e continuar com fama e marcas.

## 7. Fases, estimativas e modelo
| Fase | Entrega | Estimativa | Modelo |
|---|---|---|---|
| R1 | Fama local: fatos, `conhece`, `valores`, passo diário, falas de comentário | ~3 h | Sonnet |
| R2 | Marcas de longo prazo + portas (registro comum, motivo no diário, migração das licenças) | ~2,5 h | Sonnet |
| R3 | Fiado da Dona Cida + opção "ficar com a pochete" | ~2 h | Sonnet |
| **Portão 1** | Você joga: devolve ou fica com a pochete, usa o fiado, vê a fama mudar falas | n/a | n/a |
| F1 | Furto em banca: distração, risco, pego / não pego, "de olho", limites | ~3 h | Sonnet |
| F2 | Bolso de transeunte + documento achado (dilema com o Padre) | ~2 h | Sonnet |
| F3 | Reparação + reações de cada pessoa (Kelly, Jorge, Tião, Neide, Padre, Rafa) | ~2 h | Sonnet |
| **Portão 2** | Você joga um furto (pego e não pego) e aprova o tom | n/a | n/a |
| G | Portão final: regressão, balanço de 7 dias, saves, docs, artifact | ~1,5 h | Sonnet |

Total: **~16 h**. Se o balanço de F1 pedir análise, volto para Opus naquele ponto.

## 8. Decisões que dependem de você (com minha recomendação)
1. **Furtar de quem vive na rua** (cantos `alheio`, colchão da Kelly): **recomendo não permitir.** Rende quase nada, só serviria para crueldade, e o tom do jogo pesa contra. O "Olhar" continua.
2. **Polícia e guarda municipal:** **recomendo continuar fora**, como decidido na 11.7a (D10). Consequência só social e narrativa nesta fase.
3. **Confronto físico ao ser pego:** **recomendo nenhum dano de saúde.** Fuga com gasto de energia e perda do item: risco compreensível, sem violência na tela.
4. **Bolso de transeunte:** **recomendo entrar, limitado** (R$ 2 a 8, 1 por região por dia). É o furto "realista" da Lapa e abre o dilema do documento.
5. **Caminho de estabilidade** (documento, Centro POP, diária fixa): **recomendo plano próprio depois (11.7c)**, com pesquisa de como funciona no Rio, para não inventar serviço público.

## 9. Material
Nenhum material obrigatório. Falas são provisórias, por template, como nas fases anteriores.
- O QUE PRECISO: (opcional) como funcionam no Rio o Centro POP, a abordagem social e a segunda via de documento para quem está na rua.
- PARA QUÊ: caminho de estabilidade (11.7c).
- FORMATO: texto, links ou relato.
- PRIORIDADE: baixa (só na 11.7c).
- ALTERNATIVA: pesquisa minha em fonte pública, marcada como "a confirmar".
- IMPACTO: realismo do caminho de estabilidade.

## 10. Fora deste plano
Álcool, polícia, tratamento no CAPS como sistema, furto de quem vive na rua (salvo decisão contrária), roubo com ameaça, caminho de estabilidade (11.7c), outras regiões novas.
