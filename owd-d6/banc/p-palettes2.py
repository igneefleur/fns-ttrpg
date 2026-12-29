# -*- coding: utf-8 -*-
"""Chaque de porte sa palette ; la page gagne un interrupteur jour/nuit."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ====================================================== 1. la table des douze
rem(u"""/* LES DOUZE PALETTES, ET POURQUOI ELLES SE CONSTRUISENT À LA DEMANDE.""",
u"""/* LES DOUZE COULEURS — six types de dés, deux modes.

   CHAQUE TYPE A LA SIENNE, et c'est ce qui permet de lire un jet mêlé d'un coup
   d'œil : la forme dit déjà le dé, la couleur le redit, et les deux ensemble se
   lisent plus vite que l'une des deux. Le d20 reprend le rouge du d20 du logo
   Roll20 — pas la couleur brute, un simili qui en garde l'identité une fois
   ramené dans la gamme de clarté que l'ombrage exige.

   DEUX VERSIONS PAR DÉ, ET LA MÊME TEINTE DANS LES DEUX. Le jour et la nuit
   changent la CLARTÉ, jamais l'identité : c'est le même vert, le même bleu, plus
   sombre. Ce qui bascule avec eux, c'est l'encre du chiffre — noire sur un dé
   clair, blanche sur un dé sombre — et elle bascule TOUTE SEULE : `encrePour`
   cherche le ton qui tient 4,5 : 1 et retombe sur l'encre claire quand aucun noir
   n'y arrive. Aucune ligne ne décide de la polarité, elle tombe du contraste.

   LES CLARTÉS SONT CONTRAINTES PAR L'OMBRAGE, et non choisies librement : la
   couleur donnée EST la face de devant, et toutes les autres s'étagent sous elle
   sur une bande de 0,415. Un dé de jour trop clair ne laisserait plus de place au
   chiffre ; un dé de nuit trop sombre buterait sur le plancher à 0,05 et
   l'étagement s'y écraserait. D'où 0,885 le jour et 0,455 la nuit. */
var COULEURS_DES = {
  d4:  { jour: "#BBE7BB", nuit: "#316434" },
  d6:  { jour: "#DDD9CB", nuit: "#5A5749" },
  d8:  { jour: "#C0DCFF", nuit: "#2F588A" },
  d10: { jour: "#E8CCFF", nuit: "#67467E" },
  d12: { jour: "#9DE9E8", nuit: "#006464" },
  d20: { jour: "#FFCBC3", nuit: "#834038" }
};

/* Le mode courant de la page. */
var nuitDes = false;

/* LES DOUZE PALETTES, ET POURQUOI ELLES SE CONSTRUISENT À LA DEMANDE.""",
    u"la table des douze couleurs")

# ====================================================== 2. la piste prend sa palette
rem(u"""  return { solide: sol, piste: piste, scene: scene, faces: de.children,
           de: de, vol: vol, large: large, nette: nette,
           rayonPx: rayonPx, lu: lu,""",
u"""  return { solide: sol, piste: piste, scene: scene, faces: de.children,
           de: de, vol: vol, large: large, nette: nette,
           rayonPx: rayonPx, lu: lu, palette: null,""",
    u"la piste porte un emplacement de palette")

# ====================================================== 3. le démarrage
rem(u"""construireTons();""",
u"""/* CHAQUE DÉ PREND LA PALETTE DE SON TYPE. Rien n'est construit d'avance : la
   première demande de chaque couleur bâtit sa table, les suivantes la relisent. */
function habillerLesDes() {
  for (var i = 0; i < pistes.length; i++) {
    poserPalette(pistes[i], paletteDe(pistes[i].solide.nom, nuitDes));
  }
}
habillerLesDes();""",
    u"le démarrage habille les six dés")

rem(u"""plateau.style.setProperty("--encre-de", ENCRE_CSS);""", u"",
    u"l'encre n'est plus posée sur le plateau")

# ====================================================== 4. le sélecteur et le mode
rem(u"""var champCouleur = document.getElementById("couleur-de");
var COULEUR_DEFAUT = champCouleur.value;
champCouleur.addEventListener("input", function () { poserCouleurDe(champCouleur.value); });
document.getElementById("couleur-defaut").addEventListener("click", function () {
  champCouleur.value = COULEUR_DEFAUT;
  poserCouleurDe(COULEUR_DEFAUT);
});""",
u"""var champCouleur = document.getElementById("couleur-de");

/* LE SÉLECTEUR IMPOSE UNE COULEUR AUX SIX, et le bouton rend à chacun la sienne.
   Il ne sert plus à décider de la couleur du jeu — elle est décidée par type —
   mais à ÉPROUVER le moteur sur une couleur quelconque, ce qui reste la seule
   façon de voir de ses yeux ce que le contrôle L balaie en aveugle. */
function imposerCouleur(hex) {
  var pal = construirePalette(hex), i;
  for (i = 0; i < pistes.length; i++) {
    poserPalette(pistes[i], pal);
    rendre(pistes[i], mode === "lancer" && pistes[i].params
      ? evaluer(pistes[i].params, horloge) : etatStatique(pistes[i]), true);
  }
}
function repeindreLesDes() {
  habillerLesDes();
  for (var i = 0; i < pistes.length; i++) {
    rendre(pistes[i], mode === "lancer" && pistes[i].params
      ? evaluer(pistes[i].params, horloge) : etatStatique(pistes[i]), true);
  }
}
champCouleur.addEventListener("input", function () { imposerCouleur(champCouleur.value); });
document.getElementById("couleur-defaut").addEventListener("click", repeindreLesDes);

/* JOUR OU NUIT. Le mode ne touche PAS au fond de la page — ce sont deux réglages
   distincts, et les confondre interdirait de vérifier qu'un dé de nuit se lit
   aussi sur un fond clair, ce qui arrive dès qu'un joueur garde le thème clair de
   Roll20 en jouant le soir. */
(function () {
  var boite = document.getElementById("mode-des");
  if (!boite) return;
  var btns = boite.querySelectorAll("button");
  function poserMode(v) {
    nuitDes = v;
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed",
        (btns[i].getAttribute("data-mode") === "nuit") === v ? "true" : "false");
    }
    repeindreLesDes();
  }
  for (var i = 0; i < btns.length; i++) {
    (function (b) {
      b.addEventListener("click", function () { poserMode(b.getAttribute("data-mode") === "nuit"); });
    })(btns[i]);
  }
  poserMode(false);
})();""",
    u"le sélecteur impose, le mode bascule")

rem(u"""poserCouleurDe(document.getElementById("couleur-de").value);""",
u"""habillerLesDes();""",
    u"les contrôles repartent des palettes de type")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html : chaque dé porte sa palette")
