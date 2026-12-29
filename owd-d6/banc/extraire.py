# -*- coding: utf-8 -*-
"""Extrait le MOTEUR de d6.html : les blocs nommes, commentaires compris.

La page de demonstration reste dehors — commandes, controles, plateau. Ce qui
sort d'ici est le code VERIFIE, a l'identique : rien n'est retranscrit a la
main, donc rien ne peut deriver de ce que les 34 controles ont eprouve.
"""
import io
import os
import re
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(ICI), "d6.html")

# ---------------------------------------------------------------- ce qu'on garde
GARDE = """
TAU DEG borne borne01 courbe scal norme unitaire somme difference vectoriel
qAxe qProduit qConjugue qNormalise qSlerp qMatrice qDeMatrice matrice3dCss
versSrgb oklch contraste
alea entre entier axeAleatoire
matriceFace decoupeFace PERSPECTIVE
PHI sommetsTetraedre sommetsCube sommetsOctaedre sommetsDodecaedre sommetsIcosaedre
trapezoedreDe rayonInscritVu rondeursDuD10 sommetsTrapezoedre
cleNombre planDe facesDe ranger construireSolide appuiDe SOLIDES ORDRE_SOLIDES
construireSolides
LUMIERE BANDE clarteDe
versLineaire oklchDeHex deborde chromaA chromaTenable ENCRE_CLAIR_L ENCRE_SOMBRE_MAX
planchierEncre encrePour construirePalette COULEURS_DES PALETTES paletteDe poserPalette
TON_CELLULES construireTons tonIndex
cacheTons eclairer
REPOS_RX REPOS_RY reposDe poserLesFaces souleve poseFinale
MONTEE ATTERRIR REBONDS CULBUTE_MS CULBUTE_TOURS FROTTEMENT DEVIATION
DEVIATION_RAPPORT PERTE_CHOC TRANSITION SOUS_SEGMENTS SANS_MOUVEMENT_MS
MONDE_ENTREE MONDE_SORTIE enveloppeMonde IDENTITE
COUPS BAS axeDeCoup SOULEVEMENT hauteurAuSol soulevement tourner
CIRCUITS axeSigne cleRotation POSES construirePoses poseLaPlusProche
preparerMarche circuitVers
HESITATION_DEBUT HESITATION_FIN BASCULE_MS loiHoraire angleBascule
ecrasementAuContact preparerCulbute preparerLancer assise evaluer
px mil rendre
""".split()


def blocs(src):
    """Decoupe le script en blocs de premier niveau, commentaire de tete inclus."""
    debuts = []
    for m in re.finditer(r"^(?:function\s+([A-Za-z_$][\w$]*)|var\s+([A-Za-z_$][\w$]*))",
                         src, re.M):
        debuts.append((m.start(), m.group(1) or m.group(2)))
    out = []
    for k, (i, nom) in enumerate(debuts):
        j = debuts[k + 1][0] if k + 1 < len(debuts) else len(src)
        out.append([nom, i, j, src[i:j]])

    # Le commentaire qui PRECEDE une declaration se retrouve a la fin du bloc
    # d'avant : on le lui rend. On remonte tant que la queue du bloc n'est faite
    # que de commentaires et de blanc.
    for k in range(len(out) - 1, 0, -1):
        corps = out[k - 1][3]
        coupe = len(corps)
        while True:
            reste = corps[:coupe]
            m = None
            for mm in re.finditer(r"(?m)^[ \t]*(/\*|//)", reste):
                m = mm
            if m is None:
                break
            queue = reste[m.start():]
            # la queue est-elle UNIQUEMENT du commentaire et du blanc ?
            sansCom = re.sub(r"/\*.*?\*/", "", queue, flags=re.S)
            sansCom = re.sub(r"(?m)//.*$", "", sansCom)
            if sansCom.strip():
                break
            coupe = m.start()
        if coupe < len(corps):
            out[k][3] = corps[coupe:] + out[k][3]
            out[k - 1][3] = corps[:coupe]
    return out


def main():
    h = io.open(SRC, encoding="utf-8").read()
    i = h.rindex("<script>")
    j = h.rindex("</script>")
    src = h[i + 8:j]

    bs = blocs(src)
    connus = set(b[0] for b in bs)
    manquants = [n for n in GARDE if n not in connus]
    if manquants:
        sys.exit("ARRET -- noms introuvables : " + " ".join(manquants))

    voulus = set(GARDE)
    gardes = [b for b in bs if b[0] in voulus]
    # l'ordre de la source est l'ordre des dependances : on ne le touche pas
    corps = "".join(b[3] for b in gardes)

    lignes = corps.count("\n")
    print("  %d blocs gardes sur %d, %d lignes sur %d"
          % (len(gardes), len(bs), lignes, src.count("\n")))
    jetes = [b[0] for b in bs if b[0] not in voulus]
    print("  jetes : " + " ".join(jetes))
    io.open(os.path.join(ICI, "_moteur.js"), "w", encoding="utf-8").write(corps)
    print("  -> banc/_moteur.js")


main()
