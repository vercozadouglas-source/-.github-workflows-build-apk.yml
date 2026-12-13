# SÓ MAIS UM — pacote inicial de assets

Pacote visual inicial para orientar e acelerar o desenvolvimento do jogo. Conteúdo gerado a partir da direção visual das duas pranchas de referência e organizado para consumo pelo agente principal.

## Estrutura
- `atlases/texture_atlas_12.png`: prancha original com 12 materiais urbanos.
- `textures/`: 12 recortes individuais de materiais (concreto, tijolo, reboco, asfalto, calçamento, metal, madeira e azulejo).
- `atlases/world_characters_props_ui_atlas.png`: prancha ampla com cenários, personagens, objetos, fachadas, itens, ícones e HUD.
- `atlases/environment_characters_props_atlas.png`: prancha ampla com ambientes cariocas, módulos urbanos, NPCs, props, vegetação e elementos de interface.
- `references/`: as duas pranchas enviadas como referência de direção de arte.

## Direção de uso
- Priorizar os recortes em `textures/` como imagens de material/protótipo; ajustar escala, UV e repetição no motor.
- Usar as pranchas em `atlases/` como fonte visual e referência para recorte de elementos.
- Para a versão Android, gerar variantes comprimidas e mipmaps; limitar resolução e quantidade de materiais simultâneos.
- Manter o combate visualmente secundário. O foco do projeto é exploração, sobrevivência, interação social e narrativa.

## Limitações importantes
Este pacote contém imagens 2D e pranchas de referência. Não contém modelos 3D, malhas, rigs, animações esqueléticas, mapas PBR completos (normal/roughness/metallic), áudio ou cenas prontas. As pranchas de personagens/objetos têm fundo escuro e não devem ser tratadas automaticamente como sprites transparentes. Os recortes de textura são imagens-base e não têm garantia de repetição perfeita (seamless).

## Integração sugerida
O jogo especificado é em primeira pessoa, prioritariamente Android e totalmente offline. Portanto, use estes arquivos localmente, sem CDN, e mantenha os sistemas de movimentação, mundo, interação, inventário, necessidades, NPCs, interface, áudio e salvamento separados. Converta/otimize os assets conforme o pipeline escolhido e valide no aparelho-alvo.
