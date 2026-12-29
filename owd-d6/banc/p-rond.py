# -*- coding: utf-8 -*-
"""Le d10 se choisit sur sa rondeur A L'ECRAN, pas seulement dans l'espace."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()

# ------------------------------------------------------------- le solide
i = s.index(u"/* LE d10 EST UN TRAPÉZOÈDRE PENTAGONAL, ET IL Y EN A UNE INFINITÉ.")
j = s.index("\n}\n", s.index(u"function sommetsTrapezoedre() {")) + 3
NEUF = u"""/* LE d10 EST UN TRAPÉZOÈDRE PENTAGONAL, ET IL Y EN A UNE INFINITÉ.
   C'est une FAMILLE à un paramètre : deux couronnes de cinq sommets de rayon 1,
   décalées d'un dixième de tour, écartées de ±c, et deux pointes sur l'axe. La
   hauteur des pointes n'est pas libre : elle est imposée par la PLANÉITÉ des
   cerfs-volants. En écrivant que la pointe, deux sommets voisins d'une couronne
   et celui de l'autre qui s'intercale entre eux sont coplanaires, il vient

        h = c · (5 + 2√5).

   RESTE À CHOISIR c, ET C'EST TOUT LE SUJET. Trois critères ont été essayés, et
   les deux premiers ont été jugés à l'œil comme n'allant pas :

     — LE DUAL DE L'ANTIPRISME UNIFORME (c ≈ 0,190), membre canonique des
       mathématiques, le seul dont tous les dièdres soient égaux. C'est un fuseau,
       presque deux fois plus haut que large : rejeté ;
     — LE SOLIDE INSCRIPTIBLE (c ≈ 0,1062), dont les douze sommets sont sur une
       même sphère et qui maximise l'apothème sur le rayon, à 5^(−1/4) = 0,6687.
       C'est le plus rond DANS L'ESPACE, et pourtant il ne le paraît pas : vu de
       la seule pose où on le regarde — sa face de résultat droit devant — sa
       silhouette est 1,272 fois plus large que haute. Rejeté aussi, et c'est
       instructif : la rondeur d'un solide et celle de son image ne sont pas la
       même grandeur ;
     — CELUI-CI, qui tient les deux à la fois.

   ON MAXIMISE LE PRODUIT DE DEUX RONDEURS :

        (apothème / rayon)  ×  (rayon inscrit de la silhouette / son rayon
                                circonscrit, mesurés autour du centre du dé,
                                dans la pose où il est lu)

   La première dit que le solide serre sa sphère ; la seconde, que son CONTOUR à
   l'écran serre son disque. Chacune prise seule mène ailleurs — la première au
   solide inscriptible ci-dessus, la seconde à un disque plat de dix côtés, très
   rond de contour mais dont toutes les faces visibles reçoivent presque la même
   lumière, si bien qu'aucune arête ne sort et qu'il se lit comme un jeton. Leur
   produit n'a qu'un seul maximum sur toute la famille, et il donne

        c ≈ 0,130110,   apothème/rayon 0,5917,   silhouette 0,8030,
        largeur/hauteur 0,9572.

   Contre 0,6687 et 0,6772 pour le solide inscriptible : on perd huit centièmes
   de rondeur dans l'espace, on en gagne treize à l'écran, et la silhouette passe
   de nettement écrasée à quasi circulaire.

   LE PARAMÈTRE SE CHERCHE, IL NE S'ÉCRIT PAS. Une constante en dur ne dirait pas
   pourquoi elle vaut ce qu'elle vaut, et ne suivrait pas si l'on changeait la
   pose de lecture ou le nombre de faces. La recherche est une ternaire sur un
   intervalle où le produit est unimodal, et chaque essai passe par le VRAI
   `construireSolide` : le critère est donc mesuré sur le solide que la page
   utilisera, et non sur un modèle parallèle qui pourrait en diverger. */
function trapezoedreDe(c) {
  var h = c * (5 + 2 * Math.sqrt(5)), som = [], k, a;
  for (k = 0; k < 5; k++) {
    a = 2 * Math.PI * k / 5;
    som.push([Math.cos(a), c, Math.sin(a)]);
  }
  for (k = 0; k < 5; k++) {
    a = 2 * Math.PI * k / 5 + Math.PI / 5;
    som.push([Math.cos(a), -c, Math.sin(a)]);
  }
  som.push([0, h, 0]);
  som.push([0, -h, 0]);
  return som;
}

/* LE RAYON INSCRIT D'UNE SILHOUETTE, autour de l'origine et sans passer par une
   enveloppe convexe : c'est la plus courte des droites d'appui. On essaie toutes
   les droites portées par deux points projetés, on ne garde que celles qui
   laissent tous les autres du même côté — ce sont les côtés du contour — et l'on
   retient la plus proche. Le même raisonnement que `facesDe` en trois
   dimensions, à un rang de moins. */
function rayonInscritVu(pts) {
  var n = pts.length, i, j, k, ex, ey, L, ux, uy, h, dehors, mini = 1e9;
  for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
    if (i === j) continue;
    ex = pts[j][0] - pts[i][0];
    ey = pts[j][1] - pts[i][1];
    L = Math.sqrt(ex * ex + ey * ey);
    if (L < 1e-9) continue;
    ux = ey / L; uy = -ex / L;
    h = pts[i][0] * ux + pts[i][1] * uy;
    if (h <= 0 || h >= mini) continue;
    dehors = false;
    for (k = 0; k < n; k++) {
      if (pts[k][0] * ux + pts[k][1] * uy > h + 1e-9) { dehors = true; break; }
    }
    if (!dehors) mini = h;
  }
  return mini;
}

/* Les deux rondeurs d'un trapézoèdre, et leur produit. */
function rondeursDuD10(c) {
  var sol = construireSolide("d10", trapezoedreDe(c));
  var f = sol.faces[0], pts = [], i, x, y, R = 0;
  for (i = 0; i < sol.sommets.length; i++) {
    x = scal(f.u, sol.sommets[i]);
    y = scal(f.v, sol.sommets[i]);
    pts.push([x, y]);
    R = Math.max(R, Math.sqrt(x * x + y * y));
  }
  var espace = sol.apotheme / sol.rayon, ecran = rayonInscritVu(pts) / R;
  return { espace: espace, ecran: ecran, produit: espace * ecran };
}

function sommetsTrapezoedre() {
  var bas = 0.06, haut = 0.30, m1, m2, i;
  for (i = 0; i < 40; i++) {
    m1 = bas + (haut - bas) / 3;
    m2 = haut - (haut - bas) / 3;
    if (rondeursDuD10(m1).produit < rondeursDuD10(m2).produit) bas = m1; else haut = m2;
  }
  return trapezoedreDe((bas + haut) / 2);
}
"""
s = s[:i] + NEUF + s[j:]
print("    - le d10 se choisit sur ses deux rondeurs")

# ------------------------------------------------------------ le contrôle B
i = s.index(u"/* CONTRÔLE B — LE d10 EST LE BON MEMBRE DE SA FAMILLE.")
j = s.index("\n}\n", s.index(u"function controlerTrapezoedre() {")) + 3
s = s[:i] + u"""/* CONTRÔLE B — LE d10 EST LE BON MEMBRE DE SA FAMILLE.
   Le contrôle précédent vérifie que le solide EST un trapézoèdre. Celui-ci
   vérifie que c'est CELUI-LÀ. Deux façons de s'en assurer, dont une seule
   apprend quelque chose :

     — les deux rondeurs valent ce que le calcul annonce. C'est une confrontation
       à des nombres écrits à la main, donc un garde-fou contre une régression
       silencieuse du solide, mais cela ne dit pas que le choix est bon ;
     — LE PRODUIT DES DEUX EST MAXIMAL. On secoue le paramètre des deux côtés, sur
       toute la largeur de la famille, et le produit doit baisser à chaque fois.
       C'est la seule des deux qui interroge la famille ENTIÈRE plutôt qu'un
       point, donc la seule qui attraperait une ternaire tombée sur un maximum
       local ou sur le mauvais intervalle.

   Et une troisième, qui ne porte pas sur le solide mais sur ce qu'on en voit :
   la silhouette doit être aussi haute que large, à cinq pour cent près. C'est le
   défaut qui a été signalé à l'œil et qu'aucun contrôle ne relevait. */
function controlerTrapezoedre() {
  var sol = SOLIDES.d10, f = sol.faces[0], i, x, y, R = 0, pts = [];
  var xmin = 1e9, xmax = -1e9, ymin = 1e9, ymax = -1e9;
  for (i = 0; i < sol.sommets.length; i++) {
    x = scal(f.u, sol.sommets[i]);
    y = scal(f.v, sol.sommets[i]);
    pts.push([x, y]);
    R = Math.max(R, Math.sqrt(x * x + y * y));
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
    ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
  }
  var espace = sol.apotheme / sol.rayon, ecran = rayonInscritVu(pts) / R;
  verifier("le d10 a les deux rondeurs annoncées",
           Math.abs(espace - 0.5917) < 5e-4 && Math.abs(ecran - 0.8030) < 5e-4,
           "espace " + espace.toFixed(4) + " (0,5917) · écran " +
           ecran.toFixed(4) + " (0,8030)");

  var large = (xmax - xmin) / (ymax - ymin);
  verifier("la silhouette du d10 est aussi haute que large",
           Math.abs(large - 1) < 0.05,
           "largeur sur hauteur " + large.toFixed(4));

  /* Le paramètre retenu, relu depuis le solide : l'écartement des couronnes est
     la demi-distance des deux sommets qui ne sont pas des pointes. */
  var c0 = 0;
  for (i = 0; i < sol.sommets.length; i++) {
    var r = Math.sqrt(sol.sommets[i][0] * sol.sommets[i][0] +
                      sol.sommets[i][2] * sol.sommets[i][2]);
    if (r > 1e-6) c0 = Math.max(c0, Math.abs(sol.sommets[i][1]) / r);
  }
  var p0 = rondeursDuD10(c0).produit, bas = 0, pire = 0, k, e;
  for (k = 1; k <= 12; k++) {
    e = k * 0.008;
    if (rondeursDuD10(c0 - e).produit >= p0 || rondeursDuD10(c0 + e).produit >= p0) bas++;
    pire = Math.max(pire, rondeursDuD10(c0 - e).produit, rondeursDuD10(c0 + e).produit);
  }
  verifier("aucun autre trapézoèdre n'est plus rond, image comprise", bas === 0,
           bas === 0 ? "24 voisins essayés sur ±0,096, le meilleur à " +
           pire.toFixed(6) + " contre " + p0.toFixed(6) :
           bas + " voisin(s) meilleur(s)");
}

""" + s[j:]
print("    - le contrôle B éprouve les deux rondeurs")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
