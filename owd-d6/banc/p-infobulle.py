# -*- coding: utf-8 -*-
"""L'INFOBULLE EST DU HTML — et c'etait ca, depuis le debut.

RELEVE SUR LE VRAI ROLL20, mot pour mot :

    <img src="/images/quantumrollwhite.png" class="inlineqroll"> Rolling 1d8 =
    (<span class="basicdiceroll critsuccess ">8</span>)

`desExpr` coupait au premier « = » : celui de `src=`. Il rendait donc « <img ».
`desRelancable` n'y reconnaissait rien, rendait zero, et AUCUN bouton n'etait
cree. Le dessin, lui, marchait : `desTaille` lit la chaine BRUTE et y trouve
« 1d8 » sans passer par `desExpr`. D'ou le symptome exact — des des justes,
dessines, colores, et pas un seul selectionnable.

CE QUE CA CORRIGE AUSSI, retrospectivement : la carte se posait depuis toujours
(le pilote en compte onze dans le tchat), les classes de Roll20 sont intactes, et
« jumpgate » n'y etait pour rien. On retire donc la reconnaissance elargie que
cette hypothese avait motivee : elle lisait le texte de chaque mutation du tchat,
c'est-a-dire un cout permanent pour un probleme qui n'existait pas.

LA LECON, ET ELLE VAUT PLUS QUE LE CORRECTIF. Le banc local montait l'infobulle
que je croyais — « Rolling 1d8 = 4 », d'apres un Roll20 d'une autre annee — donc
il confirmait ma croyance au lieu de l'eprouver. Un banc qui fabrique lui-meme
l'entree ne peut pas dementir celui qui l'ecrit. Il fallait aller lire.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

BALAYE_SIMPLE = u"""  function desBalaye(racine) {
    if (!racine || !racine.querySelectorAll) return;
    var l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (var i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); }
    // le noeud ajouté PEUT être le gabarit lui-même, pas seulement son parent
    if (racine.classList && racine.classList.contains("sheet-rolltemplate-default")) {
      desSignaleGabarit(racine); desRhabille(racine);
    }
  }

"""

EXPR = u"""  // L'EXPRESSION D'UN JET, ET L'INFOBULLE EST DU HTML — pas du texte. Relevé sur
  // une vraie partie, le `title` d'un jet en ligne vaut :
  //
  //     <img src="/images/quantumrollwhite.png" class="inlineqroll"> Rolling 1d8
  //     = (<span class="basicdiceroll critsuccess ">8</span>)
  //
  // ON RETIRE DONC LES BALISES AVANT TOUT LE RESTE, et l'ordre n'est pas une
  // commodité : sans cela, le premier « = » rencontré est celui de `src=`, on
  // tronque à cet endroit, et il ne reste que « <img ». C'est exactement ce qui
  // s'est produit — `desRelancable` ne reconnaissait plus rien, rendait zéro, et
  // pas un dé n'était sélectionnable. Le dessin, lui, marchait : `desTaille` lit
  // la chaîne brute et y trouve « 1d8 » sans passer par ici. Des dés justes, et
  // aucun bouton : le symptôme n'accusait rien de ce qui était en cause.
  //
  // LE PRÉFIXE EST RETIRÉ SANS ÊTRE NOMMÉ : un mot de lettres en tête s'en va,
  // quel qu'il soit. Écrire « Rolling » en toutes lettres, ce serait parier sur
  // la langue de l'interface et sur le mot que Roll20 emploie cette année.
  function desExpr(detail) {
    var t = String(detail || "").replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
    t = t.replace(/^[^A-Za-zÀ-ÿ0-9]*[A-Za-zÀ-ÿ]+\\s+/, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def coupe(deb, fin, neuf, nom):
        global s
        assert s.count(deb) == 1 and s.count(fin) == 1, u"ARRET -- %s (%s)" % (nom, mode)
        i = s.index(deb)
        j = s.index(fin, i)
        s = s[:i] + neuf + s[j:]

    # ---- 1. la reconnaissance elargie s'en va : l'hypothese qui la motivait
    #         est refutee par le releve.
    coupe(u"  // ==================================================================\n"
          u"  // RECONNAITRE LE MESSAGE SANS BALAYER LE TCHAT",
          u"  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.",
          u"", u"la reconnaissance élargie")
    coupe(u"  function desBalaye(racine) {",
          u"  // Le tchat, quel que soit le nom que Roll20 donne à sa boîte cette année.",
          BALAYE_SIMPLE, u"desBalaye redevient simple")
    a = u"    var brut = desJets(tpl);"
    assert s.count(a) == 1, u"ARRET -- desConcerne (%s)" % mode
    s = s.replace(a, u"""    var brut = tpl.querySelectorAll(".inlinerollresult");""")

    # ---- 2. LE CORRECTIF : l'infobulle est du HTML
    i = s.index(u"  // L'EXPRESSION D'UN JET, NETTOYÉE.")
    j = s.index(u"  // CE DÉ PEUT-IL ÊTRE RELANCÉ SEUL ?")
    s = s[:i] + EXPR + u"\n\n" + s[j:]

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : l'infobulle est lue comme du HTML" % mode)
