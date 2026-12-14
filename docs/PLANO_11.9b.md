# Plano 11.9b: fase B dos personagens (os outros 5 NPCs com corpo procedural)

Situação: **aprovado pelo usuário (as 7 decisões, 13/12/2026; inclui a aprovação do piloto).** B1 feito (0eaeb39); B2 feito (d619d91, portão 1 aprovado); B3 feito (50b6f70); B4/B5 feitos (12c2a13). Aguardando o usuário jogar a fase B e decidir a cadeira do Tião.
Pré-requisito: **o usuário aprovar o piloto do Seu Jorge (11.9a)**. Sem esse "sim", nada daqui começa.
Base: `docs/PLANO_11.9a.md` (piloto), protocolo v1.1 (`docs/etapa11_personagens/`, fases B e C), `docs/ARQUITETURA_PERSONAGENS.md`,
retratos de diálogo (`assets/portraits/`, recortados da prancha; folha em `docs/plano_11.9b/retratos.jpg`), código atual.

## 1. Escopo
**Entra:** Dona Cida e Bia (Lapa); Seu Tião, Neide e Damião (Santa Teresa) com o corpo procedural, um por vez (protocolo, fase B);
o que falta no corpo para eles (corpo feminino, roupas e cabelos novos, sentar em banco, malabares); teste com as duas regiões completas,
viagens, save e regressão (protocolo, fase C).
**Não entra:** gente nova na rua (11.6), GLB, expressões faciais, roupas trocáveis em jogo, mudança de agenda, fala, troca, colisão ou save.
O rig de caixas **fica no código** como reserva: voltar um NPC para caixas = tirar `rig: 'procedural'` do `look` dele.

## 2. O que o corpo do piloto ainda não sabe fazer (medido no código)
| Falta | Quem precisa | Hoje |
|---|---|---|
| Corpo feminino (ombro, cintura, quadril, peito) | Cida, Bia, Neide | o tronco é um perfil só, o do Jorge |
| Braço de fora (regata) | Bia, Neide, Tião (retratos) | manga até o punho, sempre |
| Avental | Cida (retrato: avental branco de alças), Neide (feirante) | não existe |
| Cabelos: crespo volumoso, preso/curto, grisalho curto; turbante; capuz | Bia, Neide, Tião; Cida; Damião | só cabelo curto sob o chapéu de aba |
| **Sentar em banco** (coxa reta, canela para baixo) | Tião (4 dos 5 horários sentado), Damião (2 bancos) | só sabe sentar **no chão**; num banco ficaria com as pernas esticadas no ar (o diretor põe o corpo no topo do assento, 0,48 m) |
| Malabares | Bia (8h-16h, todo dia) | no corpo procedural a postura `juggle` cai em parado |
| Bolsa/alça de mochila | Neide e Damião (alça no ombro nos retratos), Bia (dorme abraçada à mochila) | só a sacola do Jorge |

## 3. Aparência proposta (dos retratos + bios; para aprovar ou ajustar)
Regra de tom igual à do piloto: gente que vive e trabalha, sem caricatura, sem sujeira de enfeite, corpo feminino sem sexualizar (silhueta de adulta comum).
| NPC | Retrato e bio | Proposta |
|---|---|---|
| **Dona Cida** (1,58 m) | turbante azul e lilás, blusa lilás, avental branco de alças; 20 anos vendendo café | corpo feminino maduro (cintura pouco marcada), turbante, blusa lilás de manga curta, avental claro, calça azul, chinelo/sapato escuro |
| **Bia** (1,64 m) | cabelo crespo escuro na altura do ombro, regata marrom; jovem, 4 meses na rua | corpo feminino jovem e magro, cabelo crespo volumoso, regata marrom (braço de fora), calça jeans, tênis, mochila pequena nas costas; **3 bolinhas** de malabares só nas horas do sinal |
| **Seu Tião** (1,68 m) | cabelo branco curto, regata clara, alças nos ombros (leio como **suspensório**: aposentado, motorneiro do bonde) | corpo masculino idoso, ombros um pouco caídos, regata clara com suspensório escuro, calça social cinza, sapato |
| **Neide** (1,62 m) | cabelo escuro preso/curto, regata cinza-escura, alça no ombro; feirante | corpo feminino forte, cabelo preso, regata escura, avental de feira (cor a escolher; proponho verde), calça jeans, bolsa a tiracolo |
| **Damião** (1,74 m) | moletom azul-acinzentado com **capuz na cabeça**, barba, alça no ombro; ex-pedreiro, ombro machucado | corpo masculino magro, moletom de capuz levantado, barba curta escura, calça/bermuda de trabalho, tênis, saco de ráfia como o do Jorge (cata latinha); ombro direito um pouco mais baixo e menos balanço no braço direito ao andar (o machucado da bio, discreto) |
Dúvida dos retratos (baixa resolução): as alças do Tião podem ser mochila, não suspensório. Proponho suspensório porque combina com quem passa o dia no banco e na varanda.

## 4. Decisões técnicas
**A. Um gerador de corpo com parâmetros, não 5 corpos à mão** (o protocolo pede "não criar malha e rig exclusivos para cada NPC sem justificativa").
O `look` ganha um bloco de corpo (`build`: ombro, cintura, quadril, peito, barriga, postura) e peças por nome (`sleeve: 'longa'|'curta'|'regata'`,
`apron`, `hairStyle`, `hat: 'turbante'|'capuz'|'chapeu'`, `bag: 'rafia'|'mochila'|'tiracolo'`). Mesmo esqueleto de 18 ossos para todos (o GLB futuro
continua entrando igual). **O Seu Jorge tem de sair idêntico** (teste: mesma contagem e mesmas posições de vértice antes e depois).

**B. Sentar em banco, decidido só no desenho.** O diretor compara a altura do chão sob o corpo com a altura 0,5 m à frente (onde ficam os pés).
Diferença de 0,3 a 0,6 m = assento → postura `sitSeat` (coxa reta, canela para baixo, pé no chão); senão, sentar no chão como o Jorge.
Não muda agenda, simulação nem save. Alternativa (não recomendada): marcar `seat: true` nos horários da agenda, que é dado de comportamento.

**C. Malabares da Bia:** braços animados no corpo procedural + **3 bolinhas num só desenho** (`InstancedMesh`, 1 draw call a mais, só visível
no sinal). Alternativa: sem bolinhas (só o gesto), mas aí não se entende o que ela faz.

**D. Orçamento:** ≤ 1.500 triângulos por NPC (como o Jorge), 1 draw call (+1 das bolinhas da Bia quando aparecem), material único compartilhado.
Por região: 3 NPCs = ~4.500 triângulos de gente (hoje com caixas: 528 na Lapa). Cada NPC tem a própria geometria (a cor mora nela).

**E. Ordem de entrada, um por vez (protocolo, fase B):** Cida → Bia (Lapa; corpo feminino e malabares, as peças novas mais arriscadas)
→ **portão visual 1** → Damião → Tião → Neide (Santa Teresa; sentar em banco, capuz, idoso) → **portão visual 2**.

## 5. Medição e testes
Regra do usuário mantida: **contagens objetivas** nos passos (draw calls, triângulos, geometrias, ossos, custo do `update` em ms); **FPS só no portão final**,
caixas × procedural nas **duas** regiões. Tudo em emulação; não vale como celular. O protocolo exige validação no Android para aprovar a integração
completa: isso fica para um **APK de marco** depois da 11.9b, **só se você pedir**.
Testes novos ou estendidos:
- Unidade: gerador com parâmetros (cada um dos 6 dentro do orçamento, pés no chão em pé, sentado no chão, sentado no banco e deitado); Jorge idêntico; detecção de assento (banco, chão, degrau de escada não pode virar banco).
- e2e: `npccount` com os 6; `animacao` estendido (Bia fazendo malabares; Tião e Damião sentados no banco com o pé no chão); `personagem` com
  6 corpos (Lapa⇄Santa Teresa ×4 sem vazar; save no meio da rota e continuar); capturas de cada um (de dia e de noite, em cada postura da agenda).
- Regressão completa a cada passo que muda código.

## 6. Passos, estimativas e portões
| Passo | O que entra | Estimativa | Modelo | Portão |
|---|---|---|---|---|
| **B1** | Gerador com parâmetros (corpo, mangas, avental, cabelos, turbante, capuz, bolsas); Jorge idêntico; teste | ~1 h 30 | Sonnet | Jorge igual (vértices); regressão |
| **B2** | Cida e Bia: aparência, malabares com bolinhas; capturas; 2 rodadas de ajuste | ~2 h | **Opus** (julgamento visual) | **portão visual 1: você vê as capturas** |
| **B3** | Sentar em banco (`sitSeat` + detecção); Damião, Tião, Neide; capturas; ajustes | ~2 h | **Opus** | **portão visual 2** |
| **B4** | Carga e integração: contagens nas duas regiões, viagens ×4, save, regressão, FPS final caixas × procedural | ~1 h | Sonnet | regressão completa |
| **B5** | RESUMO, arquitetura, artifact, relatório (medido e **não** medido) | ~25 min | Sonnet | você joga e aprova |
Total: **~7 h de trabalho** (mais ~9 min por regressão completa). O piloto previu 5 h 30-6 h e saiu dentro; a fase B tem 5 corpos, 2 portões e peças novas.

## 7. Riscos
- **Corpo feminino feito em código** pode sair masculinizado ou caricato. Mitigação: portão visual 1 logo no começo, com 2 mulheres de idades diferentes.
- **Sentar em banco**: pé atravessando o chão ou flutuando, banco de 0,48 m e canela do Jorge medem quase o mesmo; para a Cida (1,58 m) a canela é mais curta. Mitigação: o quadril assenta pelo assento e o pé desce até onde der (teste de pé no chão por altura).
- **Capuz** do Damião: capuz e cabeça viram juntos (mesmo osso); de perfil pode parecer capacete. Mitigação: capturas no portão 2; alternativa é boné.
- **Custo no celular**: 3 malhas com esqueleto por região (o piloto tinha 1). Em emulação o piloto não mostrou diferença; GPU de celular **não medida**.
- **Escopo**: a 11.6 (mais gente na rua) não pode virar "mais 20 corpos procedurais" sem medir; fica registrado como decisão da 11.6.

## 8. Decisões pedidas
1. **Piloto aprovado?** (pré-requisito)
2. **Aparências da seção 3** aprovadas, ou o que mudar (atenção: suspensório do Tião, capuz do Damião, avental verde da Neide).
3. **Um gerador com parâmetros** (A) e o **Jorge idêntico** como prova? (recomendado)
4. **Sentar em banco decidido no desenho** (B)? (recomendado)
5. **Bolinhas da Bia** (C, +1 draw call só no sinal)? (recomendado)
6. **Ordem e 2 portões visuais** (E)? (recomendado)
7. **Medição:** contagens nos passos e FPS (emulação) só no fim; APK de marco depois, só se você pedir? (recomendado)

## 9. Material necessário
- O QUE PRECISO: nada obrigatório. Opcional: retratos maiores ou a prancha original de cada um, se existirem.
- PARA QUÊ: tirar as dúvidas dos retratos (alças do Tião, cabelo da Neide, roupa de baixo de cada um).
- FORMATO: PNG/JPG, qualquer tamanho.
- PRIORIDADE: baixa.
- ALTERNATIVA: sigo os retratos atuais e a bio, e você corrige no portão visual.
- IMPACTO: sem o material, os portões podem pedir uma rodada de ajuste a mais (~20 min cada).
