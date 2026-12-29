# -*- coding: utf-8 -*-
"""desJets cumule ses niveaux au lieu de se relayer."""
import io
RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"
VIEUX = u"""  function desJets(tpl) {
    var l = tpl.querySelectorAll(".inlinerollresult");
    if (l.length) return l;
    l = tpl.querySelectorAll("[class*='inlineroll'], [class*='inline-roll']");
    if (l.length) return l;
    return tpl.querySelectorAll("[title*='=']");
  }"""
NEUF = u"""  function desJets(tpl) {
    // LES DEUX PREMIERS NIVEAUX CUMULENT. Se relayer supposait qu'un tchat parle
    // une seule langue ; l'historique d'une partie ouverte le jour de la bascule
    // en parle deux, et le niveau 1 mordant sur les vieux messages masquait
    // entièrement les neufs.
    var vus = [], i, m;
    function prend(sel) {
      m = tpl.querySelectorAll(sel);
      for (i = 0; i < m.length; i++) if (vus.indexOf(m[i]) < 0) vus.push(m[i]);
    }
    prend(".inlinerollresult");
    prend("[class*='inlineroll'], [class*='inline-roll']");
    // LE TROISIÈME RESTE UN DERNIER RECOURS, lui. Il ne nomme plus rien et
    // prendrait tout élément porteur d'une infobulle : on ne l'ouvre que si les
    // deux autres n'ont RIEN rendu, faute de quoi il ramasserait, dans un
    // message ordinaire, des nœuds qui ne sont pas des jets.
    if (!vus.length) prend("[title*='=']");
    return vus;
  }"""
for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()
    assert s.count(VIEUX) == 1, u"ARRET -- desJets (%s)" % mode
    io.open(F, "w", encoding="utf-8", newline="").write(s.replace(VIEUX, NEUF))
    print(u"  %s : desJets cumule" % mode)
