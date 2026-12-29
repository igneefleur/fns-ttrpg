# -*- coding: utf-8 -*-
"""Les des d'un meme lancer partent du MEME elan."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ---------------------------------------------------- preparerCulbute prend l'élan
rem(u"function preparerCulbute(duree) {\n  var m = REBONDS, k;",
    u"""/* `elan` : le PREMIER coup, quand il est imposé du dehors — son axe et sa
   vitesse angulaire. Passé nul, il se tire comme le reste. */
function preparerCulbute(duree, elan) {
  var m = REBONDS, k;""",
    u"preparerCulbute prend un élan")

rem(u"""  var base = [axeAleatoire()], perp = [null], devs = [0], pertes = [0];""",
    u"""  var base = [(elan && elan.axe) ? elan.axe : axeAleatoire()];
  var perp = [null], devs = [0], pertes = [0];""",
    u"l'axe du premier coup peut venir du dehors")

rem(u"""  var echelle = brut > 1e-9 ? entre(CULBUTE_TOURS[0], CULBUTE_TOURS[1]) * TAU / brut : 0;""",
    u"""  /* L'ÉCHELLE, OU LA VITESSE DU PREMIER COUP — les deux sont la même chose, le
     profil de vitesse partant de 1 avant mise à l'échelle.

     ORDINAIREMENT on la déduit d'un NOMBRE DE TOURS tiré au sort : le dé doit
     tourner de tant, on ajuste sa vitesse pour qu'il y arrive. Le nombre de
     tours est alors maîtrisé, la vitesse de départ en découle — et elle varie
     d'un dé à l'autre, parce que le profil de décroissance, lui, dépend des
     rebonds tirés pour CE dé-là.

     QUAND L'ÉLAN EST IMPOSÉ, on prend l'autre bout : la vitesse de départ est
     donnée, et c'est le nombre de tours qui en découle. C'est le sens physique
     de la demande — cinq dés jetés d'un même geste partent à la même vitesse, et
     chacun tourne ensuite ce que ses propres rebonds et sa propre durée de vol
     lui laissent tourner. L'inverse — imposer les tours — les ferait partir à
     des vitesses différentes pour arriver au même compte, ce qui est exactement
     ce qu'on ne veut pas voir. */
  var echelle = (elan && elan.W > 0) ? elan.W
              : (brut > 1e-9 ? entre(CULBUTE_TOURS[0], CULBUTE_TOURS[1]) * TAU / brut : 0);""",
    u"l'élan imposé fixe la vitesse au lieu des tours")

rem(u"""    /* Ce qui ramène EXACTEMENT à l'identité, et rien d'autre. */
    correction: qConjugue(q)
  };""",
    u"""    /* Ce qui ramène EXACTEMENT à l'identité, et rien d'autre. */
    correction: qConjugue(q),
    /* LE PREMIER COUP, tel qu'il a fini par être : c'est lui qu'un autre dé du
       même lancer reprendra. `W[0]` vaut l'échelle, le profil partant de 1. */
    elan: { axe: seg.length ? seg[0].axe : [0, 1, 0], W: echelle }
  };""",
    u"la culbute rend son premier coup")

# ------------------------------------------------- preparerLancer transmet l'élan
rem(u"function preparerLancer(sol, qDepart, roule, tourne, vRoule, vRotation) {",
    u"function preparerLancer(sol, qDepart, roule, tourne, vRoule, vRotation, elan) {",
    u"preparerLancer transmet l'élan")

rem(u"""  var spin = tourne ? preparerCulbute(
    entre(CULBUTE_MS[0], CULBUTE_MS[1]) * tempo / vRotation) : null;""",
    u"""  var spin = tourne ? preparerCulbute(
    entre(CULBUTE_MS[0], CULBUTE_MS[1]) * tempo / vRotation, elan) : null;""",
    u"la culbute reçoit l'élan")

rem(u"""    spin: spin,""",
    u"""    spin: spin,
    /* L'ÉLAN DE CE LANCER, à relire par les dés qui partent avec lui. */
    elan: spin ? spin.elan : null,""",
    u"le lancer publie son élan")

# ------------------------------------------------------ le lancer de la page
rem(u"""    de.params = preparerLancer(de.solide, de.qCourant, roulementActif,
                               rotationActive, vitesseRoulement, vitesseRotation);
    de.fini = false;
  }""",
    u"""    /* LE PREMIER DÉ DONNE LE GESTE, LES AUTRES LE SUIVENT. Six dés jetés
       ensemble partent d'un même mouvement du poignet : le premier coup — son
       axe et sa vitesse — est celui du premier dé préparé, et les cinq autres le
       reprennent tel quel. Tout le reste leur appartient : orientation de
       départ, durée de vol, rebonds, pertes. Ils partent donc de concert et
       divergent aussitôt, ce qui est exactement ce qu'on voit d'une poignée de
       dés lancée sur une table. */
    de.params = preparerLancer(de.solide, de.qCourant, roulementActif,
                               rotationActive, vitesseRoulement, vitesseRotation,
                               elan);
    if (!elan) elan = de.params.elan;
    de.fini = false;
  }""",
    u"les six dés partagent le premier coup")

rem(u"""  var k;
  for (k = 0; k < pistes.length; k++) {
    var de = pistes[k];
    if (mode === "lancer" && de.params && horloge < de.params.T.tFin) {""",
    u"""  var k, elan = null;
  for (k = 0; k < pistes.length; k++) {
    var de = pistes[k];
    if (mode === "lancer" && de.params && horloge < de.params.T.tFin) {""",
    u"l'élan du lancer, déclaré")

# ------------------------------------------------------------- le contrôle R
i = s.index(u"/* CONTRÔLE P — L'OMBRAGE NE RESTE JAMAIS EN ARRIÈRE.")
s = s[:i] + u"""/* CONTRÔLE R — LES DÉS D'UN MÊME LANCER PARTENT DU MÊME ÉLAN.
   Demandé, donc vérifié — et vérifié des DEUX côtés, sans quoi le contrôle
   passerait aussi bien sur un code qui ne partagerait rien :

     — avec un élan commun, les six dés doivent avoir le MÊME axe de premier
       segment et la MÊME vitesse, au milliardième ;
     — sans lui, ils doivent différer. C'est la moitié qui donne ses dents au
       contrôle : un `elan` ignoré en silence passerait la première.

   On mesure au passage ce que le partage COÛTE en variété : la vitesse de départ
   étant imposée, c'est le nombre de tours qui devient une conséquence de la durée
   de vol et des rebonds propres à chaque dé. On veut qu'il reste dans une plage
   plausible — un dé qui ne ferait qu'un quart de tour, ou quinze, se verrait. */
function controlerElan() {
  var i, p, elan = null, axes = [], vits = [], tours = [];
  for (i = 0; i < ORDRE_SOLIDES.length; i++) {
    p = preparerLancer(SOLIDES[ORDRE_SOLIDES[i]], IDENTITE, false, true, 1, 1, elan);
    if (!elan) elan = p.elan;
    axes.push(p.spin.seg[0].axe);
    vits.push(p.spin.seg[0].W);
    tours.push(p.spin.angleTotal / TAU);
  }
  var pireAxe = 0, pireW = 0;
  for (i = 1; i < axes.length; i++) {
    pireAxe = Math.max(pireAxe, norme(difference(axes[i], axes[0])));
    pireW = Math.max(pireW, Math.abs(vits[i] - vits[0]) / (Math.abs(vits[0]) + 1e-12));
  }
  verifier("les dés d'un même lancer partent du même élan", pireAxe < 1e-9 && pireW < 1e-9,
           "axe au pire " + pireAxe.toExponential(1) + ", vitesse " + pireW.toExponential(1));

  /* Sans élan commun, ils doivent différer : sinon le contrôle ci-dessus ne
     vérifierait rien. */
  var libresA = [], libresW = [];
  for (i = 0; i < 6; i++) {
    p = preparerLancer(SOLIDES.d6, IDENTITE, false, true, 1, 1, null);
    libresA.push(p.spin.seg[0].axe);
    libresW.push(p.spin.seg[0].W);
  }
  var memeA = 0, memeW = 0;
  for (i = 1; i < libresA.length; i++) {
    if (norme(difference(libresA[i], libresA[0])) < 1e-9) memeA++;
    if (Math.abs(libresW[i] - libresW[0]) < 1e-9) memeW++;
  }
  verifier("sans élan commun, chaque dé part du sien", memeA === 0 && memeW === 0,
           memeA + " axe(s) et " + memeW + " vitesse(s) identiques par hasard");

  var tmin = 9e9, tmax = 0;
  for (i = 0; i < tours.length; i++) {
    tmin = Math.min(tmin, tours[i]);
    tmax = Math.max(tmax, tours[i]);
  }
  verifier("l'élan partagé laisse un nombre de tours plausible",
           tmin > 0.8 && tmax < 8,
           "de " + tmin.toFixed(2) + " à " + tmax.toFixed(2) + " tours");
}

""" + s[i:]
print("    - le contrôle R")

rem(u"""  controlerTirage();
  controlerSuiviEclairage();""",
    u"""  controlerTirage();
  controlerElan();
  controlerSuiviEclairage();""",
    u"la liste des contrôles")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
