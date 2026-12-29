# -*- coding: utf-8 -*-
"""Selectionner des des sur la carte, et relancer ceux-la seulement."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ================================================== 1. lire l'expression
    rem(u"""  function desTaille(detail) {""",
u"""  // L'EXPRESSION D'UN JET, NETTOYÉE. L'infobulle de Roll20 dit « Rolling 1d8 = 4 »
  // ou, pour un calcul, « Rolling 1d8*0+7 = (5)*0+7 ». Ce qui nous intéresse est
  // ce qui précède le « = » : la formule telle que le joueur l'a écrite.
  function desExpr(detail) {
    var t = String(detail || "").replace(/^\\s*rolling\\s+/i, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }

  // CE DÉ PEUT-IL ÊTRE RELANCÉ SEUL ? Il faut pour cela savoir le RECOMPOSER, et
  // on ne le sait que de deux formes :
  //   « 1d8 » ou « d8 »   — un dé simple, qu'on relance à l'identique ;
  //   « 1d8*0+7 »         — un dé TENU par une relance précédente (voir plus bas),
  //                         qu'on peut donc relancer pour de bon cette fois.
  // Tout le reste — « 2d6 », « 1d6+2 », « 1d100 » — est refusé : une somme ou un
  // jet modifié ne se relance pas dé par dé, et prétendre le contraire
  // remplacerait un total par un seul dé sans que personne ne le voie.
  var RE_SIMPLE = /^(?:1)?d(\\d{1,3})$/i;
  var RE_TENU = /^(?:1)?d(\\d{1,3})\\*0\\+(\\d+)$/i;
  function desRelancable(detail) {
    var e = desExpr(detail);
    var m = RE_SIMPLE.exec(e) || RE_TENU.exec(e);
    return m ? parseInt(m[1], 10) : 0;
  }

  function desTaille(detail) {""",
        u"desExpr et desRelancable")

    rem(u"""      out.push({ valeur: v, detail: det, taille: desTaille(det) });""",
u"""      out.push({ valeur: v, detail: det, taille: desTaille(det),
                 relancable: desRelancable(det) });""",
        u"chaque dé sait s'il est relançable")

    # ================================================== 2. la sélection
    rem(u"""        if (fait) {
          if (d.detail) fait.noeud.setAttribute("title", d.detail);
          var boite = el("div", "owd-de");
          if (d.valeur >= d.taille) boite.classList.add("owd-de-haut");
          if (d.valeur <= 1) boite.classList.add("owd-de-bas");
          boite.appendChild(fait.noeud);
          return { noeud: boite, rejoue: fait.rejoue };
        }""",
u"""        if (fait) {
          if (d.detail) fait.noeud.setAttribute("title", d.detail);
          var boite = el("div", "owd-de");
          if (d.valeur >= d.taille) boite.classList.add("owd-de-haut");
          if (d.valeur <= 1) boite.classList.add("owd-de-bas");
          boite.appendChild(fait.noeud);
          return { noeud: boite, rejoue: fait.rejoue };
        }""",
        u"la boîte du dé (inchangée)")

    # la piste : chaque dé relançable devient une case à cocher
    rem(u"""    var lot = (window.OwdDes3d && window.OwdDes3d.lot) ? window.OwdDes3d.lot() : null;
    var piste = el("div", "owd-des-piste");
    var rejeux = [], somme = 0, haut = 0;
    for (i = 0; i < liste.length; i++) {
      var de = desFace(liste[i], i, lot);
      piste.appendChild(de.noeud);
      rejeux.push(de.rejoue);
      somme += liste[i].valeur;
      if (liste[i].valeur > haut) haut = liste[i].valeur;
    }
    carte.appendChild(piste);""",
u"""    var lot = (window.OwdDes3d && window.OwdDes3d.lot) ? window.OwdDes3d.lot() : null;
    var piste = el("div", "owd-des-piste");
    var rejeux = [], somme = 0, haut = 0, choisis = [];
    for (i = 0; i < liste.length; i++) {
      var de = desFace(liste[i], i, lot);
      rejeux.push(de.rejoue);
      somme += liste[i].valeur;
      if (liste[i].valeur > haut) haut = liste[i].valeur;
      choisis.push(false);

      // ON CHOISIT LES DÉS EN CLIQUANT DESSUS, et le dé lui-même est le bouton :
      // c'est la plus grande cible de la carte, et la seule qui désigne sans
      // ambiguïté celui qu'on vise. Une case à cocher posée à côté aurait
      // demandé de viser deux fois — le dé pour le lire, la case pour le
      // prendre.
      // UN <button aria-pressed> et non une case : ce n'est pas un formulaire
      // qu'on soumet, c'est un état qu'on bascule, et `aria-pressed` le dit
      // exactement. Le dé non relançable, lui, reste un simple <div> : un bouton
      // qui refuse tous les clics est un piège, pas une commande.
      if (liste[i].relancable) {
        var b = el("button", "owd-de-choix");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("title", "Cliquer pour relancer ce dé ; recliquer pour le garder.");
        b.appendChild(de.noeud);
        (function (b2, k) {
          b2.addEventListener("click", function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();
          });
        })(b, i);
        piste.appendChild(b);
      } else {
        piste.appendChild(de.noeud);
      }
    }
    carte.appendChild(piste);""",
        u"chaque dé relançable devient un bouton d'état")

    # ================================================== 3. le bouton relancer
    rem(u"""    var det = el("button", "owd-des-rejouer owd-des-detail", "détail Roll20");
    det.type = "button";
    det.setAttribute("aria-expanded", "false");
    det.setAttribute("title", "Montre le message que Roll20 a réellement écrit.");
    pied.appendChild(det);

    carte.appendChild(pied);
    return { noeud: carte, detail: det };
  }""",
u"""    var det = el("button", "owd-des-rejouer owd-des-detail", "détail Roll20");
    det.type = "button";
    det.setAttribute("aria-expanded", "false");
    det.setAttribute("title", "Montre le message que Roll20 a réellement écrit.");
    pied.appendChild(det);

    // RELANCER LES DÉS CHOISIS, ET EUX SEULS.
    //
    // CE QUE ÇA ENVOIE. Un NOUVEAU message au tchat, qui reprend la main entière
    // dans son ordre : les dés choisis en jet neuf, les autres tenus à leur
    // valeur. Ce n'est pas la carte qu'on modifie — on ne modifie jamais un jet
    // déjà écrit —, c'est un jet de plus, que toute la table voit passer et peut
    // vérifier. L'ancienne carte reste au-dessus, avec ses valeurs.
    //
    // COMMENT ON TIENT UNE VALEUR — et c'est tout le problème. Écrire « [[7]] »
    // rendrait bien 7, mais rien dans ce message ne dirait plus que ce 7 était un
    // d8 : la carte suivante le dessinerait en d6, ou en jeton. On écrit donc
    //
    //     [[1d8*0+7]]
    //
    // Roll20 lance bien un d8, le multiplie par zéro et ajoute 7 : le résultat
    // est 7, toujours, et l'infobulle porte « 1d8 ». La TAILLE voyage ainsi dans
    // l'expression même que Roll20 évalue, sans champ supplémentaire à inventer
    // ni convention à retenir — et un lecteur qui ouvre « détail Roll20 » voit en
    // clair que cette valeur a été tenue, pas relancée.
    // (« [[0d8+7]] » aurait été plus court ; on ne s'y fie pas, le lancer de zéro
    // dé n'étant pas garanti d'une version de Roll20 à l'autre. Un dé multiplié
    // par zéro, lui, est de l'arithmétique ordinaire.)
    var rel = el("button", "owd-des-rejouer owd-des-relancer", "relancer");
    rel.type = "button";
    rel.disabled = true;
    rel.setAttribute("title", "Choisis un ou plusieurs dés sur la carte, puis relance-les.");
    rel.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var k, bouts = [];
      for (k = 0; k < liste.length; k++) {
        if (choisis[k]) bouts.push("[[1d" + liste[k].relancable + "]]");
        else bouts.push("[[1d" + (liste[k].relancable || liste[k].taille) +
                        "*0+" + liste[k].valeur + "]]");
      }
      sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                 bouts.join("") + "}}");
    });
    pied.appendChild(rel);

    function majRelance() {
      var k, n = 0;
      for (k = 0; k < choisis.length; k++) if (choisis[k]) n++;
      rel.disabled = n === 0;
      rel.textContent = n ? ("relancer " + n) : "relancer";
    }

    carte.appendChild(pied);
    return { noeud: carte, detail: det };
  }""",
        u"le bouton relancer, et la commande qu'il compose")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : sélection et relance" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()
a = u"""/* Le bouton de détail porte le même habit que « re-animer » — ce sont deux
   commandes de même rang, dans le même pied. Seule sa couleur d'accent diffère,
   pour que l'œil ne les confonde pas au moment de cliquer. */"""
b = u"""/* LE DÉ QU'ON PEUT CHOISIR. Le bouton n'ajoute AUCUNE boîte : il épouse le dé,
   sans fond ni bordure au repos, pour que rien ne change tant qu'on n'a rien
   choisi. Ce qui marque le choix est un anneau, posé DERRIÈRE le dé par une
   ombre portée, et un léger recul — un dé choisi est un dé qu'on a mis de côté
   pour le relancer, pas un dé qu'on a sélectionné dans une liste. */
.owd-de-choix {
  padding: 0; border: 0; background: transparent;
  border-radius: 9px; cursor: pointer;
  display: flex; align-items: flex-end;
  transition: box-shadow .12s, transform .12s;
}
.owd-de-choix:focus-visible { outline: 2px solid var(--vert); outline-offset: 2px; }
.owd-de-choix[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--vert), 0 0 0 5px rgb(70 84 59 / .22);
  transform: translateY(2px) scale(.94);
}
.owd-des.owd-nuit .owd-de-choix[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--vert), 0 0 0 5px rgb(255 255 255 / .10);
}

/* RELANCER : la seule commande de la carte qui ÉCRIVE au tchat, donc la seule
   qui doive se distinguer des deux autres. Éteinte tant qu'aucun dé n'est
   choisi — un bouton qui ne ferait rien vaut mieux absent qu'inerte. */
.owd-des-relancer[disabled] { opacity: .35; cursor: default; }
.owd-des-relancer:not([disabled]) {
  opacity: 1; color: var(--vert); border-color: var(--vert);
}
.owd-des-relancer:not([disabled]):hover { background: rgb(70 84 59 / .12); }

/* Le bouton de détail porte le même habit que « re-animer » — ce sont deux
   commandes de même rang, dans le même pied. Seule sa couleur d'accent diffère,
   pour que l'œil ne les confonde pas au moment de cliquer. */"""
assert t.count(a) == 1, "ancre CSS"
io.open(G, "w", encoding="utf-8", newline="").write(t.replace(a, b))
print("  overlay.css : le dé choisi et le bouton relancer")
