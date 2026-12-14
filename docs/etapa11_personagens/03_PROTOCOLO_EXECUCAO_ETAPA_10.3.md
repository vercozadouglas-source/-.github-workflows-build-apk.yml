# SÓ MAIS UM — Protocolo de Execução Visual e Integração de NPCs
## Etapa 10.3 | Protocolo complementar à ficha de personagens v0.1

### 1. Finalidade e momento de uso
Este documento orienta a aplicação da prancha conceitual e da ficha de personagens no desenvolvimento da **Etapa 10.3**. Deve ser enviado junto com `01_prancha_conceitual.png`, `02_especificacao_personagens.pdf` e este pacote de referências.

A Etapa 10.3 contempla a introdução de aproximadamente 2–3 NPCs em Santa Teresa, com agenda, memória e diálogos baseados em templates, além da missão prevista para essa etapa. A prancha contém seis arquétipos para orientar a linguagem visual, mas **não autoriza nem exige a produção de seis NPCs nesta etapa**.

### 2. Regra principal: auditar antes de construir
Antes de alterar código ou assets:
1. Inspecionar a arquitetura atual de personagens/NPCs, modelos, sprites, rigs, animações, navegação, colisores, diálogos, agendas, memória e saves.
2. Identificar o padrão visual e técnico já usado na Lapa.
3. Verificar se o projeto já utiliza modelos 3D, sprites ou uma solução híbrida. Não presumir tecnologia ou substituir o pipeline sem evidência.
4. Registrar dependências e riscos de compatibilidade.
5. Preservar os NPCs atuais, suas rotinas, interações, referências e dados salvos.

Se o sistema atual não suportar o modelo-base 3D sem uma mudança arquitetural grande, não fazer migração ampla dentro da 10.3. Propor uma adaptação incremental compatível com a arquitetura existente e explicar a limitação.

### 3. Como interpretar a prancha
A prancha é uma **referência de direção artística**, não um conjunto de assets finais. Ela orienta:
- estilo cartunesco 3D urbano, expressivo, humano e cinematográfico;
- proporções e leitura de silhueta;
- diversidade de aparência, idade aparente e vestuário;
- roupas e acessórios como fontes de variação;
- expressões e posturas para comunicar estados e personalidade.

Não extrair ou tratar personagens da prancha como modelos recortáveis. Não considerar a imagem como malha 3D, rig, UV, textura pronta, animação ou licença de uso de assets externos.

### 4. Personagem-base compartilhado
O personagem-base é uma estrutura técnica neutra de produção, não um protagonista e não necessariamente um NPC visível no jogo. Como o jogo é em primeira pessoa, **não criar avatar jogável ou protagonista visível em terceira pessoa** como parte deste trabalho.

Se a auditoria confirmar que um modelo 3D compartilhado é compatível e viável:
- criar ou adaptar um corpo-base neutro;
- usar um rig/esqueleto comum sempre que possível;
- definir pontos de encaixe para cabelo, roupas e acessórios;
- manter proporções compatíveis com animações e colisores;
- permitir variações visuais sem duplicar desnecessariamente malha, materiais e animações.

Se a arquitetura atual não comportar isso de forma segura, documentar a alternativa técnica e não forçar uma reconstrução completa.

### 5. Escopo visual limitado da Etapa 10.3
Implementar somente os 2–3 NPCs previstos para Santa Teresa. Escolher arquétipos que façam sentido para a função narrativa e para os pontos de interesse dessa região. A escolha deve ser coerente com o plano da Etapa 10.2 e com a missão desta etapa.

Cada NPC precisa ter:
- silhueta e paleta próprias, legíveis à distância;
- rosto/cabelo e vestuário coerentes com sua função;
- pelo menos uma característica visual memorável;
- postura e animações adequadas ao comportamento;
- identidade distinta dos NPCs já existentes.

Os arquétipos restantes permanecem como biblioteca de possibilidades para etapas futuras. Não criar protagonista visível.

### 6. Integração comportamental
A aparência deve servir ao comportamento, não substituí-lo. Para cada NPC novo, integrar visual e funcionalmente:
- agenda/rotina compatível com o horário interno;
- estados e atividades coerentes com o local;
- diálogos por templates, evitando despejar blocos repetitivos de texto;
- memória limitada e relevante das interações;
- reações contextuais simples ao jogador e ao ambiente;
- animações de idle, caminhar, parar, conversar e reagir, conforme suporte técnico existente.

Não implementar IA pesada ou dependente de serviços online. Priorizar lógica local, determinística e econômica. Não quebrar o ritmo interno já estabelecido nem exibir relógio numérico na HUD.

### 7. Produção incremental e critérios de validação
Ordem sugerida:
1. Auditoria técnica e registro do estado atual.
2. Seleção de 2–3 NPCs e definição de função narrativa.
3. Protótipo visual de um NPC.
4. Integração de modelo/animação/colisor/navegação.
5. Validação de um NPC no ambiente de Santa Teresa.
6. Replicação controlada para os demais NPCs.
7. Integração de agenda, memória, diálogos e missão.
8. Testes de regressão na Lapa e em Santa Teresa.

Validar:
- carregamento e renderização sem erros;
- escala, colisão, navegação e animações;
- leitura visual em diferentes distâncias e iluminação;
- ausência de clipping evidente em roupas/acessórios;
- funcionamento de agenda, diálogos e memória;
- compatibilidade com saves existentes;
- execução offline;
- FPS, memória e draw calls, quando mensuráveis.

Testar no Chrome Android e em aparelho físico quando disponível. Distinguir claramente medições reais de estimativas ou testes em emulador. Não declarar desempenho aprovado sem dados.

### 8. Restrições de desempenho
- Reutilizar meshes, materiais e animações sempre que possível.
- Evitar excesso de materiais, transparências e polígonos.
- Usar LOD ou simplificação por distância se a cena exigir.
- Reduzir frequência de atualização de NPCs distantes, se compatível com a arquitetura.
- Não manter todos os NPCs com lógica e animação de alta frequência fora da área relevante.
- Manter fallback visual/funcional caso um asset falhe.

### 9. Preservação obrigatória
- Não remover, substituir ou simplificar NPCs existentes da Lapa.
- Não alterar sistemas não relacionados à 10.3.
- Não modificar saves de forma incompatível; criar migração/versionamento se indispensável.
- Não expandir o escopo para produzir todos os arquétipos da prancha.
- Não iniciar a Etapa 11 nesta execução.
- Não iniciar a Etapa 10.4 antes de concluir e relatar a 10.3, salvo se o fluxo de trabalho do usuário autorizar explicitamente a sequência automática já combinada.

### 10. Entrega e relatório da Etapa 10.3
Ao terminar:
1. Atualizar `RESUMO_TECNICO.md` com arquitetura, NPCs, assets, limitações e decisões.
2. Registrar arquivos adicionados/alterados e justificativa.
3. Informar testes executados e resultados objetivos.
4. Informar FPS/memória/draw calls apenas quando medidos, identificando ambiente de teste.
5. Confirmar preservação dos NPCs e saves anteriores.
6. Entregar HTML atualizado e demais artefatos previstos no fluxo do projeto.
7. Fazer commit conforme o procedimento já adotado no repositório, se disponível.
8. Apresentar relatório e então prosseguir para a Etapa 10.4 conforme autorização/fluxo já estabelecido.

### 11. Relação com a Etapa 10.4
A 10.4 continua sendo a etapa de atividades e mecânicas (por exemplo, feira, coleta de recicláveis e receitas), conforme o plano aprovado. Este protocolo não antecipa nem substitui esse escopo. Os NPCs criados na 10.3 podem fornecer contexto ou interação para atividades da 10.4, mas não se deve implementar essas atividades dentro da 10.3.

### 12. Instrução final ao implementador
Use a prancha como referência artística e este protocolo como contrato de escopo. Primeiro audite, depois proponha a menor implementação segura, implemente incrementalmente e valide. Quando houver conflito entre a referência conceitual e a arquitetura real do jogo, preserve a arquitetura e registre a adaptação necessária. Não invente assets, testes ou resultados que não foram efetivamente produzidos.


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

### 13. Regra de escopo visual versus validação da Etapa 11
Na Etapa 10.3, aplicar o teste progressivo somente ao escopo de NPCs autorizado para essa etapa e respeitar a arquitetura existente. O sistema visual completo/personagem-base modular descrito para a Etapa 11 não fica automaticamente autorizado por este protocolo. O teste com um NPC-piloto na 10.3 não substitui nem antecipa a validação visual completa planejada para a Etapa 11.
