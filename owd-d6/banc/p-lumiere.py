# -*- coding: utf-8 -*-
"""Le diviseur d'eclairage disparait, et deux controles prennent sa place."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ------------------------------------------------- le bloc du diviseur, ôté
i = s.index(u"/* LA CADENCE DE L'ÉCLAIRAGE, et pourquoi elle s'adapte.")
j = s.index("\n}\n", s.index(u"function reglerCadenceEclairage(dt) {")) + 3
s = s[:i] + u"""/* L'ÉCLAIRAGE SUIT CHAQUE IMAGE, ET IL N'Y A PLUS DE CADENCE À RÉGLER.

   IL Y EN A EU UNE, et elle a fini par coûter très exactement ce qu'elle
   prétendait épargner. Le principe semblait sain : la géométrie est ce qu'on
   regarde, l'ombrage n'est qu'un second ordre, donc quand la machine peine on
   n'éclaire qu'une image sur deux ou sur trois. Un diviseur montait à 3 quand
   les images s'allongeaient, redescendait quand elles raccourcissaient.

   ELLE A CASSÉ DEUX FOIS, DE DEUX FAÇONS DIFFÉRENTES, et c'est cela qui tranche.
   La première fois, ses seuils étaient écrits en millisecondes absolues : le
   diviseur montait à 3 dès le premier lancer sur tout écran de moins de 76 Hz et
   n'en redescendait jamais, si bien qu'un changement de couleur à l'arrêt ne
   repeignait qu'une face sur trois. La seconde fois, les seuils étaient devenus
   des multiples d'une période d'écran MESURÉE comme le plus court intervalle
   observé — un minimum à cliquet, qu'une seule image courte suffisait à faire
   tomber pour de bon, après quoi le diviseur se rebloquait en haut.

   ET SON EFFET N'ÉTAIT PAS CELUI QU'ON CROYAIT. Le compteur était UNIQUE pour
   les six dés, alors qu'`eclairer` est appelée une fois par dé et par image. Six
   appels, un modulo 3 : le motif retombait identique à chaque image, si bien que
   deux dés étaient éclairés à TOUTES les images et que les quatre autres ne
   l'étaient JAMAIS. Ce n'était pas un ombrage en retard d'une image, c'était un
   ombrage gelé sur les deux tiers du plateau pendant tout le lancer.

   MESURÉ, six dés, quatre-vingt-dix images d'un même lancer :

       diviseur 1    144 µs par image pour les six    0 face périmée sur 2 669
       diviseur 3    133 µs par image pour les six    1 304 périmées sur 2 666

   Le diviseur épargnait 11 µs par image — sept centièmes de pour cent d'une
   image de 16,7 ms — au prix de 48,9 % des faces visibles peintes faux. On le
   retire. Ce qui rend l'éclairage abordable n'a jamais été lui, c'est le cache
   par cran ci-dessus : 1 083 µs par image en écrivant toujours, 144 en n'écrivant
   que sur changement de cran. Le contrôle P vérifie désormais, image par image,
   qu'aucune face ne reste périmée. */
""" + s[j:]
print("    - le pavé du diviseur, remplacé par la mesure qui le condamne")

rem(u"""  if (!tout && LUM_DIVISEUR > 1) {
    lumCompteur++;
    if (lumCompteur % LUM_DIVISEUR) return;
  }

""", u"", u"la garde de cadence, ôtée d'eclairer")

rem(u"""  var brut = Math.min(50, maintenant - dernierInstant);
  reglerCadenceEclairage(brut);
  dernierInstant = maintenant;""",
    u"""  var brut = Math.min(50, maintenant - dernierInstant);
  dernierInstant = maintenant;""",
    u"la boucle n'a plus de cadence à régler")

rem(u"""  var sauve = LUM_DIVISEUR;
  LUM_DIVISEUR = 1;
  rendre(pistes[1], etat);   /* première fois : tout change */
  emises = 0;
  rendre(pistes[1], etat);   /* seconde fois : rien ne doit changer */
  var seconde = emises;
  LUM_DIVISEUR = sauve;
""",
    u"""  rendre(pistes[1], etat);   /* première fois : tout change */
  emises = 0;
  rendre(pistes[1], etat);   /* seconde fois : rien ne doit changer */
  var seconde = emises;
""",
    u"le contrôle K n'a plus de diviseur à neutraliser")

# ------------------------------------------------------ les deux contrôles
i = s.index(u"/* CONTRÔLE N — L'ENCRE NE BOUGE PAS PENDANT UN LANCER.")
s = s[:i] + u"""/* CONTRÔLE P — L'OMBRAGE NE RESTE JAMAIS EN ARRIÈRE.
   Le défaut que ce contrôle attrape a vécu longtemps sans être vu, parce qu'il
   ne produit ni erreur ni ralentissement : des faces simplement peintes de la
   couleur qu'elles avaient une seconde plus tôt. On rejoue donc un lancer
   complet des six dés et, à chaque image, on compare pour CHAQUE FACE VISIBLE la
   couleur réellement portée par l'élément à celle que le modèle demande. Zéro
   écart toléré : l'éclairage est exact ou il ne l'est pas.
   La lecture se fait dans le DOM et non dans le cache interne — un cache qui se
   tromperait de concert avec l'écriture qu'il protège se confirmerait lui-même. */
function controlerSuiviEclairage() {
  var perimees = 0, examinees = 0, images = 40, i, d, j, nz, R, sl, e;
  var sauve = [];
  for (d = 0; d < pistes.length; d++) {
    sauve.push({ q: pistes[d].qCourant, p: pistes[d].params });
    pistes[d].params = preparerLancer(pistes[d].solide, pistes[d].qCourant,
                                      false, true, 1, 1);
    pistes[d].dernierTon = [];
  }
  for (i = 0; i < images; i++) {
    for (d = 0; d < pistes.length; d++) {
      e = evaluer(pistes[d].params, pistes[d].params.T.tFin * i / (images - 1));
      rendre(pistes[d], e);
      R = qMatrice(e.q); sl = pistes[d].solide;
      for (j = 0; j < sl.n; j++) {
        nz = scal(R[2], sl.faces[j].n);
        if (nz <= 0) continue;
        examinees++;
        if (pistes[d].faces[j].style.getPropertyValue("--ton") !==
            TONS[tonIndex(clarteDe(nz))]) perimees++;
      }
    }
  }
  for (d = 0; d < pistes.length; d++) {
    pistes[d].qCourant = sauve[d].q;
    pistes[d].params = sauve[d].p;
    rendre(pistes[d], etatStatique(pistes[d]), true);
  }
  verifier("aucune face ne garde la couleur de l'image d'avant", perimees === 0,
           perimees === 0 ? examinees + " faces visibles examinées, sur " + images +
           " images des six dés" : perimees + " faces périmées sur " + examinees);
}

/* CONTRÔLE Q — CHAQUE DÉ TIRE SUR SES PROPRES FACES.
   `tirerFace(n)` rendait `(v % 6) + 1` au lieu de `(v % n) + 1` : les six dés
   tiraient tous entre 1 et 6, le d20 ne montrait jamais rien au-dessus de six,
   et le d4 plantait une fois sur trois en cherchant sa cinquième face. Le
   contrôle tire donc en nombre sur chaque solide et vérifie deux choses : que
   toutes les valeurs sortent, et qu'aucune autre ne sort. L'uniformité, elle, ne
   se prouve pas par un tirage — elle tient au rejet, et se lit dans le code. */
function controlerTirage() {
  var manques = "", dehors = "", tours = 4000;
  ORDRE_SOLIDES.forEach(function (nom) {
    var sol = SOLIDES[nom], vus = [], i, v;
    for (i = 0; i <= sol.n; i++) vus.push(0);
    for (i = 0; i < tours; i++) {
      v = tirerFace(sol.n);
      if (v < 1 || v > sol.n || v !== Math.floor(v)) { dehors += nom + " a sorti " + v + " ; "; break; }
      vus[v]++;
    }
    for (i = 1; i <= sol.n; i++) if (!vus[i]) manques += nom + " n'a jamais sorti " + i + " ; ";
  });
  verifier("chaque dé tire entre 1 et son nombre de faces, et les sort toutes",
           manques === "" && dehors === "",
           manques === "" && dehors === "" ?
           tours + " tirages par solide, les soixante valeurs sortent" : dehors + manques);
}

""" + s[i:]
print("    - les contrôles P et Q")

rem(u"""  controlerSolides();
  controlerPose();""",
    u"""  controlerSolides();
  controlerPose();
  controlerTirage();
  controlerSuiviEclairage();""",
    u"la liste des contrôles")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
