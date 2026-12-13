# Só Mais Um

Simulador narrativo de sobrevivência urbana em primeira pessoa, ambientado no Rio de Janeiro (Lapa). Jogo adulto, 100% offline, plataforma prioritária Android. Primeira entrega: HTML jogável no navegador do celular.

A especificação completa está em `docs/` (PDF "Só Mais Um – Prompt de Execução"). Leia antes de decidir qualquer coisa e preserve a proposta. Não transforme o jogo em outro gênero.

## Premissa e tom

Acompanhar a vida de uma pessoa em situação de rua no Rio: achar comida, água e abrigo, conhecer gente, tomar decisões, enfrentar riscos, achar pequenas oportunidades.

- Tratar pessoas em situação de rua como indivíduos complexos, nunca caricatura nem decoração.
- Não romantizar a miséria nem usar sofrimento como espetáculo.
- Não associar automaticamente situação de rua a crime, violência ou drogas.
- Alternar momentos difíceis com bons: amizade, humor, dignidade, esperança.
- Combate é secundário. Atacar nunca é a solução padrão nem ação sem motivo.
- Sem punição arbitrária. Morte só por riscos e consequências compreensíveis.

## Stack

- HTML5 + JavaScript + Three.js (WebGL), 3D otimizado em primeira pessoa.
- Orientação: **horizontal (landscape)**, travada.
- Tudo local: sem CDN, APIs, fontes remotas, login ou internet. Three.js e demais libs ficam empacotadas na pasta do projeto.
- Empacotamento Android depois (ex.: Capacitor, WebView local). Não fazer agora.
- Se o teste de desempenho da etapa 2 falhar em celular intermediário, reavaliar a stack (Godot é o plano B).

## Arquitetura (modular, sem arquivo monolítico)

Módulos separados em `src/`: input, camera, world (setores/carregamento por região), interaction, inventory, needs, crafting, economy, npc, missions, events, ui, audio, save, settings.

O estado do jogo (dados) fica separado da renderização. O mapa deve poder expandir sem refazer a arquitetura.

## Assets (`assets/`)

- `textures/`: 12 texturas de materiais urbanos (baixa resolução, ~287x390, não seamless). Ajustar escala e repetição no motor.
- `atlases/` e `references/`: pranchas de direção de arte. São referência, têm fundo escuro, não são sprites prontos.
- Não há modelos 3D, animações, áudio nem PBR. Props e personagens da v0.1 são formas simples provisórias, marcadas como provisórias.
- Ícones e HUD: recriar em SVG/CSS no estilo da referência.
- Retratos de NPCs para diálogo: recortar das pranchas.

## Escopo da v0.1 (nada além disso)

- Uma região compacta inspirada na Lapa: escadaria, trecho sob viaduto, praça com bebedouro, rua comercial, beco, área de descanso.
- Movimento e câmera por toque, confortáveis em tela pequena.
- Necessidades: fome, sede, cansaço, mais saúde com causas identificáveis. Avisos antecipados e recuperação possível.
- Coleta, inventário, uso de itens, 2 ou 3 receitas simples.
- 2 ou 3 NPCs com rotina dia/noite, personalidade e memória simples (ajuda, ofensa). Diálogos condicionais por template, sem geração online.
- Uma missão inicial com duas formas de resolver.
- Menu: Novo Jogo, Continuar, Apagar progresso (com confirmação explícita e limpeza total dos dados locais).
- HUD contextual, sem poluir a tela.

## Adiado (não fazer agora)

Outras regiões, combate elaborado, clima avançado, economia complexa, ciclo dia/noite completo se pesar, áudio final, empacotamento APK.

## Desempenho

- Referência: celular Android intermediário.
- Qualidade ajustável (resolução, distância de render, sombras, objetos ativos).
- Simulação de NPCs barata: estados, agendas, eventos. NPCs distantes em modo abstrato.
- Priorizar estabilidade e resposta dos controles sobre efeito visual.
- Medir (FPS, memória), registrar dispositivo e condições. Nunca afirmar "otimizado" sem teste.

## Como trabalhar

- Uma tarefa por vez. Mudanças pequenas e verificáveis.
- Para mudança grande, apresentar o plano e esperar aprovação antes de codar.
- Não reescrever módulos estáveis sem motivo técnico. Se precisar refatorar, explicar impacto antes.
- Testar a cada etapa, no celular. Commit a cada passo que funcionar.
- Validação rápida pela versão HTML offline (artifact). APK só em marcos de validação (workflow manual).
- Não declarar pronto o que não foi implementado e testado. Diferenciar: implementado, parcial, planejado, não testado.
- Dar estimativa de tempo ao fazer tarefas.
- Modelo: a cada mudança de fase, parar e recomendar ao usuário qual usar (Opus para análise, planos e decisões; Sonnet para executar plano aprovado). Quem troca é o usuário.
- Manter `RESUMO_TECNICO.md` atualizado: arquitetura, arquivos principais, funcionalidades prontas, problemas conhecidos, próximos passos.

## Etapas

1. Análise e arquitetura
2. Protótipo de movimentação (cena, câmera 1ª pessoa, touch, desempenho inicial)
3. Região inicial
4. Ciclo de sobrevivência
5. Interação e NPCs
6. História e eventos
7. Interface, áudio e salvamento
8. Ritmo do tempo e balanceamento (padrão 1,5 min de jogo por segundo real; o ritmo original, 1 min/s, continua nas configurações. Nenhum sistema é removido ou simplificado para isso)
9. Otimização e validação (testes técnicos, FPS, estabilidade, compatibilidade Android, funcionamento offline; empacotamento APK)
10. Expansão, em fatias: 10.1 várias regiões · 10.2 Santa Teresa / Largo do Guimarães · 10.3 pessoas e histórias · 10.4 atividades
11. Evolução visual, ambiental e mecânica: especificação em `docs/Etapa_11_SO_MAIS_UM_v1.pdf` (backlog oficial).
    Autorizada em 13/12/2026. Auditoria 11.0 em `docs/AUDITORIA_11.0.md`; cada pacote só começa com o plano aprovado.
    Regressão: `npm test` + `tests/e2e/run.sh` a cada entrega.

Começar pela etapa 1 e seguir em ordem. Etapas 1 a 9 implementadas; APK de teste rodou bem no celular (sem números de desempenho registrados ainda). Etapa 10 em fatias: 10.1 (várias regiões; Méier provisório), 10.2 (Santa Teresa), 10.3 (pessoas e histórias) e 10.4 (atividades) implementadas: Etapa 10 encerrada no código, falta validar no celular. Referência de personagens para a Etapa 11 em `docs/etapa11_personagens/` (protocolo v1.1: piloto com 1 NPC no mapa real, depois escala progressiva).

## Critérios de aceitação

Inicia sem internet. Movimento e olhar por toque. Interações da interface funcionam. Coleta, inventário e uso de itens de ponta a ponta. Necessidades mudam de forma coerente. Alguns NPCs reagem de forma diferente. Missão inicial pode começar e avançar. Salvar, carregar e apagar com confirmação. Sem sobreposição grave de interface em telas Android. Desempenho registrado com dispositivo e condições.
