# Desenha os mapas da auditoria 11.4. Uso: node scripts/audit-map.mjs a.json && python3 scripts/audit-map-draw.py a.json docs/proposta_11.4 (Pillow)
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
A = json.load(open(sys.argv[1])); OUT = sys.argv[2]
F = '/usr/share/fonts/truetype/dejavu/'
font = ImageFont.truetype(F + 'DejaVuSans.ttf', 13); bold = ImageFont.truetype(F + 'DejaVuSans-Bold.ttf', 15); small = ImageFont.truetype(F + 'DejaVuSans.ttf', 11)
FOOD = {'manga', 'pao', 'lata_feijao', 'marmita', 'cafe'}; RECY = {'latinha', 'garrafa_vazia', 'papelao'}
MATCOL = {'asphalt': (70, 68, 66), 'pavement': (205, 198, 186), 'cobble': (150, 150, 135), 'concrete': (175, 170, 162), 'concreteS': (150, 146, 140)}
for rid, r in A.items():
    xs = [s['area'][0] for s in r['sectors']] + [s['area'][2] for s in r['sectors']]
    zs = [s['area'][1] for s in r['sectors']] + [s['area'][3] for s in r['sectors']]
    x0, x1, z0, z1 = min(xs) - 3, max(xs) + 3, min(zs) - 3, max(zs) + 3
    S = 8 if (x1 - x0) < 130 else 7
    W, H = int((x1 - x0) * S), int((z1 - z0) * S)
    LEG = 230
    img = Image.new('RGB', (W + LEG, max(H, 600)), (34, 31, 29)); d = ImageDraw.Draw(img, 'RGBA')
    P = lambda x, z: ((x - x0) * S, (z - z0) * S)
    def rect(b, fill, outline=None):
        a, c = P(b[0], b[1]), P(b[2], b[3]); d.rectangle([a, c], fill=fill, outline=outline)
    # prédios / muros (colisores grandes e altos); o chão andável é desenhado por cima (topo de mirante etc.)
    for b in r['boxes']:
        ar = (b['x1'] - b['x0']) * (b['z1'] - b['z0'])
        if b['collide'] and ar > 8 and b['y1'] - b['y0'] > 2.0 and b['y0'] > -5: rect([b['x0'], b['z0'], b['x1'], b['z1']], (52, 48, 46, 255))
    # chão andável e vazio
    for c in r['cells']:
        col = (78, 76, 74, 255) if c.get('rua') else (120, 116, 110, 255) if not c['empty'] else (196, 70, 60, 255)
        rect([c['x'] - .5, c['z'] - .5, c['x'] + .5, c['z'] + .5], col)
    # coberturas
    for c in r['covers']: rect([c['x0'], c['z0'], c['x1'], c['z1']], (90, 140, 200, 70), (90, 140, 200, 200))
    # objetos de rua
    for b in r['props']: rect(b, (30, 28, 26, 255))
    # postes
    for l in r['lights']:
        x, y = P(l['x'], l['z']); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 205, 120))
    # lugares dos NPCs
    for n in r['nodes']:
        x, y = P(n['x'], n['z']); d.ellipse([x - 4, y - 4, x + 4, y + 4], outline=(240, 140, 40), width=2)
    # pontos de interesse
    for p in r['pois']:
        x, y = P(p['x'], p['z']); col = {'portal': (170, 110, 230), 'agua': (80, 170, 230), 'atividade': (240, 220, 60), 'abrigo': (110, 200, 120)}.get(p['type'], (230, 230, 230))
        d.rectangle([x - 4, y - 4, x + 4, y + 4], fill=col, outline=(0, 0, 0))
    # itens
    for p in r['pickups']:
        if p.get('respawnH', 0) > 1000 and p['item'] != 'marmita': continue
        x, y = P(p['x'], p['z']); col = (80, 210, 90) if p['item'] in FOOD else (60, 200, 230) if p['item'] in RECY else (235, 235, 235)
        d.polygon([(x, y - 6), (x + 6, y + 5), (x - 6, y + 5)], fill=col, outline=(0, 0, 0))
    # setores
    for s in r['sectors']:
        a, c = P(s['area'][0], s['area'][1]), P(s['area'][2], s['area'][3])
        d.rectangle([a, c], outline=(255, 255, 255, 120), width=1)
        d.text((a[0] + 4, a[1] + 3), s['name'], font=small, fill=(255, 255, 255, 220))
    # manchas vazias numeradas
    for i, b in enumerate(r['blobs'][:6]):
        x, y = P(b['x'], b['z']); d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(255, 255, 255), outline=(196, 70, 60), width=3)
        d.text((x - 4, y - 8), str(i + 1), font=bold, fill=(196, 70, 60))
    # norte e escala
    d.text((8, H - 22 if H > 40 else 4), f'N ↑ (-z)   10 m = {10*S} px', font=small, fill=(230, 230, 230))
    # legenda
    lx = W + 14; ly = 14
    d.text((lx, ly), f"{r['name']}", font=bold, fill=(255, 255, 255)); ly += 26
    items = [((120, 116, 110), 'chão andável com algo por perto'), ((196, 70, 60), f'vazio (> 5 m de qualquer coisa)'), ((78, 76, 74), 'pista (asfalto, fora da conta)'), ((52, 48, 46), 'prédio / muro'),
             ((30, 28, 26), 'objeto de rua'), ((90, 140, 200), 'coberto (chuva)'), ((255, 205, 120), 'poste'), ((240, 140, 40), 'lugar de NPC'),
             ((80, 210, 90), 'comida no chão'), ((60, 200, 230), 'reciclável no chão'), ((235, 235, 235), 'outro item'),
             ((240, 220, 60), 'atividade'), ((80, 170, 230), 'água'), ((110, 200, 120), 'abrigo'), ((170, 110, 230), 'viagem')]
    for col, t in items:
        d.rectangle([lx, ly + 2, lx + 12, ly + 14], fill=col); d.text((lx + 18, ly), t, font=small, fill=(230, 230, 230)); ly += 18
    ly += 8
    for k, s in r['per'].items():
        pct = round(100 * s['vazio'] / max(1, s['andavel']))
        d.text((lx, ly), f"{s['name'][:18]}: {pct}% vazio", font=small, fill=(230, 230, 230)); ly += 15
    ly += 6
    pdz = r['perDay']; d.text((lx, ly), f"no chão por dia:", font=small, fill=(230, 230, 230)); ly += 15
    d.text((lx, ly), f" comida {pdz['comida']} · reciclável {pdz['reciclavel']}", font=small, fill=(230, 230, 230)); ly += 18
    for i, b in enumerate(r['blobs'][:6]):
        d.text((lx, ly), f"{i+1}: {b['m2']} m² ({b['x']}, {b['z']})", font=small, fill=(255, 190, 180)); ly += 14
    img.save(os.path.join(OUT, f'mapa-{rid}.png'))
    print(rid, img.size)
