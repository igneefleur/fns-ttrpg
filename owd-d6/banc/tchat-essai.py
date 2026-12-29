# -*- coding: utf-8 -*-
"""LE BANC QUI MANQUAIT : il charge VRAIMENT content-roll20.js sur un faux tchat.

Tous les bancs precedents eprouvaient des morceaux extraits — une regex, une
fonction, un moteur. Aucun ne chargeait le fichier ENTIER et ne lui donnait un
message de Roll20 a rhabiller. C'est pourquoi trois regressions de suite ont pu
passer : chacune cassait la chaine AILLEURS que dans le morceau eprouve.

Deux substitutions seulement, et elles sont nommees :
  - IS_EDITEUR : vrai. Le fichier ne travaille que sur /editor/… de Roll20, et
    une page file:// n'aura jamais ce chemin.
  - browser    : un bouchon qui repond ce que le stockage repondrait.
Le reste du fichier est charge tel quel.
"""
import io
import os

EXT = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"
ICI = os.path.dirname(os.path.abspath(__file__))

src = io.open(EXT + r"\beta\content-roll20.js", encoding="utf-8").read()
a = "var IS_EDITEUR = IS_TOP && !IS_POPOUT && /^\\/editor(\\/|$)/.test(location.pathname);"
assert src.count(a) == 1, "ancre IS_EDITEUR"
src = src.replace(a, "var IS_EDITEUR = true;   /* banc : la page n'est pas sur /editor/ */")
io.open(os.path.join(ICI, "_content-banc.js"), "w", encoding="utf-8", newline="\n").write(src)

PAGE = u"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>le tchat, en vrai — essai</title>
<link rel="stylesheet" href="../../../fns-owd-beta/extension/firefox/overlay.css">
<link rel="stylesheet" href="../../../fns-owd-beta/extension/firefox/des3d.css">
<style>
  body { margin:0; background:#e9e6df; color:#22242a;
         font:13px/1.5 "Helvetica Neue", Arial, sans-serif; padding:14px; }
  #bilan { white-space:pre-wrap; font:12px/1.6 ui-monospace,monospace; padding:10px;
           background:#14301c; color:#e7e2d6; margin-bottom:12px; }
  #bilan.mal { background:#5a1420; color:#fff; }
  #textchat { width:340px; background:#fff; border:1px solid #ccc; padding:8px; }
</style></head><body>
<pre id="bilan">…</pre>
<div id="textchat"><div class="content" id="flux"></div></div>

<script>
/* LE PIEGE A ERREURS, pose AVANT tout le reste. Le fichier avale ses propres
   exceptions par endroits (desRhabille est sous try/catch) : on garde donc les
   deux — celles qui remontent, et celles qu'on force a remonter. */
window.__owdErreurs = [];
window.__owdDits = [];
(function () {
  var vrai = console.info.bind(console);
  console.info = function () {
    var t = Array.prototype.join.call(arguments, " ");
    if (t.indexOf("[OWD") === 0) window.__owdDits.push(t);
    return vrai.apply(console, arguments);
  };
})();
window.addEventListener("error", function (e) {
  window.__owdErreurs.push(e.message + "  @" + (e.filename||"").split("/").pop() + ":" + e.lineno);
});
/* LES REJETS DE PROMESSE NE SONT PAS DES ERREURS DE PAGE. `garde()` demarre le
   fichier depuis un `.then`, si bien qu'une exception y devient un rejet — que
   `window.onerror` ne voit jamais. Le banc est reste aveugle a la vraie panne
   pour cette seule raison. */
window.addEventListener("unhandledrejection", function (e) {
  var r = e.reason;
  window.__owdErreurs.push("rejet : " + ((r && r.message) || r) +
    ((r && r.stack) ? ("  @" + String(r.stack).split(String.fromCharCode(10))[1]) : ""));
});
/* LE BOUCHON DU STOCKAGE. `garde()` le lit pour savoir laquelle des deux copies
   doit prendre la frame ; on repond « beta », qui est la copie chargee ici. */
/* UNE VRAIE PROMESSE, ET C'EST ESSENTIEL. Un bouchon qui appelle son rappel
   SYNCHRONEMENT change le comportement du fichier : `garde()` enveloppe son appel
   dans un try/catch, si bien qu'une exception levee par `demarre()` y retombe et
   disparait — alors qu'avec une vraie promesse elle remonte. Le banc rendait donc
   muette la panne meme qu'il devait montrer. */
window.browser = {
  storage: {
    local: {
      /* VRAIE PROMESSE, MAIS RAPPEL SOUS SURVEILLANCE. C'est ici, et nulle part
         ailleurs, que le fichier demarre : `garde()` appelle `reclame()` puis
         `demarre()` depuis ce rappel. Une exception y devient un rejet, que
         `window.onerror` ne voit pas et que `unhandledrejection` ne signale
         qu'au tour suivant — trop tard pour une capture headless. On l'attrape
         donc au point meme ou elle nait. */
      get: function () {
        var p = Promise.resolve({ owdBeta: true, owdNuit: "jour" });
        return { then: function (ok, ko) {
          return p.then(function (r) {
            try { return ok(r); }
            catch (e) {
              window.__owdErreurs.push("le démarrage a levé : " + e.message +
                "   @" + String(e.stack || "").split(String.fromCharCode(10))[1]);
              throw e;
            }
          }, ko);
        } };
      },
      set: function () { return Promise.resolve(); }
    },
    /* `ecouteNuit` s'y abonne : sans lui, `demarre()` levait avant d'arriver aux
       des, et le rejet de promesse ne produisait AUCUN evenement `error`. */
    onChanged: { addListener: function () {} }
  },
  runtime: { getURL: function (p) { return p; } }
};

/* UN MESSAGE DE ROLL20, tel que son gabarit « default » le rend. On le pose
   AVANT le script : `poseDes()` balaie les messages deja la au demarrage, donc
   tout se passe de facon synchrone et la capture headless le voit. */
/* L'INFOBULLE TELLE QUE ROLL20 L'ECRIT VRAIMENT, relevee sur une vraie partie
   par owd-d6/banc/roll20.js. Ce n'est PAS « Rolling 1d8 = 4 » : c'est du HTML,
   avec une image en tete et un <span> autour du resultat.

       <img src="/images/quantumrollwhite.png" class="inlineqroll"> Rolling 1d8
       = (<span class="basicdiceroll critsuccess ">8</span>)

   CE BANC MONTAIT LA VERSION QUE JE CROYAIS, et c'est pour cela qu'il n'a
   jamais rien trouve : un banc qui fabrique lui-meme son entree ne peut pas
   dementir celui qui l'ecrit, il ne fait que lui renvoyer sa propre croyance.
   Une journee entiere a ete perdue a corriger la carte pendant que le defaut
   etait dans cette chaine-la. */
function bulle(expr, valeur, crit) {
  return '<img src="/images/quantumrollwhite.png" class="inlineqroll"> Rolling '
       + expr + ' = (<span class="basicdiceroll'
       + (crit ? ' critsuccess ' : '') + '">' + valeur + '</span>)';
}
function inline(titre, valeur, cls) {
  return '<span class="' + (cls || "inlinerollresult") + '" title="'
       + titre.replace(/"/g, "&quot;") + '">' + valeur + '</span>';
}
/* LE NOM DE CLASSE EST UN PARAMETRE, ET C'EST TOUT LE SUJET. La carte ne tenait
   qu'a « sheet-rolltemplate-default » ; Roll20 a change de moteur — jumpgate —
   et rien n'oblige un moteur neuf a garder les noms de l'ancien. On monte donc
   aussi des messages que ce nom-la ne decrit plus. */
function messageCls(cls, nom, jets) {
  var d = document.createElement("div");
  if (cls) d.className = cls;
  d.innerHTML = '<table><tr><th>' + nom + '</th></tr><tr><td>rolls</td><td>'
              + jets.join("") + '</td></tr></table>';
  document.getElementById("flux").appendChild(d);
  return d;
}
function message(nom, jets) {
  return messageCls("sheet-rolltemplate-default", nom, jets);
}

var M1 = message("OWD Action Dice", [
  inline(bulle("1d8", 5), 5), inline(bulle("1d8", 8, true), 8),
  inline(bulle("1d8", 1), 1), inline(bulle("0d8+7", 7), 7)
]);
var M2 = message("OWD Action Dice", [
  inline(bulle("1d8", 4), 4), inline("Rolling 2d6 = (3+4)", 7)
]);
var M3 = message("Autre chose", [ inline(bulle("1d8", 4), 4) ]);
/* LE COMPTEUR DE BALAYAGES COMPLETS, pose AVANT le fichier qu'il surveille.
   `querySelectorAll("*")` enumere tout un sous-arbre. Appele sur CHAQUE mutation
   du tchat — et l'editeur Roll20 en produit des centaines par seconde —, il a
   rendu Roll20 inutilisable : pas un ralentissement, un blocage.
   ON INTERDIT LE MOTIF, PAS SA LENTEUR. Une assertion sur un temps mesure
   dependrait de la machine et du jour ; une assertion sur le motif, non. La
   regle tient en une ligne : ce qui tourne a chaque mutation coute un nombre
   FIXE de selecteurs, jamais un par noeud. */
window.__owdEtoiles = 0;
(function () {
  /* L'ETOILE QU'ON CHERCHE EST LE SELECTEUR UNIVERSEL, pas n'importe quelle
     etoile : « [class*='inlineroll'] » en porte une qui ne designe qu'une
     sous-chaine d'attribut, et n'enumere rien du tout. On exige donc une etoile
     en tete ou apres un combinateur. Le premier compteur les confondait et
     accusait un code sain — un garde-fou qui crie a tort ne garde rien. */
  var UNIVERSEL = /(^|[\\s>+~,(])\\*/;
  var p = Element.prototype.querySelectorAll;
  Element.prototype.querySelectorAll = function (sel) {
    if (UNIVERSEL.test(String(sel))) window.__owdEtoiles++;
    return p.apply(this, arguments);
  };
})();
</script>
<script src="../../../fns-owd-beta/extension/firefox/des3d.js"></script>
<script src="_content-banc.js"></script>
<script>
/* On attend que la chaine de promesses de `garde()` soit servie : le fichier ne
   demarre qu'apres. Trois tours de microtaches suffisent, et les microtaches sont
   toutes vidangees avant la capture d'ecran. */
Promise.resolve().then(function () {}).then(function () {}).then(function () { verifier(); });

function verifier() {
  var L = [], mal = 0;
  function dire(t) { L.push(t); }
  function eq(n, a, b) {
    var ok = String(a) === String(b);
    if (!ok) mal++;
    dire((ok ? "  ok    " : "  ÉCHEC ") + n + "  →  " + a + (ok ? "" : "   attendu " + b));
  }

  if (window.__owdErreurs && window.__owdErreurs.length) {
    dire("ERREURS REMONTÉES AU CHARGEMENT :");
    for (var q = 0; q < window.__owdErreurs.length; q++) dire("  " + window.__owdErreurs[q]);
    dire("");
  }
  /* on refait ce que desRhabille fait, mais SANS avaler l'exception */
  dire("CE QUE L'EXTENSION DIT D'ELLE-MÊME");
  if (!window.__owdDits.length) dire("  (rien — elle n'a pas parlé)");
  for (var w = 0; w < window.__owdDits.length; w++) dire("  " + window.__owdDits[w]);
  dire("");

  dire("CE QUE LE RHABILLAGE LÈVE, S'IL LÈVE");
  try {
    var t0 = document.querySelectorAll(".sheet-rolltemplate-default")[0];
    if (t0) {
      var brut0 = t0.querySelectorAll(".inlinerollresult");
      dire("  jets trouvés dans le premier gabarit : " + brut0.length);
      dire("  titre du premier : « " + (brut0[0] ? brut0[0].getAttribute("title") : "(aucun)") + " »");
    } else {
      dire("  aucun gabarit .sheet-rolltemplate-default dans le DOM");
    }
  } catch (e) { dire("  " + e.message); }
  dire("");

  dire("LE FICHIER ENTIER, CHARGÉ SUR UN FAUX TCHAT");
  eq("le moteur des dés est là", !!window.OwdDes3d, true);
  eq("la copie beta a pris la frame", window.__owdRoll20 || "(aucune)", "beta");

  var cartes = document.querySelectorAll(".owd-des");
  dire("");
  dire("CE QUI DOIT ÊTRE RHABILLÉ");
  /* DEUX cartes : celle des quatre d8, et celle du 2d6. La carte TOLERANTE se
     pose sur tout gabarit qui porte notre nom — c'est la regle depuis qu'un
     contrat strict a fait disparaitre les des du tchat. */
  eq("deux cartes : rien qui porte le nom n'est laisse de cote", cartes.length, 2);
  if (cartes.length) {
    var c = cartes[0];
    eq("quatre dés dessinés", c.querySelectorAll(".owd-d3").length, 4);
    eq("quatre boutons de choix", c.querySelectorAll(".owd-de-choix").length, 4);
    eq("l'étiquette est collée", (c.querySelector(".owd-des-compte") || {}).textContent, "4d8");
    eq("le pied porte trois commandes", c.querySelectorAll(".owd-des-rejouer").length, 3);
    eq("« relancer » est éteint au départ",
       !!(c.querySelector(".owd-des-relancer") || {}).disabled, true);
    eq("chaque dé porte son écouteur", c.querySelectorAll(".owd-de-choix[aria-pressed]").length, 4);
  }

  dire("");
  dire("LE MESSAGE MELANGE — LE CAS QUI AVAIT TOUT FAIT DISPARAITRE");
  /* M2 porte « 1d8 = 4 » ET « 2d6 = 7 ». Sous contrat strict, ce seul 2d6
     refusait le message ENTIER : le d8 parfaitement lisible disparaissait avec
     lui, et le tchat n'affichait plus rien. La carte tolerante rend a chacun
     ce qu'elle sait faire de lui :
        le 1d8   dessine en solide, et cochable — on sait le recomposer ;
        le 2d6   un jeton portant 7, sans case a cocher — le chiffre est exact,
                 mais une somme ne se relance pas de par de.
     LES DEUX LECTURES N'ONT PAS LE MEME DROIT A L'ERREUR : se tromper de solide
     n'affirme rien de faux, se tromper de commande si. */
  var melange = cartes.length > 1 ? cartes[1] : null;
  if (melange) {
    eq("le 2d6 recoit un jeton", melange.querySelectorAll(".owd-jeton").length, 1);
    eq("  portant le bon chiffre", (melange.querySelector(".owd-jeton") || {}).textContent, "7");
    eq("  et le d8 voisin est bien dessine", melange.querySelectorAll(".owd-d3").length, 1);
    eq("  seul le d8 se coche", melange.querySelectorAll(".owd-de-choix").length, 1);
    eq("  le jeton n'est pas dans un bouton",
       !!melange.querySelector(".owd-de-choix .owd-jeton"), false);
    eq("  « relancer » reste eteint au depart",
       !!(melange.querySelector(".owd-des-relancer") || {}).disabled, true);
  }
  /* le marqueur est un DRAPEAU, pas un compteur : il vaut « 1 » sur tout gabarit
     deja rhabille. C'est le repli qui porte un identifiant unique, pas lui. */
  eq("le message au 2d6 est marqué, lui aussi", M2.getAttribute("data-owd-des") || "(non marqué)", "1");
  eq("  et rangé dans le repli", !!M2.closest(".owd-des-repli"), true);

  dire("");
  dire("CE QUI NE DOIT PAS L'ÊTRE");
  eq("un autre gabarit n'est pas touché", M3.getAttribute("data-owd-des") || "(non marqué)", "(non marqué)");
  eq("  et reste dans le flux", M3.parentNode.id, "flux");
  /* le message rhabille, lui, est bien marque ET replie sous sa carte */
  eq("le message rhabillé est marqué", M1.getAttribute("data-owd-des"), "1");
  eq("  et rangé dans le repli", !!M1.closest(".owd-des-repli"), true);

  dire("");
  dire("LA CIBLE D'UN VRAI CLIC DE SOURIS");
  /* LE BANC DISPATCHAIT, IL NE VISAIT PAS — et c'est toute la difference.
     `dispatchEvent` livre l'evenement a l'element qu'on NOMME, sans jamais
     demander au navigateur qui se trouve a cet endroit de l'ecran. Une souris ne
     connait qu'un point : elle frappe ce que le hit-test lui rend. Un bouton de
     zero pixel, recouvert par un voisin, ou rendu transparent aux evenements
     passe le premier test et rate le second.
     C'EST EXACTEMENT L'ECART entre un banc vert et « je n'ai jamais pu cliquer
     les des ». On mesure donc la cible au lieu de la supposer. */
  if (cartes.length) {
    var cA = cartes[0];
    var bs = cA.querySelectorAll(".owd-de-choix");
    var atteints = 0, plats = 0, dit = [];
    for (var q = 0; q < bs.length; q++) {
      var r = bs[q].getBoundingClientRect();
      if (r.width < 4 || r.height < 4) plats++;
      var cible = document.elementFromPoint(Math.round(r.left + r.width / 2),
                                            Math.round(r.top + r.height / 2));
      if (cible && (cible === bs[q] || bs[q].contains(cible))) atteints++;
      if (q === 0) dit.push(Math.round(r.width) + "x" + Math.round(r.height) + " px, " +
                            "au centre : " + (cible ? (cible.className || cible.tagName)
                                                    : "(rien — hors ecran ?)"));
    }
    eq("les quatre des ont une surface", plats, 0);
    eq("et le hit-test tombe bien dessus", atteints, bs.length);
    dire("  premier de : " + dit.join(""));

    /* ON VISE LA OU L'OEIL VISE. La boite du bouton est celle de la SCENE, deux
       apothemes de haut ; le solide, lui, est inscrit dans la sphere de deux
       rayons et deborde par le haut et par le bas. On frappe donc les quatre
       bords du CARRE CIRCONSCRIT, plus le centre : c'est l'enveloppe du de
       quelle que soit sa rotation, et donc tout ce qu'un joueur peut viser.
       ET ON VERIFIE QUE C'EST LE BON DE : chaque point doit atteindre SON
       bouton, pas celui du voisin — une cible trop large volerait les clics. */
    var noms = ["centre", "haut", "bas", "gauche", "droite"];
    var ratés = [], vole = 0;
    for (var q2 = 0; q2 < bs.length; q2++) {
      var rb = bs[q2].getBoundingClientRect();
      var rr = rb.width / 2, cx = rb.left + rr, cy = rb.top + rb.height / 2;
      var pts = [[cx, cy], [cx, cy - rr + 3], [cx, cy + rr - 3],
                 [cx - rr + 3, cy], [cx + rr - 3, cy]];
      for (var p = 0; p < pts.length; p++) {
        var e = document.elementFromPoint(Math.round(pts[p][0]), Math.round(pts[p][1]));
        var sur = e ? (e.closest ? e.closest(".owd-de-choix") : null) : null;
        if (sur === bs[q2]) continue;
        if (sur) vole++;
        else ratés.push("dé " + (q2 + 1) + " / " + noms[p]);
      }
    }
    eq("les cinq visées de chaque dé touchent le dé", ratés.length, 0);
    if (ratés.length) dire("    ratés : " + ratés.join(", "));
    eq("et aucune ne coche le voisin", vole, 0);

    var f0 = cA.querySelector(".owd-d3-f");
    if (f0) dire("  pointer-events de la face : " + getComputedStyle(f0).pointerEvents);
    /* le pied sert de temoin : lui, on SAIT qu'il repond dans le vrai Roll20 */
    var pd = cA.querySelector(".owd-des-rejouer");
    var rp = pd.getBoundingClientRect();
    var cp = document.elementFromPoint(Math.round(rp.left + rp.width / 2),
                                       Math.round(rp.top + rp.height / 2));
    eq("le pied, temoin, est atteint", !!cp && (cp === pd || pd.contains(cp)), true);
  }

  dire("");
  dire("LE CLIC, SUR LE VRAI DOM");
  if (cartes.length) {
    var c2 = cartes[0];
    var de1 = c2.querySelector(".owd-de-choix");
    var rel = c2.querySelector(".owd-des-relancer");
    function clic(n) {
      n.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      n.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    }
    /* ON CLIQUE CE QU'UNE SOURIS TOUCHERAIT, ET PAS CE QU'ON NOMME. Le banc
       dispatchait sur une FACE du dé : il livrait l'événement à l'élément
       désigné, qui remontait alors jusqu'au bouton parce que le bouton était
       son ancêtre. Une souris n'a jamais touché cette face — elle touche ce qui
       est AU-DESSUS. Depuis que le bouton se pose sur le dé au lieu de
       l'enfermer, viser la face ne mène plus nulle part, et c'est bien ainsi :
       le banc doit passer par le hit-test comme un vrai clic. */
    function vise(n) {
      var r = n.getBoundingClientRect();
      return document.elementFromPoint(Math.round(r.left + r.width / 2),
                                       Math.round(r.top + r.height / 2));
    }
    eq("au centre du dé, une souris touche LE BOUTON", vise(de1) === de1, true);
    clic(vise(de1));
    eq("et le clic coche le dé", de1.getAttribute("aria-pressed"), "true");
    eq("« relancer » s'allume", rel.disabled, false);
    eq("et compte la sélection", rel.textContent, "relancer 1");

    /* on choisit un SECOND dé, puis on décoche le premier : le compte doit
       suivre dans les deux sens, sans quoi « relancer 2 » mentirait. */
    var des = c2.querySelectorAll(".owd-de-choix");
    clic(des[2]);
    eq("un second dé s'ajoute", rel.textContent, "relancer 2");
    clic(des[0]);
    eq("et le premier se décoche", rel.textContent, "relancer 1");
    eq("  le dé décoché le dit", des[0].getAttribute("aria-pressed"), "false");

    /* L'ANNEAU DOIT SE VOIR, et c'est une verification a part entiere. Il etait
       pose sur le BOUTON : une box-shadow se peint avec le fond, donc sous les
       enfants, et la boite du bouton est plus PETITE que le de qu'elle
       contient. L'anneau tombait derriere le de. On choisissait sans rien voir.
       On verifie donc deux choses : que l'etat coche change bien quelque chose
       de visible, et qu'il le change sur la CIBLE — le seul plan qui passe
       par-dessus le de. */
    /* ON COUPE LES TRANSITIONS AVANT DE MESURER, et ce n'est pas un detail :
       `getComputedStyle` rend la valeur COURANTE d'une transition en cours. Le
       premier essai a lu « rgba(0,0,0,0) 0px 0px 0px 0px inset » — l'anneau
       etait bien pose, mais a l'instant zero d'une transition de 120 ms, donc
       parfaitement transparent. L'assertion passait quand meme, puisque cette
       chaine differe de « none » : elle validait un anneau invisible. */
    var fige = document.createElement("style");
    fige.textContent = "*, *::before, *::after { transition: none !important; }";
    document.head.appendChild(fige);

    /* L'ORDRE DANS L'ARBRE EST L'ORDRE DE PEINTURE entre éléments positionnés
       de même plan : le décor doit venir AVANT le dé pour passer dessous, et le
       bouton APRÈS pour recevoir le clic. Tant qu'ils tenaient sur le même
       élément, l'un des deux était forcément mal placé — le halo rongeait le
       dé, ou le bouton ne recevait rien. */
    var etui = des[1].parentNode;
    var halo = etui.querySelector(".owd-de-halo");
    var rangs = [].slice.call(etui.children).map(function (n) {
      return (n.getAttribute("class") || n.tagName).split(" ")[0]; });
    eq("l'ordre de peinture : halo, dé, bouton", rangs.join(" < "),
       "owd-de-halo < owd-de < owd-de-choix");

    var avant = getComputedStyle(halo).boxShadow;
    clic(des[1]);
    var apres = getComputedStyle(halo).boxShadow;
    dire("  anneau au repos : " + avant);
    dire("  anneau coché    : " + apres);
    eq("cocher un dé change son aspect", apres !== avant, true);
    eq("  et l'anneau est sur le halo, SOUS le dé", apres !== "none", true);
    eq("  le bouton, lui, ne porte aucun décor",
       getComputedStyle(des[1]).boxShadow, "none");
    eq("  et l'étui porte l'état", etui.classList.contains("owd-choisi"), true);
    /* ET IL EST OPAQUE. C'est LA verification qui manquait : un anneau
       entierement transparent est un anneau absent, et c'est exactement ce que
       le banc a laisse passer la premiere fois. */
    eq("  et il a une couleur, pas du vide", /rgba?\\([^)]*?(?:,\\s*0\\s*)?\\)/.test(apres) &&
       apres.indexOf("rgba(0, 0, 0, 0)") < 0, true);
    eq("  et le bouton est bien vide", des[1].childNodes.length, 0);
    clic(des[1]);   /* on remet l'etat ou on l'avait pris */
    eq("  et l'anneau s'efface au decochage", getComputedStyle(halo).boxShadow, avant);
    eq("  l'etui aussi", etui.classList.contains("owd-choisi"), false);

    dire("");
    dire("LA RELANCE, JUSQU'A LA COMMANDE ECRITE");
    /* ON INTERCEPTE AU POINT EXACT OU ROLL20 AURAIT LU. `sendToChat` pose le
       texte dans la zone de saisie, clique le bouton d'envoi, PUIS VIDE la
       zone : la lire apres coup ne rendrait que du vide, et le banc aurait
       conclu « rien envoye » sur une relance parfaitement partie. On ecoute
       donc le bouton d'envoi, seul instant ou le texte existe. */
    var ta = document.createElement("textarea");
    var envoi = document.createElement("button");
    var ecrit = "(rien)";
    envoi.addEventListener("click", function () { ecrit = ta.value; });
    var boite = document.createElement("div");
    boite.id = "textchat-input";
    boite.appendChild(ta); boite.appendChild(envoi);
    document.body.appendChild(boite);
    clic(rel);
    dire("  " + ecrit);
    /* M1 = 1d8:5, 1d8:8, 1d8:1, 0d8+7:7 — seul le TROISIEME est coché.
       Les trois autres sont TENUS a leur valeur par un 0dX+V, qui ne tire rien
       et affiche V : Roll20 renvoie donc un message que la carte relit tel quel,
       et le de relance est le seul dont le chiffre puisse changer. */
    eq("la commande relance le dé choisi et TIENT les autres", ecrit,
       "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
       "[[0d8+5]][[0d8+8]][[1d8]][[0d8+7]]}}");
    eq("  et la zone de saisie est rendue vide", ta.value, "");
    /* LA COMMANDE PARTIE, LA CARTE N'ATTEND PLUS RIEN. Le jet suivant arrive
       dans une carte NEUVE ; celle-ci n'est plus qu'un historique, et un anneau
       reste allume dessus laisserait croire qu'un choix y attend encore. */
    eq("la relance décoche tous les dés",
       c2.querySelectorAll('.owd-de-choix[aria-pressed=\"true\"]').length, 0);
    eq("  les étuis avec", c2.querySelectorAll(".owd-de-case.owd-choisi").length, 0);
    eq("  et « relancer » se rééteint", rel.disabled, true);
  }

  /* MODE VUE (#vue) : on cache le rapport et l'on montre la carte, un de sur
     deux coche. UNE ASSERTION NE DIT QU'UN MOT — « box-shadow differente de
     none » restait vraie quand l'anneau se peignait DERRIERE le de, invisible.
     Il faut donc aussi le regarder. */
  if (location.hash === "#vue") {
    document.getElementById("bilan").hidden = true;
    document.getElementById("textchat").style.zoom = "2.4";
    var vd = document.querySelectorAll(".owd-des")[0].querySelectorAll(".owd-de-choix");
    for (var z = 0; z < vd.length; z++) {
      vd[z].setAttribute("aria-pressed", z % 2 ? "true" : "false");
      /* l'etat vit sur l'ETUI depuis que le halo est descendu sous le de :
         c'est lui qui porte le decor, et le bouton ne montre plus rien. */
      vd[z].parentNode.classList.toggle("owd-choisi", !!(z % 2));
    }
  }

  dire("");
  dire(mal ? (mal + " ÉCHEC(S)") : "aucune anomalie");
  var p = document.getElementById("bilan");
  p.textContent = L.join("\\n");
  p.className = mal ? "mal" : "";
}
</script>
</body></html>
"""

out = os.path.join(ICI, "tchat-essai.html")
io.open(out, "w", encoding="utf-8").write(PAGE)
print("  " + out)
