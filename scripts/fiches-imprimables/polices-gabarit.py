"""Polices que Luno met dans la fiche d'un texte protégé (`lib/fiche-privee.ts`) : deux graisses fixes de Fraunces.
Sans GSUB ni GPOS : pdf-lib ne connaît pas la largeur des lettres de remplacement (s, n, h mal espacés).
À la racine du dépôt : `pip install fonttools brotli && python3 scripts/fiches-imprimables/polices-gabarit.py`."""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

for graisse, nom in ((400, "regulier"), (600, "gras")):
    f = TTFont("node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2")
    f.flavor = None
    f = instantiateVariableFont(f, {"wght": graisse})
    for table in ("GSUB", "GPOS", "GDEF"):
        if table in f:
            del f[table]
    f.save(f"public/documents/francais/gabarits/fraunces-{nom}.ttf")
