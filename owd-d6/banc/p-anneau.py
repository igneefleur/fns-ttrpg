# -*- coding: utf-8 -*-
"""L'ANNEAU DE SELECTION SE DESSINE SUR LA CIBLE, ET NON SOUS LE DE.

LE DEFAUT, ET IL EXPLIQUE « je n'ai jamais pu selectionner ». L'anneau etait une
`box-shadow` posee sur le BOUTON. Une box-shadow se peint avec le fond de
l'element, c'est-a-dire AVANT ses enfants — donc SOUS eux. Or la boite du bouton
est celle de la scene, 46 x 27 px, tandis que le de qu'elle contient en occupe
46 x 46 et deborde par le haut comme par le bas. L'anneau tombait donc
integralement derriere le de : il ne restait a voir qu'un liseret de deux pixels
sur les cotes.

CE QUI VEUT DIRE QUE LA SELECTION MARCHAIT. Le clic portait, `aria-pressed`
basculait, « relancer » s'allumait dans le pied — mais le de, lui, ne montrait
rien. On ne pouvait pas choisir un de PARCE QU'ON NE VOYAIT PAS qu'on l'avait
choisi ; ce n'etait pas une panne d'evenement, c'etait une panne d'affichage. Et
c'est pour ca que trois hypotheses sur le hit-test ont toutes echoue : elles
cherchaient un clic perdu qui n'etait jamais perdu.

LE REMEDE TIENT AU MEME ENDROIT QUE LA CIBLE. Le `::after` pose au patch
precedent est le carre circonscrit — il a exactement la taille du de ET se peint
PAR-DESSUS lui, puisqu'un pseudo-element positionne vient apres le contenu. On y
porte donc l'anneau, en `inset` pour qu'il se trace a l'interieur.

ET UN SURVOL, qui manquait : rien ne disait qu'un de se clique. Le pied a ses
trois boutons qui ont l'air de boutons ; un de n'a l'air que d'un de.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()

a = u""".owd-de-choix:focus-visible { outline: 2px solid var(--vert); outline-offset: 2px; }
.owd-de-choix[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--vert), 0 0 0 5px rgb(70 84 59 / .22);
  transform: translateY(2px) scale(.94);
}
.owd-des.owd-nuit .owd-de-choix[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--vert), 0 0 0 5px rgb(255 255 255 / .10);
}"""

b = u""".owd-de-choix:focus-visible { outline: 2px solid var(--vert); outline-offset: 2px; }

/* L'ANNEAU SE DESSINE SUR LA CIBLE, ET NON SOUS LE DÉ — c'est le défaut qui
   rendait la sélection invisible, et il a coûté trois hypothèses fausses sur le
   hit-test avant d'être vu.
   UNE `box-shadow` SE PEINT AVEC LE FOND DE L'ÉLÉMENT, donc AVANT ses enfants,
   donc SOUS eux. La boîte du bouton est celle de la scène — 46 × 27 px — quand
   le dé qu'elle contient en occupe 46 × 46 et déborde en haut comme en bas.
   L'anneau tombait intégralement derrière le dé : il n'en restait qu'un liseré
   de deux pixels sur les côtés.
   LA SÉLECTION FONCTIONNAIT DONC DÉJÀ. Le clic portait, `aria-pressed`
   basculait, « relancer » s'allumait — mais le dé ne montrait rien. On ne
   pouvait pas choisir un dé parce qu'on ne VOYAIT pas qu'on l'avait choisi.
   LA CIBLE, ELLE, EST AU BON ENDROIT : carré circonscrit, exactement la taille
   du dé, et peinte PAR-DESSUS lui puisqu'un pseudo-élément positionné vient
   après le contenu. L'anneau s'y trace en `inset`. */
.owd-de-choix::after {
  border-radius: 12px;
  transition: box-shadow .12s, background-color .12s;
}

/* LE SURVOL MANQUAIT, et il manquait beaucoup : les trois boutons du pied ont
   l'air de boutons, un dé n'a l'air que d'un dé. Rien ne disait qu'il se
   clique. */
.owd-de-choix:hover::after { box-shadow: inset 0 0 0 2px rgb(70 84 59 / .40); }
.owd-de-choix[aria-pressed="true"]::after {
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 3px rgb(70 84 59 / .22);
  background-color: rgb(70 84 59 / .12);
}
/* le dé s'enfonce un peu : la pression se sent, en plus de se voir */
.owd-de-choix[aria-pressed="true"] { transform: translateY(1px) scale(.96); }

.owd-des.owd-nuit .owd-de-choix:hover::after {
  box-shadow: inset 0 0 0 2px rgb(255 255 255 / .34);
}
.owd-des.owd-nuit .owd-de-choix[aria-pressed="true"]::after {
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 3px rgb(255 255 255 / .14);
  background-color: rgb(255 255 255 / .08);
}"""

assert t.count(a) == 1, u"ARRET -- l'anneau"
t = t.replace(a, b)

a2 = u"  .owd-de-choix { transition: none !important; }"
b2 = u"""  .owd-de-choix, .owd-de-choix::after { transition: none !important; }"""
assert t.count(a2) == 1, u"ARRET -- moins de mouvement"
t = t.replace(a2, b2)

io.open(G, "w", encoding="utf-8", newline="").write(t)
print(u"  overlay.css : l'anneau passe sur la cible, et le survol arrive")

# ------------------------------------------------------------------- le JS
for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, u"ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # UN MOT AU PREMIER CLIC, UNE SEULE FOIS. Trois hypotheses ont ete faites sur
    # ce clic sans jamais savoir s'il arrivait. Cette ligne repond en une seconde
    # a la seule question qui comptait — et elle aurait evite les trois.
    rem(u"""            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();""",
        u"""            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();
            if (!desClicDit) {
              desClicDit = true;
              desDit("premier clic sur un dé : il répond, sélection " +
                     (choisis[k] ? "posée" : "retirée"));
            }""",
        u"le premier clic sur un dé se dit")

    rem(u"""  var desPosees = 0;                    // combien de cartes ont été rhabillées""",
        u"""  var desPosees = 0;                    // combien de cartes ont été rhabillées
  var desClicDit = false;               // le premier clic sur un dé se dit, une fois""",
        u"le drapeau du premier clic")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : le premier clic sur un dé se signale" % mode)
