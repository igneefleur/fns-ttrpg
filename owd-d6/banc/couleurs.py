# -*- coding: utf-8 -*-
"""Les douze couleurs des des, calculees et EPROUVEES.

Aucune n'est choisie a l'oeil : on fixe une teinte par type de de, une clarte
par mode, et le script rabat la saturation dans le gamut sRVB puis verifie
tout ce qui doit tenir. Ce qui ne tient pas est dit, pas force.
"""
import math

# ----------------------------------------------------------------- conversions
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def gam(v): return 12.92 * v if v <= 0.0031308 else 1.055 * (v ** (1 / 2.4)) - 0.055


def oklch_rgb(L, C, H):
    h = math.radians(H)
    a, b = C * math.cos(h), C * math.sin(h)
    l_, m_, s_ = L + 0.3963377774 * a + 0.2158037573 * b, \
                 L - 0.1055613458 * a - 0.0638541728 * b, \
                 L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)


def rgb_oklab(r, g, b):
    r, g, b = lin(r), lin(g), lin(b)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def hexe_de(L, C, H):
    """Rabat la saturation jusqu'a tenir dans sRVB, puis rend l'hexadecimal."""
    def dedans(c):
        return all(-1e-9 <= x <= 1 + 1e-9 for x in oklch_rgb(L, c, H))
    if not dedans(C):
        lo, hi = 0.0, C
        for _ in range(60):
            m = (lo + hi) / 2
            if dedans(m): lo = m
            else: hi = m
        C = lo
    r, g, b = oklch_rgb(L, C, H)
    return "#%02X%02X%02X" % tuple(
        max(0, min(255, round(gam(max(0.0, min(1.0, x))) * 255))) for x in (r, g, b)), C


def de_hexe(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def oklch_de_hexe(h):
    L, a, b = rgb_oklab(*de_hexe(h))
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


# --------------------------------------------------- le modele d'eclairage
BANDE = 0.415
def gamme(Lmax):
    return max(0.05, Lmax - BANDE), Lmax


def contraste(L1, L2):
    """WCAG, avec Y ~ L^3 : c'est l'approximation que la page emploie."""
    a, b = max(L1, L2) ** 3, min(L1, L2) ** 3
    return (a + 0.05) / (b + 0.05)


def encre_pour(Lmax):
    """Le choix d'encre du moteur, reproduit a l'identique."""
    for k in range(20, 1, -1):
        if contraste(Lmax, k / 100) >= 4.5:
            return k / 100
    return 1.00 if contraste(Lmax, 1.00) > contraste(Lmax, 0.02) else 0.02


# ------------------------------------------------------------- daltonismes
def simule(rgb, mode):
    """Brettel-Vienot-Mollon, matrices usuelles, en lineaire."""
    r, g, b = (lin(x) for x in rgb)
    if mode == "prot":
        M = ((0.1121, 0.8853, -0.0005), (0.1127, 0.8897, -0.0001), (0.0045, 0.0085, 1.0000))
    else:  # deuteranopie
        M = ((0.2920, 0.7054, -0.0003), (0.2934, 0.7089, 0.0000), (-0.0209, 0.0270, 0.9931))
    o = [sum(M[i][j] * (r, g, b)[j] for j in range(3)) for i in range(3)]
    return tuple(gam(max(0.0, min(1.0, x))) for x in o)


def ecart(h1, h2, mode=None):
    a, b = de_hexe(h1), de_hexe(h2)
    if mode:
        a, b = simule(a, mode), simule(b, mode)
    la = rgb_oklab(*a); lb = rgb_oklab(*b)
    return math.dist(la, lb)


# ============================================================== la proposition
#
# LE d20 SUIT LE LOGO ROLL20, dont le de est un degrade violet -> rose
# (#792696 -> #F60087) en variante claire, et un aplat violet #702C91 en
# variante sombre. C'est ce violet-la qu'on reprend : c'est le seul APLAT que
# Roll20 publie pour son de, et c'est un jeton nomme de leur systeme de design
# (--color-secondary-base). Sa teinte OKLCH sert de teinte au d20.
ROLL20_VIOLET = "#702C91"
H20 = oklch_de_hexe(ROLL20_VIOLET)[2]

# Les six teintes, ecartees sur le cercle et choisies pour rester distinctes
# sous protanopie et deuteranopie — c'est la contrainte qui commande, pas le
# gout : deux teintes voisines en rouge/vert deviennent la meme couleur.
TYPES = [
    ("d4",  145.0, "vert"),
    ("d6",   85.0, "sable"),
    ("d8",  245.0, "bleu"),
    ("d10", H20,   "violet Roll20"),
    ("d12", 195.0, "turquoise"),
    ("d20",  35.0, "cuivre"),
]

# On veut le VIOLET pour le d20 ; on echange donc d10 et d20.
TYPES = [
    ("d4",  145.0, "vert"),
    ("d6",   85.0, "sable"),
    ("d8",  245.0, "bleu"),
    ("d10", 195.0, "turquoise"),
    ("d12",  35.0, "cuivre"),
    ("d20", H20,   "violet du logo Roll20"),
]

# LES CLARTES SONT ETAGEES PAR DE, ET CE N'EST PAS DECORATIF. Six teintes ne
# restent pas separables sous protanopie ET deuteranopie : le vert et le cuivre
# s'effondrent l'un sur l'autre, le bleu et le violet aussi. La clarte, elle,
# survit aux deux — c'est le seul axe qui ne depend d'aucun cone. On l'etage donc,
# et les valeurs ci-dessous sortent d'une recherche qui maximise la plus petite
# distance entre deux des, sur les trois visions et les deux modes a la fois.
# Elle plafonne a 0,045 : six categories, c'est beaucoup pour ce qui reste de
# gamme a un daltonien. On l'accepte parce que la couleur n'est pas le seul
# indice — la FORME dit deja quel de c'est, et l'etiquette le redit en toutes
# lettres. Un indice redondant a le droit d'etre faible.
CLARTE = {
    "d4":  (0.779, 0.443),
    "d6":  (0.854, 0.478),
    "d8":  (0.893, 0.535),
    "d10": (0.783, 0.486),
    "d12": (0.820, 0.486),
    "d20": (0.760, 0.475),
}
C_JOUR, C_NUIT = 0.110, 0.110
NEUTRE = 0.030          # le d6 reste un sable, pas une couleur

table = []
for nom, H, mot in TYPES:
    cj = NEUTRE if nom == "d6" else C_JOUR
    cn = NEUTRE if nom == "d6" else C_NUIT
    Lj, Ln = CLARTE[nom]
    hj, Cj = hexe_de(Lj, cj, H)
    hn, Cn = hexe_de(Ln, cn, H)
    table.append((nom, mot, H, hj, Cj, hn, Cn))

print("  LES DOUZE COULEURS")
print("  %-5s %-22s %6s   %-9s %-6s %-7s   %-9s %-6s %-7s"
      % ("dé", "teinte", "H", "JOUR", "chroma", "encre", "NUIT", "chroma", "encre"))
mal = []
for nom, mot, H, hj, Cj, hn, Cn in table:
    Lj, Ln = CLARTE[nom]
    ej, en = encre_pour(Lj), encre_pour(Ln)
    if ej > 0.5: mal.append(nom + " : encre de JOUR claire")
    if en < 0.5: mal.append(nom + " : encre de NUIT sombre")
    if contraste(Lj, ej) < 4.5: mal.append(nom + " jour : chiffre sous 4,5:1")
    if contraste(Ln, en) < 4.5: mal.append(nom + " nuit : chiffre sous 4,5:1")
    print("  %-5s %-22s %6.1f   %-9s %.3f  %-7.2f   %-9s %.3f  %-7.2f"
          % (nom, mot, H, hj, Cj, ej, hn, Cn, en))

print()
print("  CE QUI DOIT TENIR, PAR PALETTE")
for nom, mot, H, hj, Cj, hn, Cn in table:
    Lj, Ln = CLARTE[nom]
    ej, en = encre_pour(Lj), encre_pour(Ln)
    bj, bn = gamme(Lj), gamme(Ln)
    print("    %-5s jour %.3f–%.3f encre %.2f → %4.1f:1 / %4.1f:1   nuit %.3f–%.3f encre %.2f → %4.1f:1 / %4.1f:1"
          % (nom, bj[0], bj[1], ej, contraste(bj[1], ej), contraste(bj[0], ej),
             bn[0], bn[1], en, contraste(bn[1], en), contraste(bn[0], en)))
print()
print("  DISTINCTION ENTRE DÉS (distance OKLab, même mode)")
for mode, nomMode in ((None, "vision normale"), ("prot", "protanopie"), ("deut", "deutéranopie")):
    for col, nomCol in ((3, "jour"), (5, "nuit")):
        pire, ou = 9, ""
        for i in range(len(table)):
            for j in range(i + 1, len(table)):
                d = ecart(table[i][col], table[j][col], mode)
                if d < pire:
                    pire, ou = d, table[i][0] + "/" + table[j][0]
        etat = "ok " if pire >= 0.040 else "FAIBLE"
        if pire < 0.040: mal.append("%s %s : %s trop proches (%.3f)" % (nomMode, nomCol, ou, pire))
        print("    %-16s %-5s  plus proche : %-9s %.3f  %s" % (nomMode, nomCol, ou, pire, etat))

print()
print("  UN DÉ SE RECONNAÎT-IL D'UN MODE À L'AUTRE ? (écart de teinte, en degrés)")
pireH = 0
for nom, mot, H, hj, Cj, hn, Cn in table:
    a, b = oklch_de_hexe(hj)[2], oklch_de_hexe(hn)[2]
    d = abs((a - b + 180) % 360 - 180)
    pireH = max(pireH, d)
    print("    %-5s jour %6.1f°  nuit %6.1f°  écart %.1f°" % (nom, a, b, d))
if pireH > 6: mal.append("une teinte dérive de plus de 6° entre jour et nuit (%.1f°)" % pireH)

print()
if mal:
    print("  À REVOIR :")
    for m in mal: print("    - " + m)
else:
    print("  aucune contrainte enfreinte")

print()
print("var COULEURS_DES = {")
for nom, mot, H, hj, Cj, hn, Cn in table:
    print('  %-4s: { jour: "%s", nuit: "%s" },   /* %s */' % (nom, hj, hn, mot))
print("};")
