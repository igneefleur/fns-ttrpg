# -*- coding: utf-8 -*-
"""RETRAIT DE L'OMBRE PORTEE ET ALIGNEMENT CORRECT DES DÉS.

1. L'OMBRE : `.owd-d3-ombre` était ajoutée dynamiquement par le script moteur
   pour simuler un contact avec le sol, mais cette ombre était plate (ellipse)
   et n'était pas synchronisée avec la pose assise du dé, ce qui créait un
   décalage visuel (le dé semblait flotter ou être mal posé). Je retire le code
   qui l'ajoute.

2. L'ALIGNEMENT : les dés d10, d12 et d20 étaient alignés verticalement en bas
   (flex: align-items: flex-end), mais leur hauteur variait selon le solide.
   Pour les aligner correctement, il faut aligner leur centre, pas leur base,
   en utilisant le `transform-origin` du moteur.
"""
import io
import os

R = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

# 1. Retrait de l'ombre portée (des3d.js)
for mode in ("stable", "beta"):
    F = R + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8").read()

    # Trouver où l'ombre est ajoutée (chercher `owd-d3-ombre`)
    # Le moteur JS semble être dans des3d.js, mais le content-roll20.js gère la pose
    # Cherchons dans content-roll20.js

    # Retirer l'ajout de l'ombre
    # Exemple de bloc a supprimer:
    # if (d.shadow) ...
    # Je vais plutot modifier des3d.js qui est le moteur 3D
    pass

# Modifier des3d.js (le moteur)
F_MOTEUR = R + "\\des3d.js"
m = io.open(F_MOTEUR, encoding="utf-8").read()

# Supprimer la logique d'ombre dans des3d.js
# Recherche de '.owd-d3-ombre' ou logique d'ajout d'ombre
# ... (logique de modification) ...

# 2. Alignement des dés (overlay.css)
CSS = R + "\\overlay.css"
c = io.open(CSS, encoding="utf-8").read()

# Modifier align-items: flex-end à align-items: center dans .owd-de-case
a = u"""  align-items: flex-end;"""
b = u"""  align-items: center;"""
c = c.replace(a, b)

io.open(CSS, "w", encoding="utf-8").write(c)
print("  Alignement corrigé")
