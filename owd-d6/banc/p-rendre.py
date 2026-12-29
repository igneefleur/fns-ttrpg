# -*- coding: utf-8 -*-
"""Remet ce que ma coupe avait emporte : la couleur, la valeur, et le CONTRAT."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

BLOC = u"""
  // ---- LE DÉ, ET D'OÙ IL VIENT ----
  // Le dessin des dés n'est pas ici : il est dans `des3d.js`, chargé avant ce
  // fichier et partagé par les deux modes. Ce fichier-ci ne sait que deux
  // choses : lire le tchat, et demander un dé.
  //
  // LE RAYON, en pixels. C'est le rayon de la sphère qui circonscrit le solide,
  // donc la MÊME grandeur pour les six : un d20 et un d4 côte à côte occupent le
  // même cercle, comme dans une boîte de dés du commerce.
  //
  // 23 ET PAS PLUS, et c'est la colonne du tchat qui décide. Un jet d'action
  // d'Outward, c'est CINQ dés ; la piste les enveloppe à la ligne quand ils ne
  // tiennent pas, et cinq dés sur deux lignes se comptent moins bien que cinq
  // dés sur une.
  var DE_RAYON = 23;

  // LA COULEUR NE SE RÈGLE PLUS ICI, ET C'EST VOULU. Chaque type de dé a la
  // sienne, en deux versions — claire le jour, sombre la nuit — et c'est le
  // moteur qui la pose, sur la foi du mode qu'on lui passe. Le d20 reprend le
  // violet du d20 du logo Roll20. L'encre du chiffre suit toute seule : noire sur
  // un dé clair, blanche sur un dé sombre. Rien ne le décide, cela tombe du
  // contraste — voir `encrePour` dans des3d.js.

  // Le réglage « réduire les animations » n'est pas interrogé ICI : le moteur des
  // dés le fait lui-même, à chaque dé, et il est le seul à animer quoi que ce
  // soit sur cette carte. Voir `moinsDeMouvement` dans des3d.js.

  // La valeur d'un jet en ligne. textContent porte le résultat ; on refuse tout
  // ce qui n'est pas un entier, plutôt que de rendre « NaN » dans une jolie
  // boîte — un dé illisible vaut « pas de dé », et le message reste tel quel.
  function desValeur(n) {
    var t = String((n && n.textContent) || "").replace(/\\s+/g, "");
    return /^\\d+$/.test(t) ? parseInt(t, 10) : null;
  }

  // ==================================================================
  // LE CONTRAT, ET IL EST ÉTROIT À DESSEIN
  // ==================================================================
  // Cette carte ne connaît que TROIS formes de jet, et rien d'autre :
  //
  //     [[1d8]]        un dé, écrit avec son compte
  //     [[d8]]         le même, écrit sans
  //     [[0d8+7]]      un dé TENU à sa valeur par une relance
  //
  // TOUT LE RESTE EST REFUSÉ, et le message reste alors tel que Roll20 l'a
  // écrit. Ni somme (« 2d6 »), ni modificateur (« 1d6+2 »), ni sélection
  // (« 4d6kh3 »), ni formule d'aucune sorte.
  //
  // POURQUOI C'EST MIEUX, ET PAS SEULEMENT PLUS SIMPLE. Un lecteur permissif
  // MENTAIT : « [[1d6+2]] » qui sort 5 se dessinait en d6 portant un 5, alors que
  // le dé avait fait 3 — une face que personne n'avait lancée, affirmée par une
  // carte qui a l'air de savoir. Un contrat étroit ne peut pas mentir : ou bien
  // il reconnaît le jet et le dessine exactement, ou bien il ne touche à rien et
  // Roll20 affiche le sien, complet et vrai.
  //
  // CE QUE ÇA COÛTE : un jet hors contrat n'est pas rhabillé du tout, et le
  // message entier reste à Roll20. C'est voulu — une carte qui n'afficherait que
  // cinq dés sur six serait pire qu'une carte absente.

  // L'EXPRESSION D'UN JET, NETTOYÉE. L'infobulle de Roll20 dit « Rolling 1d8 = 4 »,
  // ou « Rolling 0d8+7 = 7 » pour un dé tenu. On garde ce qui précède le « = ».
  // LE PRÉFIXE EST RETIRÉ SANS ÊTRE NOMMÉ : un mot de lettres en tête s'en va,
  // quel qu'il soit. Écrire « Rolling » en toutes lettres, c'était parier sur la
  // langue de l'interface et sur le mot que Roll20 emploie cette année.
  function desExpr(detail) {
    var t = String(detail || "").replace(/^[A-Za-zÀ-ÿ]+\\s+/, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }

  // LA TAILLE DU DÉ, ou zéro si le jet n'entre pas dans le contrat. Une seule
  // lecture pour tout : ce qui sert à DESSINER le dé est ce qui sert à le
  // RELANCER, et il ne peut donc pas y avoir de désaccord entre les deux.
  var RE_SIMPLE = /^(?:1)?d(\\d{1,3})$/i;
  var RE_TENU = /^0d(\\d{1,3})\\+(\\d+)$/i;
  function desTaille(detail) {
    var e = desExpr(detail);
    var m = RE_SIMPLE.exec(e) || RE_TENU.exec(e);
    return m ? parseInt(m[1], 10) : 0;
  }

"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()
    a = u"""  // AVANT de réparer.

  // Le gabarit porte-t-il NOS dés d'action ?"""
    assert s.count(a) == 1, "ancre (%s)" % mode
    s = s.replace(a, u"""  // AVANT de réparer.
""" + BLOC + u"""  // Le gabarit porte-t-il NOS dés d'action ?""")
    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : le contrat est remis" % mode)
