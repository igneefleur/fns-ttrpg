# -*- coding: utf-8 -*-
"""RETOUR A L'ETAT QUI MARCHAIT — celui de 15h07, avant le contrat strict.

POURQUOI ON NE DEFAIT PAS, ON REJOUE. Defaire six patchs a la main, c'est six
occasions de se tromper et aucune de le savoir. On repart donc du dernier commit,
qui est un etat CONNU, et l'on rejoue exactement les patchs que l'utilisateur a
valides. Ce qui n'est pas rejoue n'existe plus : il n'y a rien a oublier.

CE QUI REVIENT (dans l'ordre ou ca a ete construit) :
    45457fd     le commit : la carte se pose dans le tchat
    p-brancher  le moteur 3D branche sur l'extension
    p-carte2    l'etiquette collee, « detail Roll20 » dans le pied
    p-relance   la selection des des et le bouton « relancer »

CE QUI DISPARAIT, ET C'EST LE BUT :
    p-strict    le contrat etroit  — c'est lui qui a fait « y'a plus les lancers »
    p-clics     le delegue en capture — theorie fausse, deja defaite
    p-retour    ma revocation, qui avait coupe trop large
    p-rendre    la rustine de la revocation
    p-diagnostic / p-boite  le journal et la surveillance de boite, empiles sur
                un etat casse : ils n'ont jamais fait partie de ce qui marchait.

LES FEUILLES DE STYLE NE BOUGENT PAS. overlay.css et des3d.css n'ont jamais ete
en cause, et des3d.css n'est pas regenerable — on n'y touche pas. Les moities CSS
des scripts rejoues sont donc coupees : elles sont en fin de fichier, apres
l'ecriture du JS, ce qui les rend franchement separables.
"""
import io
import os
import subprocess
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta"
COMMIT = "45457fd"
FICHIERS = ["extension/firefox/stable/content-roll20.js",
            "extension/firefox/beta/content-roll20.js"]

MARQUE_CSS = u"# ------------------------------------------------------------------ le CSS"


def dire(t):
    print(t)


# ---------------------------------------------------------------- 1. le socle
r = subprocess.run(["git", "checkout", COMMIT, "--"] + FICHIERS,
                   cwd=DEPOT, capture_output=True, text=True)
if r.returncode:
    sys.exit(u"ARRET -- git checkout : " + r.stderr)
dire(u"  socle : content-roll20.js remis a %s" % COMMIT)


# ------------------------------------------------- 2. les patchs qu'on rejoue
def rejoue(nom, sans_css):
    src = io.open(os.path.join(ICI, nom + ".py"), encoding="utf-8").read()
    if sans_css:
        i = src.find(MARQUE_CSS)
        if i < 0:
            sys.exit(u"ARRET -- %s : la marque CSS est introuvable" % nom)
        src = src[:i]
    tmp = os.path.join(ICI, "_rejeu.py")
    io.open(tmp, "w", encoding="utf-8").write(src)
    env = dict(os.environ, PYTHONIOENCODING="utf-8")
    r = subprocess.run([sys.executable, tmp], capture_output=True, text=True,
                       env=env, encoding="utf-8", errors="replace")
    os.remove(tmp)
    if r.returncode:
        sys.exit(u"ARRET -- %s :\n%s%s" % (nom, r.stdout or "", r.stderr or ""))
    dire(u"  rejoue : %-11s%s" % (nom, u"  (moitie JS seule)" if sans_css else u""))


rejoue("p-brancher", False)   # ne touche que le JS
rejoue("p-carte2", True)
rejoue("p-relance", True)


# ------------------------------------------------------- 3. ce qu'on a obtenu
for f in FICHIERS:
    s = io.open(os.path.join(DEPOT, f.replace("/", "\\")), encoding="utf-8").read()
    absents = [n for n in ("RE_TENU", "poseDesClics", "desSignaleGabarit", "desElargit")
               if n in s]
    dire(u"  %s : %d lignes%s" % (f.split("/")[-2], s.count("\n") + 1,
         (u"  -- RESTE : " + ", ".join(absents)) if absents else u"  -- rien de la chaine cassee"))
