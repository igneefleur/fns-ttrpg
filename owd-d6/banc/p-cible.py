# -*- coding: utf-8 -*-
"""LE DE DEVIENT CLIQUABLE LA OU ON LE VOIT.

LE DEFAUT, MESURE ET PAS SUPPOSE. Le bouton d'un de fait 46 x 27 px : c'est la
boite de la SCENE, dont la hauteur vaut deux apothemes. Mais le solide est
inscrit dans une sphere de RAYON px et deborde donc sa scene d'une dizaine de
pixels en haut comme en bas — la feuille de style le dit deja, et c'est voulu :
la rogner couperait le de. Seulement la surface CLIQUABLE, elle, s'arretait a la
scene. On visait le de qu'on voit, on frappait le vide au-dessus.

LA CIBLE JUSTE EST LE CARRE CIRCONSCRIT. Quelle que soit sa rotation, le solide
tient dans le carre de deux rayons centre sur son centre — c'est la definition
meme de la sphere circonscrite. Et ce carre se derive de la largeur du bouton,
qui vaut DEJA deux rayons : un `padding-bottom` en pourcentage se resout sur la
LARGEUR du bloc contenant. Aucun nombre magique, et si DE_RAYON change un jour,
la cible suit toute seule.

POURQUOI UN PSEUDO-ELEMENT ET PAS DU PADDING. Agrandir le bouton par
`padding` + `margin` negatif est le remede habituel, mais la piste est une
`flex` avec `gap` : un `margin` negatif y rapproche vraiment les des, et
changerait la mise en page. Un `::after` absolu ne touche a rien — il n'est pas
une cible d'evenement lui-meme, donc le clic est attribue au BOUTON.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()

a = u""".owd-de-choix {
  padding: 0; border: 0; background: transparent;
  border-radius: 9px; cursor: pointer;
  display: flex; align-items: flex-end;
  transition: box-shadow .12s, transform .12s;
}"""
b = u""".owd-de-choix {
  padding: 0; border: 0; background: transparent;
  border-radius: 9px; cursor: pointer;
  display: flex; align-items: flex-end;
  transition: box-shadow .12s, transform .12s;

  /* pour la cible ci-dessous, qui se pose par rapport à lui */
  position: relative;
}

/* LA CIBLE DU CLIC, ET ELLE EST PLUS GRANDE QUE LE BOUTON.
   La boîte du bouton est celle de la SCÈNE : deux rayons de large, deux
   APOTHÈMES de haut. Or le solide est inscrit dans la sphère de deux rayons et
   déborde sa scène d'une dizaine de pixels en haut comme en bas — voir des3d.css,
   qui refuse exprès de le rogner. On visait donc le dé qu'on voit et l'on
   frappait le vide juste au-dessus : mesuré, 46 × 27 px de cliquable pour un dé
   qui en occupe 46 × 46.
   LE CARRÉ CIRCONSCRIT RÈGLE ÇA SANS UN SEUL NOMBRE ÉCRIT ICI. Quelle que soit
   sa rotation, le solide tient dans le carré de deux rayons centré sur son
   centre. Et la largeur du bouton VAUT déjà deux rayons : un `padding-bottom`
   en pourcentage se résout sur la LARGEUR du bloc contenant, donc `100 %` rend
   un carré. Si le rayon change, la cible suit.
   ELLE NE DÉBORDE PAS SUR LE VOISIN : elle a exactement la largeur du dé, et
   le pas de la piste ajoute encore son `gap`. Un clic ne peut pas cocher le
   mauvais dé. */
.owd-de-choix::after {
  content: "";
  position: absolute;
  left: 0; right: 0; top: 50%;
  height: 0; padding-bottom: 100%;
  transform: translateY(-50%);
}"""
assert t.count(a) == 1, u"ARRET -- .owd-de-choix"
t = t.replace(a, b)

# L'INTERLIGNE DE LA PISTE SUIT LA CIBLE. La cible fait deux rayons de haut, soit
# 46 px, quand la scène n'en fait que 27 : sans cela, deux rangées de dés — un jet
# à six dés dans une colonne étroite — verraient leurs cibles se chevaucher.
# L'ANCRE PORTE LE SELECTEUR : `.owd-des-chiffres` declare exactement le meme
# `gap`, et viser la seule ligne aurait touche les deux au hasard.
a2 = u""".owd-des-piste {
  display: flex; flex-wrap: wrap; gap: 16px 14px;"""
b2 = u""".owd-des-piste {
  display: flex; flex-wrap: wrap; gap: 22px 14px;"""
assert t.count(a2) == 1, u"ARRET -- le gap de la piste"
t = t.replace(a2, b2)

io.open(G, "w", encoding="utf-8", newline="").write(t)
print(u"  overlay.css : la cible du clic devient le carré circonscrit")
