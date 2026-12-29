# -*- coding: utf-8 -*-
"""Quelles references le moteur extrait garde-t-il vers ce qu'on a jete ?"""
import io
import os
import re

ICI = os.path.dirname(os.path.abspath(__file__))
src = io.open(os.path.join(ICI, "_moteur.js"), encoding="utf-8").read()

# On neutralise commentaires et chaines SANS bouger les offsets : chaque
# caractere masque devient un espace, les retours a la ligne restent. Sinon les
# numeros de ligne rapportes ne designent plus rien.
def masquer(m):
    return re.sub(r"[^\n]", " ", m.group(0))


code = re.sub(r"/\*.*?\*/", masquer, src, flags=re.S)
code = re.sub(r"(?m)//.*$", masquer, code)
code = re.sub(r'"(?:[^"\\\n]|\\.)*"', masquer, code)
code = re.sub(r"'(?:[^'\\\n]|\\.)*'", masquer, code)

JETES = """tirerFace TAILLE_DE plateau construirePiste pistes scenePrincipale rapports
mesures alerte verifier valeurDemandee elValeur elResultat elAnnonce elPied btnLancer
champImpose btnInspect btnRoulement btnRotation curseurRoulement curseurRotation
lueRoulement lueRotation roulementActif rotationActive vitesseRoulement vitesseRotation
mode horloge dernierInstant boucleActive phi poseeEnSobre sobre etatStatique poseCourante
adopterPose conclureLancer conclureDe conclureSobre marquerAnime reveiller image poser
lancer brancherVitesse champCouleur COULEUR_DEFAUT brancherInterrupteur FONDS boiteFonds
ecrireAutoControle jouerLesControles kd document window matchMedia""".split()

lignes = src.split("\n")
trouve = False
for n in JETES:
    for m in re.finditer(r"\b" + re.escape(n) + r"\b", code):
        trouve = True
        li = code[:m.start()].count("\n")
        print("  %-18s ligne %4d : %s" % (n, li + 1, lignes[li].strip()[:96]))
if not trouve:
    print("  aucune reference pendante")
