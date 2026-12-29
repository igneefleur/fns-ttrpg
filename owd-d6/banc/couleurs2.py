# -*- coding: utf-8 -*-
"""Les douze couleurs, VIVES — teintes calees sur le lanceur de des de Google.

Le modele a change : la saturation n'est plus commune a toute la gamme, elle
suit la clarte. Une couleur peut donc etre prise a la POINTE du gamut, la ou
elle est la plus vive, sans que la face d'ombre la fasse deborder.
"""
import io
import math
import os
import random
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
src = io.open(os.path.join(ICI, "couleurs.py"), encoding="utf-8").read()
src = src[:src.index("# ============================================================== la proposition")]
G = {}
exec(compile(src, "couleurs", "exec"), G)
oklch_rgb, rgb_oklab, de_hexe, oklch_de_hexe = (
    G["oklch_rgb"], G["rgb_oklab"], G["de_hexe"], G["oklch_de_hexe"])
gam, contraste, encre_pour, gamme, ecart = (
    G["gam"], G["contraste"], G["encre_pour"], G["gamme"], G["ecart"])


def dedans(L, C, H):
    return all(-1e-4 <= x <= 1 + 1e-4 for x in oklch_rgb(L, C, H))


def chroma_max(L, H):
    """La plus forte saturation qui tienne a cette clarte — le meme calcul que
    `chromaA` du moteur, au meme nombre de tours de dichotomie."""
    if dedans(L, 0.40, H):
        return 0.40
    lo, hi = 0.0, 0.40
    for _ in range(24):
        m = (lo + hi) / 2
        if dedans(L, m, H): lo = m
        else: hi = m
    return lo


def hexe(L, H):
    C = chroma_max(L, H)
    r, g, b = oklch_rgb(L, C, H)
    return "#%02X%02X%02X" % tuple(
        max(0, min(255, round(gam(max(0.0, min(1.0, x))) * 255))) for x in (r, g, b)), C


# ---------------------------------------------------------------- la reference
# Le lanceur de des de Google : vert, cyan, violet, rose, rouge, orange. On ne
# copie pas les hexadecimaux — leur fond est sombre et le notre change — mais
# les TEINTES, qui sont l'identite de la couleur.
# LE VIOLET VA AU d20, ET NON AU d8 comme chez Google. Deux consignes se
# rencontrent la : les couleurs vives du lanceur de Google, et le d20 qui doit
# porter la couleur du d20 du logo Roll20 — un violet, #702C91, de teinte 312,5°.
# Le violet de Google est a 303,9°, soit huit degres : c'est la meme couleur.
# On garde donc les six teintes de la reference et on echange leurs places, ce
# qui satisfait les deux demandes sans en trahir aucune.
REF = [
    ("d4",  "#34A853", "vert"),
    ("d6",  "#26C6DA", "cyan"),
    ("d8",  "#FA7B17", "orange"),
    ("d10", "#F5399C", "rose"),
    ("d12", "#EA4335", "rouge"),
    ("d20", "#A142F4", "violet Roll20"),
]
TEINTES = [(n, oklch_de_hexe(h)[2], m) for n, h, m in REF]

print("  TEINTES DE LA RÉFÉRENCE")
for n, H, m in TEINTES:
    print("    %-4s %-8s H = %6.1f°   (%s)" % (n, m, H, dict((a, b) for a, b, c in REF)[n]))

# ------------------------------------------ le choix des clartes, par recherche
# JOUR : au-dessus de 0,56, sinon le noir ne tient plus ses 4,5 : 1.
# NUIT : au-dessous de 0,568, sinon le blanc ne les tient plus.
# Entre les deux, on cherche ce qui separe le mieux les six — y compris pour un
# daltonien, ou seule la clarte subsiste comme axe.
def palette(Lj, Ln):
    return [(n, hexe(lj, H)[0], hexe(ln, H)[0])
            for (n, H, m), lj, ln in zip(TEINTES, Lj, Ln)]


def note(Lj, Ln):
    p = palette(Lj, Ln)
    pire = 9
    for col in (1, 2):
        for mode in (None, "prot", "deut"):
            for i in range(len(p)):
                for j in range(i + 1, len(p)):
                    pire = min(pire, ecart(p[i][col], p[j][col], mode))
    return pire


random.seed(11)
BJ = [0.70] * 6
BN = [0.52] * 6
best = note(BJ, BN)
for _ in range(6000):
    i = random.randrange(6)
    j2, n2 = list(BJ), list(BN)
    if random.random() < 0.5:
        j2[i] = max(0.585, min(0.86, j2[i] + random.uniform(-0.06, 0.06)))
    else:
        n2[i] = max(0.40, min(0.560, n2[i] + random.uniform(-0.06, 0.06)))
    v = note(j2, n2)
    if v > best:
        best, BJ, BN = v, j2, n2

table = []
for (nom, H, mot), lj, ln in zip(TEINTES, BJ, BN):
    hj, Cj = hexe(lj, H)
    hn, Cn = hexe(ln, H)
    table.append((nom, mot, H, lj, hj, Cj, ln, hn, Cn))

print()
print("  LES DOUZE COULEURS")
print("  %-5s %-8s %6s   %-9s %-5s %-6s %-6s   %-9s %-5s %-6s %-6s"
      % ("dé", "teinte", "H", "JOUR", "L", "chroma", "encre", "NUIT", "L", "chroma", "encre"))
mal = []
for nom, mot, H, lj, hj, Cj, ln, hn, Cn in table:
    ej, en = encre_pour(lj), encre_pour(ln)
    if ej > 0.5: mal.append(nom + " : encre de JOUR claire")
    if en < 0.5: mal.append(nom + " : encre de NUIT sombre")
    if contraste(lj, ej) < 4.5: mal.append(nom + " jour : chiffre sous 4,5:1")
    if contraste(ln, en) < 4.5: mal.append(nom + " nuit : chiffre sous 4,5:1")
    print("  %-5s %-8s %6.1f   %-9s %.3f %.3f  %-6.2f   %-9s %.3f %.3f  %-6.2f"
          % (nom, mot, H, hj, lj, Cj, ej, hn, ln, Cn, en))

print()
print("  VIVACITÉ — saturation de la face lue, et de la plus sombre")
for nom, mot, H, lj, hj, Cj, ln, hn, Cn in table:
    bj, bn = gamme(lj), gamme(ln)
    print("    %-5s jour %.3f → %.3f   nuit %.3f → %.3f"
          % (nom, Cj, chroma_max(bj[0], H), Cn, chroma_max(bn[0], H)))

print()
print("  DISTINCTION ENTRE DÉS (distance OKLab, même mode)")
for mode, nm in ((None, "vision normale"), ("prot", "protanopie"), ("deut", "deutéranopie")):
    for col, nc in ((4, "jour"), (7, "nuit")):
        pire, ou = 9, ""
        for i in range(len(table)):
            for j in range(i + 1, len(table)):
                d = ecart(table[i][col], table[j][col], mode)
                if d < pire: pire, ou = d, table[i][0] + "/" + table[j][0]
        if pire < 0.040: mal.append("%s %s : %s trop proches (%.3f)" % (nm, nc, ou, pire))
        print("    %-16s %-5s  plus proche : %-9s %.3f  %s"
              % (nm, nc, ou, pire, "ok " if pire >= 0.040 else "FAIBLE"))

print()
print("  MÊME DÉ, DEUX MODES : écart de teinte")
pireH = 0
for nom, mot, H, lj, hj, Cj, ln, hn, Cn in table:
    a, b = oklch_de_hexe(hj)[2], oklch_de_hexe(hn)[2]
    d = abs((a - b + 180) % 360 - 180)
    pireH = max(pireH, d)
    print("    %-5s %6.1f° / %6.1f°  écart %.1f°" % (nom, a, b, d))
if pireH > 6: mal.append("une teinte dérive de plus de 6° (%.1f°)" % pireH)

print()
if mal:
    print("  À REVOIR :")
    for m in mal: print("    - " + m)
else:
    print("  aucune contrainte enfreinte")

print()
print("var COULEURS_DES = {")
for nom, mot, H, lj, hj, Cj, ln, hn, Cn in table:
    virg = "," if nom != "d20" else " "
    print('  %-4s: { jour: "%s", nuit: "%s" }%s  /* %s */' % (nom, hj, hn, virg, mot))
print("};")
