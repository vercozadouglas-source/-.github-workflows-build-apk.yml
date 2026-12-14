# SÓ MAIS UM — Pacote de Referência de Personagens v0.1

## Objetivo
Definir a direção visual e técnica para produzir NPCs cartunescos 3D reutilizando uma estrutura corporal compartilhada. O jogo é em primeira pessoa: **não criar um protagonista visível ou um avatar jogável em terceira pessoa neste pacote**.

## O que é o personagem-base?
É um modelo estrutural neutro de produção, não um NPC da história. Ele estabelece:
- proporções e escala humana;
- malha-base e topologia adequada à deformação;
- esqueleto/rig comum;
- pontos de encaixe para roupas, cabelo e acessórios;
- convenções de materiais, UVs e nomes.

O modelo-base pode permanecer oculto no jogo. Os NPCs são instâncias/derivações visuais com identidade própria.

## Variações iniciais de NPC
A prancha conceitual apresenta seis arquétipos para orientar a primeira leva:
1. Catador de recicláveis — roupas práticas, luvas/sacola ou carrinho quando necessário; aparência digna, sem caricatura depreciativa.
2. Morador de rua — camadas de roupa gastas e objetos pessoais; representação humana e respeitosa, sem transformar vulnerabilidade em piada.
3. Comerciante — avental/roupa de trabalho e acessórios coerentes com o ponto comercial.
4. Moradora antiga — roupa cotidiana, bolsa e sinais de personalidade/idade sem estereótipos.
5. Pedestre — roupa urbana casual, silhueta simples e leitura rápida.
6. Jovem carioca — visual contemporâneo e casual, sem marcas comerciais reais.

Esses são arquétipos iniciais, não uma lista fechada de NPCs definitivos. O jogo pode reutilizar o corpo-base e variar roupas, cabelo, acessórios, paleta, rosto e proporções com moderação.

## Pipeline recomendado
- Modelo e rig: GLB/glTF 2.0.
- Texturas: PNG ou WebP; preferir atlas/trim sheets quando fizer sentido.
- Materiais: PBR simplificado, poucos materiais por personagem.
- Animações: clipes reutilizáveis no mesmo esqueleto (idle, walk, turn, talk, sit, stand, react).
- Ícones/UI: SVG ou PNG com transparência.
- Áudio, se houver: OGG.
- Não criar uma malha/rig exclusivo para cada NPC sem justificativa.

## Regras de consistência
- Estilo: cartunesco 3D urbano, expressivo, cinematográfico e humano; não infantil e não fotorealista.
- Silhuetas e paletas devem permitir reconhecer os NPCs à distância.
- Evitar caricaturas de classe social, idade, gênero ou aparência.
- Roupas e acessórios devem ser modulares sempre que possível.
- Cabeças, mãos e pés precisam manter proporções compatíveis com o rig compartilhado.
- Variações de altura/corpo devem ser controladas para não quebrar animações nem colisões.

## Entregáveis de produção (ainda não incluídos como modelos finais)
1. Modelo-base neutro em GLB, com rig.
2. Folha de proporções e turnaround (frente, lado, costas).
3. Conjunto inicial de roupas e acessórios modulares.
4. Seis NPCs derivados do rig compartilhado.
5. Conjunto mínimo de animações reutilizáveis.
6. Materiais/texturas otimizados para Android.

## Desempenho Android
- Preferir malhas e materiais econômicos; limitar transparências e materiais distintos.
- Reutilizar geometria, materiais e animações.
- Usar LOD ou simplificação por distância quando a cena exigir.
- NPCs distantes podem reduzir frequência de atualização e animação.
- Não manter todos os NPCs com lógica e animação em máxima qualidade simultaneamente.
- Validar FPS, memória e draw calls em aparelho Android real; não declarar desempenho aprovado sem medição real.
- Manter compatibilidade com execução offline.

## Integração no jogo
- Preservar arquitetura, saves, sistemas de NPC, navegação e interações já existentes.
- Antes de substituir qualquer personagem atual, auditar rig, animações, escala, colisores e referências.
- Implementar primeiro um NPC-piloto em pequena área; medir e validar antes de multiplicar.
- Não substituir os NPCs atuais automaticamente. A adoção deve ser incremental e reversível.

## Limites desta versão
A imagem `01_prancha_conceitual.png` é uma **referência artística**. Ela não é um modelo 3D, não contém malha, rig, UV, materiais PBR separados ou animações. As imagens de roupas/expressões são referências, não peças recortadas prontas para vestir em um personagem.

## Próxima etapa sugerida
Produzir e validar o modelo-base técnico e um NPC-piloto. Só depois aprovar a expansão para os demais arquétipos.


## Protocolo de testes em escala progressiva (obrigatório)

### Princípio
Começar com uma área pequena do mapa e um único NPC é uma estratégia de isolamento de risco, não a criação de um jogo de teste separado. O teste inicial deve usar uma área real do mapa de produção e os sistemas reais do jogo.

### Fase A — área real reduzida + um NPC-piloto
- Selecionar um trecho existente e representativo da Lapa ou de Santa Teresa, conforme a etapa e a disponibilidade real do mapa.
- Carregar somente a área necessária para o teste, mas preservar os sistemas reais dos quais ela depende: cena/renderização, iluminação, colisão, navegação, interação, relógio interno, clima quando aplicável, áudio, salvamento e carregamento.
- Integrar um único NPC-piloto através do fluxo normal de criação/carregamento de NPCs. Não criar uma implementação paralela simplificada que ignore os sistemas de produção.
- Testar escala, rig, animações, colisores, navegação, diálogos, agenda, memória, interação, distância e remoção/descarregamento.
- Confirmar que a área reduzida não desativa dependências silenciosamente nem usa mocks para substituir sistemas essenciais.

### Fase B — aumento gradual de carga
- Adicionar os demais NPCs planejados um a um.
- Testar NPCs simultâneos, rotinas, diálogos, eventos e interações em conjunto.
- Verificar uso de CPU/GPU, FPS, memória, draw calls e estabilidade, quando as ferramentas permitirem.
- Comparar resultados com a linha de base do jogo antes da mudança.

### Fase C — integração no mapa e regressão
- Testar a região completa e seus pontos de transição/carregamento.
- Testar a passagem entre regiões (incluindo Lapa e Santa Teresa, quando aplicável), descarregamento e retorno.
- Verificar persistência de estado, save/load, compatibilidade com saves anteriores e funcionamento offline.
- Repetir testes de regressão nos NPCs existentes e nas mecânicas não relacionadas.
- Fazer ao menos uma validação com a carga representativa do jogo; um teste com um NPC não comprova desempenho com o elenco completo.

### Restrições contra falsos positivos
- Não declarar o sistema aprovado apenas porque funciona na área reduzida.
- Não desativar colisão, navegação, IA, save/load, clima ou outros sistemas reais só para o teste passar.
- Não substituir o mapa de produção por uma cena mock como evidência de integração.
- Uma cena isolada pode ser usada apenas para depurar um problema específico; o aceite final exige integração no mapa real.
- Registrar claramente quais testes foram feitos em cena isolada, área real reduzida, mapa completo, emulador ou aparelho físico.
- Não afirmar teste em aparelho real se ele não ocorreu.

### Critério de aprovação
Aprovar o piloto somente após funcionar na área real reduzida com dependências reais, sem regressões relevantes; aprovar a integração completa somente após testes com vários NPCs, mapa/regiões e persistência. Medições de desempenho devem indicar dispositivo/ambiente, cenário, quantidade de NPCs e método de medição.


## Regra de teste resumida
Área pequena + um NPC é permitido e recomendado para o primeiro piloto, desde que seja uma área real do mapa e use os sistemas reais. Depois, aumentar a carga progressivamente e validar no mapa completo, nas transições e com vários NPCs. O teste reduzido não substitui os testes de integração.
