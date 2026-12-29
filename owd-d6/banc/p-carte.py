# -*- coding: utf-8 -*-
"""La carte du tchat accueille le de en volume a la place du cube a points."""
import io
import os

F = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\overlay.css"
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ---- la boîte du dé ne dimensionne plus rien : la scène le fait ------------
rem(u"""/* ---- la scène et le cube ----
   LA SCÈNE PORTE LA PERSPECTIVE, LE CUBE PORTE LA ROTATION. Les séparer n'est
   pas un raffinement : une perspective posée sur l'élément qui tourne tournerait
   avec lui, et le dé s'aplatirait à mi-culbute. */
.owd-de {
  position: relative;
  width: 44px; height: 44px;
  perspective: 320px;
  flex: 0 0 auto;
}""",
u"""/* ---- la place du dé dans la carte ----
   LA BOÎTE NE DIMENSIONNE PLUS RIEN, et c'est le changement. Elle portait la
   taille et la perspective du cube à points ; le dé en volume les porte
   lui-même, et il le doit — sa hauteur vaut deux APOTHÈMES, une grandeur qui
   change d'un solide à l'autre, qu'aucune règle écrite ici ne saurait deviner.
   Un d4 et un d20 de même rayon n'ont pas la même hauteur de boîte.
   Reste l'alignement : les dés se posent sur une même ligne de sol, donc par le
   BAS, jamais par leur milieu. */
.owd-de {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  align-items: flex-end;
}

/* L'or du livre quand le dé montre son maximum, un ton éteint sur le 1. Ni l'un
   ni l'autre ne dit « réussite » ou « échec » : un dé d'action ne réussit rien
   tout seul, c'est le seuil du geste qui en décide.
   CE N'EST PLUS LA FACE QU'ON TEINTE, c'est la lumière autour. La couleur d'une
   face vient maintenant du moteur, qui la calcule à partir d'une seule teinte
   pour tout le plateau : la reprendre ici, dé par dé, obligerait à refaire toute
   la gamme de clarté à chaque dé. Un halo derrière la scène dit la même chose et
   ne touche à rien. */
.owd-de-haut { filter: drop-shadow(0 0 7px rgba(196, 154, 58, .55)); }
.owd-de-bas { opacity: .82; }""",
    u"la boîte du dé laisse la scène décider")

# ---- les règles du cube à points s'en vont ---------------------------------
i = s.index(u"/* L'or du livre quand le dé montre son maximum")
j = s.index(u"/* LE JETON :")
# on ne garde que ce qui suit : tout le pavé cube/nuit disparait
s = s[:i] + s[j:]
print("    - les règles du cube à points, retirées")

rem(u"""/* LE JETON : tout ce qui n'est pas un d6 aujourd'hui. Il porte son chiffre et ne
   prétend à aucune forme — mieux vaut avouer qu'on ne sait pas encore dessiner
   ce dé-là que faire passer un cube pour un d20. */
.owd-de-jeton .owd-cube {""",
u"""/* LE JETON : ce que le moteur ne sait pas dessiner — une SOMME (« [[2d6]] » ne
   rend qu'un résultat au tchat), un jet modifié, un d100. Il porte son chiffre et
   ne prétend à aucune forme : mieux vaut avouer qu'on ne sait pas dessiner ce
   dé-là que faire passer un cube pour un d100.
   C'est lui, désormais, qui porte la taille et la perspective que la boîte
   portait pour tout le monde du temps du cube à points. */
.owd-de-jeton {
  width: 44px; height: 44px;
  perspective: 320px;
}
.owd-de-jeton .owd-cube {
  position: absolute; inset: 0;
  transform-style: preserve-3d;
  will-change: transform;""",
    u"le jeton porte sa propre taille")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  overlay.css récrit")
