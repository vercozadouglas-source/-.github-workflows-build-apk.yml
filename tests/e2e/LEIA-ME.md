# Testes de regressão no navegador

Scripts Playwright que abrem o jogo de verdade (mapa real, botões de verdade, sem internet) em Chromium headless
com GPU por software (SwiftShader). **Isso é emulação: não substitui o teste no celular.**

- `run.sh`: roda a regressão completa (≈ 10 min). Sai com erro se algum script reportar erro de página ou falhar.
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
| daylight | ciclo de luz (11.1a): capturas em 8 horas na praça, mirante, FPS ao meio-dia e à noite |
| layout, shots, offline, soak | telas em vários tamanhos, capturas, conferência offline, estabilidade longa (fora do `run.sh`) |

Guardados no repositório na auditoria 11.0 (antes ficavam só na pasta temporária da sessão).
