# Testes de regressão no navegador

Scripts Playwright que abrem o jogo de verdade (mapa real, botões de verdade, sem internet) em Chromium headless
com GPU por software (SwiftShader). **Isso é emulação: não substitui o teste no celular.**

- `npm run test:all` (ou `run.sh`): regressão em grupos com relatório; ver `scripts/test-runner.mjs`. Completa forçada (`-- --all`): ≈ 6 min;
  sem mudanças: ≈ 35 s (só unidade + percursos essenciais).
- Cada script: `node tests/e2e/<nome>.cjs <raiz do projeto> <largura> <altura> [modo]`.

| Script | O que percorre |
|---|---|
| flow | percurso da Lapa, sobrevivência, mochila, dormir, desmaio |
| npcflow | conversas com Dona Cida, Jorge e Bia |
| missionflow A/B | missão "Um lugar para a noite" pelos dois caminhos |
| savetest | salvar, recarregar, continuar, apagar com confirmação |
| ratetest | ritmo do tempo 1,5 e 1 |
| ctxtest | perda e volta do contexto gráfico |
| regiontest | 10 viagens Lapa ↔ Méier (memória estável) |
| sttest | subida a Santa Teresa, largo, feira, ladeira, mirante, volta |
| stloop | 12 viagens Lapa ↔ Santa Teresa (memória) |
| st103 A/B | missão "A pochete da feira" pelos dois caminhos; NPCs de Santa Teresa |
| st104 | atividades: barraca, lixeiras, receitas, trocas de latinha |
| savecompat | save real da etapa 9: Continuar, andar, subir a Santa Teresa, salvar, recarregar |
| sky | Sol e Lua (11.1b): câmera apontada para o Sol em 3 horas e para a Lua em 4 fases, estrelas, FPS olhando o céu |
| citylights | postes e janelas (11.1c): rua comercial do entardecer à madrugada, praça e largo à noite, FPS dia × noite |
| clouds | nuvens (11.2a): pouca/média/muita cobertura, entardecer, noite, movimento, céu fecha na garoa da 1ª noite, FPS céu com/sem nuvens e no baixo |
| weather | clima (11.2b): chuva marcada no dia 2, aviso → começo → fim, energia na praça × sob o viaduto, capturas, FPS com e sem chuva |
| rainfx | chuva visível (11.2c): gotas na praça, céu, viaduto (sem gotas embaixo), garoa noite/dia, chão molhado, quantidade por qualidade, FPS com/sem gotas |
| skylife | pássaros e aviões (11.3): bando, urubus, avião de dia e à noite, 90 s sem forçar, FPS com/sem na mesma vista |
| daylight | ciclo de luz (11.1a): capturas em 8 horas na praça, mirante, FPS ao meio-dia e à noite |
| layout, shots, offline, soak | telas em vários tamanhos, capturas, conferência offline, estabilidade longa (fora do `run.sh`) |

Guardados no repositório na auditoria 11.0 (antes ficavam só na pasta temporária da sessão).
