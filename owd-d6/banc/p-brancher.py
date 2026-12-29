# -*- coding: utf-8 -*-
"""Branche des3d.js dans les deux copies de content-roll20.js."""
import io
import os

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

# ------------------------------------------------------ ce qui remplace le cube
CUBE_NEUF = u"""  // ---- LE DÉ, ET D'OÙ IL VIENT ----
  // Le dessin des dés n'est plus ici : il est dans `des3d.js`, chargé avant ce
  // fichier et partagé par les deux modes. Ce fichier-ci ne sait plus que deux
  // choses : lire le tchat, et demander un dé.
  //
  // CE QU'IL Y AVAIT AVANT, ET POURQUOI ÇA NE POUVAIT PAS RESTER. Un cube à
  // points, monté par six quarts de tour, et un JETON ROND pour tout le reste —
  // « mieux vaut un dé juste que six approximatifs », disait le commentaire. Sauf
  // que les dés d'action d'Outward sont des d8 : le seul dé que la carte savait
  // dessiner était précisément celui qu'on ne lance jamais, et chaque jet
  // d'action s'affichait en cinq jetons ronds.
  //
  // `des3d.js` connaît les six solides — d4, d6, d8, d10, d12, d20 — calculés et
  // non tabulés, avec un aplat par face et une culbute qui se termine exactement
  // sur la valeur demandée. Il vient d'une page d'essai du dépôt qui le tient
  // sous trente-quatre auto-contrôles ; voir son en-tête.
  //
  // LE RAYON, en pixels. C'est le rayon de la sphère qui circonscrit le solide,
  // donc la MÊME grandeur pour les six : un d20 et un d4 côte à côte occupent le
  // même cercle, comme dans une boîte de dés du commerce.
  var DE_RAYON = 26;

  // La couleur du dé. Posée une fois, à la première carte : toute la gamme de
  // clarté, l'encre du chiffre et son contraste garanti de 4,5 : 1 en découlent.
  var DE_COULEUR = "#e7e2d6";
  var couleurPosee = false;

"""

# ------------------------------------------------------ la culbute du jeton
CULBUTE_NEUVE = u"""  // LA CULBUTE DU JETON. Le jeton n'est pas un solide : il tourne à plat, sur
  // lui-même. C'est tout ce qu'on lui doit — il ne prétend à aucune forme.
  function jetonCulbute(n, rang) {
    if (moinsDeMouvement() || typeof n.animate !== "function") return;
    try {
      n.animate([
        { transform: "rotate(0deg) scale(.6)", offset: 0 },
        { transform: "rotate(" + (540 + rang * 60) + "deg) scale(1)", offset: 1 }
      ], { duration: 620 + rang * 90, easing: "cubic-bezier(.2,.85,.3,1.05)",
           fill: "forwards" });
    } catch (e) {}
  }

"""

# ------------------------------------------------------------- desFace, récrit
FACE_NEUVE = u"""  // LE DÉ D'UN JET. On demande au moteur ; s'il ne connaît pas, on retombe sur
  // le jeton.
  //
  // CE QU'IL NE CONNAÎT PAS, ET C'EST VOULU. Un TOTAL n'est pas une face :
  // « [[2d6]] » ne rend qu'un résultat au tchat, la somme, qui monte à 12 sur des
  // dés à six faces ; « [[1d6+2]] » de même. Un d100 n'a pas de solide. Dans tous
  // ces cas le moteur rend la main plutôt que de faire passer un cube pour autre
  // chose, et le jeton dit honnêtement qu'on ne sait pas dessiner ce dé-là.
  function desFace(d, rang) {
    var moteur = window.OwdDes3d;
    if (moteur) {
      if (!couleurPosee) { couleurPosee = true; moteur.couleur(DE_COULEUR); }
      try {
        var fait = moteur.creer(d.taille, d.valeur, rang, DE_RAYON);
        if (fait) {
          if (d.detail) fait.noeud.setAttribute("title", d.detail);
          var boite = el("div", "owd-de");
          if (d.valeur >= d.taille) boite.classList.add("owd-de-haut");
          if (d.valeur <= 1) boite.classList.add("owd-de-bas");
          boite.appendChild(fait.noeud);
          return { noeud: boite, rejoue: fait.rejoue };
        }
      } catch (e) {}
    }
    return unJeton(d, rang);
  }

"""


def bloc(src, i, j):
    """Le texte entre deux lignes reperes, bornes comprises pour i, exclues pour j."""
    a = src.index(i)
    b = src.index(j, a)
    return src[a:b]


for mode in ("stable", "beta"):
    F = os.path.join(RACINE, mode, "content-roll20.js")
    s = io.open(F, encoding="utf-8", newline="").read()
    avant = len(s)

    # 1. les tables du cube
    vieux = bloc(s, u"  // ---- LE CUBE ----", u"  // Le réglage système")
    s = s.replace(vieux, CUBE_NEUF)

    # 2. la culbute du cube -> celle du jeton
    vieux = bloc(s, u"  // LA CULBUTE. Elle part d'une orientation", u"  // UN DÉ À SIX FACES.")
    s = s.replace(vieux, CULBUTE_NEUVE)

    # 3. unCube s'en va
    vieux = bloc(s, u"  // UN DÉ À SIX FACES.", u"  // LE JETON :")
    s = s.replace(vieux, u"")

    # 4. le jeton ne parle plus du d6, et sa culbute est la sienne
    s = s.replace(
        u"  // LE JETON : tout ce qui n'est pas un d6 aujourd'hui. Il tourne sur lui-même\n"
        u"  // et porte son chiffre, sans prétendre à aucune forme — mieux vaut avouer qu'on\n"
        u"  // ne sait pas encore dessiner ce dé-là que faire passer un cube pour un d20.\n",
        u"  // LE JETON : ce que le moteur ne sait pas dessiner. Il tourne sur lui-même et\n"
        u"  // porte son chiffre, sans prétendre à aucune forme — mieux vaut avouer qu'on ne\n"
        u"  // sait pas dessiner ce dé-là que faire passer un cube pour un d100.\n")
    s = s.replace(u"    return { noeud: scene, rejoue: function () { cubeCulbute(j, \"\", rang); } };",
                  u"    jetonCulbute(j, rang);\n"
                  u"    return { noeud: scene, rejoue: function () { jetonCulbute(j, rang); } };")

    # 5. desFace
    vieux = bloc(s, u"  // Un TOTAL n'est pas une face", u"  function desCarte(liste) {")
    s = s.replace(vieux, FACE_NEUVE)

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s/content-roll20.js : %d -> %d octets" % (mode, avant, len(s)))
