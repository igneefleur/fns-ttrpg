# -*- coding: utf-8 -*-
"""La boite observee peut etre la mauvaise, et rien ne le disait.

Le journal savait dire « tchat trouve » et « premier gabarit vu ». Entre les
deux, un silence indiscernable : une boite trouvee mais MORTE — Jumpgate garde
un #textchat dormant tandis que les messages arrivent ailleurs — se lit
exactement comme une partie ou personne n'a lance de de.

On ajoute donc de quoi trancher, ET de quoi se rattraper tout seul.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

ETAT = u"""  var desSelTrouve = "";
  var desVues = 0;                      // mouvements recus dans la boite observee
  var desBoiteObs = null;               // la boite qu'on observe en ce moment
  var desLargi = false;                 // a-t-on deja elargi au document entier ?
"""

POSE = u"""  function poseDes() {
    if (desObs) return;
    var boite = desBoite();
    if (!boite) return;
    desBoiteObs = boite;
    desBalaye(boite);   // les messages DEJA la (rechargement en cours de partie)
    try {
      desObs = new MutationObserver(function (muts) {
        desVues++;
        for (var i = 0; i < muts.length; i++) {
          var aj = muts[i].addedNodes;
          for (var j = 0; j < aj.length; j++) {
            if (aj[j].nodeType === 1) desBalaye(aj[j]);
          }
        }
      });
      desObs.observe(boite, { childList: true, subtree: true });
      desSurveille();
    } catch (e) {}
  }

  // ==================================================================
  // ET SI CE N'ETAIT PAS LA BONNE BOITE ?
  // ==================================================================
  // `desBoite` retient le PREMIER selecteur qui repond, du plus precis au plus
  // large. C'est un pari, et Jumpgate le rend serieux : le pont herite garde un
  // `#textchat` en place alors que le tchat vivant peut etre monte ailleurs. On
  // observerait alors une boite parfaitement valide, parfaitement immobile.
  //
  // LA PREUVE EST DANS LA PAGE, PAS DANS UNE THEORIE. S'il existe un gabarit de
  // jet HORS de la boite observee, la boite est la mauvaise — ce n'est pas une
  // hypothese, c'est un fait constatable. On bascule alors sur le document
  // entier. C'est plus cher, et c'est pour ca que ce n'est pas le choix par
  // defaut : l'editeur Roll20 mute sans arret. Mais un balayage cher vaut
  // mieux qu'un rhabillage absent.
  function desElargit() {
    if (desLargi || !desObs) return false;
    var tous = document.querySelectorAll(".sheet-rolltemplate-default");
    var dehors = 0;
    for (var i = 0; i < tous.length; i++) {
      if (!desBoiteObs || !desBoiteObs.contains(tous[i])) dehors++;
    }
    if (!dehors) return false;
    desLargi = true;
    try { desObs.disconnect(); } catch (e) {}
    desBoiteObs = document.body;
    try { desObs.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    desDit("BOITE CORRIGEE : " + dehors + " gabarit(s) hors de « " + desSelTrouve +
           " ». On observe desormais tout le document.");
    desBalaye(document.body);
    return true;
  }

  // LA SURVEILLANCE S'ARRETE D'ELLE-MEME. Elle tourne tant qu'aucune carte n'a
  // ete posee : des qu'une l'est, la boite est prouvee bonne et il n'y a plus
  // rien a verifier. Un intervalle laisse tourner pour rien dans un onglet
  // ouvert toute une soiree finit par se voir.
  function desSurveille() {
    var n = 0;
    var iv = setInterval(function () {
      n++;
      if (desPosees) { clearInterval(iv); return; }   // prouvee bonne, on s'arrete
      desElargit();
      if (n === 4) {
        // VINGT SECONDES, ET UN SEUL MOT. C'est le point ou le silence devait
        // etre leve : sans cette ligne, « boite morte » et « personne n'a lance
        // de de » s'ecrivent tous les deux de la meme facon — rien du tout.
        var tous = document.querySelectorAll(".sheet-rolltemplate-default").length;
        var boites = document.querySelectorAll(desSelTrouve || "#textchat").length;
        desDit(desVues
          ? ("boite vivante : " + desVues + " mouvement(s) en 20 s, " + tous +
             " gabarit(s) dans la page, aucune carte posee.")
          : ("BOITE MUETTE : aucun mouvement en 20 s dans « " + desSelTrouve +
             " » (" + boites + " noeud(s) repondent a ce selecteur, " + tous +
             " gabarit(s) dans la page). Si un jet a ete lance sans qu'une carte " +
             "apparaisse, c'est que le tchat vivant n'est pas cette boite-la."));
      }
      if (n > 120) clearInterval(iv);   // dix minutes, puis on renonce
    }, 5000);
  }
"""

VIEUX = u"""  function poseDes() {
    if (desObs) return;
    var boite = desBoite();
    if (!boite) return;
    desBalaye(boite);   // les messages DÉJÀ là (rechargement en cours de partie)
    try {
      desObs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var aj = muts[i].addedNodes;
          for (var j = 0; j < aj.length; j++) {
            if (aj[j].nodeType === 1) desBalaye(aj[j]);
          }
        }
      });
      desObs.observe(boite, { childList: true, subtree: true });
    } catch (e) {}
  }
"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    a = u"""  var desSelTrouve = "";\n"""
    assert s.count(a) == 1, u"etat (%s)" % mode
    s = s.replace(a, ETAT)

    assert s.count(VIEUX) == 1, u"poseDes (%s) : %d" % (mode, s.count(VIEUX))
    s = s.replace(VIEUX, POSE)

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : la boite se surveille et se corrige" % mode)
