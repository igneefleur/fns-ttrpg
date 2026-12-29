# -*- coding: utf-8 -*-
"""LES TROIS NIVEAUX CUMULENT AU LIEU DE SE COURT-CIRCUITER.

Ecrits en `if (out.length) return out;`, ils supposaient qu'un tchat parle une
seule langue. Un tchat MELE — de l'historique rendu par l'ancien moteur, des
messages neufs rendus par le nouveau — ferait mordre le niveau 1 sur les vieux
messages, et les neufs ne seraient jamais regardes. C'est precisement la
situation d'une partie ouverte le jour ou Roll20 bascule.

Et le niveau 3 ne retenait que le DERNIER noeud satisfaisant : un seul message
par balayage. Il retient maintenant tous les plus PROFONDS — un ancetre qui
contient deja un candidat est un conteneur, pas un message.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, u"ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    rem(u"""    // 1. LE CHEMIN CONNU.
    l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) out.push(l[i]);
    if (out.length) return out;

    // 2. LE MOTEUR A PU RENOMMER AUTOUR du mot « rolltemplate ». On exige alors
    //    notre nom ET un jet en ligne : un gabarit étranger ne doit pas entrer.
    l = racine.querySelectorAll("[class*='rolltemplate']:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) {
      if (norm(l[i].textContent).indexOf(DES_NOM) >= 0 && desJets(l[i]).length) out.push(l[i]);
    }
    if (out.length) return out;
""",
u"""    // LES TROIS NIVEAUX CUMULENT, ils ne se relaient pas. Un tchat peut être
    // MÊLÉ — l'historique rendu par l'ancien moteur, les messages neufs par le
    // nouveau —, et c'est exactement le cas d'une partie ouverte le jour de la
    // bascule. Un niveau 1 qui mordrait sur les vieux messages ferait alors
    // ignorer tous les neufs.

    // 1. LE CHEMIN CONNU. On prend tout ce qui le porte : c'est `desRhabille`
    //    qui écartera ensuite les gabarits ne portant pas notre nom.
    l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) out.push(l[i]);

    // 2. LE MOTEUR A PU RENOMMER AUTOUR du mot « rolltemplate ». On exige alors
    //    notre nom ET un jet en ligne : un gabarit étranger ne doit pas entrer.
    l = racine.querySelectorAll("[class*='rolltemplate']:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) {
      if (out.indexOf(l[i]) < 0 &&
          norm(l[i].textContent).indexOf(DES_NOM) >= 0 && desJets(l[i]).length) out.push(l[i]);
    }
""", u"les niveaux 1 et 2 cumulent")

    rem(u"""    l = racine.querySelectorAll("*");
    if (l.length > 400) return out;
    var fond = null;
    for (i = 0; i < l.length; i++) {
      if (l[i].getAttribute(DES_MARQUE)) continue;
      if (norm(l[i].textContent).indexOf(DES_NOM) < 0) continue;
      if (!desJets(l[i]).length) continue;
      fond = l[i];
    }
    if (fond) out.push(fond);
    return out;""",
u"""    l = racine.querySelectorAll("*");
    if (l.length > 400) return out;
    var cand = [];
    for (i = 0; i < l.length; i++) {
      if (l[i].getAttribute(DES_MARQUE)) continue;
      if (norm(l[i].textContent).indexOf(DES_NOM) < 0) continue;
      if (!desJets(l[i]).length) continue;
      cand.push(l[i]);
    }
    // ON NE GARDE QUE LES PLUS PROFONDS. Tout ancêtre d'un candidat est un
    // conteneur — le tchat, la ligne, la bulle —, pas le message lui-même ;
    // rhabiller un conteneur emporterait plusieurs jets dans une seule carte.
    // Et ce qui est déjà trouvé par les noms de classe n'est pas repris.
    for (i = 0; i < cand.length; i++) {
      var pris = false;
      for (var j = 0; j < cand.length; j++) {
        if (j !== i && cand[i].contains(cand[j])) { pris = true; break; }
      }
      for (j = 0; j < out.length && !pris; j++) {
        if (out[j] === cand[i] || out[j].contains(cand[i]) || cand[i].contains(out[j])) pris = true;
      }
      if (!pris) out.push(cand[i]);
    }
    return out;""", u"le niveau 3 garde tous les plus profonds")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : les trois niveaux cumulent" % mode)
