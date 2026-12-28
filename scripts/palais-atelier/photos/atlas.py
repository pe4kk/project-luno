# Assemble les images tirées des photos de l'élève en une seule image (stockage privé).
import json, numpy as np
from PIL import Image, ImageFilter
from rectifie import rectifie
W, H = 2048, 2048
atlas = Image.new('RGB', (W, H), (128, 128, 128))
zones = {}
def poser(nom, img, x, y):
    atlas.paste(img, (x, y)); zones[nom] = [x, y, img.width, img.height]
# Poster
from PIL import ImageEnhance
_po = rectifie('ph/poster.jpg', [(708,183),(1921,226),(1879,1874),(713,1895)], 750, 1050, '/tmp/atelier/tex/_p.jpg')
# La photo du poster est plus sombre et plus saturée que l'affiche vue dans la pièce.
_po = ImageEnhance.Color(ImageEnhance.Brightness(_po).enhance(1.15)).enhance(0.9)
poser('poster', _po, 0, 0)
# Couvercles : numéro du dessin dans chambre-bibliotheque.ts -> photo
B='ph/boites.jpg'
lids = {
 6: [(225,1170),(982,1200),(982,1540),(225,1532)],   # bas gauche
 7: [(1014,1200),(1755,1230),(1755,1585),(1014,1580)],
 8: [(1763,1245),(2509,1264),(2509,1600),(1763,1605)],
 3: [(150,752),(980,790),(980,1170),(150,1168)],     # milieu
 4: [(990,792),(1755,812),(1755,1205),(990,1200)],
 5: [(1762,852),(2576,790),(2576,1235),(1762,1262)],
 0: [(0,248),(842,272),(842,775),(0,790)],           # haut
 1: [(918,282),(1797,300),(1797,800),(918,800)],
 2: [(1962,333),(2576,333),(2576,850),(1962,850)],
}
slots = [(760 + 410 * (k % 3), 210 * (k // 3)) for k in range(12)]
for i, (d, q) in enumerate(sorted(lids.items())):
    poser(f'boite-{d}', rectifie(B, q, 400, 200, '/tmp/atelier/tex/_b.jpg'), *slots[d])
G='ph/biblio_gone.jpg'
poser('boite-9', rectifie(G, [(63,1540),(427,1540),(427,1792),(63,1792)], 400, 200, '/tmp/atelier/tex/_b.jpg'), *slots[9])
poser('boite-10', rectifie(G, [(427,1526),(777,1526),(777,1771),(427,1771)], 400, 200, '/tmp/atelier/tex/_b.jpg'), *slots[10])
# Éventail et son masque (le papier est clair, les livres derrière sont sombres)
ev = rectifie(G, [(1169,868),(1625,879),(1625,1277),(1169,1266)], 400, 400, '/tmp/atelier/tex/_e.jpg')
a = np.asarray(ev.convert('L')).astype(float)
m = (a > 120).astype(np.uint8) * 255
mi = Image.fromarray(m).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5))
# garder la plus grande tache claire : on remplit depuis le centre
from PIL import ImageDraw
mask = Image.new('L', mi.size, 0)
mm = np.asarray(mi) > 127
from collections import deque
seen = np.zeros_like(mm); q = deque([(200,200)]); seen[200,200]=True
while q:
    y,x = q.popleft()
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny,nx = y+dy,x+dx
        if 0<=ny<400 and 0<=nx<400 and mm[ny,nx] and not seen[ny,nx]:
            seen[ny,nx]=True; q.append((ny,nx))
# boucher les trous (les caractères) : tout ce qui n'est pas relié au bord est dans l'éventail
fond = np.zeros_like(seen); q = deque([(0,0),(0,399),(399,0),(399,399)])
for y,x in q: fond[y,x]=True
while q:
    y,x = q.popleft()
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny,nx=y+dy,x+dx
        if 0<=ny<400 and 0<=nx<400 and not seen[ny,nx] and not fond[ny,nx]:
            fond[ny,nx]=True; q.append((ny,nx))
seen = ~fond
mask = Image.fromarray((seen*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
poser('eventail', ev, 0, 1060)
poser('eventail-masque', mask.convert('RGB'), 410, 1060)
# Cartes postales
# Carte noir et blanc : on garde l'image imprimée (colonnes 10 à 292, lignes 7 à 193 de la photo redressée)
# et on redessine la marge blanche, nette et à angles droits : les bords de la photo redressée prenaient le
# fond (coins gris en triangle en haut, rangée rougeâtre du dos de livre au-dessus)
_cnb = rectifie(G, [(378,1099),(696,1089),(700,1299),(375,1312)], 300, 200, '/tmp/atelier/tex/_c.jpg')
_ca = np.asarray(_cnb).astype(float)
_marge = np.median(np.concatenate([_ca[20:180, 3:9].reshape(-1, 3), _ca[20:180, 294:299].reshape(-1, 3), _ca[195:199, 20:280].reshape(-1, 3)]), 0)
_rng = np.random.default_rng(13)
_fond = np.clip(_marge[None, None, :] + _rng.normal(0, 1.6, (200, 300, 1)), 0, 255)
_carte = Image.fromarray(_fond.astype(np.uint8))
_ml, _mr, _mh, _mb = 9, 8, 8, 10
_carte.paste(_cnb.crop((10, 7, 293, 194)).resize((300 - _ml - _mr, 200 - _mh - _mb), Image.LANCZOS), (_ml, _mh))
poser('carte-nb', _carte, 820, 1060)
poser('carte-couleur', rectifie(G, [(1954,998),(2027,1040),(1860,1299),(1804,1249)], 150, 210, '/tmp/atelier/tex/_c.jpg'), 1130, 1060)
# Fond d'écran
poser('ecran', rectifie('ph/depuis_porte.jpg', [(732,724),(1024,727),(1024,888),(732,888)], 640, 360, '/tmp/atelier/tex/_s.jpg'), 1290, 1060)
C='ph/biblio_cosmos.jpg'
poser('boite-metal-2', rectifie(C, [(928,945),(1212,950),(1205,1090),(935,1095)], 448, 218, '/tmp/atelier/tex/_t.jpg'), 1590, 632)
poser('boite-metal-1', rectifie(C, [(803,885),(930,890),(925,1010),(805,995)], 224, 200, '/tmp/atelier/tex/_t.jpg'), 1590, 856)
# Vue par la fenêtre (depuis le lit : immeuble, cheminées, toits en zinc)
# Tour 16 : la vitre de depuis_lit redressée, sans le cadre ni l'écran, lignes de l'immeuble remises à l'horizontale
_v = Image.open('/tmp/atelier/t16/tuile-droite.png').convert('RGB')
poser('fenetre', _v, 0, 1536)
# >>> biblio
# ——— Coin bibliothèque (agent biblio, tour 5) : dos des livres, flancs des boîtes, couvercles ———
# Zones dans x 256–2048, y 1470–2048 (libres jusque-là).
from PIL import ImageEnhance as _IE
from rectifie import coeffs as _coeffs

# Dos des romans (rangée du 2e niveau), redressés un par un depuis biblio_gone.jpg
G = Image.open('ph/biblio_gone.jpg').convert('RGB')
def _baguette():
    # Baguette de l'éventail (bois clair) devant les Wings of Fire : bande droite, puis la garde plus large.
    a = np.asarray(G).astype(float)
    for x in range(882, 1246):
        if x <= 1152:
            y0 = 1158 - 0.22 * (x - 900) - 4; y1 = 1180 - 0.22 * (x - 900) + 9
        else:
            y0 = 1088; y1 = 1152 - 0.1 * (x - 1150) + 4
        y0 = int(y0); y1 = int(y1) + 1
        top = a[y0 - 1, x].copy()
        for y in range(y1 - 1, y0 - 1, -1):
            # reflet de ce qui est juste dessous (l'illustration du dos), fondu sur 4 px en haut
            src = a[min(y1 + (y1 - 1 - y), a.shape[0] - 1), x]
            t = min(1, (y - y0 + 1) / 5)
            a[y, x] = top * (1 - t) + src * t
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
G = _baguette()
def quad(pts, w, h):
    return G.transform((w, h), Image.PERSPECTIVE, _coeffs(pts, w, h), Image.BICUBIC)
# nom, (xg950, xd950), (xg1240, xd1240), y haut, y bas, carte (bas caché par la carte postale)
L = [
 ('imposteurs', (368,445), (390,467), 832, 1264, True),
 ('epidemie',   (448,529), (469,550), 838, 1262, True),
 ('gone-bleu',  (531,610), (550,629), 837, 1260, True),
 ('mensonges',  (611,689), (628,706), 838, 1258, True),
 ('oublies',    (712,758), (729,780), 920, 1256, False),
 ('faim',       (758,816), (780,840), 925, 1255, False),
 ('plaie',      (816,858), (841,877), 925, 1253, False),
 ('wof-violet', (860,903), (880,925), 885, 1255, False),
 ('etui-1',     (903,917), (924,936), 880, 1255, False),
 ('wof-1',      (917,960), (935,978), 885, 1255, False),
 ('wof-4',      (962,1015), (980,1025), 885, 1255, False),
 ('wof-3',      (1017,1065), (1030,1072), 885, 1255, False),
 ('wof-6',      (1067,1110), (1080,1122), 885, 1255, False),
 ('etui-2',     (1110,1136), (1122,1140), 880, 1255, False),
 ('wof-vert',   (1136,1179), (1141,1180), 867, 1255, False),
]
# Livres penchés vers la fenêtre : haut (xg, xd, y), bas (xg, xd, y)
P = [
 ('wof-brun',  (1650,1700,876), (1606,1656,1220)),
 ('unite',     (1700,1731,901), (1618,1661,1228)),
 ('lumieres',  (1728,1762,904), (1661,1703,1226)),
 ('toole',     (1762,1822,898), (1701,1768,1230)),
 ('sda',       (1822,1925,879), (1770,1873,1230)),
]
S = 0.8
def x_at(a, b, y):  # a = x à 950, b = x à 1240
    return a + (b - a) * (y - 950) / 290
dos = {}
for nom, g950, g1240, yh, yb, carte in L:
    pts = [(x_at(g950[0], g1240[0], yh), yh), (x_at(g950[1], g1240[1], yh), yh), (x_at(g950[1], g1240[1], yb), yb), (x_at(g950[0], g1240[0], yb), yb)]
    w = round((pts[1][0] - pts[0][0]) * S); h = round((yb - yh) * S)
    im = quad(pts, max(w, 6), h)
    dos[nom] = (im, carte, yh, yb, pts)
for nom, (xg, xd, yh), (bg, bd, yb) in P:
    # prolonge l'axe jusqu'au rayon (y ≈ 1262 à cet endroit) : le bas est caché par l'éventail ou la carte
    yb2 = 1262 - 0.0245 * (bg - 1600)
    k = (yb2 - yh) / (yb - yh)
    bg2 = xg + (bg - xg) * k; bd2 = xd + (bd - xd) * k
    pts = [(xg, yh), (xd, yh), (bd2, yb2), (bg2, yb2)]
    w = round((xd - xg) * S); h = round(np.hypot(yb2 - yh, bg2 - xg) * S)
    dos[nom] = (quad(pts, w, h), False, yh, yb2, pts)
# Bas caché par la carte postale : couleur du dos prolongée, puis le pied d'un Gone visible (auteur, PKJ)
faim = dos['faim'][0]
pied = faim.crop((0, int(faim.height * 0.8), faim.width, faim.height))
for nom in ('imposteurs', 'epidemie', 'gone-bleu', 'mensonges'):
    im, carte, yh, yb, pts = dos[nom]
    a = np.asarray(im).astype(float)
    cut = int(im.height * (1095 - yh) / (yb - yh)) - 4
    bande = a[cut - 40:cut - 4]
    fond = np.median(bande.reshape(-1, 3), axis=0)
    col = np.median(bande, axis=0)  # profil horizontal (relief du dos)
    rng = np.random.default_rng(len(nom))
    for y in range(cut, im.height):
        t = min(1, (y - cut) / 12)
        a[y] = a[cut - 1] * (1 - t) + (col * 0.5 + fond * 0.5) * t + rng.normal(0, 2, (im.width, 1))
    im2 = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if nom != 'imposteurs':
        p = pied.resize((im.width, round(pied.height * im.width / pied.width * 0.75)))
        im2.paste(p, (0, im.height - p.height - 2))
    dos[nom] = (im2, carte, yh, yb, pts)
ordre = [n for n, *_ in L] + [n for n, *_ in P]
largeur = sum(dos[n][0].width + 4 for n in ordre)
hauteur = max(dos[n][0].height for n in ordre)
bande = Image.new('RGB', (largeur, hauteur), (40, 40, 40))
parts = {}; x = 0
for n in ordre:
    im = dos[n][0]
    bande.paste(im, (x, 0)); parts[n] = [x, 0, im.width, im.height]; x += im.width + 4
DOS_ROMANS = bande
INFOS_ROMANS = {n: {'part': parts[n], 'pts': [[round(p[0], 1), round(p[1], 1)] for p in dos[n][4]]} for n in ordre}

DOS_ROMANS = _IE.Brightness(DOS_ROMANS).enhance(1.2)
poser('dos-romans', DOS_ROMANS, 256, 1470)

G = Image.open('ph/biblio_gone.jpg').convert('RGB')
_PW, _PH = 560, 256
Q = [(742, 1488), (1396, 1488), (1403, 1790), (792, 1790)]
band = G.transform((_PW, _PH), Image.PERSPECTIVE, _coeffs(Q, _PW, _PH), Image.BICUBIC)
a = np.asarray(band).astype(float).mean(axis=2)
gx = np.abs(np.diff(a, axis=1))[int(_PH * 0.15):int(_PH * 0.9)].mean(axis=0)
guess = [745, 803, 852, 878, 903, 945, 975, 1000, 1035, 1060, 1085, 1100, 1120, 1140, 1150, 1178, 1200, 1230, 1262, 1278, 1300, 1322, 1333, 1355, 1395]
def u_of(x):  # x photo au haut des tranches (y ≈ 1520) → colonne du redressé
    y = 1520; t = (y - 1488) / (1790 - 1488)
    xl = 742 + (792 - 742) * t; xr = 1396 + (1403 - 1396) * t
    return (x - xl) / (xr - xl) * _PW
bornes = []
for x in guess:
    u = u_of(x)
    lo, hi = int(max(1, u - 6)), int(min(_PW - 2, u + 6))
    if x in (745, 1395): bornes.append(int(round(min(max(u, 0), _PW - 1)))); continue
    k = lo + int(np.argmax(gx[lo:hi]))
    bornes.append(k)
bornes = sorted(set(bornes))
POCHES = band
INFOS_POCHES = [[bornes[i], 0, bornes[i + 1] - bornes[i], _PH] for i in range(len(bornes) - 1)]

# Dos redressés un par un dans la bande (lus sur la bande agrandie ×2 : haut à y = 30, bas à y = 480)
LIVRES = [
 ('bovary', 8, 100, 22, 122), ('peste', 104, 160, 124, 184), ('candide', 160, 190, 186, 214), ('horace', 190, 222, 215, 245),
 ('hernani', 224, 275, 245, 300), ('tricheur', 276, 314, 300, 345), ('barjavel', 316, 376, 346, 414), ('bonheur', 384, 440, 414, 468),
 ('peur', 440, 472, 466, 520), ('phedre', 474, 510, 510, 545), ('nouvelles', 512, 540, 540, 574), ('maupassant', 540, 570, 572, 600),
 ('rouge', 570, 600, 600, 630), ('horla', 600, 640, 630, 690), ('tristesse', 640, 690, 690, 740), ('sombre', 690, 715, 740, 770),
 ('message', 715, 760, 770, 830), ('nahmias', 760, 805, 830, 860), ('notre-dame', 805, 872, 860, 920), ('titus', 874, 915, 920, 950),
 ('cid', 915, 950, 950, 985), ('cid-2', 950, 985, 985, 1010), ('silvio', 985, 1022, 1010, 1042), ('promesse', 1045, 1100, 1045, 1100),
]
S2 = 2.0
def xb(a, b, y):  # bord du dos à la hauteur y (coordonnées de la bande)
    return a / S2 + (b - a) / S2 * (y - 15) / (240 - 15)
dos_p = []
for nom, lt, rt, lb, rb in LIVRES:
    pts = [(xb(lt, lb, 0), 0), (xb(rt, rb, 0), 0), (xb(rt, rb, _PH), _PH), (xb(lt, lb, _PH), _PH)]
    w = max(8, round((pts[1][0] - pts[0][0] + pts[2][0] - pts[3][0]) / 2))
    dos_p.append((nom, band.transform((w, _PH), Image.PERSPECTIVE, _coeffs(pts, w, _PH), Image.BICUBIC), (xb(lt, lb, 128) + xb(rt, rb, 128)) / 2))
larg = sum(im.width + 4 for _, im, _ in dos_p)
bande2 = Image.new('RGB', (larg, _PH), (40, 40, 40))
PARTS_P = []; x = 0
for nom, im, xc in dos_p:
    bande2.paste(im, (x, 0)); PARTS_P.append((nom, [x, 0, im.width, _PH], xc)); x += im.width + 4
POCHES = bande2

poser('dos-poches', _IE.Brightness(POCHES).enhance(1.2), 1190, 1470)

# Petits côtés des boîtes de cartes (depuis_porte : bleu nuit au logo « Pokémon », noir « Crown Zenith »)
def _rect(src, pts, w, h):
    im = Image.open(src).convert('RGB')
    return im.transform((w, h), Image.PERSPECTIVE, _coeffs(pts, w, h), Image.BICUBIC)
_fl = _rect('ph/depuis_porte.jpg', [(40, 1022), (196, 1024), (196, 1150), (40, 1150)], 224, 160)
poser('flanc-logo', _IE.Brightness(_fl).enhance(1.25), 256, 1830)
_fz = _rect('ph/depuis_porte.jpg', [(38, 1318), (198, 1318), (198, 1476), (38, 1476)], 224, 160)
poser('flanc-zenith', _IE.Brightness(_fz).enhance(1.25), 490, 1830)
# Dessus du couvercle de la boîte en métal du fond (biblio_cosmos), très rasant : redressé et éclairci
_ct = _rect('ph/biblio_cosmos.jpg', [(815, 824), (1095, 834), (1110, 858), (800, 846)], 256, 96)
poser('couvercle-tin', _IE.Brightness(_ct).enhance(1.35), 724, 1830)

# ——— Tour 6 (agent biblio) : face de la Vault X, bouts des boîtes côté fenêtre, dos des encyclopédies ———
# Zones libres : (1826, 1476) 216 × 226 ; (986, 1832) et (1216, 1832) 224 × 160 ; (1934, 1062) 90 × 405.
_G6 = Image.open('ph/biblio_gone.jpg').convert('RGB')
def _rect6(im, pts, w, h):
    return im.transform((w, h), Image.PERSPECTIVE, _coeffs(pts, w, h), Image.BICUBIC)
# Face de la Vault X, posée à plat sur la photo : dos (couture) à gauche, fermeture en bas, logo en bas à gauche
# redressée en double taille puis réduite (Lanczos) : pas de moirage du tissage en diagonale
_vf = np.asarray(_rect6(_G6, [(1435, 1477), (1847, 1465), (2120, 1840), (1582, 1864)], 432, 452).resize((216, 226), Image.LANCZOS)).astype(float)
# Le coin haut gauche passe derrière le montant blanc : on le remplace par la toile voisine (miroir)
_lum = _vf.mean(axis=2)
for _y in range(226):
    _xs = [x for x in range(60) if _lum[_y, x] > 150]
    if _xs:
        _b = max(_xs) + 1
        for _x in range(_b):
            _vf[_y, _x] = _vf[_y, min(215, 2 * _b - _x + 2)]
# Éclairage aplani (la photo est plus claire en haut à gauche), gris moyen ramené à 112
from PIL import ImageFilter as _IF
_bl = np.asarray(Image.fromarray(np.clip(_vf, 0, 255).astype(np.uint8)).filter(_IF.GaussianBlur(40))).astype(float)
_vf = _vf / np.maximum(_bl, 1) * (0.35 * _bl + 0.65 * _bl.mean(axis=(0, 1)))
_vf = _vf * (122 / _vf.mean())
poser('vault-face', Image.fromarray(np.clip(_vf, 0, 255).astype(np.uint8)), 1826, 1476)
# Bouts des boîtes de la colonne côté fenêtre (vers_porte) : Ho-Oh bleu ciel au logo, liseré violet au logo vert
_V6 = Image.open('ph/vers_porte.jpg').convert('RGB')
poser('flanc-hooh', _IE.Brightness(_rect6(_V6, [(2368, 730), (2433, 726), (2422, 807), (2360, 808)], 224, 160)).enhance(1.0), 986, 1832)
poser('flanc-vert', _IE.Brightness(_rect6(_V6, [(2342, 832), (2405, 831), (2398, 912), (2338, 913)], 224, 160)).enhance(1.2), 1216, 1832)
# Dos des deux encyclopédies et de l'atlas du cosmos (biblio_cosmos), côte à côte
_C6 = Image.open('ph/biblio_cosmos.jpg').convert('RGB')
_e1 = _rect6(_C6, [(701, 1100), (739, 1100), (741, 1635), (706, 1635)], 30, 405)
_e2 = _rect6(_C6, [(740, 1104), (780, 1104), (780, 1640), (742, 1640)], 30, 405)
_e3 = _rect6(_C6, [(779, 1110), (801, 1110), (801, 1655), (780, 1655)], 18, 405)
_de = Image.new('RGB', (90, 405), (20, 20, 24))
_de.paste(_e1, (0, 0)); _de.paste(_e2, (34, 0)); _de.paste(_e3, (68, 0))
poser('dos-encyclo', _IE.Brightness(_de).enhance(1.25), 1934, 1062)

# ——— Tour 7 (agent biblio) : The Hawthorne Legacy, couché sur les romans (biblio_cosmos) ———
# Zones libres : (752, 832) 832 × 224 et (1456, 1728) 592 × 320.
# Dos : vu de face, auteur à gauche (côté porte), éditeur à droite (côté fenêtre), comme dans la scène.
_hd = _rect6(_C6, [(1760, 636), (2279, 639), (2279, 701), (1760, 703)], 512, 78)
poser('hawthorne-dos', _IE.Brightness(_hd).enhance(1.15), 760, 840)
# Couverture (face du dessus), très rasante : redressée, puis tournée d'un quart de tour pour la case du
# dessus du livre (largeur = profondeur, du mur vers la pièce ; hauteur = longueur, de la fenêtre à la porte)
_hc = _rect6(_C6, [(1752, 583), (2172, 577), (2246, 630), (1760, 630)], 292, 200).rotate(90, expand=True)
poser('hawthorne-couv', _IE.Brightness(_hc).enhance(1.2), 1464, 1736)

# Face de la Vault X en plus grand (300 × 314, redressée à 600 × 628) : les taches de lumière de la photo
# (traînées, marbrures) atténuées à deux échelles ; la trame fine vient d'une carte de relief dans la scène
_W7, _H7 = 600, 628
_v7 = np.asarray(_rect6(_G6, [(1435, 1477), (1847, 1465), (2120, 1840), (1582, 1864)], _W7, _H7)).astype(float)
_l7 = _v7.mean(axis=2)
for _y in range(_H7):
    _xs = [x for x in range(167) if _l7[_y, x] > 150]
    if _xs:
        _b = max(_xs) + 1
        for _x in range(_b):
            _v7[_y, _x] = _v7[_y, min(_W7 - 1, 2 * _b - _x + 6)]
_img7 = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
# Tour 8 : la lumière de la photo est retirée en divisant la toile par sa version très floue (rayon 40 px, puis
# 12 px aux deux tiers), en flottants ; le logo (lettres sombres en bas à gauche) n'entre pas dans les moyennes
def _boite7(a, r, ax):
    a = np.moveaxis(a, ax, 0)
    q = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)])
    c = np.cumsum(q, 0)
    return np.moveaxis((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1), 0, ax)
def _flou7(a, sigma):
    a = np.asarray(a, float); r = max(1, int(round(sigma * 0.93)))
    for _ in range(3):
        a = _boite7(_boite7(a, r, 0), r, 1)
    return a
_yy7, _xx7 = np.mgrid[0:_H7, 0:_W7]
_lu7 = _v7.mean(axis=2)
_logo7 = (_xx7 < 0.55 * _W7) & (_yy7 > 0.8 * _H7) & (_lu7 < _flou7(_lu7, 25) - 20)
_logo7 = _flou7(_logo7.astype(float), 2) > 0.2
_ok7 = (~_logo7).astype(float)
for _sig7, _part7 in ((40, 1.0), (12, 0.66)):
    _wb7 = _flou7(_ok7, _sig7)
    _fl7 = np.stack([_flou7(_v7[..., k] * _ok7, _sig7) / np.maximum(_wb7, 1e-3) for k in range(3)], -1)
    _fl7 = np.where(_wb7[..., None] > 0.05, _fl7, _v7[_ok7 > 0].mean(axis=0))
    _v7 = _v7 * (1 - _part7) + _part7 * _v7 / np.maximum(_fl7, 1) * _fl7.mean(axis=(0, 1))
# Tour 9 : il restait des taches de 5 à 10 cm (juge) ; on ramène encore 60 % de l'écart à la moyenne à
# l'échelle de 8 px (la trame et les plis fins restent), hors du logo et des 30 px des bords (couture, zip)
_bord7 = np.minimum(np.minimum(_xx7, _W7 - 1 - _xx7), np.minimum(_yy7, _H7 - 1 - _yy7))
_poids7 = _ok7 * np.clip((_bord7 - 30) / 30, 0, 1)
_moy7 = _v7[_ok7 > 0].mean(axis=0)
_bas7 = np.stack([_flou7(_v7[..., k], 8) for k in range(3)], -1)
_v7 = _v7 - 0.6 * _poids7[..., None] * (_bas7 - _moy7)
_v7 = _v7 * (122 / _v7.mean())
poser('vault-face-hd', _img7(_v7).resize((300, 314), Image.LANCZOS), 1680, 1732)

# ——— Tour 8 (agent biblio) : couverture de l'Atlas du Cosmos (biblio_cosmos) ———
# Redressée à 600 × 800 ; le bandeau du haut (caché par la planche) et la boîte Évoli posée devant (en bas à
# droite) sont repeints : fond spatial sombre, intérieur de la planète, « ATLAS DU » redessiné dans le bandeau.
# Posée couchée (quart de tour) dans la zone libre (1280, 832) 300 × 225 ; la scène la redresse.
from PIL import ImageDraw as _ID8, ImageFont as _IFo8
_Q8 = [(801, 1098), (997, 1108), (997, 1494), (802, 1652)]
_W8, _H8 = 600, 800
_c8 = np.asarray(_C6.transform((_W8, _H8), Image.PERSPECTIVE, _coeffs(_Q8, _W8, _H8), Image.BICUBIC)).astype(float)
_yy8, _xx8 = np.mgrid[0:_H8, 0:_W8]
_bande8 = _yy8 < 24 + _xx8 * 0.085                                   # planche du dessus
_boite8 = (_xx8 >= 302) & (_yy8 >= 446 - (_xx8 - 302) * 0.26)         # boîte Évoli et son couvercle
_bas8 = _yy8 >= 768                                                   # planche du bas
_cache8 = _bande8 | _boite8 | _bas8
_vu8 = ~_cache8
# Remplissage : moyenne floue des pixels visibles (convolution normalisée), plus large pour le fond
def _boite1(a, r, ax):
    a = np.moveaxis(a, ax, 0)
    p = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)])
    c = np.cumsum(p, 0)
    return np.moveaxis((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1), 0, ax)
def _flou8(a, sigma):
    # Flou gaussien en flottants (trois passes de moyenne glissante) : pas de paliers d'arrondi
    a = np.asarray(a, float); r = max(1, int(round(sigma * 0.93)))
    for _ in range(3):
        a = _boite1(_boite1(a, r, 0), r, 1)
    return a
_poids8 = _flou8(_vu8.astype(float) * 255, 30)[..., None] / 255
_moy8 = np.zeros_like(_c8)
for _k in range(3):
    _moy8[..., _k] = _flou8(np.where(_vu8, _c8[..., _k], 0), 30) / np.maximum(_poids8[..., 0], 1e-3)
# Intérieur de la planète (gris-bleu chiné, relevé au-dessus de la boîte) sous la boîte, à droite du limbe
_planete8 = _c8[300:390, 450:590].reshape(-1, 3).mean(axis=0)
_espace8 = _c8[100:200, 520:590].reshape(-1, 3).mean(axis=0)
_rng8 = np.random.default_rng(8)
_bruit8 = (_flou8(_rng8.normal(128, 60, (_H8, _W8)), 4) - 128 + 1.6 * (_flou8(_rng8.normal(128, 90, (_H8, _W8)), 18) - 128))[..., None]
# Limbe : cercle passant par trois points relevés sur la photo
_pts8 = np.array([(590, 238), (470, 322), (262, 730)], float)
_A8 = 2 * (_pts8[1:] - _pts8[0]); _b8 = (_pts8[1:] ** 2).sum(1) - (_pts8[0] ** 2).sum()
_cx8, _cy8 = np.linalg.solve(_A8, _b8); _r8 = np.hypot(*(_pts8[0] - (_cx8, _cy8)))
_d8 = np.hypot(_xx8 - _cx8, _yy8 - _cy8)
_dedans8 = np.clip((_r8 - _d8) / 6 + 0.5, 0, 1)[..., None]
# Intérieur : couleur de la planète prolongée (moyenne floue des pixels visibles à l'intérieur du limbe),
# marbrée d'un bruit de même écart que la partie visible
_ip8 = _vu8 & (_dedans8[..., 0] > 0.9) & (_d8 < _r8 - 14)
_wp8 = _flou8(_ip8.astype(float) * 255, 45) / 255
_mp8 = _c8[_ip8].mean(axis=0)
_cp8 = np.stack([(_flou8(np.where(_ip8, _c8[..., k], 0), 45) / 255 + 0.08 * _mp8[k]) / (_wp8 + 0.08) for k in range(3)], -1)
_sd8 = _c8[_ip8].std(axis=0).mean()
_fond8 = _espace8 * (1 - _dedans8) + _cp8 * _dedans8 + _bruit8 * (_sd8 / 60)
# Raccords : la couleur juste à gauche de la boîte et juste au-dessus se prolonge sur 15 px, puis l'intérieur
_haut8 = (446 - (_xx8 - 302) * 0.26).astype(int)
_L8 = _flou8(_c8[:, 290:297].mean(axis=1)[:, None, :], 3)
_T8 = _flou8(_c8[np.clip(_haut8 - 9, 0, _H8 - 1), _xx8][:1], 3)
_wl8 = np.exp(-np.clip(_xx8 - 302, 0, None) / 15.0)[..., None]
_wt8 = np.exp(-np.clip(_yy8 - _haut8, 0, None) / 15.0)[..., None]
_fond8 = (_wl8 * _L8 + _wt8 * _T8 + 0.25 * _fond8) / (_wl8 + _wt8 + 0.25)
_fill8 = np.where(_boite8[..., None], _fond8, _moy8 * 0.3 + _espace8 * 0.7 + _bruit8 * 0.15)
# Quelques étoiles dans les parties repeintes
for _ in range(60):
    _x, _y = _rng8.integers(0, _W8), _rng8.integers(0, _H8)
    if _cache8[_y, _x] and _dedans8[_y, _x, 0] < 0.5:
        _fill8[_y, _x] = _fill8[_y, _x] + _rng8.uniform(40, 140)
_m8 = _flou8(_cache8.astype(float) * 255, 2)[..., None] / 255
_c8 = _c8 * (1 - _m8) + _fill8 * _m8
# « ATLAS DU » dans le bandeau, penché comme le titre (−14,4°), gris clair, adouci comme la photo
_f8 = _IFo8.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf', 37)
_tx = Image.new('L', (420, 90), 0)
_ID8.Draw(_tx).text((10, 70), 'ATLAS DU', font=_f8, fill=255, anchor='ls')   # ligne de base en (10, 70)
_an8 = np.radians(14.4); _co8, _si8 = np.cos(_an8), np.sin(_an8)
_x0, _y0 = 230, 80   # pied du A de « ATLAS », ligne de base
_t8 = _tx.transform((_W8, _H8), Image.AFFINE, (_co8, -_si8, 10 - _x0 * _co8 + _y0 * _si8, _si8, _co8, 70 - _x0 * _si8 - _y0 * _co8), Image.BICUBIC)
_t8 = np.asarray(_t8.filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255
_c8 = _c8 * (1 - _t8) + np.array([186, 190, 196]) * _t8
_cos8 = Image.fromarray(np.clip(_c8, 0, 255).astype(np.uint8))
_cos8 = _cos8.resize((225, 300), Image.LANCZOS).rotate(90, expand=True)
poser('cosmos-couv', _IE.Brightness(_cos8).enhance(1.1), 1280, 832)

# <<< biblio
atlas.save('/tmp/atelier/chambre-photos.jpg', quality=87, optimize=True, progressive=True)
print(json.dumps(zones))
