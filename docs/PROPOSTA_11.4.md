# Proposta 11.4: preenchimento do mapa e distribuição de objetos

Situação: **aprovada pelo usuário em 13/12/2026** (as 3 decisões da seção 8: sim). 11.4a (Lapa) e 11.4b (Santa Teresa e Méier) implementadas.
Na praça, a borda norte ganhou orelhão em vez de outra banca (já existe uma banca a 5 m). Esta proposta só acrescenta a ferramenta de
auditoria (`scripts/audit-map.mjs`, que lê as definições das regiões e não muda o jogo) e as imagens em `docs/proposta_11.4/`.

## 1. Método (o que foi medido)
- `node scripts/audit-map.mjs a.json`: percorre as três regiões numa grade de 1 m.
  - **Andável**: dentro de um setor e fora de prédio ou muro.
  - **Vazio**: andável e a mais de 5 m de qualquer conteúdo (objeto de rua, ponto de interesse, item, poste, lugar de NPC).
  - O **asfalto** (pista) fica fora da conta: rua vazia é normal.
  - Áreas vazias contínuas de 12 m² ou mais viram as "manchas" numeradas.
- `python3 scripts/audit-map-draw.py a.json docs/proposta_11.4`: gera os mapas vistos de cima, com o norte para cima e 10 m = 80 px.
- Capturas no jogo, de pé no centro de cada mancha, olhando para o vazio:
  - `capturas-lapa.png` (5 vistas), `capturas-santaTeresa.png` (4 vistas), `capturas-meier.png` (2 vistas).
  - Feitas em emulação (Chromium headless), com 0 erros e 0 acessos externos.
- Comida e recicláveis por dia = itens no chão × (24 h ÷ tempo de reaparecimento).
- Ficam **fora dessa conta**: a marmita da Cida, ajuda de NPCs e pagamento de atividades. Essas fontes entram no documento de números do 11.5.

## 2. O que a auditoria achou

| Região / setor | andável (m²) | vazio | objetos | manchas maiores |
|---|---|---|---|---|
| Lapa · Sob o viaduto | 828 | **43%** | 15 | ① 301 m² (meio) · ② 109 m² (ponta norte) · ⑥ 74 m² (ponta sul) |
| Lapa · Escadaria | 512 | 24% | 13 | ③ 94 m² (patamar de cima) |
| Lapa · Praça | 1680 | 21% | 33 | ④ 84 m² (borda norte) · ⑤ 79 m² (centro-leste) |
| Lapa · Rua comercial (calçada) | 250 | 5% | 18 | (+664 m² de pista, fora da conta) |
| Lapa · Beco / Área de descanso | 60 / 272 | 0% / 2% | 5 / 12 | — |
| Santa Teresa · Largo do Guimarães | 944 | 19% | 17 | ① 95 m² · ② 87 m² (dos dois lados do trilho) |
| Santa Teresa · Feirinha | 480 | 18% | 13 | ③ 79 m² (fundo leste) |
| Santa Teresa · Ladeira / Mirante | 240 / 448 | 13% / 11% | 2 / 7 | ④ 39 m² (mirante) · ⑤ ⑥ pequenas |
| Méier · Rua (provisório, 10.1) | 360 | 24% | 11 | ① 42 m² · ② 21 m² (calçada norte) |

**O que se vê nas capturas:**
- Sob o viaduto, o maior vazio do jogo é chão liso entre pilares. Justamente o lugar onde, na vida real, mais gente mora e guarda coisas.
- O patamar de cima da escadaria e as bordas da praça são pisos sem uso.
- No Largo, o vazio é a área em volta do trilho do bonde.
- A calçada norte do Méier quase não tem nada.

**Comida e recicláveis no chão:**

| Região | comida/dia | fome que ela repõe/dia | recicláveis/dia |
|---|---|---|---|
| Lapa | 11,9 itens: 8,4 mangas, 2 pães, 1,5 lata | **≈ 261** | 26 (garrafas, papelão) |
| Santa Teresa | 2 mangas | ≈ 36 | 14 |
| Méier | 0 | 0 | 0 |

**Consumo de fome por dia:** a fome cai 4 por hora acordado, e 40% menos dormindo. Com 16 h acordado e 8 h de sono, são **≈ 83 por dia**.

**Conclusão:** só o chão da Lapa dá **mais de 3 vezes** a fome do dia. Isso confirma o pedido do documento: há comida grátis demais na Lapa. Santa Teresa já está abaixo do consumo.

## 3. Regras para o preenchimento
1. **Todo objeto novo serve para alguma coisa.** A tabela abaixo marca a função de cada um: **N** navegação, **H** história/narrativa, **C** coleta, **A** ambientação. Só A, e em pouca quantidade.
2. **Cada tipo de lugar tem a sua distribuição:**
   - Comércio: caixotes, sacos e portas de aço.
   - Ponto de ônibus: lixeira e cartaz.
   - Praça: bancos, lixeiras e banca.
   - Beco: sacos e entulho.
   - Feira: caixotes e restos.
   - Residencial/mirante: vasos, mureta e varal.
   - Viaduto: moradias, papelão e carrinho.
3. **Não poluir e não travar.**
   - Calçada com pelo menos 1,5 m livres.
   - Nada sobre as ligações do grafo de navegação dos NPCs nem sobre os caminhos dos testes.
   - A cobertura de chuva continua alcançável.
4. **Não zerar o vazio.** Espaço de circulação é legítimo. Metas de vazio:

   | Setor | hoje | meta |
   |---|---|---|
   | Viaduto | 43% | ~20% |
   | Escadaria | 24% | ~15% |
   | Praça | 21% | ~13% |
   | Largo | 19% | ~12% |
   | Méier | 24% | ~12% |

5. **Moradias de outras pessoas sob o viaduto** são de alguém:
   - Ver e passar é permitido. Pegar coisas, não: o jogo diz "isso é de alguém".
   - O furto com consequências é assunto do 11.7/11.8 e não entra agora.
   - Isso trata a rua como lugar onde gente vive, sem cena de miséria: arrumado, com objetos pessoais.

## 4. Proposta por região

### Lapa

| Onde | O que entra (formas simples, PROVISÓRIAS) | Função |
|---|---|---|
| Viaduto ① meio (38,5; -0,5) | 2 moradias de outras pessoas: colchão, papelão, caixotes, varal com roupa, um rádio velho. Lambe-lambes nos pilares. | H, A, N (marcos para se orientar sob o viaduto) |
| Viaduto ② ponta norte (44,5; -35,5) | Caçamba de entulho e sacos de obra: fecha visualmente o fim do corredor | N, C (papelão, garrafa) |
| Viaduto ⑥ ponta sul (41,5; 31,5) | Contêiner de lixo do comércio, caixotes desmontados e um carrinho de catador encostado | C, H (prepara o comprador de recicláveis do 11.5) |
| Escadaria ③ patamar de cima (-8,5; -28,5) | Mureta com 2 vasos, um banco, sacos de lixo na porta das casas | A, N (ponto de parada no alto), C |
| Praça ④ borda norte (-21,5; -12,5) | Banca de jornal fechada e uma lixeira | N, A, C |
| Praça ⑤ centro-leste (11,5; 3,5) | 2 bancos, 1 lixeira e 1 árvore pequena | N (sentar já existe), C |
| Rua comercial (calçada) | Só detalhes de fachada: cartazes "aluga-se", 2 ou 3 portas de aço, caixotes na porta das lojas. A calçada já está ocupada. | A, C |
| Beco | Sacos de lixo encostados na parede, sem fechar a passagem | C, A |

### Santa Teresa

| Onde | O que entra | Função |
|---|---|---|
| Largo ① ② (dos dois lados do trilho) | Ponto do bonde coberto, que também protege da chuva. Canteiro com árvore e 2 bancos. Orelhão. **Trilho livre.** | N, A, abrigo de chuva |
| Feirinha ③ (14,5; 13,5) | Caixotes vazios e sacos de feira empilhados no fundo. O lugar fica marcado para a "xepa" do fim da feira, que é decisão do 11.5. | C, H |
| Mirante ④ (54,5; 0,5) | Banco virado para a vista e vasos na mureta | A, N |
| Ladeira ⑤ ⑥ | 1 lixeira e 1 vaso: a ladeira é estreita | C, A |

### Méier (provisório desde o 10.1)

| Onde | O que entra | Função |
|---|---|---|
| Calçada norte ① ② | Banca de jornal, camelô (pano no chão com mercadoria) e 2 lixeiras | A, C, N |
| Calçada sul | Sacos de lixo na frente das lojas | C |

O Méier continua provisório. O preenchimento é leve até a região ser revista.

## 5. Comida e recicláveis (reduzir comida grátis, com números)
São números iniciais. O valor dos recicláveis e o comprador ficam para o 11.5, e o reaparecimento inteligente para o 11.10.

| | hoje | proposta 11.4 |
|---|---|---|
| Lapa: mangas | 3 mangas, a cada 8/8/10 h (8,4/dia) | a cada 20/20/24 h (3,4/dia) |
| Lapa: pão | a cada 12 h (2/dia) | a cada 24 h (1/dia) |
| Lapa: lata de feijão | a cada 16 h (1,5/dia) | a cada 24 h (1/dia) |
| **Lapa: fome no chão por dia** | **≈ 261 (3,1× o consumo)** | **≈ 126 (1,5× o consumo)** |
| Santa Teresa: comida | 2 mangas/dia (≈ 36) | sem mudança |
| Recicláveis: Lapa / ST / Méier | 26 / 14 / 0 por dia | ≈ 40 / 22 / 6, com pontos novos nas lixeiras, sacos e contêiner (garrafa PET e papelão, que já existem) |

- **Por que 1,5×:** o jogador perde coisa, anda, dorme mal e não acha tudo. Com 1,5× ainda dá para comer só do chão, mas sem sobra. As outras fontes continuam: Cida, NPCs e atividades.
- **Saves antigos:** os tempos de reaparecimento mudam só para o futuro. Itens novos não estão no save, então aparecem disponíveis. Nada quebra.
- **Teste:**
  - unidade: soma de comida/dia por região dentro da faixa combinada;
  - e2e: a missão inicial e a pochete continuam solucionáveis.

## 6. Expansão do mapa (reavaliação)
**Recomendação: não expandir no 11.4.**
- **Escala:** a Lapa ainda tem 43% de vazio sob o viaduto e 21% na praça. Preencher o que existe dá mais valor por metro do que abrir área nova.
- **Navegação e memória:** cada região é carregada sozinha. Uma extensão "adiante" da Lapa seria um setor novo com portal, e a arquitetura aguenta isso. Ainda não há medida de memória no celular com as Etapas 10 e 11, e isso precisa vir antes.
- **Valor de jogo:** área nova sem gente nem economia vira corredor. Faz mais sentido depois do 11.5 (economia), do 11.9a (boneco barato) e do 11.6 (população).
- **Candidata para depois:** continuar a rua comercial para o oeste, rumo aos Arcos e à Rua do Lavradio. Só mapa e proposta, quando chegar a vez.

## 7. Como seria construído (depois da aprovação)
- **11.4a Lapa:**
  - objetos e reaparecimentos novos, números de comida;
  - teste de unidade (comida/dia, objetos fora do grafo de navegação);
  - nova auditoria comparando o vazio antes e depois;
  - regressão completa.
- **11.4b Santa Teresa e Méier:** os mesmos passos.
- **Objetos novos:**
  - Lista: saco de lixo, contêiner, caçamba, lixeira de rua, cartaz/lambe-lambe, varal, carrinho de catador, vaso, banca de jornal, orelhão, porta de aço, camelô.
  - Todos são caixas simples, **provisórias**, com as texturas e cores que já existem.
  - O construtor junta tudo numa malha por material, então quase não acrescentam draw calls.
  - Vou registrar draw calls e triângulos de cada região antes e depois. Sem comparação de FPS, como pedido.
- **Pedido de material (opcional):**
  - O QUE PRECISO: 3 ou 4 imagens de cartaz/lambe-lambe e de pichação.
  - PARA QUÊ: pilares do viaduto e fachadas.
  - FORMATO: PNG ~256 px, sem texto legível de marca real.
  - PRIORIDADE: baixa.
  - ALTERNATIVA: retângulos de cor lisa (o padrão).
  - IMPACTO: só visual.

## 8. Decisões pedidas
1. Aprovar o preenchimento por região (seção 4).
2. Reduzir comida grátis **já no 11.4**, com os números da seção 5, ou deixar para o 11.5.
3. Confirmar: **sem expansão do mapa agora** (seção 6).
