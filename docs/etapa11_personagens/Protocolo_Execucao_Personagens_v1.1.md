# SÓ MAIS UM — Protocolo de execução: sistema visual de personagens
**Versão 1.0 | Planejamento para Etapas 10.3, 10.4 e 11**

## 1. Objetivo
Registrar como a prancha conceitual e o pacote `SO_MAIS_UM_Personagens_Base_e_Variacoes_v0.1.zip` deverão ser usados no desenvolvimento do sistema visual de NPCs, sem antecipar a implementação para a Etapa 10.

## 2. Regra principal de sequência
- **Etapa 10.2 (em finalização):** concluir a segunda região e validar a entrega. Não iniciar a reformulação visual dos personagens.
- **Etapa 10.3:** executar somente o escopo aprovado dessa fatia (NPCs, rotinas, memória, diálogos, missão/eventos conforme plano da Etapa 10). O pacote visual é apenas uma referência futura. Não substituir modelos, rigs, animações ou NPCs existentes por causa dele.
- **Etapa 10.4:** executar somente as atividades e sistemas previstos nessa fatia. Não antecipar o sistema visual da Etapa 11.
- **Após concluir e validar 10.4:** encerrar a Etapa 10, consolidar relatório e aguardar autorização explícita para iniciar a Etapa 11.
- **Etapa 11:** quando autorizada, consultar este protocolo e o ZIP de referências para executar o trabalho visual de personagens na fatia correspondente.

## 3. Decisão de design: primeira pessoa
O jogo é em primeira pessoa. Portanto, este pacote **não define um protagonista visível nem um avatar jogável em terceira pessoa**. O personagem-base é uma estrutura técnica neutra para derivar NPCs; não precisa existir como personagem no mundo.

## 4. Sistema de personagem-base compartilhado
Criar, na Etapa 11 e somente após autorização:
- uma malha-base humana estilizada, com proporções adequadas ao estilo cartunesco 3D urbano;
- rig/esqueleto compartilhado, com nomes e hierarquia documentados;
- pontos de encaixe para cabelo, roupas, calçados e acessórios;
- materiais e UVs organizados para reutilização;
- convenções de escala, pivô, colisão e exportação;
- variações controladas de altura e silhueta, sem quebrar rig, navegação ou colisores.

O personagem-base é infraestrutura de produção. NPCs concretos são derivados dele e precisam manter identidade individual.

## 5. Arquétipos iniciais de NPC
A prancha apresenta seis referências iniciais:
1. Catador de recicláveis.
2. Morador de rua.
3. Comerciante.
4. Moradora antiga.
5. Pedestre.
6. Jovem carioca.

São arquétipos para orientar variedade, não personagens finais obrigatórios nem limite do elenco. Evitar estereótipos depreciativos; representar pessoas em situação de vulnerabilidade com dignidade e individualidade.

## 6. Modularidade e variação
Priorizar variações reutilizáveis de:
- roupas (camisetas, calças, bermudas, casacos, aventais);
- cabelo e barba;
- calçados, chapéus, bolsas e acessórios;
- paletas, texturas e detalhes faciais;
- idade aparente e proporções dentro de limites técnicos.

Não criar uma malha e um rig exclusivos para cada NPC sem justificativa técnica. A modularidade deve preservar clipping controlado, pesos de skinning e compatibilidade com animações.

## 7. Animação e comportamento
O sistema visual não substitui a inteligência comportamental. Animações devem servir aos estados e ações definidos pelo sistema de NPCs. Prever um conjunto reutilizável, conforme necessidade real do jogo: idle, caminhar, virar, conversar, sentar, levantar e reagir. Não inventar novas mecânicas de IA nesta tarefa nem acoplar lógica de diálogo ao modelo 3D.

## 8. Pipeline e formatos sugeridos
- Modelos e rig: GLB/glTF 2.0.
- Texturas: PNG ou WebP.
- Materiais: PBR simplificado, poucos materiais por personagem.
- Animações: clipes reutilizáveis no mesmo esqueleto.
- Referências e documentação: PNG/PDF/MD.

A escolha final deve respeitar a arquitetura já usada no projeto. Não migrar tecnologia ou substituir pipeline existente sem auditoria e justificativa.

## 9. Integração segura
Antes de integrar:
1. Auditar os NPCs atuais, seus modelos, rigs, animações, escalas, colisores, navegação e referências no código.
2. Identificar compatibilidade com o rig compartilhado.
3. Fazer backup/commit e preservar saves.
4. Integrar primeiro um NPC-piloto em área pequena.
5. Testar animações, colisões, diálogos, interação, distância e transições.
6. Medir FPS, memória e draw calls; validar em Chrome Android e, quando possível, aparelho real.
7. Só ampliar a produção após aprovação do piloto.

Não remover nem substituir NPCs existentes automaticamente. A integração deve ser incremental, reversível e compatível com execução offline.

## 10. Desempenho
- Reutilizar malhas, materiais e animações.
- Controlar quantidade de materiais e transparências.
- Usar LOD/simplificação por distância quando necessário.
- Reduzir frequência de atualização de NPCs distantes.
- Evitar lógica e animação em máxima qualidade para todos os NPCs simultaneamente.
- Registrar medições antes/depois. Não declarar desempenho aprovado sem dados reais.

## 11. Limites do material fornecido
A prancha incluída é referência artística. Não é um modelo 3D pronto: não contém malha, rig, UVs separados, materiais PBR individuais ou animações. As roupas, expressões e silhuetas ilustradas não são peças modulares prontas para encaixe. O ZIP contém a prancha, esta especificação e orientações; não deve ser tratado como biblioteca de modelos finais.

## 12. Instrução de uso para o Claude
Ao receber este protocolo e o ZIP durante a transição para a Etapa 10.3:
- confirmar recebimento e registrar os materiais como referência planejada para a Etapa 11;
- continuar a execução da Etapa 10.3 conforme o plano já aprovado;
- não iniciar modelagem, rigging, substituição de NPCs ou redesign visual nesta etapa;
- manter compatibilidade com o sistema atual e registrar dependências/observações para a Etapa 11;
- concluir a Etapa 10.4 conforme autorizado;
- ao encerrar a Etapa 10, atualizar documentação técnica e aguardar autorização explícita para Etapa 11.

Quando a Etapa 11 for autorizada, consultar novamente este protocolo e o ZIP. Executar o sistema visual somente na fatia aprovada, começando por auditoria, modelo-base e NPC-piloto.

## 13. Critérios de aceite da futura implementação visual
- Modelo-base neutro funcional e documentado.
- Rig compartilhado testado com animações necessárias.
- NPC-piloto integrado sem regressões.
- Variações visuais legíveis e respeitosas.
- Compatibilidade com interações, colisões, navegação e saves.
- Desempenho medido e documentado em dispositivos-alvo.
- Relatório de arquivos alterados, limitações, testes e próximos passos.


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

## Regra operacional para a sequência do projeto
O piloto reduzido valida somente a peça testada. Não é evidência suficiente para aprovar integração completa. A aprovação final exige teste de carga com vários NPCs, região completa, transições, save/load, regressão e validação no ambiente Android-alvo. Distinguir resultados de cena isolada, área real reduzida, mapa completo, emulador e aparelho físico.
