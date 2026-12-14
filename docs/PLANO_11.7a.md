# Plano 11.7a: O vão (esconderijo) e as substâncias

Status: **aprovado pelo usuário (14/12/2026, "Vai"). V1 a V6 feitas em emulação (regressão, balanço de 7 dias, saves antigos, FPS A/B); aguardando o portão 1 (você joga uma noite no vão).** Capturas em `docs/fase_11.7a/`.
Escrito em 14/12/2026, com o Opus, a pedido do usuário ("Decide para mim… Eu quero que tenha os dois"). Origem: `docs/BACKLOG_IDEIAS.md`.
Pacote: primeira fatia da **11.7 (escolhas, reputação e caminhos de vida)**. A especificação da Etapa 11 pede "design documentado e aprovação antes de codificar"; este documento é esse design.

## 1. O que as especificações dizem (e este plano segue)

- Especificação original, sistema "Álcool e drogas": *"Representar consumo como escolha possível, com efeitos, riscos e consequências; não glorificar nem tornar necessário para progredir."*
- Tom (CLAUDE.md): pessoas em situação de rua como indivíduos complexos; não romantizar a miséria; **não associar automaticamente situação de rua a drogas**; sem punição arbitrária; morte só por risco compreensível.
- Etapa 11, pacote 11.7: escolhas que aproximam de uma vida mais estável ou de caminhos questionáveis, **sem barra moral que julgue o jogador**; só criar variáveis que tenham impacto real no mundo.
- Descanso e abrigo: avaliar segurança, conforto e riscos de cada lugar.

## 2. Decisões (tomadas por mim, a pedido; você pode vetar qualquer uma)

**D1. Onde fica o vão.** Atrás da caçamba laranja, na ponta norte do viaduto da Lapa: um recuo de ~6 × 6 m (x 38–44, z −47 a −41), com entrada estreita a oeste da caçamba (só passa uma pessoa, de lado). Ver `docs/fase_11.6/proposta-esconderijo.jpg`. No mesmo passo **fecho o vazio sem chão** a oeste (x 26–38, z −41 a −37) com muro, para ninguém sair do mapa. Se a área que você circulou for outra, é só marcar de novo nessa imagem.

**D2. O vão é da Kelly, não do jogador.** Foi ela quem achou o lugar. O jogador entra como convidado. Isso dá peso à confiança e evita tratá-la como prêmio.

**D3. Kelly, garota de programa** (nome, aparência e falas provisórios). Adulta (27 anos, dito no diálogo), de Queimados, manda dinheiro para a mãe, quer tirar a carteira de motorista. Personagem completa (corpo pleno, memória, confiança, agenda), não figurante.
- Agenda: dorme no vão das ~5h às 13h. À tarde fica na praça e no beco (lava roupa, come, conversa com a Bia). Das 21h às 4h trabalha na esquina da rua comercial com os Arcos. Volta ao vão pelas 4h30.
- **O trabalho dela nunca aparece na tela.** Ela fala dele com naturalidade e limites ("de noite eu tô trabalhando, não fica rondando meu ponto").
- Limite claro e previsível: chegar perto do ponto dela à noite, ser grosso ou chegar "alterado" (D8) faz ela recusar o vão naquela noite. Ela sempre diz o motivo. Sem sorteio escondido.

**D4. A noite no vão.** O pedido era "dormir com ela, com café quente, dando um cigarro". Decido assim:
- **O cigarro é a retribuição pelo lugar** (como se divide um canto na rua), **não pagamento por sexo.** O jogo nunca oferece sexo como opção de menu nem como troca por item. Sexo comprado com item transformaria a Kelly em objeto, o oposto do tom do projeto.
- O que acontece entre os dois fica **fora da tela e ambíguo**: tela escura com uma frase ("Ela chega quase de manhã, tira o sapato e se ajeita do seu lado por causa do frio. Vocês conversam até o sono vir."). Nenhuma cena, nenhuma imagem, nenhum texto explícito.
- Regras: com confiança neutra, ela aceita **1 cigarro** pela noite; como amiga, deixa de graça (o cigarro vira só gentileza). Desconfiada: não deixa.
- O lugar é o melhor abrigo da Lapa: energia como no barraco (16/h), **ninguém acorda o jogador** (não entra no sorteio de "acordar"), protegido da garoa. De manhã, **café quente da garrafa térmica dela** (+12 energia, +4 sede, como o café da Dona Cida), uma vez por noite.
- Cada noite lá soma confiança com ela (`vizinho`, como na missão inicial).

**D5. Cigarro primeiro, como moeda.** Item `cigarro` (avulso). A Lúcia (ambulante) vende a R$ 1,00, até 3 por dia. Dá para **dar** cigarro à Kelly, ao Jorge e ao Tônico (sobe a confiança, como dar item). Fumar: +4 de energia e engana a fome por 1 h, depois −3 de sede; cada um tira 0,3 de saúde, registrado como causa "cigarro" (aparece no desmaio). Dependência leve (D7).

**D6. Maconha e cocaína: fonte e preço.** Não são vendidas por nenhum personagem em situação de rua (regra do CLAUDE.md). Fonte: um **boêmio da noite da Lapa** (figurante novo, 22h às 3h, perto dos Arcos), que é a vida noturna real do bairro.
- Maconha: ele divide um baseado de graça, 1 por noite.
- Cocaína: "a primeira é por conta". Depois, R$ 20 o papelote, muito caro para a economia do jogo (um dia de catação paga ~1 pão). A pressão financeira é a consequência principal, como na vida.

**D7. Os efeitos ("ondas"), sempre com custo maior que o ganho.** Módulo novo `src/needs/substances.js`, com efeitos só sobre o que já existe (fome, sede, energia, saúde, movimento, sono) e um tom de tela barato (camada CSS com vinheta e cor, sem pós-processamento 3D; seguro no celular).

| | Onda (curta) | Depois | Dependência e abstinência | Risco grave |
|---|---|---|---|---|
| Cigarro | 1 h: +4 energia, fome cai mais devagar | −3 sede | Sobe devagar. Acima de 30: "fissura" depois de 8 h sem, com aviso e cansaço ×1,15. Some em ~3 dias sem fumar | Só saúde −0,3 por cigarro, acumulada |
| Maconha | 2 h: anda 10% mais devagar, tela levemente quente, dormir logo depois rende +2 energia/h | 3 h de "larica": fome cai ×1,8 | Não modelada (variável sem impacto real) | Nenhum direto |
| Cocaína | 40 min: +35 energia, sem fome, corre mesmo cansado, campo de visão +5° | 4 h de queda: −40 energia ao longo da queda, −4 saúde, tela fria | Sobe 25 por uso. Acima de 40: fissura com aviso, cansaço ×1,3 até 24 h sem usar. Cai devagar em dias | Segunda dose em menos de 2 h: aviso claro e −15 saúde ("coração disparado"). Terceira em 4 h: desmaio, causa "cocaína" |

- Nenhuma missão, troca ou atividade exige substância. Um teste automático garante: em 8 h de jogo, usar qualquer uma nunca deixa energia, fome, sede e saúde somadas melhor que não usar.
- Morte só pelo caminho que já existe (saúde em 0 → desmaio), sempre com aviso antes e causa escrita.

**D8. Reações das pessoas, sem barra moral.** Memória simples já existente, só onde muda algo de verdade:
- Kelly recusa o vão na noite em que o jogador usou cocaína ("assim não, hoje não").
- A Dona Cida torce o nariz para o cheiro de maconha na barraca: só fala, sem perda de confiança.
- A Bia e a Neide, com confiança alta, mencionam o **CAPS AD** (serviço público real de saúde mental para álcool e drogas) quando a dependência de cocaína passa de 40. É a porta de saída: esperança, não sermão. (Sem mecânica de tratamento por enquanto; fica planejada.)
- Tônico e Rosângela **não usam nada**. Ninguém em situação de rua aparece usando por padrão.

**D9. O padre do fim do mundo entra junto (barato).** Padre Anselmo (provisório), padre já velho, figurante falante pela arquitetura da 11.6. Prega na escadaria de manhã ("o fim está próximo"), mas quem para e conversa ouve outra coisa: dúvida, cansaço, um pão dividido aos domingos. Sem caricatura.

**D10. Fora deste pacote.** Álcool (cachaça), tratamento no CAPS, polícia e risco legal, furto (11.8), outras regiões para a Kelly. Ficam planejados.

## 3. Fases, estimativas e modelo

| Fase | Entrega | Estimativa | Modelo |
|---|---|---|---|
| V1 | O vão no mapa: geometria, colisão, muro no vazio, ponto de dormir `esconderijo`, capturas reais | ~2 h | Sonnet |
| V2 | Kelly: perfil, agenda, aparência, diálogo condicional, limites (D3) | ~3 h | Sonnet |
| V3 | Cigarro (item, Lúcia vende, dar, fumar) + a noite no vão (convite, tela escura, sono protegido, café de manhã) | ~3 h | Sonnet |
| **Portão 1** | Você joga uma noite no vão e aprova o tom | n/a | n/a |
| V4 | `substances.js`: maconha e cocaína, boêmio noturno, ondas na tela, dependência, abstinência, overdose com aviso, reações (D8), teste de "custo maior que ganho" | ~4 h | Sonnet (Opus se o balanço pedir análise) |
| V5 | Padre Anselmo (D9) | ~1 h | Sonnet |
| V6 | Portão final: regressão completa, balanço simulado de vários dias, saves antigos, docs, `RESUMO_TECNICO.md`, artifact | ~1,5 h | Sonnet |

**Total estimado: ~14,5 h**, com commit e push em cada fase, `npm test` e a regressão e2e.

## 4. Riscos

- **Tom.** É o risco maior. Mitigação: nada explícito na tela; a Kelly tem limites e vida própria; textos curtos revistos por você no portão 1.
- **Balanço.** Uma substância "vantajosa" vira estratégia. Mitigação: teste automático de custo líquido (D7).
- **Save.** Campos novos nascem vazios; saves antigos continuam válidos (teste `savecompat`).
- **Desempenho.** O efeito de tela é uma camada CSS; se pesar no celular, desliga no preset baixo.
- **Vão.** A colisão do quarteirão vizinho é grande; a entrada precisa ser testada andando (e2e), não só olhando a planta.

## 5. Material

Nenhum material obrigatório. Kelly, boêmio e padre usam o corpo procedural (formas provisórias).
- O QUE PRECISO: (opcional) retrato ou referência visual da Kelly e do padre. PARA QUÊ: aparência e retrato de diálogo. FORMATO: imagem, qualquer tamanho. PRIORIDADE: baixa. ALTERNATIVA: corpo procedural sem retrato, como os figurantes. IMPACTO: só visual.
