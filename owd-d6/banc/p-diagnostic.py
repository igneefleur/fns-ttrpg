# -*- coding: utf-8 -*-
"""L'extension dit ce qu'elle fait, et cherche le tchat de Jumpgate."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    rem(u"""  function desBoite() {
    var sels = ["#textchat .content", "#textchat", "[id*='textchat'] .content", "[id*='textchat']"];
    for (var i = 0; i < sels.length; i++) {
      var n = document.querySelector(sels[i]);
      if (n) return n;
    }
    return null;
  }""",
u"""  // OÙ EST LE TCHAT ? La liste est longue à dessein, et elle a une histoire :
  // Roll20 a changé de moteur — « Jumpgate » — et rien ne garantit que le
  // conteneur du tchat porte encore le même identifiant d'une partie à l'autre.
  // On essaie donc du plus PRÉCIS au plus LARGE, et l'on retient le premier qui
  // réponde. Le nom du sélecteur qui a mordu est gardé : c'est lui qu'on affiche
  // au démarrage, et c'est la seule façon, d'ici, de savoir sur quel Roll20 on
  // est tombé.
  var DES_SELS = [
    "#textchat .content",
    "#textchat",
    "[id*='textchat'] .content",
    "[id*='textchat']",
    "[class*='textchat'] [class*='content']",
    "[class*='textchat']",
    "[data-testid*='chat'] [class*='content']",
    "[data-testid*='chat']",
    "[class*='chat-messages']",
    "[class*='chatmessages']",
    "[aria-label*='chat' i]"
  ];
  var desSelTrouve = "";
  function desBoite() {
    for (var i = 0; i < DES_SELS.length; i++) {
      var n = document.querySelector(DES_SELS[i]);
      if (n) { desSelTrouve = DES_SELS[i]; return n; }
    }
    desSelTrouve = "";
    return null;
  }""",
        u"desBoite cherche aussi le tchat de Jumpgate")

    rem(u"""  function guetteDes() {
    poseDes();
    if (desObs) return;
    var n = 0;
    var iv = setInterval(function () {
      poseDes();
      if (desObs || ++n > 30) clearInterval(iv);
    }, 1000);
  }""",
u"""  // L'EXTENSION DIT CE QU'ELLE FAIT, ET C'EST UNE LEÇON PAYÉE CHER.
  // Elle ne disait rien : ni qu'elle s'était chargée, ni qu'elle avait trouvé le
  // tchat, ni qu'elle avait renoncé. Quand un joueur signale « je ne vois plus
  // rien », il n'y a alors AUCUN moyen de distinguer une extension absente d'une
  // extension présente qui ne trouve pas le tchat, ou d'un contrat de lecture
  // devenu trop étroit — trois pannes qui se ressemblent et se corrigent
  // autrement. Une ligne au démarrage tranche entre les trois en une seconde.
  // Une ligne, pas un flot : le journal de Roll20 est déjà un mur.
  function desDit(quoi) {
    try { console.info("[OWD " + MODE + "] " + quoi); } catch (e) {}
  }

  function guetteDes() {
    poseDes();
    if (desObs) { desDit("tchat trouvé (" + desSelTrouve + ") — dés d'action prêts"); return; }
    var n = 0;
    var iv = setInterval(function () {
      poseDes();
      if (desObs) {
        clearInterval(iv);
        desDit("tchat trouvé après " + n + " s (" + desSelTrouve + ") — dés d'action prêts");
      } else if (++n > 30) {
        clearInterval(iv);
        desDit("TCHAT INTROUVABLE après 30 s — les dés d'action ne seront pas " +
               "rhabillés. Aucun de ces sélecteurs ne répond : " + DES_SELS.join(" · "));
      }
    }, 1000);
  }""",
        u"guetteDes dit ce qu'il trouve")

    # ---- et un mot quand une carte est posée, pour distinguer « pas de carte »
    #      de « carte posée mais invisible »
    rem(u"""      tpl.parentNode.insertBefore(hote, tpl);
      repli.appendChild(tpl);
      hote.appendChild(repli);
      return true;""",
u"""      tpl.parentNode.insertBefore(hote, tpl);
      repli.appendChild(tpl);
      hote.appendChild(repli);
      desPosees++;
      if (desPosees === 1) desDit("première carte de dés posée (" + liste.length + " dés)");
      return true;""",
        u"la première carte se signale")

    rem(u"""  var desCompteur = 0;                  // pour donner un id unique à chaque repli""",
u"""  var desCompteur = 0;                  // pour donner un id unique à chaque repli
  var desPosees = 0;                    // combien de cartes ont été rhabillées""",
        u"le compte des cartes posées")

    # ---- et pourquoi un message est refusé, une seule fois
    rem(u"""      if (v === null || !t || !moteur.connait(t, v)) return null;""",
u"""      if (v === null || !t || !moteur.connait(t, v)) {
        // UN SEUL MOT, LA PREMIÈRE FOIS. Un message hors contrat est le cas
        // ordinaire — tout jet qui n'est pas un dé d'action passe par ici — mais
        // le premier refus sur un gabarit qui PORTE notre nom mérite d'être dit :
        // c'est le symptôme d'une infobulle qu'on ne sait pas lire, et c'est
        // indiscernable d'une extension éteinte sans cette ligne.
        if (!desRefusDit) {
          desRefusDit = true;
          desDit("jet hors contrat, message laissé à Roll20 — infobulle « " +
                 det + " », lue « " + desExpr(det) + " », taille " + t +
                 ", valeur " + v);
        }
        return null;
      }""",
        u"le premier refus dit ce qu'il a lu")

    rem(u"""  var desPosees = 0;                    // combien de cartes ont été rhabillées""",
u"""  var desPosees = 0;                    // combien de cartes ont été rhabillées
  var desRefusDit = false;              // le premier refus se dit, les suivants non""",
        u"le drapeau du premier refus")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : l'extension parle" % mode)
