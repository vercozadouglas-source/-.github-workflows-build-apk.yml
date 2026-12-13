# Resumo técnico: Só Mais Um

Atualizar a cada etapa concluída.

## Estado
- Etapa 1 (análise e arquitetura): concluída e aprovada (ver "Decisões").
- Etapa 2 (protótipo de movimentação): **implementada, testada só em emulação**. Falta medir FPS em celular Android real.

## Decisões (etapa 1)
- Stack: HTML5 + JavaScript + Three.js r187 (WebGL2), tudo local em `vendor/`, sem build obrigatório.
  Alternativas: Babylon.js (pesado demais para o ganho), Godot (exportação web pesada para a 1ª entrega em HTML; segue como plano B).
- Orientação: horizontal, travada quando o navegador permite.
- Estado do jogo em objetos simples (serializáveis para o save); renderização só lê o estado.
- Input vira ações abstratas (`src/input/actions.js`); toque e teclado escrevem nelas.
- Mundo em setores com carregar/descarregar (a partir da etapa 3), para o mapa crescer sem refazer a base.
- Geometria estática mesclada por material (poucos draw calls). Colisão por caixas AABB.
- NPCs (etapa 5): agenda por hora + máquina de estados + memória curta de eventos; NPCs distantes em modo abstrato.
- Teste no celular: link privado de artifact do claude.ai (roda em iframe: tela cheia/trava de orientação podem ser recusadas).

## Arquivos principais
- `index.html`: página, importmap de `three` → `vendor/three/three.module.min.js`
- `css/style.css`: HUD, joystick, telas de início e de "gire o aparelho"
- `src/main.js`: inicialização e loop (subpassos fixos de 1/60 s)
- `src/input/actions.js`, `touch.js`, `keyboard.js`: ações abstratas, joystick dinâmico + arrastar para olhar (multitoque), WASD
- `src/player/controller.js`: velocidade, aceleração, gravidade, colisão círculo×AABB, sobe degraus até 0,36 m
- `src/camera/fpCamera.js`: câmera 1ª pessoa, suavização de degraus, balanço leve ao andar
- `src/world/testScene.js`, `textures.js`, `geometry.js`: cena de teste provisória, materiais, UV em metros, mescla de geometria
- `src/settings/settings.js`, `quality.js`: configurações em localStorage, presets baixo/médio/alto
- `src/ui/perfOverlay.js`: FPS, ms/frame (média, p95, pior), draw calls, memória, GPU, aparelho; botão "Copiar relatório"
- `src/ui/orientation.js`: tela cheia + trava em paisagem no toque de "Começar"
- `vendor/three/`: Three.js r187 (MIT) em arquivo único; como foi gerado está em `vendor/LEIA-ME.txt`

## Implementado
- Cena de teste (~40x40 m): praça de pedra portuguesa, rua com meio-fio, fachadas, escadaria de azulejo (12 degraus) com patamar e parapeitos, colunas de viaduto, barraco, caixotes, banco, bebedouro, barraca, postes. Formas provisórias.
- Andar (1,9 m/s) e correr (3,9 m/s, joystick no limite ou Shift), olhar com pitch limitado a ±85°.
- Colisão com paredes (desliza), sobe e desce degraus/meio-fio, cai de bordas.
- Presets de qualidade (resolução interna 0,75/1/até 2; distância 45/70/110 m). Sombras e antialiasing desligados.
- Painel de desempenho com dados do aparelho.

## Testes feitos
- Chromium headless (Playwright), viewport 860x400 com toque emulado, GPU por software (SwiftShader):
  joystick + olhar com dois dedos ao mesmo tempo, subida da escada até y = 2,19 m, parada na parede do patamar e na parede oeste, aviso em retrato. Sem erros no console.
- Offline (13/12/2026): navegador em modo offline com toda requisição fora do projeto bloqueada e registrada.
  28 requisições, todas locais (index.html, css, src, vendor, assets); 0 externas; 0 fontes web; jogo inicia e anda.
  Busca no código: nenhuma URL, CDN, fonte remota, @import, fetch/XHR/WebSocket. Fontes = do sistema (system-ui).
  Único "http://" no Three.js é o namespace XHTML usado em createElementNS (não faz requisição).
- Números da emulação (SwiftShader, não representam celular): 12 draw calls, 624 triângulos, 12 texturas, ~10 MB de heap JS.

## Medições em aparelho real
| Data | Aparelho | Navegador | Qualidade | FPS | p95 ms | Condições |
|---|---|---|---|---|---|---|
| (pendente) | | | | | | |

## Problemas conhecidos
- Texturas em baixa resolução e não seamless: emendas visíveis em pisos grandes.
- Sem rampas/superfícies inclinadas (só caixas).
- No link de artifact (iframe), tela cheia e trava de orientação podem não funcionar.
- `file://` não funciona (módulos ES exigem HTTP); no APK (Capacitor) não será problema.

## Próximos passos
1. Medir no celular (preencher a tabela acima com o "Copiar relatório").
2. Ajustar sensibilidade/velocidades conforme o teste real.
3. Etapa 3: região inicial inspirada na Lapa, em setores.
