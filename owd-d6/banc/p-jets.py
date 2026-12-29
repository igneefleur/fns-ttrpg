# -*- coding: utf-8 -*-
"""LE JET EN LIGNE SE RECONNAIT A SON INFOBULLE, EN DERNIER RECOURS.

J'ai remplace un nom de classe par un autre : `[class*='inlineroll']` ne
reconnait pas « inline-roll-result », a un trait d'union pres. La lecon
n'etait pas « prendre un motif plus large », elle etait « ne pas dependre d'un
nom ».

CE QUE ROLL20 GARANTIT VRAIMENT, c'est l'INFOBULLE : « Rolling 1d8 = 4 ». C'est
d'elle qu'on tire la taille du de, sans elle rien ne se dessine, et elle est
donc la seule chose dont on depende deja de toute facon. Un dernier niveau
prend tout element porteur d'un `title` contenant un « = ». Ce n'est pas
imprudent : `desConcerne` ecarte ensuite tout ce dont le texte n'est pas un
entier, et `desTaille` tout ce dont l'infobulle ne parle pas de des.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

VIEUX = u"""  function desJets(tpl) {
    var l = tpl.querySelectorAll(".inlinerollresult");
    return l.length ? l : tpl.querySelectorAll("[class*='inlineroll']");
  }"""

NEUF = u"""  function desJets(tpl) {
    var l = tpl.querySelectorAll(".inlinerollresult");
    if (l.length) return l;
    // le même mot, écrit autrement — « inline-roll-result » ne contient pas
    // « inlineroll », à un trait d'union près, et c'est exactement le genre de
    // détail par lequel toute cette carte a disparu du tchat.
    l = tpl.querySelectorAll("[class*='inlineroll'], [class*='inline-roll']");
    if (l.length) return l;
    // PLUS AUCUN NOM. L'infobulle est la seule chose que Roll20 garantisse :
    // « Rolling 1d8 = 4 ». C'est d'elle qu'on tire la taille du dé, donc on en
    // dépend déjà entièrement — autant s'y fier pour trouver le jet lui-même.
    // Ce n'est pas imprudent : `desConcerne` écarte ensuite tout ce dont le
    // texte n'est pas un entier, et `desTaille` tout ce qui ne parle pas de dés.
    return tpl.querySelectorAll("[title*='=']");
  }"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()
    assert s.count(VIEUX) == 1, u"ARRET -- desJets (%s) : %d" % (mode, s.count(VIEUX))
    io.open(F, "w", encoding="utf-8", newline="").write(s.replace(VIEUX, NEUF))
    print(u"  %s : le jet se reconnait a son infobulle" % mode)
