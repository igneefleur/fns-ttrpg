# -*- coding: utf-8 -*-
"""Tout ce que l'extension pose DANS Roll20 herite de la police de Roll20."""
import io

F = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\overlay.css"
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


PAVE = u"""/* LA POLICE EST CELLE DE ROLL20, ET ON NE LA NOMME PAS.
 *
 * Tout ce que ce fichier habille est posé DANS la page de Roll20 : la carte de
 * dés du tchat, le panneau de Camp, la boîte de création. Ces éléments héritent
 * donc naturellement de la police de leur hôte, et `font-family: inherit` suffit
 * à les mettre à la sienne — non pas une police qui lui ressemble, LA sienne,
 * quelle qu'elle soit et quoi qu'elle devienne.
 *
 * POURQUOI L'HÉRITAGE PLUTÔT QUE LE NOM. Nommer une pile de polices, c'est
 * recopier une décision qui appartient à Roll20 : le jour où ils changent — et
 * ils l'ont déjà fait — la copie ment, sans que rien ne le signale. L'héritage
 * ne peut pas mentir. Il ne demande aucune veille, aucun paquet re-signé, et il
 * vaut pour les deux thèmes de Roll20 comme pour les feuilles communautaires qui
 * imposent la leur.
 *
 * CE QU'ON PERD, et c'est assumé : Alegreya et Cinzel, les deux polices du livre
 * Outward, ne paraissent plus dans le tchat. Une carte qui parle une autre langue
 * typographique que la conversation où elle s'insère se lit comme un corps
 * étranger — c'est joli et c'est faux. Elles restent le livre ; le tchat reste
 * Roll20.
 *
 * CE QUI RESTE ÉCRIT ICI : la TAILLE, la GRAISSE et l'INTERLETTRAGE. Ce sont des
 * grandeurs de mise en page, pas d'identité, et il faut les tenir pour que la
 * carte garde sa hiérarchie — un titre plus petit que son corps ne devient pas
 * juste parce que la police est la bonne. */

"""

# le pavé, en tête du premier bloc concerné
rem(u"""  font: 13px/1.35 'Alegreya', 'EB Garamond', Garamond, 'Times New Roman', serif;""",
    PAVE.rstrip("\n") + u"""
  font: 13px/1.35 inherit;
  font-family: inherit;""",
    u"le panneau hérite")

REMPLACEMENTS = [
    (u"  font-family: 'Cinzel', 'Alegreya', Garamond, 'Times New Roman', serif;\n"
     u"  font-weight: 700; font-size: 12px; letter-spacing: .06em; color: var(--ink-2);",
     u"  font-family: inherit;\n"
     u"  font-weight: 700; font-size: 12px; letter-spacing: .06em; color: var(--ink-2);",
     u"le titre du panneau hérite"),
    (u"  font: 700 13px/1 'Alegreya', Garamond, 'Times New Roman', serif, sans-serif;",
     u"  font: 700 13px/1 inherit;\n  font-family: inherit;",
     u"les boutons du panneau héritent"),
    (u"  font: 14px/1.5 'Alegreya', 'EB Garamond', Garamond, 'Times New Roman', serif;",
     u"  font: 14px/1.5 inherit;\n  font-family: inherit;",
     u"la boîte de création hérite"),
    (u"  font-family: 'Cinzel', 'Alegreya', Garamond, 'Times New Roman', serif;\n"
     u"  font-weight: 700; font-size: 17px; letter-spacing: .05em; color: var(--ink-2);",
     u"  font-family: inherit;\n"
     u"  font-weight: 700; font-size: 17px; letter-spacing: .05em; color: var(--ink-2);",
     u"le titre de création hérite"),
    (u"  font: 700 14px/1.2 'Alegreya', 'EB Garamond', Garamond, 'Times New Roman', serif;",
     u"  font: 700 14px/1.2 inherit;\n  font-family: inherit;",
     u"le bouton de création hérite"),
    (u"  font-family: 'Alegreya', 'EB Garamond', Garamond, 'Times New Roman', serif;\n"
     u"  color: var(--ink);",
     u"  font-family: inherit;\n  color: var(--ink);",
     u"la carte de dés hérite"),
    (u"  font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;\n"
     u"  font-size: 12px; letter-spacing: .06em; color: var(--vert);",
     u"  font-family: inherit;\n"
     u"  font-size: 12px; letter-spacing: .06em; color: var(--vert);",
     u"le titre de la carte hérite"),
    (u"  font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;\n"
     u"  font-size: 15px; line-height: 1; color: #392f1c;",
     u"  font-family: inherit;\n"
     u"  font-size: 15px; line-height: 1; color: #392f1c;",
     u"le chiffre du jeton hérite"),
    (u"  font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;\n"
     u"  font-size: 15px; color: var(--ink);",
     u"  font-family: inherit;\n"
     u"  font-size: 15px; color: var(--ink);",
     u"les chiffres sous les dés héritent"),
    (u"  font-family: 'Cinzel', Garamond, Georgia, serif;\n"
     u"  font-size: 10px; letter-spacing: .04em;",
     u"  font-family: inherit;\n"
     u"  font-size: 10px; letter-spacing: .04em;",
     u"le bouton « re-animer » hérite"),
]
for a, b, nom in REMPLACEMENTS:
    rem(a, b, nom)

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  overlay.css : tout hérite de Roll20")

# ---------------------------------------------------------------- des3d.css
G = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\des3d.css"
t = io.open(G, encoding="utf-8", newline="").read()
a = u"""  font-family:
    "Bahnschrift",       /* Windows : digitalisation de la DIN 1451, chiffres
                            carrés, graisse duplexée. Le meilleur choix. */
    "DIN Alternate",     /* macOS : l'équivalent le plus proche */
    "Segoe UI Semibold", "Segoe UI",
    "Helvetica Neue", "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
  font-variant-numeric: lining-nums tabular-nums;"""
b = u"""  /* LE CHIFFRE PREND LA POLICE DE ROLL20, comme tout le reste de ce que
     l'extension pose dans sa page. Il portait une grotesque industrielle choisie
     pour ses chiffres carrés — la DIN — et c'était le meilleur choix DANS
     L'ABSOLU ; ce n'est pas le bon ICI. Un dé qui écrit ses chiffres dans une
     police que la conversation n'emploie nulle part se lit comme une image
     collée, et l'écart se voit d'autant plus que le chiffre est gros.
     `font-variant-numeric` reste, et il fait le vrai travail : chiffres
     bas-de-casse interdits, chasse fixe. Une police d'interface qui donnerait un
     « 1 » plus étroit qu'un « 8 » ferait danser les dés d'une valeur à l'autre. */
  font-family: inherit;
  font-variant-numeric: lining-nums tabular-nums;"""
assert t.count(a) == 1, "ancre des3d.css"
io.open(G, "w", encoding="utf-8", newline="").write(t.replace(a, b))
print("  des3d.css : le chiffre hérite de Roll20")
