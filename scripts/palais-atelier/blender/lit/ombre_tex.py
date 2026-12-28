"""cuissons -> image d'ombre (linéaire / 1,25, encodée sRVB), ligne 0 = t max"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as DT, median_filter as MF
B='/tmp/atelier/t17/agents/lit/'
def remplir(a, ok):
    i = DT(~ok, return_distances=False, return_indices=True); return a[tuple(i)]
def comp(nom, m_par_px, g_l, g_p, g_a, haut=1.6, bas=0.25, flanc=None):
    d = np.load(B+f'tmp/{nom}_cuit.npz'); ok = d['lum'] > 1e-3
    ap, ag, l = [remplir(d[k], ok) for k in ('ao_p','ao_g','lum')]
    l = np.minimum(l, np.percentile(l, 99.8)); s = 0.004 / m_par_px; l = MF(l, 5)
    L1 = G(l, s); L2 = G(l, 0.11 / m_par_px); ag = G(ag, s*1.5); ap = G(ap, s*.7)
    if flanc:  # au-delà de cette largeur (retombée), l'ombre des plis est plus faible
        x = np.clip((np.arange(l.shape[1]) / l.shape[1] - flanc[0]) / .06, 0, 1)[None]; g_l = g_l + (flanc[1] - g_l) * x
    if flanc:  # coin à l'ombre de l'armoire : pas de limite droite
        H_, W_ = l.shape; yy, xx = np.mgrid[0:H_, 0:W_]; q = np.clip((xx / W_ + (H_ - 1 - yy) / H_ - .36) / .16, 0, 1); g_l = g_l * (.25 + .75 * q)
    loc = np.clip((L1 / np.maximum(L2, 1e-4)) ** g_l, .3, 1.58)
    f = loc * np.clip(ap, .05, 1) ** g_p * np.clip(ag / np.percentile(ag, 90), .05, 1.1) ** g_a
    f /= np.median(f[ok]); print(nom, 'std/moy local', (f/G(f,.05/m_par_px))[ok].std().round(3), np.percentile(f[ok], [1,5,50,95,99]).round(3))
    f = np.clip(f, bas, haut) / haut
    v = np.where(f <= .0031308, 12.92*f, 1.055*f**(1/2.4) - .055)
    return (np.clip(v,0,1)*255 + .5).astype(np.uint8)[::-1]
a = comp('c18', 1.753/1024, 1.9, 1.0, 0.3, flanc=(0.70, 0.8)); Image.fromarray(a).convert('RGB').save(B+'out/ombre_couette.png'); 
b = comp('ore17', .69/640, 1.6, 1.0, 0.3); Image.fromarray(b).convert('RGB').save(B+'out/ombre_taie.png')
im = Image.new('L', (1700, 1024)); im.paste(Image.fromarray(a), (0,0)); im.paste(Image.fromarray(b), (1040,0)); im.save(B+'ap/ombres.png')
