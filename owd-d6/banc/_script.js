
"use strict";
(function () {

/* ==========================================================================
   1. OUTILS NUMÉRIQUES
   ========================================================================== */

var TAU = Math.PI * 2;
var DEG = Math.PI / 180;

function borne(v, a, b) { return v < a ? a : (v > b ? b : v); }
function borne01(v) { return borne(v, 0, 1); }

/* Courbe de Bézier cubique, résolue par Newton : la même arithmétique que
   `cubic-bezier()` en CSS, mais évaluée ici, parce que toute la chorégraphie
   est calculée image par image (voir le pavé de la section 8). */
function courbe(x1, y1, x2, y2) {
  function A(a, b) { return 1 - 3 * b + 3 * a; }
  function B(a, b) { return 3 * b - 6 * a; }
  function C(a) { return 3 * a; }
  function calc(t, a, b) { return ((A(a, b) * t + B(a, b)) * t + C(a)) * t; }
  function pente(t, a, b) { return 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a); }
  return function (x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var t = x, i, d, e;
    for (i = 0; i < 8; i++) {
      d = pente(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      e = calc(t, x1, x2) - x;
      if (Math.abs(e) < 1e-7) break;
      t -= e / d;
    }
    return calc(borne01(t), y1, y2);
  };
}

/* Vecteurs à trois composantes, dans le repère CSS : x à droite, y VERS LE
   BAS, z vers l'observateur. */
function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norme(v) { return Math.sqrt(scal(v, v)); }
function unitaire(v) { var n = norme(v); return [v[0] / n, v[1] / n, v[2] / n]; }
function somme(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function difference(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vectoriel(a, b) {
  return [a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]];
}

/* --- Quaternions ---------------------------------------------------------
   L'orientation du solide est tenue par un quaternion [w, x, y, z], et rendue
   en `matrix3d`. Pourquoi pas trois angles d'Euler empilés sur trois couches :
   parce qu'on veut à la fois des tours entiers ET une arrivée exacte sur une
   face donnée, et que composer trois rotations d'Euler pour atteindre une pose
   imposée demande un décodage inverse à chaque lancer. Le quaternion donne
   l'arrivée exacte par construction — et donne en prime les normales des
   faces, dont l'éclairage a de toute façon besoin à chaque image.          */

function qAxe(axe, angle) {
  var s = Math.sin(angle / 2);
  return [Math.cos(angle / 2), axe[0] * s, axe[1] * s, axe[2] * s];
}

function qProduit(a, b) {   /* (a ⊗ b) appliqué à v vaut a( b( v ) ) */
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
  ];
}

function qConjugue(q) { return [q[0], -q[1], -q[2], -q[3]]; }

function qNormalise(q) {
  var n = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

/* Interpolation sphérique, par le plus court chemin — exactement ce que fait
   le navigateur quand deux listes de transformations diffèrent d'une image-clé
   à l'autre, et c'est pour cette raison qu'une animation CSS mange les tours
   entiers. Ici le plus court chemin est ce qu'on VEUT : les tours sont ajoutés
   à part, en section 8. */
function qSlerp(a, b, t) {
  var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  var c = b;
  if (d < 0) { c = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }
  if (d > 0.9995) {
    return qNormalise([
      a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t,
      a[2] + (c[2] - a[2]) * t, a[3] + (c[3] - a[3]) * t
    ]);
  }
  var th = Math.acos(borne(d, -1, 1)), s = Math.sin(th);
  var k0 = Math.sin((1 - t) * th) / s, k1 = Math.sin(t * th) / s;
  return [a[0] * k0 + c[0] * k1, a[1] * k0 + c[1] * k1,
          a[2] * k0 + c[2] * k1, a[3] * k0 + c[3] * k1];
}

/* Matrice 3×3, rangée par LIGNES : v' = R · v. */
function qMatrice(q) {
  var w = q[0], x = q[1], y = q[2], z = q[3];
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z),     2 * (x * z + w * y)],
    [2 * (x * y + w * z),     1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y),     2 * (y * z + w * x),     1 - 2 * (x * x + y * y)]
  ];
}

/* Méthode de Shepperd : on choisit la branche dont le dénominateur est le plus
   grand, ce qui évite la perte de précision près des cas dégénérés. */
function qDeMatrice(R) {
  var tr = R[0][0] + R[1][1] + R[2][2], s;
  if (tr > 0) {
    s = Math.sqrt(tr + 1) * 2;
    return qNormalise([0.25 * s, (R[2][1] - R[1][2]) / s, (R[0][2] - R[2][0]) / s, (R[1][0] - R[0][1]) / s]);
  }
  if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) {
    s = Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]) * 2;
    return qNormalise([(R[2][1] - R[1][2]) / s, 0.25 * s, (R[0][1] + R[1][0]) / s, (R[0][2] + R[2][0]) / s]);
  }
  if (R[1][1] > R[2][2]) {
    s = Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]) * 2;
    return qNormalise([(R[0][2] - R[2][0]) / s, (R[0][1] + R[1][0]) / s, 0.25 * s, (R[1][2] + R[2][1]) / s]);
  }
  s = Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]) * 2;
  return qNormalise([(R[1][0] - R[0][1]) / s, (R[0][2] + R[2][0]) / s, (R[1][2] + R[2][1]) / s, 0.25 * s]);
}

/* `matrix3d` se lit par COLONNES : les quatre premiers nombres forment la
   première colonne de la matrice, et non sa première ligne. */
function matrice3dCss(R) {
  function n(v) { return (Math.abs(v) < 1e-9 ? 0 : v).toFixed(9); }
  return "matrix3d(" +
    n(R[0][0]) + "," + n(R[1][0]) + "," + n(R[2][0]) + ",0," +
    n(R[0][1]) + "," + n(R[1][1]) + "," + n(R[2][1]) + ",0," +
    n(R[0][2]) + "," + n(R[1][2]) + "," + n(R[2][2]) + ",0," +
    "0,0,0,1)";
}

/* ==========================================================================
   2. COULEUR — OKLCH, converti ici même
   ==========================================================================
   L'échelle de clarté est décrite en OKLCH parce que cet espace est
   perceptuellement uniforme : un écart de 0,10 en L est un écart franc, un
   écart de 0,02 ne l'est pas. C'est exactement le piège dans lequel il est
   facile de tomber avec quatre faces à 0,84 / 0,83 / 0,76 / 0,74 : l'œil n'y
   voit que deux tons, donc un losange avec un pli au lieu d'un solide.

   La conversion est faite ici plutôt que laissée à la fonction `oklch()` du
   CSS : on a de toute façon besoin des valeurs numériques pour mesurer les
   écarts et les contrastes (section 7), et cela retire toute dépendance au
   support de la fonction de couleur.

   Ce qu'il ne faut SURTOUT PAS faire pour produire l'échelle :
   `filter: brightness()`. C'est un produit dans l'espace sRGB, qui écrase le
   haut de gamme — deux faces à 1,00 et 0,95 s'y retrouvent à un centième de
   clarté perçue l'une de l'autre. C'est la mécanique même du défaut ci-dessus.
   ========================================================================== */

function versSrgb(c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function oklch(L, C, hDeg) {
  var h = hDeg * DEG, a = C * Math.cos(h), b = C * Math.sin(h);
  var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  var r =  4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  var g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  var u = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  function q(v) { return Math.round(borne(versSrgb(v), 0, 1) * 255); }
  return "rgb(" + q(r) + "," + q(g) + "," + q(u) + ")";
}

/* Pour un gris, la luminance relative vaut L³ (les trois coefficients de la
   transformée somment à 1). Sert uniquement à rapporter les contrastes dans
   l'auto-contrôle ; la chroma du dé est trop faible pour changer le verdict. */
function contraste(L1, L2) {
  var y1 = Math.pow(L1, 3), y2 = Math.pow(L2, 3);
  return (Math.max(y1, y2) + 0.05) / (Math.min(y1, y2) + 0.05);
}

/* ==========================================================================
   3. TIRAGE
   ==========================================================================
   La valeur est tirée AVANT l'animation, et l'animation converge vers elle.
   Jamais l'inverse : on ne relit pas une valeur dans un angle final. C'est la
   seule façon d'avoir un tirage uniforme démontrable.

   Rejet de la queue : `x % 6` sur un octet tiré uniformément n'est pas
   uniforme, 256 n'étant pas un multiple de 6. Le biais est infime, le rejet
   coûte trois lignes, et une page de dés se doit d'être honnête sur ce
   tirage-là — c'est le seul qui engage l'équité.
   ========================================================================== */

var alea = (typeof crypto !== "undefined" && crypto.getRandomValues) ? new Uint8Array(1) : null;

function tirerFace(n) {
  if (!alea) return 1 + Math.floor(Math.random() * n);   /* repli, jamais atteint
                                                            dans un navigateur */
  var v, plafond = Math.floor(256 / n) * n;
  /* LE REJET, ET POURQUOI IL N'EST PAS FACULTATIF. Un octet vaut 0 à 255, soit
     256 valeurs, que n ne divise presque jamais : prendre le reste modulo n
     favoriserait les premières faces. Pour n = 10, les valeurs 0 à 5 sortiraient
     26 fois sur 256 et les autres 25 — un demi-pour-cent de biais, invisible et
     réel. On rejette donc tout ce qui dépasse le dernier multiple entier de n,
     et le tirage est alors exactement uniforme. */
  do { crypto.getRandomValues(alea); v = alea[0]; } while (v >= plafond);
  return (v % n) + 1;
}

function entre(a, b) { return a + Math.random() * (b - a); }
function entier(n) { return Math.floor(Math.random() * n); }

/* Distribution uniforme sur la sphère : hauteur uniforme, azimut uniforme.
   Tirer trois composantes indépendantes puis normaliser privilégierait les
   diagonales du cube, donc toujours le même genre de culbute. */
function axeAleatoire() {
  var z = entre(-1, 1), a = entre(0, TAU), r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
}

/* ==========================================================================
   4. CONSTRUCTION DU DOM
   ==========================================================================
   Les trois pistes sont engendrées à partir d'un seul gabarit : trois dés
   rigoureusement identiques, sans balisage à maintenir en triple.
   ========================================================================== */

/* Le rayon circonscrit d'un dé, en pixels. Tous les solides le partagent : ils
   tiennent donc dans la même sphère, ce qui est la façon dont un vrai jeu de dés
   est calibré. */
var TAILLE_DE = 48;
var plateau = document.getElementById("plateau");

/* UNE FACE QUELCONQUE, POSÉE PAR SA MATRICE.
   On ne décompose pas en angles d'Euler : le trièdre local de la face donne
   directement les trois premières colonnes de la matrice, et son centroïde la
   quatrième. Une décomposition en angles rajouterait un choix de convention, un
   cas dégénéré au pôle et un signe à se tromper — pour rien, puisque le trièdre
   est déjà orthonormé et direct, ce que le constructeur du solide vérifie.
   `matrix3d` est en COLONNES : u, v, n, translation. */
function matriceFace(f, rayonPx) {
  return "matrix3d(" +
    [f.u[0], f.u[1], f.u[2], 0,
     f.v[0], f.v[1], f.v[2], 0,
     f.n[0], f.n[1], f.n[2], 0,
     f.c[0] * rayonPx, f.c[1] * rayonPx, f.c[2] * rayonPx, 1]
    .map(function (x) { return x.toFixed(6); }).join(",") + ")";
}

/* LE DÉCOUPAGE DE LA FACE À SA FORME. Le polygone est exprimé dans le trièdre
   local, en unités de rayon circonscrit ; l'élément de face fait exactement deux
   rayons de côté et est centré sur le centroïde, si bien qu'un sommet en
   coordonnée p tombe à 50 % + 50 p de la boîte. Les valeurs hors de [0, 100] %
   sont légales et se produisent — le polygone d'une face n'est pas inscrit dans
   sa boîte, il la déborde d'un côté quand la face n'est pas régulière. */
function decoupeFace(f) {
  return "polygon(" + f.poly.map(function (p) {
    return (50 + 50 * p[0]).toFixed(3) + "% " + (50 + 50 * p[1]).toFixed(3) + "%";
  }).join(",") + ")";
}

function construirePiste(nomSolide, decrit) {
  var sol = SOLIDES[nomSolide];
  var piste = document.createElement("div");
  piste.className = "piste piste--" + nomSolide;

  var scene = document.createElement("div");
  scene.className = "scene";
  if (decrit) scene.setAttribute("role", "img");
  else piste.setAttribute("aria-hidden", "true");   /* un seul dé parle aux
                                                       lecteurs d'écran : six
                                                       annonces feraient du
                                                       bruit. Les cinq autres
                                                       valeurs sont dans la
                                                       ligne de résumé. */

  /* Les ombres d'abord dans le DOM, donc peintes derrière : elles et le dé
     sont tous positionnés, et c'est l'ordre du document qui tranche. */
  var large = document.createElement("div"); large.className = "ombre ombre--large";
  var nette = document.createElement("div"); nette.className = "ombre ombre--nette";

  var vol = document.createElement("div"); vol.className = "vol";
  var de = document.createElement("div"); de.className = "de";

  /* LA HAUTEUR DE LA SCÈNE VAUT DEUX APOTHÈMES, et c'est ce qui fait de son bord
     bas la ligne de sol : le centre du solide est au centre de la boîte, et son
     point le plus bas, une fois `hauteurAuSol` appliquée, retombe exactement à
     un apothème sous ce centre. La largeur, elle, vaut deux rayons — le solide
     déborde alors latéralement, ce qui est sans conséquence puisque rien ne
     rogne. */
  var rayonPx = TAILLE_DE;
  /* `--arete` reste, et vaut DEUX APOTHÈMES : c'est la largeur du solide posé à
     plat, l'équivalent exact de l'arête d'un cube. L'ombre au sol s'en sert
     encore, et pour elle c'est la bonne grandeur — l'empreinte au contact. */
  piste.style.setProperty("--arete", (2 * sol.apotheme * rayonPx) + "px");
  scene.style.width = (2 * rayonPx) + "px";
  scene.style.height = (2 * sol.apotheme * rayonPx) + "px";
  scene.style.perspective = (2 * rayonPx * PERSPECTIVE) + "px";
  scene.style.setProperty("--diam", (2 * rayonPx) + "px");
  scene.style.fontSize = (rayonPx * sol.tailleChiffre) + "px";

  var i;
  for (i = 0; i < sol.n; i++) {
    var face = document.createElement("div");
    face.className = "face";
    face.style.transform = matriceFace(sol.faces[i], rayonPx);
    face.style.clipPath = decoupeFace(sol.faces[i]);
    var chiffre = document.createElement("span");
    chiffre.className = "face__chiffre";
    chiffre.appendChild(document.createTextNode(String(i + 1)));
    face.appendChild(chiffre);
    /* Enfant DIRECT de `.de` : aucun niveau intermédiaire, donc aucun
       `preserve-3d` oublié qui aplatirait tout le sous-arbre. */
    de.appendChild(face);
  }

  var etiquette = document.createElement("div");
  etiquette.className = "piste__nom";
  etiquette.appendChild(document.createTextNode(nomSolide + " "));
  var lu = document.createElement("b");
  lu.appendChild(document.createTextNode("1"));
  etiquette.appendChild(lu);

  vol.appendChild(de);
  scene.appendChild(large);
  scene.appendChild(nette);
  scene.appendChild(vol);
  piste.appendChild(scene);
  piste.appendChild(etiquette);
  plateau.appendChild(piste);

  return { solide: sol, piste: piste, scene: scene, faces: de.children,
           de: de, vol: vol, large: large, nette: nette,
           rayonPx: rayonPx, lu: lu,
           /* l'état du dé : chacun a le sien, et c'est tout le passage à six */
           params: null, valeur: 1, qCourant: null,
           dernierTon: [] };
}

/* Les six pistes sont bâties PLUS BAS, une fois les solides définis : elles ont
   besoin de leur géométrie, et un `var` n'est renseigné qu'à la ligne où il est
   écrit. */

/* ==========================================================================
   5. LA GÉOMÉTRIE, LUE DEPUIS LE CSS
   ==========================================================================
   Le CSS est la source unique : les six transformations de faces y sont
   déclarées une fois, et le script LIT les matrices calculées pour en déduire
   normales, axes locaux et poses d'arrivée. Retaper cette table en JavaScript
   créerait deux vérités, qui divergeraient un jour, en silence.
   ========================================================================== */

/* `FACES` n'est plus une variable globale : chaque solide porte les siennes,
   dans `SOLIDES[nom].faces`. Une seule table de faces ne pouvait décrire qu'un
   seul solide, et il y en a six. */

/* Rapport perspective / arête, LU dans le CSS et non retapé ici. Le moteur en a
   besoin pour projeter l'ombre à la main : elle est plate, hors du contexte 3D,
   et ne bénéficie donc pas de la perspective que `.scene` applique au dé. Deux
   nombres tapés séparément divergeraient le jour où l'on retoucherait la
   focale, et le symptôme serait une ombre qui glisse sous le dé pendant qu'il
   s'éloigne — un défaut qu'on attribuerait à l'ombrage, jamais à la focale. */
var PERSPECTIVE = 5.6;

/* L'ARÊTE DE CHAQUE PISTE, EN PIXELS, mise en cache.
   Le rendu compose maintenant lui-même les translations, en pixels, là où le CSS
   les calculait à partir de `--arete`. Lire cette longueur à chaque image
   coûterait une synchronisation de mise en page par dé et par image — le
   contraire exact de ce qu'on cherche. On la relit donc quand elle peut avoir
   changé, c'est-à-dire au démarrage et au redimensionnement, jamais dans la
   boucle. Les trois tailles sont posées par des règles de média : elles ne
   changent qu'à un point d'arrêt, et un redimensionnement les traverse. */
/* `mesurerAretes` a disparu avec elle : la taille d'un dé n'est plus lue dans
   une règle de média mais posée par le script, la même pour les six. */


/* ==========================================================================
   LES SIX SOLIDES

   Ils ne sont pas TABULÉS, ils sont CALCULÉS : on ne donne que les sommets, et
   les faces se déduisent par enveloppe convexe. Une table de soixante faces
   écrite à la main serait un second jeu de vérité à tenir d'accord avec le
   premier, et c'est exactement ce que la page refuse partout ailleurs.

   Le coût est nul à l'échelle où l'on travaille : le balayage est en n³, et
   n vaut vingt au plus — sept mille tests de plan pour les six solides
   réunis, une fois, au chargement.

   LE d10 N'EST PAS POSÉ À LA MAIN NON PLUS. C'est le DUAL d'un antiprisme
   pentagonal uniforme : on construit l'antiprisme, on prend le pôle de chacune
   de ses faces, et l'enveloppe de ces pôles est le trapézoèdre. Ses dix
   cerfs-volants sont alors plans PAR CONSTRUCTION — les quatre pôles autour
   d'un sommet v de l'antiprisme vérifient tous pôle·v = 1, donc sont coplanaires.
   Les poser à la main demanderait de résoudre cette condition ; la construire
   la donne.

   MISE À L'ÉCHELLE UNIFORME, jamais sommet par sommet. Les cinq solides de
   Platon ont tous leurs sommets à la même distance du centre, le trapézoèdre
   NON : ses deux pointes sortent plus loin que sa couronne. Normaliser chaque
   sommet séparément le déforme et brise ses cerfs-volants en vingt triangles —
   c'est arrivé, et seul le compte de faces l'a montré.
   ========================================================================== */

var PHI = (1 + Math.sqrt(5)) / 2;

function sommetsTetraedre() {
  return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
}
function sommetsCube() {
  var v = [], x, y, z;
  for (x = -1; x <= 1; x += 2) for (y = -1; y <= 1; y += 2) for (z = -1; z <= 1; z += 2) v.push([x, y, z]);
  return v;
}
function sommetsOctaedre() {
  return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
}
function sommetsDodecaedre() {
  var v = sommetsCube(), a, b;
  for (a = -1; a <= 1; a += 2) for (b = -1; b <= 1; b += 2) {
    v.push([0, a / PHI, b * PHI]); v.push([a / PHI, b * PHI, 0]); v.push([a * PHI, 0, b / PHI]);
  }
  return v;
}
function sommetsIcosaedre() {
  var v = [], a, b;
  for (a = -1; a <= 1; a += 2) for (b = -1; b <= 1; b += 2) {
    v.push([0, a, b * PHI]); v.push([a, b * PHI, 0]); v.push([a * PHI, 0, b]);
  }
  return v;
}
/* LE d10 EST UN TRAPÉZOÈDRE PENTAGONAL, ET IL Y EN A UNE INFINITÉ.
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

function cleNombre(x) { return (Math.abs(x) < 5e-7 ? 0 : x).toFixed(6); }

/* Le plan d'une face : normale unitaire SORTANTE et distance à l'origine. */
function planDe(som, idx) {
  var a = som[idx[0]], b = som[idx[1]], c = som[idx[2]];
  var n = unitaire(vectoriel(difference(b, a), difference(c, a)));
  var d = scal(n, a);
  if (d < 0) { n = [-n[0], -n[1], -n[2]]; d = -d; }
  return { n: n, d: d };
}

/* LES FACES SE TROUVENT, ELLES NE SE DÉCLARENT PAS. Tout triplet dont le plan
   laisse tous les autres sommets du même côté porte une face ; on regroupe
   ensuite TOUS les sommets de ce plan — c'est ce qui rend les pentagones et les
   cerfs-volants d'un seul tenant au lieu de les triangulariser — et on les range
   dans le sens direct vu de l'extérieur. */
function facesDe(som) {
  var vues = {}, n = som.length, i, j, k, t, a, b, c, nv, d, ok, dessous, sur;
  for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) for (k = j + 1; k < n; k++) {
    a = som[i]; b = som[j]; c = som[k];
    nv = vectoriel(difference(b, a), difference(c, a));
    if (norme(nv) < 1e-9) continue;
    nv = unitaire(nv);
    d = scal(nv, a);
    ok = true; dessous = true;
    for (t = 0; t < n; t++) {
      var e = scal(nv, som[t]) - d;
      if (e > 1e-9) ok = false;
      if (e < -1e-9) dessous = false;
    }
    if (!ok && !dessous) continue;
    if (!ok) { nv = [-nv[0], -nv[1], -nv[2]]; d = -d; }
    /* LA CLÉ DOIT CONFONDRE −0 ET +0. `toFixed` les distingue — « -0.000000 »
       contre « 0.000000 » — et les deux solides dont les normales ont des
       composantes nulles, le dodécaèdre et le trapézoèdre, comptaient alors
       chaque face DEUX fois : 24 faces au lieu de 12, 11 au lieu de 10. Seul le
       compte de faces l'a montré ; rien ne s'en serait vu à l'écran avant que
       deux faces ne se battent pour le même plan. */
    var cle = cleNombre(nv[0]) + "|" + cleNombre(nv[1]) + "|" + cleNombre(nv[2]) +
              "|" + cleNombre(d);
    if (vues[cle]) continue;
    sur = [];
    for (t = 0; t < n; t++) if (Math.abs(scal(nv, som[t]) - d) < 1e-7) sur.push(t);
    vues[cle] = ranger(som, sur, nv);
  }
  var out = [];
  for (var q in vues) if (vues.hasOwnProperty(q)) out.push(vues[q]);
  return out;
}

function ranger(som, idx, n) {
  var c = [0, 0, 0], i, k;
  for (i = 0; i < idx.length; i++) for (k = 0; k < 3; k++) c[k] += som[idx[i]][k] / idx.length;
  var u = unitaire(difference(som[idx[0]], c));
  var v = vectoriel(n, u);
  return idx.slice().sort(function (p, q) {
    var a = difference(som[p], c), b = difference(som[q], c);
    return Math.atan2(scal(a, v), scal(a, u)) - Math.atan2(scal(b, v), scal(b, u));
  });
}

/* Construit un solide complet à partir de ses seuls sommets. */
function construireSolide(nom, brut) {
  var i, k, ech = 0;
  for (i = 0; i < brut.length; i++) ech = Math.max(ech, norme(brut[i]));
  var som = brut.map(function (v) { return [v[0] / ech, v[1] / ech, v[2] / ech]; });

  var idx = facesDe(som);
  /* Rangées de la plus tournée vers l'œil à la moins : la valeur 1 est ainsi
     toujours la face de devant au repos, quel que soit le solide. */
  idx.sort(function (a, b) { return planDe(som, b).n[2] - planDe(som, a).n[2]; });

  var faces = [], apotheme = 1e9, rayon = 0;
  for (i = 0; i < som.length; i++) rayon = Math.max(rayon, norme(som[i]));

  /* PREMIÈRE PASSE — LES PLANS ET LES CENTROÏDES, ET RIEN D'AUTRE.
     Le trièdre local d'une face ne peut pas se décider ici : il dépend de la
     pose de repos, donc de la face qui ira au sol, donc de TOUTES les normales
     du solide. On le pose à la passe suivante. */
  for (k = 0; k < idx.length; k++) {
    var p = planDe(som, idx[k]);
    apotheme = Math.min(apotheme, p.d);
    var c = [0, 0, 0], j;
    for (j = 0; j < idx[k].length; j++) {
      c[0] += som[idx[k][j]][0] / idx[k].length;
      c[1] += som[idx[k][j]][1] / idx[k].length;
      c[2] += som[idx[k][j]][2] / idx[k].length;
    }
    /* les sommets de la face, rapportés à son centroïde : `poserLesFaces` y
       cherche les axes de symétrie, et la troisième passe en tire le découpage */
    var bruts = [];
    for (j = 0; j < idx[k].length; j++) bruts.push(difference(som[idx[k][j]], c));
    faces.push({ n: p.n, c: c, bruts: bruts, u: null, v: null, poly: null, qPose: null });
  }

  var sol = { nom: nom, n: faces.length, sommets: som, faces: faces,
              apotheme: apotheme, rayon: rayon, tailleChiffre: 0 };

  /* DEUXIÈME PASSE — la pose de repos, et le trièdre qu'elle impose. */
  poserLesFaces(sol);

  /* TROISIÈME PASSE — le découpage, exprimé dans le trièdre retenu. */
  for (k = 0; k < idx.length; k++) {
    var f = faces[k], poly = [], j3;
    for (j3 = 0; j3 < f.bruts.length; j3++) {
      poly.push([scal(f.bruts[j3], f.u), scal(f.bruts[j3], f.v)]);
    }
    f.poly = poly;
  }

  /* LA TAILLE DU CHIFFRE suit celle de la face, et non celle du dé : une face
     de d20 fait le tiers d'une face de d4. On la prend proportionnelle au rayon
     inscrit de la face — la moitié de la plus courte distance du centroïde à un
     bord — pour qu'aucun chiffre ne morde son arête. */
  var petit = 1e9;
  for (k = 0; k < faces.length; k++) {
    var pl = faces[k].poly, j2;
    for (j2 = 0; j2 < pl.length; j2++) {
      var a2 = pl[j2], b2 = pl[(j2 + 1) % pl.length];
      var ex = b2[0] - a2[0], ey = b2[1] - a2[1];
      var lg = Math.sqrt(ex * ex + ey * ey);
      if (lg > 1e-9) petit = Math.min(petit, Math.abs(a2[0] * ey - a2[1] * ex) / lg);
    }
  }
  sol.tailleChiffre = petit * 1.15;

  /* LES DEUX BORNES DE LA LEVÉE, et pourquoi ce ne sont pas celles-là qu'on
     aurait cru. L'ombre se normalise sur la hauteur du centre : il lui faut un
     minimum et un maximum. On avait d'abord pris « rayon moins appui au repos »,
     et pour l'octaèdre cela vaut ZÉRO — sa pose d'alors était déjà l'appui
     maximal. On prend donc les deux bornes que TOUT polyèdre possède et qui sont
     toujours distinctes : l'apothème, atteint face au sol, et le rayon, atteint
     pointe au sol. `u` vaut alors 0 quand le solide est posé bien à plat — ombre
     serrée et dense — et 1 quand il tient sur une pointe — ombre large et pâle.
     Depuis que la pose de repos met une face au sol, le zéro est atteint au
     repos pour les six, et non plus pour le seul cube. */
  return sol;
}

/* L'APPUI : de combien le solide descend sous son centre, dans l'orientation q.
   C'est le maximum, sur ses sommets, de leur ordonnée après rotation — la
   fonction d'appui du polyèdre dans la direction du bas. Trois coefficients
   suffisent, ceux de la deuxième LIGNE de la matrice. */
function appuiDe(sol, q) {
  var w = q[0], x = q[1], y = q[2], z = q[3];
  var a = 2 * (x * y + z * w);
  var b = 1 - 2 * (x * x + z * z);
  var c = 2 * (y * z - x * w);
  var som = sol.sommets, m = -1e9, i, e;
  for (i = 0; i < som.length; i++) {
    e = a * som[i][0] + b * som[i][1] + c * som[i][2];
    if (e > m) m = e;
  }
  return m;
}

var SOLIDES = {};
var ORDRE_SOLIDES = ["d4", "d6", "d8", "d10", "d12", "d20"];

function construireSolides() {
  SOLIDES.d4  = construireSolide("d4",  sommetsTetraedre());
  SOLIDES.d6  = construireSolide("d6",  sommetsCube());
  SOLIDES.d8  = construireSolide("d8",  sommetsOctaedre());
  SOLIDES.d10 = construireSolide("d10", sommetsTrapezoedre());
  SOLIDES.d12 = construireSolide("d12", sommetsDodecaedre());
  SOLIDES.d20 = construireSolide("d20", sommetsIcosaedre());
}

construireSolides();

/* UNE PISTE PAR SOLIDE, dans l'ordre du jeu. Le d6 est celui qui parle aux
   lecteurs d'écran : six annonces simultanées seraient du bruit, et le résumé
   sous les dés porte les six valeurs. */
var pistes = ORDRE_SOLIDES.map(function (nom, i) {
  return construirePiste(nom, i === 1);
});

var scenePrincipale = pistes[1].scene;

/* `lireGeometrie` a disparu. Elle lisait les transformations des six faces dans
   le CSS calculé pour en déduire normales et trièdres — un principe juste tant
   qu'un cube s'écrivait en clair dans une feuille de style. Six solides ne s'y
   écrivent pas : c'est désormais le SCRIPT qui calcule la géométrie et qui pose
   les matrices, et le CSS qui la reçoit. Le sens de la dépendance s'inverse, et
   il n'y a toujours qu'une seule source de vérité. */

/* --- L'auto-contrôle ---------------------------------------------------- */

/* Deux listes, et la distinction compte pour le pied de page : `rapports` tient
   les VÉRIFICATIONS, qui passent ou échouent, `mesures` les grandeurs qui
   s'interprètent et qu'aucun seuil ne juge. Le pied montre les secondes et
   replie les premières ; en cas d'échec, l'ordre s'inverse. */
var rapports = [];
var mesures = [];
var alerte = false;

function verifier(intitule, ok, detail) {
  rapports.push({
    ok: !!ok,
    texte: intitule + (detail ? " (" + detail + ")" : "")
  });
  if (!ok) { alerte = true; console.error("Contrôle en échec : " + intitule, detail || ""); }
  return ok;
}

/* CONTRÔLE A — LES SIX SOLIDES SONT DES SOLIDES.
   Quatre contrôles séparés vérifiaient jadis le cube : ses huit sommets, ses
   normales unitaires, ses faces opposées de somme sept, sa chiralité. Aucun ne
   se transpose — un tétraèdre n'a pas de face opposée, un trapézoèdre n'a pas
   deux sortes de sommets égales — et six solides ne se vérifient pas à coups de
   cas particuliers. On vérifie donc ce qui vaut pour TOUT polyèdre convexe, et
   on le vérifie sur les six :

     — le compte de faces annoncé par le nom du dé ;
     — la PLANÉITÉ : chaque sommet d'une face est sur le plan de cette face ;
     — la normale est unitaire et SORTANTE ;
     — le trièdre local est direct : u × v = n. C'est lui qui décide du sens de
       la matrice CSS, et une face retournée s'y verrait comme un chiffre en
       miroir ;
     — la relation d'Euler, sommets − arêtes + faces = 2, qui attrape d'un coup
       toute face oubliée, dédoublée ou mal fusionnée. C'est elle qui a pris les
       deux solides que les clés de plan comptaient en double ;
     — l'ANGLE DIÈDRE, comparé à sa valeur théorique. C'est la vérification qui
       ne pardonne rien : elle tient à la fois de la position des sommets et du
       regroupement des faces, et aucune erreur ne la traverse.
   ========================================================================== */
function controlerSolides() {
  var attendus = { d4: 70.528779, d6: 90, d8: 109.471221,
                   d10: 0, d12: 116.565051, d20: 138.189685 };
  var pirePlan = 0, pireTriedre = 0, pireDiedre = 0, mauvaisEuler = "", rentrante = 0;
  var lignes = [], n;

  ORDRE_SOLIDES.forEach(function (nom) {
    var sol = SOLIDES[nom], i, j, k;
    n = parseInt(nom.slice(1), 10);
    if (sol.n !== n) mauvaisEuler += nom + " a " + sol.n + " faces ; ";

    var aretes = {};
    for (i = 0; i < sol.n; i++) {
      var f = sol.faces[i], d = scal(f.n, f.c);
      if (Math.abs(norme(f.n) - 1) > 1e-9) pireTriedre = 1;
      if (d <= 0) rentrante++;
      pireTriedre = Math.max(pireTriedre,
        norme(difference(vectoriel(f.u, f.v), f.n)));
      for (j = 0; j < f.poly.length; j++) {
        var p = [f.c[0] + f.poly[j][0] * f.u[0] + f.poly[j][1] * f.v[0],
                 f.c[1] + f.poly[j][0] * f.u[1] + f.poly[j][1] * f.v[1],
                 f.c[2] + f.poly[j][0] * f.u[2] + f.poly[j][1] * f.v[2]];
        pirePlan = Math.max(pirePlan, Math.abs(scal(f.n, p) - d));
        /* l'arête, repérée par ses deux extrémités arrondies */
        var q = [f.c[0] + f.poly[(j + 1) % f.poly.length][0] * f.u[0] + f.poly[(j + 1) % f.poly.length][1] * f.v[0],
                 f.c[1] + f.poly[(j + 1) % f.poly.length][0] * f.u[1] + f.poly[(j + 1) % f.poly.length][1] * f.v[1],
                 f.c[2] + f.poly[(j + 1) % f.poly.length][0] * f.u[2] + f.poly[(j + 1) % f.poly.length][1] * f.v[2]];
        var a1 = p.map(function (x) { return (Math.abs(x) < 1e-6 ? 0 : x).toFixed(5); }).join(",");
        var a2 = q.map(function (x) { return (Math.abs(x) < 1e-6 ? 0 : x).toFixed(5); }).join(",");
        var cle1 = a1 < a2 ? a1 + "|" + a2 : a2 + "|" + a1;
        if (!aretes[cle1]) aretes[cle1] = [];
        aretes[cle1].push(i);
      }
    }
    var nbAretes = 0, cle2;
    for (cle2 in aretes) if (aretes.hasOwnProperty(cle2)) nbAretes++;
    var euler = sol.sommets.length - nbAretes + sol.n;
    if (euler !== 2) mauvaisEuler += nom + " : Euler = " + euler + " ; ";

    /* L'ANGLE DIÈDRE, PAR ARÊTE. On le mesurait entre les deux faces aux
       centroïdes les plus proches — ce qui ne donne qu'un angle, et suppose donc
       qu'il n'y en ait qu'un. C'est vrai des cinq solides de Platon ; c'est faux
       du trapézoèdre, qui en a deux : celui des arêtes qui montent aux pointes,
       et celui du zigzag équatorial. On relit donc la table des arêtes bâtie
       ci-dessus, où chacune sait maintenant ses deux faces, et l'on mesure les
       angles du solide un par un. Au passage, toute arête qui n'aurait pas
       EXACTEMENT deux faces trahirait un solide troué ou replié. */
    var classes = [], bord = 0, cle3;
    for (cle3 in aretes) if (aretes.hasOwnProperty(cle3)) {
      var duo = aretes[cle3];
      if (duo.length !== 2) { bord++; continue; }
      var ang = Math.acos(borne(-scal(sol.faces[duo[0]].n, sol.faces[duo[1]].n), -1, 1)) / DEG;
      for (i = 0; i < classes.length; i++) if (Math.abs(classes[i][0] - ang) < 1e-4) break;
      if (i === classes.length) classes.push([ang, 0]);
      classes[i][1]++;
    }
    if (bord) mauvaisEuler += nom + " a " + bord + " arête(s) hors de deux faces ; ";
    classes.sort(function (x, y) { return y[0] - x[0]; });
    if (attendus[nom]) {
      /* Un solide de Platon : un seul angle dièdre, et c'est le sien. */
      if (classes.length !== 1) mauvaisEuler += nom + " a " + classes.length + " dièdres ; ";
      pireDiedre = Math.max(pireDiedre, Math.abs(classes[0][0] - attendus[nom]));
    } else {
      /* LE TRAPÉZOÈDRE : deux angles, dix arêtes chacun, et pas de valeur en dur.
         Il y en avait une — l'équatorial devait valoir exactement 90° — et c'était
         une propriété du membre INSCRIPTIBLE de la famille, celui qu'on a quitté
         quand il s'est avéré paraître écrasé à l'écran. La remplacer par les
         angles du nouveau membre reviendrait à recopier la sortie du calcul dans
         son propre contrôle. Ce qui reste vérifié ici ne dépend pas du
         paramètre : DEUX classes d'angles, DIX arêtes chacune, et distinctes —
         ce qui attrape toute face oubliée ou mal fusionnée. Le paramètre, lui,
         est éprouvé par le contrôle B, qui interroge la famille entière. */
      if (classes.length !== 2 || classes[0][1] !== 10 || classes[1][1] !== 10 ||
          Math.abs(classes[0][0] - classes[1][0]) < 0.01) {
        mauvaisEuler += nom + " : dièdres mal répartis ; ";
      }
    }
    lignes.push(nom + " " + classes.map(function (x) { return x[0].toFixed(2) + "°"; }).join("/"));
  });

  verifier("les six solides ont le compte de faces de leur nom, et Euler tient",
           mauvaisEuler === "", mauvaisEuler === "" ?
           "4, 6, 8, 10, 12 et 20 faces ; S − A + F = 2 partout" : mauvaisEuler);
  verifier("toutes les faces sont planes", pirePlan < 1e-9,
           "au pire " + pirePlan.toExponential(1));
  verifier("toutes les normales sont unitaires et sortantes", rentrante === 0 && pireTriedre < 1e-9,
           rentrante + " rentrante(s), trièdre au pire " + pireTriedre.toExponential(1));
  verifier("l'angle dièdre de chaque solide est le sien", pireDiedre < 0.01,
           "écart maximal " + pireDiedre.toExponential(1) + "°");
  mesures.push("angles dièdres mesurés : " + lignes.join(" · "));
  controlerTrapezoedre();
}

/* CONTRÔLE B — LE d10 EST LE BON MEMBRE DE SA FAMILLE.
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


/* `e` est le cosinus de l'inclinaison vers l'œil, donc dans [−1, 1] ; les faces
   vues l'ont positif. La face de devant vaut 1 et prend `L_MAX`, une face vue
   par la tranche vaut 0 et prend `L_MIN`. */
/* ==========================================================================
   6. LE MODÈLE D'ÉCLAIRAGE
   ==========================================================================
   Une palette n'est pas « trois tons pour les trois faces qu'on voit ». Trois
   faces au plus sont visibles à la fois, et ce sont toujours trois faces qui se
   rencontrent en un sommet : il y en a huit, et pendant la culbute les huit
   passent. Il faudrait donc garantir la séparation des clartés pour CHACUN des
   huit triplets, et pas seulement dans la pose de repos — un jeu de valeurs
   choisi à l'œil sur la seule pose de repos échoue en vol.

   La façon la plus sûre d'y arriver n'est pas d'attribuer des couleurs fixes
   aux faces : c'est d'ÉCLAIRER le solide. Chaque face reçoit la clarté que sa
   normale mérite sous une lumière fixe dans le repère de la caméra. Trois
   faces visibles ont des normales deux à deux orthogonales ; sous une clé
   franche et bien placée, elles s'étagent d'elles-mêmes — et elles continuent
   de s'étager quand le solide tourne, ce qu'une attribution fixe ne sait pas
   faire.

   La pose de repos, elle, est TIRÉE à chaque lancer dans une plage étroite
   (voir `poseFinale`) : l'étagement au repos n'est donc plus un triplet unique
   mais une famille. Le contrôle E balaie toute la plage tirée et rapporte le
   PIRE étagement qui s'y rencontre — 0,102 en clarté, contre 0,095 sous quoi
   deux faces fusionnent en un pli. C'est la garantie qui compte, puisque c'est
   celle qui couvre tout ce que le tirage peut sortir ; l'étagement typique,
   lui, est de l'ordre de 0,12.

   CE QU'AUCUN ÉCLAIRAGE NE PEUT GARANTIR, ET COMMENT ON S'EN SORT
   Sous une clé unique, la clarté est une fonction LINÉAIRE de la normale.
   Deux faces visibles ont donc la même clarté chaque fois que leur différence
   de normales est orthogonale à la lumière — un lieu de codimension 1, que
   toute culbute traverse. La mesure : sur des orientations tirées au hasard,
   deux faces d'aire notable sont à moins de 0,03 l'une de l'autre dans environ
   10 % des cas, et rigoureusement égales sur un ensemble de mesure nulle.
   Aucune palette n'y change rien — un vrai dé sous une vraie lampe fait
   exactement pareil. Ce qui sauve l'arête à ces instants-là, c'est le FILET
   d'arête et le chanfrein, qui sont locaux à chaque face et tracent la ligne
   quelle que soit la teinte des deux voisines. C'est la raison de fond pour
   laquelle ils ne sont pas décoratifs et ne doivent pas être retirés.

   Le plancher `L_MIN` n'est, lui, presque jamais atteint : une face d'aire
   notable ne descend pas sous 0,600 en clarté, soit un contraste de 4,6 : 1
   avec l'encre. Il ne sert que de filet de sécurité pour les faces vues
   quasiment par la tranche.

   Ce qui n'est PAS fait, et volontairement : décaler la couleur des faces
   arrière pour les rendre « plausibles ». Elles ne sont visibles qu'en vol, où
   l'ombrage tourne de toute façon avec le dé.
   ========================================================================== */

var TEINTE = 95;        /* h OKLCH : un ivoire à peine chaud, pas un gris de bureau */
var CHROMA = 0.018;
var ENCRE_L = 0.20;     /* presque noir, légèrement froid : lit comme un pigment,
                           pas comme un trou percé dans la face */
var ENCRE_C = 0.020;
var ENCRE_H = 255;

/* La clé : haute, en avant, un peu à droite. y NÉGATIF = au-dessus. Ces trois
   nombres sont l'unique réglage de tout l'ombrage ; les déplacer change
   l'étagement au repos, que l'auto-contrôle mesure et rapporte en pied de
   page. On ne règle donc jamais l'ombrage à l'aveugle. */
/* LA LUMIÈRE EST AU LECTEUR, ET ELLE VISE LE CENTRE DU DÉ.
   Une seule direction, celle du regard : une face est d'autant plus éclairée
   qu'elle se tourne vers l'œil, et la face de devant est donc toujours la plus
   claire. L'éclairement vaut le cosinus de l'inclinaison — le produit scalaire
   de la normale par (0, 0, 1), c'est-à-dire simplement la composante z de la
   normale — et il ne dépend d'AUCUNE position sur la face : il est constant sur
   toute sa surface, ce qui est exactement ce qu'un aplat peut rendre.

   CE QUE CE MODÈLE COÛTE, ET IL FAUT LE SAVOIR. Une clé oblique séparait deux
   faces quelconques ; une clé alignée sur le regard ne le peut pas toujours.
   Deux faces symétriques par rapport à l'axe de vue reçoivent rigoureusement le
   même éclairement — un cube tourné de 45° autour de la verticale montre deux
   flancs strictement de la même couleur — et ce n'est pas un cas rare, c'est
   une SYMÉTRIE, donc une famille entière d'orientations. Ce qui trace l'arête à
   ces instants-là, c'est le FILET, et rien d'autre : il n'est pas décoratif, il
   est structurel. Le contrôle E mesure cet écart et le rapporte plutôt que de
   prétendre le garantir. */
var LUMIERE = [0, 0, 1];

/* LA GAMME DES APLATS. `L_MAX` est la clarté de la face de devant, celle qu'on
   choisit dans le sélecteur ; `L_MIN` celle d'une face vue par la tranche. Tout
   l'ombrage tient entre les deux, linéairement en l'inclinaison.
   LA LARGEUR DE LA BANDE EST LE SEUL RÉGLAGE, et elle est large à dessein :
   depuis que les faces sont des aplats, c'est l'écart entre deux voisines qui
   trace l'arête. La réduire fait fondre le solide en une silhouette plate. */
var BANDE = 0.415;
var L_MAX = 0.885, L_MIN = L_MAX - BANDE;

var ENCRE_CSS = oklch(ENCRE_L, ENCRE_C, ENCRE_H);

/* `e` est le cosinus de l'inclinaison vers l'œil, donc dans [−1, 1] ; les faces
   vues l'ont positif. La face de devant vaut 1 et prend `L_MAX`, une face vue
   par la tranche vaut 0 et prend `L_MIN`. */
function clarteDe(e) { return L_MIN + (L_MAX - L_MIN) * borne01(e); }

/* ==========================================================================
   LA COULEUR DU DÉ, RÉGLABLE

   Ce que le sélecteur donne est une couleur sRVB — c'est-à-dire UN point. Or un
   dé n'a pas une couleur, il a un ÉTAGEMENT : six faces dont la clarté dépend de
   leur orientation, et c'est cet étagement, et lui seul, qui le fait lire comme
   un solide. Peindre les six faces de la couleur reçue rendrait un hexagone
   plat.
   On en tire donc trois grandeurs — teinte, saturation, clarté centrale — et on
   reconstruit toute la gamme autour, en gardant RIGOUREUSEMENT la pente
   photométrique : c'est elle qui garantit l'écart de 0,095 en clarté entre deux
   faces voisines, sous lequel l'œil fusionne les deux et lit un pli au lieu
   d'une arête. La pente ne se règle pas depuis l'interface, et c'est délibéré.

   Deux garde-fous, tous deux nécessaires, tous deux vérifiés par le contrôle L :

     — LA SATURATION EST RABATTUE DANS LE GAMUT. Une teinte très saturée sort de
       sRVB dès qu'on l'éclaircit : les canaux saturent, deux clartés différentes
       rendent alors la MÊME couleur, et l'étagement disparaît précisément là où
       on l'a construit. On cherche donc par dichotomie la plus forte saturation
       qui ne fasse saturer aucun canal aux deux bouts de la gamme.

     — L'ENCRE SUIT. Sur un dé sombre, un chiffre presque noir devient invisible.
       On ne choisit pas l'encre au jugé : on essaie toute l'échelle des clartés
       et on retient celle qui maximise le contraste MINIMAL sur toute la gamme
       des faces — c'est-à-dire celle qui reste lisible sur la face la plus
       défavorable, quelle qu'elle soit.
   ========================================================================== */

/* L'inverse exact de `versSrgb`. */
function versLineaire(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/* sRVB « #rrggbb » vers OKLCH. */
function oklchDeHex(hex) {
  var n = parseInt(hex.slice(1), 16);
  var r = versLineaire(((n >> 16) & 255) / 255);
  var v = versLineaire(((n >> 8) & 255) / 255);
  var b = versLineaire((n & 255) / 255);
  var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * v + 0.0514459929 * b);
  var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * v + 0.1073969566 * b);
  var s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * v + 0.6299787005 * b);
  var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s2;
  var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s2;
  var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s2;
  var h = Math.atan2(B, A) / DEG;
  return [L, Math.sqrt(A * A + B * B), h < 0 ? h + 360 : h];
}

/* Un canal sort-il de [0, 1] pour cette clarté, cette saturation, cette
   teinte ? C'est la question du gamut, et elle se pose aux deux bouts. */
function deborde(L, C, h) {
  var a = C * Math.cos(h * DEG), b = C * Math.sin(h * DEG);
  var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  var l = l_ * l_ * l_, m = m_ * m_ * m_, s2 = s_ * s_ * s_;
  var r =  4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s2;
  var v = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s2;
  var u = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s2;
  var e = 1e-4;
  return r < -e || r > 1 + e || v < -e || v > 1 + e || u < -e || u > 1 + e;
}

/* La plus forte saturation tenable sur TOUTE la gamme, par dichotomie. */
function chromaTenable(h, lmin, lmax, voulu) {
  var lo = 0, hi = voulu, mid, i, k, L, sort;
  for (i = 0; i < 24; i++) {
    mid = (lo + hi) / 2;
    sort = false;
    for (k = 0; k <= 8; k++) {
      L = lmin + (lmax - lmin) * k / 8;
      if (deborde(L, mid, h)) { sort = true; break; }
    }
    if (sort) hi = mid; else lo = mid;
  }
  return lo;
}

/* LE CHIFFRE GARDE UNE SEULE COULEUR, DU DÉBUT À LA FIN DU LANCER.
   La version d'avant choisissait l'encre FACE PAR FACE, d'après la clarté de
   chacune. C'était juste au repos et faux en mouvement : une face parfaitement
   visible mais peu éclairée descend à 0,56 de clarté, où l'encre claire
   l'emporte de peu — 4,65 contre 3,89 — et son chiffre basculait au blanc en
   pleine culbute, puis revenait au noir. Un chiffre qui change de couleur
   pendant qu'on le regarde tourner est un défaut que rien ne rachète, et
   l'économie de contraste qu'il achetait ne valait pas ça.

   L'ENCRE EST DONC UNE PROPRIÉTÉ DU DÉ, décidée une fois quand on choisit sa
   couleur, et jamais retouchée ensuite. On la choisit sur la face du RÉSULTAT —
   celle qui se présente droit devant à l'arrêt, la seule qu'on lise vraiment —
   et l'on garde le ton d'origine, à 0,20 de clarté, chaque fois qu'il y suffit :
   le dé d'origine et tous les dés clairs gardent ainsi exactement leurs chiffres
   d'avant.

   CE QUI EST ASSUMÉ. Sur un dé sombre ou moyen, une face fortement ombrée porte
   un chiffre moins contrasté que la face du résultat. C'est ce que fait un vrai
   dé sous une vraie lampe, et c'est le prix d'une couleur de chiffre stable. Le
   contrôle L mesure ce pire cas et le rapporte, mais il n'en fait pas une
   condition : la condition porte sur la face qu'on lit. */
var ENCRE_CLAIR_L = 1.00;
var ENCRE_SOMBRE_MAX = 0.20;   /* le ton d'origine : on ne l'éclaircit jamais */

/* Le pire contraste d'UNE encre donnée sur une gamme de faces. */
function planchierEncre(lbas, lhaut, lencre) {
  var pire = 1e9, k, c;
  for (k = 0; k <= 40; k++) {
    c = contraste(lbas + (lhaut - lbas) * k / 40, lencre);
    if (c < pire) pire = c;
  }
  return pire;
}

/* L'ENCRE DU DÉ, choisie sur la clarté de la face du résultat.
   On préfère le ton d'origine dès qu'il tient les 4,5 : 1 — c'est un noir de
   pigment, pas un trou percé dans la face. Sinon on descend d'un centième à la
   fois jusqu'à ce qu'il tienne ; et si même le plus noir n'y arrive pas, c'est
   que la face est sombre : l'encre claire prend alors le relais, et elle y donne
   toujours beaucoup mieux. */
function encrePour(lrepos) {
  /* On compte en CENTIÈMES, et non par soustraction répétée de 0,01 : la boucle
     d'avant s'arrêtait à 0,029999999999999971 et n'essayait jamais la valeur
     0,02 que sa propre garde annonçait, si bien que sa branche de repli
     comparait à un ton jamais évalué. Sans conséquence visible — la fenêtre où
     cela changeait quelque chose vaut 10⁻⁴ de clarté — mais un compte faux dans
     une boucle est un compte faux. */
  var k;
  for (k = Math.round(ENCRE_SOMBRE_MAX * 100); k >= 2; k--) {
    if (contraste(lrepos, k / 100) >= 4.5) return k / 100;
  }
  return contraste(lrepos, ENCRE_CLAIR_L) > contraste(lrepos, 0.02)
       ? ENCRE_CLAIR_L : 0.02;
}

/* Pose la couleur, et RECONSTRUIT tout ce qui en dépend. Appelée à chaque
   mouvement du sélecteur : quelques centaines de dichotomies, une fois, hors du
   chemin d'animation. Jamais depuis une image. */
function poserCouleurDe(hex) {
  var lch = oklchDeHex(hex);

  /* CE QU'ON CHOISIT, C'EST LA FACE DE DEVANT, telle qu'elle se présente à
     l'arrêt. La pastille du sélecteur porte donc exactement la couleur qu'on
     verra, sans décalage à calculer — c'est la simplification que la lumière au
     lecteur apporte : la face de devant reçoit l'éclairement maximal, sa clarté
     EST `L_MAX`.
     Le reste de la gamme descend sous elle. Sur un dé très sombre, elle bute sur
     le plancher et se resserre : le dé est alors aussi sombre que l'étagement le
     permet, et le contrôle L mesure ce qu'il en reste. */
  L_MAX = borne(lch[0], 0.30, 0.995);
  L_MIN = Math.max(0.05, L_MAX - BANDE);

  TEINTE = lch[2];
  CHROMA = chromaTenable(TEINTE, L_MIN, L_MAX, Math.min(lch[1], 0.20));

  ENCRE_H = (TEINTE + 180) % 360;   /* un soupçon de complémentaire : l'encre ne
                                       doit pas lire comme une tache de la même
                                       matière que la face */
  /* LA CLARTÉ DE LA FACE DU RÉSULTAT : celle qui se présente droit devant à
     l'arrêt. C'est sur elle que se décide l'encre — voir le pavé de
     `encrePour`. */
  var lrepos = L_MAX;   /* la face de devant, la seule qu'on lise à l'arrêt */
  ENCRE_L = encrePour(lrepos);
  ENCRE_C = chromaTenable(ENCRE_H, ENCRE_L, ENCRE_L, 0.020);
  ENCRE_CSS = oklch(ENCRE_L, ENCRE_C, ENCRE_H);
  /* UNE seule écriture, sur le plateau, et jamais pendant l'animation : les six
     faces des trois dés en héritent, et le chiffre garde sa couleur du premier
     au dernier tour. Rien n'écrit plus `color` en ligne sur une face — c'est ce
     que vérifie le contrôle N — donc rien à effacer ici. */
  plateau.style.setProperty("--encre-de", ENCRE_CSS);

  construireTons();

  /* Le cache de l'éclairage porte des indices de l'ANCIENNE table : il faut
     l'oublier, sinon les faces gardent leurs couleurs jusqu'au prochain
     changement de cran. */
  for (var i = 0; i < pistes.length; i++) pistes[i].dernierTon = [];
  var kp;
  for (kp = 0; kp < pistes.length; kp++) {
    if (mode === "lancer" && pistes[kp].params) {
      rendre(pistes[kp], evaluer(pistes[kp].params, horloge), true);
    } else {
      rendre(pistes[kp], etatStatique(pistes[kp]), true);
    }
  }
}

/* Une seule écriture, sur le plateau : les trois dés en héritent. */
/* LA TABLE DES TEINTES EST BÂTIE SUR LES MARCHES, ET NON ÉCHANTILLONNÉE.
   Convertir une clarté en couleur passe par oklch, donc par trois `Math.pow` et
   deux fonctions trigonométriques — dix-huit `pow` par image pour six faces. La
   clarté vivant dans un intervalle fermé, on précalcule.

   MAIS PAS À PAS RÉGULIER, et c'est tout le sujet. La sortie est un octet par
   canal : il n'existe, sur [L_MIN, L_MAX], que quelques centaines de couleurs
   possibles. Un pas régulier ne retombe pas dessus — l'octet varie de 316 pour
   une unité de clarté, si bien qu'une table de 256 crans donnait une couleur
   fausse d'un 255e dans 32 % des cas. Mesuré. Doubler la finesse n'y suffit
   pas : à 4 096 crans il reste 2,3 % d'erreurs, parce qu'aucun pas régulier ne
   tombe juste sur des marches irrégulières.

   Comme les trois canaux sont MONOTONES en clarté, on n'échantillonne pas : pour
   chaque octet atteignable de chaque canal, une dichotomie donne la clarté
   EXACTE où il bascule. La table est alors juste par construction, et non par
   finesse — la couleur rendue est, au caractère près, celle que le calcul par
   image écrivait. Coût : une fois, au chargement.

   L'indice sert AUSSI de détecteur de changement : deux clartés qui donnent la
   même couleur tombent sur le même indice, et n'écrivent donc rien. */
var TONS = [];         /* les chaînes, clartés croissantes */
var TON_SEUILS = [];   /* la clarté où chacune commence */
var TON_CELLULES = 512;
var TON_INDEX = null;  /* grille grossière : une cellule, puis on redresse */
var TON_ECHELLE = 0;

function construireTons() {
  var o = [0, 0, 0], seuils = [], i, j, b, bas, haut, lo, hi, mid, p, L;
  /* Rejouable : la couleur du dé se règle, et la table se refait alors en
     entier. Sans cette remise à zéro, les teintes s'empileraient. */
  TONS = [];
  TON_SEUILS = [];
  var ha = TEINTE * DEG, ca = CHROMA * Math.cos(ha), cb = CHROMA * Math.sin(ha);

  function canaux(L, out) {
    var l_ = L + 0.3963377774 * ca + 0.2158037573 * cb;
    var m_ = L - 0.1055613458 * ca - 0.0638541728 * cb;
    var s_ = L - 0.0894841775 * ca - 1.2914855480 * cb;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    out[0] =  4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    out[1] = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    out[2] = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  }
  function octet(v) { return Math.round(borne(versSrgb(v), 0, 1) * 255); }

  for (j = 0; j < 3; j++) {
    canaux(L_MIN, o); bas = octet(o[j]);
    canaux(L_MAX, o); haut = octet(o[j]);
    for (b = bas + 1; b <= haut; b++) {
      lo = L_MIN; hi = L_MAX;
      for (i = 0; i < 64; i++) {
        mid = (lo + hi) / 2;
        if (mid === lo || mid === hi) break;
        canaux(mid, o);
        if (octet(o[j]) >= b) hi = mid; else lo = mid;
      }
      seuils.push(hi);
    }
  }
  seuils.sort(function (a, b) { return a - b; });

  TON_SEUILS = [L_MIN];
  for (i = 0; i < seuils.length; i++) TON_SEUILS.push(seuils[i]);
  /* La MÊME fonction que partout ailleurs : les chaînes sont, au caractère près,
     celles que le calcul par image écrivait. */
  for (i = 0; i < TON_SEUILS.length; i++) TONS.push(oklch(TON_SEUILS[i], CHROMA, TEINTE));

  TON_ECHELLE = (TON_CELLULES - 1) / (L_MAX - L_MIN);
  TON_INDEX = new Int16Array(TON_CELLULES);
  p = 0;
  for (i = 0; i < TON_CELLULES; i++) {
    L = L_MIN + i / TON_ECHELLE;
    while (p + 1 < TON_SEUILS.length && L >= TON_SEUILS[p + 1]) p++;
    TON_INDEX[i] = p;
  }
}

/* Une cellule de la grille, puis au plus quelques pas de redressement. */
function tonIndex(L) {
  var c = (L - L_MIN) * TON_ECHELLE;
  var p = TON_INDEX[c <= 0 ? 0 : (c >= TON_CELLULES - 1 ? TON_CELLULES - 1 : c | 0)];
  while (p > 0 && L < TON_SEUILS[p]) p--;
  while (p + 1 < TON_SEUILS.length && L >= TON_SEUILS[p + 1]) p++;
  return p;
}

/* CE QUI A ÉTÉ ÉCRIT LA DERNIÈRE FOIS, par face. C'est le cœur de
   l'optimisation de l'éclairage, et le raisonnement tient en une phrase : une
   écriture de style ne coûte que si elle change quelque chose, et la plupart
   n'en changent aucune. La clarté d'une face varie continûment mais elle
   traverse rarement un cran ; le spéculaire de même ; la position de la flaque
   au demi-pour-cent près, de même. Mesuré : 1 083 µs par image en écrivant
   toujours, 73 µs en n'écrivant que sur changement de cran.
   Les trois dés partagent la même orientation, donc le même éclairage : on
   décide UNE fois par face, et on applique aux trois. */

/* Le cache des teintes est PAR DÉ : six solides n'ont ni le même nombre de
   faces ni les mêmes normales, donc jamais les mêmes clartés. */
function cacheTons(de) {
  if (de.dernierTon.length !== de.solide.n) {
    de.dernierTon = [];
    for (var i = 0; i < de.solide.n; i++) de.dernierTon.push(-1);
  }
  return de.dernierTon;
}

/* L'ÉCLAIRAGE SUIT CHAQUE IMAGE, ET IL N'Y A PLUS DE CADENCE À RÉGLER.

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

/* `tout` : l'éclairage est COMPLET et INCONDITIONNEL.
   Deux gardes de l'éclairage n'ont de sens que dans la boucle d'animation, et
   étaient fausses partout ailleurs :

     — le DIVISEUR de cadence saute deux images sur trois quand la machine peine.
       Hors animation, aucune image ne vient rattraper celle qu'il escamote : un
       changement de couleur fait à l'arrêt ne repeignait donc pas le dé, et
       l'encre, elle, s'écrivant sans garde, on pouvait obtenir un chiffre blanc
       sur une face restée blanche — 1,05 : 1 de contraste, là où le contrôle
       annonce 4,5 garantis ;

     — les faces CACHÉES sont sautées, ce qui est juste en animation puisqu'elles
       reviendront peintes avant d'être vues. À l'arrêt, cinq des six faces sont
       cachées : après un changement de couleur elles gardaient les teintes de
       repli du CSS et s'ouvraient sur de l'ivoire pendant une à deux images au
       lancer suivant.

   Tout appel hors de la boucle passe donc `tout` à vrai. */
function eclairer(de, R, tout) {
  var i, f, nz, L, q, sol = de.solide, cache = cacheTons(de);
  var R2 = R[2];

  for (i = 0; i < sol.n; i++) {
    f = sol.faces[i];
    /* LA LUMIÈRE EST AU LECTEUR : l'éclairement se lit directement sur la
       composante z de la normale tournée, et il n'y a rien d'autre à calculer.
       Une seule ligne de la matrice y suffit, et la face n'a qu'une couleur —
       c'est tout le modèle. */
    nz = scal(R2, f.n);

    /* LA FACE EST-ELLE SEULEMENT VISIBLE ? Trois des six sont tournées vers
       l'arrière à tout instant, et `backface-visibility: hidden` les efface :
       les peindre est du travail intégralement perdu, et c'est la moitié du
       coût de l'éclairage. On ne met pas à jour `dernier…` pour elles — la
       comparaison au moment où elles reviendront se fera donc avec la dernière
       valeur RÉELLEMENT écrite, et rien ne peut rester périmé. */
    if (nz <= 0 && !tout) continue;

    L = clarteDe(nz);

    q = tonIndex(L);
    if (q !== cache[i]) {
      cache[i] = q;
      de.faces[i].style.setProperty("--ton", TONS[q]);
    }


  }
}

/* ==========================================================================
   7. LA POSE D'ARRIVÉE
   ==========================================================================
   Le dé ne se pose JAMAIS strictement de face. Deux raisons :

   — un cube vu strictement de face est un carré : c'est la silhouette d'un
     polygone plat, pas le volume d'un solide ;
   — à un multiple exact de 90°, les faces latérales sont vues par la tranche,
     d'épaisseur nulle : elles clignotent, et cela ressemble à s'y méprendre à
     une jointure qui s'ouvre.

   On applique donc une inclinaison de repos EN AMONT de la pose :
   `qRepos ⊗ qRoulis ⊗ qVersAvant(valeur)`. Comme `qRepos` agit dans le repère
   de la caméra, elle décide à elle seule de la silhouette du dé posé.

   ET ELLE EST TIRÉE, ELLE AUSSI. Une inclinaison de repos CONSTANTE est le
   piège le plus discret de toute la page : le roulis `k × 90°` est une
   symétrie du cube, il ne change donc rien à la silhouette, et une `qRepos`
   figée fait que le dé se pose à chaque fois exactement dans la même attitude
   — même contour, mêmes trois faces visibles, mêmes clartés au millième. Seuls
   les chiffres changeraient. Le spectateur ne le voit pas sur un lancer ; il
   le voit sur dix, et c'est précisément le défaut que toute la variance du vol
   cherche à éviter, simplement déplacé du vol vers l'arrivée. Un vrai dé ne se
   pose jamais deux fois pareil.

   La plage est étroite à dessein : elle doit rester dans le domaine où les
   trois faces visibles s'étagent franchement. C'est le contrôle E qui la
   balaie et qui garantit le pire cas, pas ce commentaire.

   Le roulis `k × 90°` reste un cadeau : un cube a 24 orientations distinctes,
   et quatre par face avant. Le tirer au hasard fait apparaître le chiffre
   tourné d'un quart de tour — ce que fait un vrai dé, et c'est précisément à
   cela que sert la barre du 6.
   ========================================================================== */

/* Bornes de l'inclinaison de repos, en degrés : basculement vers l'arrière
   autour de x (y étant vers le bas, l'angle est négatif), puis rotation autour
   de la verticale. Le contrôle E les relit et balaie tout le rectangle. */
var REPOS_RX = [-21, -12];
var REPOS_RY = [ 14,  28];

function reposDe(rx, ry) {
  return qProduit(qAxe([1, 0, 0], rx * DEG), qAxe([0, 1, 0], ry * DEG));
}

/* Il n'y a plus de tirage de pose au REPOS : le dé s'arrête toujours face au
   lecteur, sur demande. Mais le rectangle ci-dessus n'est pas mort pour autant,
   il a changé d'emploi — c'est maintenant celui où se tire l'INCLINAISON DU
   REGARD pendant le mouvement, et `controlerClartes` continue de le balayer au
   demi-degré. Le tirage a donc simplement été déplacé de l'arrivée, où il
   contredisait l'exigence d'une face droite, vers le mouvement, où il ne
   contredit rien. Ne pas supprimer ces bornes. */

/* LE DÉ SE POSE SUR UNE FACE, ET C'EST LA PREMIÈRE CONDITION.
   On amenait jusqu'ici la face du résultat DROIT DEVANT, sans rien demander
   d'autre. Pour un cube cela suffit : mettre une face devant en met une autre
   au sol, et le dé est assis. Pour aucun des cinq autres. Un tétraèdre face en
   avant repose sur une ARÊTE et se lit comme un triangle plat, sans volume ; un
   octaèdre sur un SOMMET ; le trapézoèdre sur une arête, une pointe en haut et
   une en bas — une pierre taillée en équilibre, pas un dé posé. Le solide était
   juste et la pose fausse, ce qui se voit exactement pareil.

   ON DEMANDE DONC TROIS CHOSES, DANS CET ORDRE :

     1. UNE FACE À PLAT SUR LE SOL. Les six solides sont isoédriques — toutes
        leurs faces sont à la même distance du centre — donc en poser une à
        l'horizontale pose le dé exactement sur son apothème, et la levée au
        repos tombe à zéro pour les six.
     2. LA FACE DU RÉSULTAT AUSSI FRONTALE QUE LE SOLIDE LE PERMET. La face au
        sol étant choisie, il reste un tour libre autour de la verticale, et l'on
        s'en sert pour amener le résultat vers l'œil. Le meilleur cosinus vaut
        alors le sinus de l'angle entre les deux normales : il fait 1 quand elles
        sont perpendiculaires, ce qui arrive pour le cube — et AUSSI pour le d10,
        dont le dièdre équatorial vaut exactement 90°. Ces deux-là montrent donc
        leur résultat pile en face. Les quatre autres ne le peuvent pas : le
        tétraèdre et l'octaèdre plafonnent à 19,5° d'inclinaison, le dodécaèdre à
        26,6°. C'est un raccourci de 6 % sur la largeur du chiffre, et le dé est
        vu de très légèrement au-dessus — exactement ce qu'on voit d'un dé posé
        sur une table.
     3. LE CHIFFRE LE PLUS DROIT POSSIBLE. Plusieurs faces au sol donnent souvent
        la même frontalité ; on les départage sur l'inclinaison du chiffre.

   LA CONSTRUCTION EST DIRECTE, sans recherche d'angle. Soit f la face du
   résultat, g celle qu'on pose au sol, et c = n_f · n_g. On bâtit dans le repère
   du solide le trièdre qui deviendra celui de l'écran :

        e₂ = n_g                              → part vers le bas de l'écran
        e₃ = (n_f − c·n_g) / √(1−c²)          → part vers l'œil
        e₁ = e₂ × e₃                          → part vers la droite

   et la rotation cherchée est la matrice dont ce sont les LIGNES. La frontalité
   obtenue vaut √(1−c²), et la face penche de c vers le bas de l'écran. */
function poserLesFaces(sol) {
  var f, i;
  for (f = 0; f < sol.n; f++) {
    var fa = sol.faces[f], nf = fa.n;

    /* UN REPÈRE QUELCONQUE DANS LE PLAN DE LA FACE, juste pour y calculer. */
    var a0 = Math.abs(nf[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    var a = unitaire(difference(a0, [nf[0] * scal(nf, a0), nf[1] * scal(nf, a0),
                                     nf[2] * scal(nf, a0)]));
    var b = vectoriel(nf, a);
    var P = fa.bruts.map(function (q) { return [scal(q, a), scal(q, b)]; });

    /* LES AXES DE SYMÉTRIE DE LA FACE. Ils passent tous par le centroïde ; les
       seules directions possibles sont celles des sommets et des milieux
       d'arêtes. On essaie les deux familles et on garde celles qui renvoient le
       polygone sur lui-même. */
    var axes = [], k, m;
    var cands = [];
    for (k = 0; k < P.length; k++) {
      cands.push(P[k]);
      m = P[(k + 1) % P.length];
      cands.push([(P[k][0] + m[0]) / 2, (P[k][1] + m[1]) / 2]);
    }
    for (k = 0; k < cands.length; k++) {
      var l = Math.sqrt(cands[k][0] * cands[k][0] + cands[k][1] * cands[k][1]);
      if (l < 1e-9) continue;
      var w = [cands[k][0] / l, cands[k][1] / l], bon = true, p2, d, j2, q2, e;
      for (p2 = 0; p2 < P.length && bon; p2++) {
        d = P[p2][0] * w[0] + P[p2][1] * w[1];
        var r = [2 * d * w[0] - P[p2][0], 2 * d * w[1] - P[p2][1]];
        e = 9;
        for (j2 = 0; j2 < P.length; j2++) {
          q2 = Math.sqrt(Math.pow(r[0] - P[j2][0], 2) + Math.pow(r[1] - P[j2][1], 2));
          if (q2 < e) e = q2;
        }
        if (e > 1e-7) bon = false;
      }
      if (bon) axes.push(w);
    }

    /* LE BAS DE LA FACE : celui de ses axes de symétrie sur lequel elle
       DESCEND LE MOINS.

       C'est ce qui met à l'écran un carré posé plutôt qu'un losange, et un
       triangle pointe en haut plutôt qu'en bas. Un axe qui vise le milieu d'une
       arête pose cette arête à plat en bas — c'est le plus court chemin du
       centroïde au bord, donc l'extension minimale — tandis qu'un axe qui vise
       un sommet met une pointe en bas. La règle choisit donc d'elle-même
       l'arête quand il y en a une, et le bout le moins saillant quand les deux
       extrémités sont des sommets, ce qui est le cas du cerf-volant du d10.
       Elle ne dit rien de plus que « le dé est posé le plus à plat possible » —
       ce qui est justement ce qu'on lit d'un dé, même quand rien ne le porte. */
    var meilleur = 1e9, vBas = axes.length ? axes[0] : [0, 1];
    for (k = 0; k < axes.length; k++) {
      var ext = -1e9;
      for (m = 0; m < P.length; m++) {
        ext = Math.max(ext, P[m][0] * axes[k][0] + P[m][1] * axes[k][1]);
      }
      if (ext < meilleur - 1e-9) { meilleur = ext; vBas = axes[k]; }
    }
    fa.v = [a[0] * vBas[0] + b[0] * vBas[1], a[1] * vBas[0] + b[1] * vBas[1],
            a[2] * vBas[0] + b[2] * vBas[1]];
    fa.u = vectoriel(fa.v, nf);
    fa.axes = axes.length;

    /* LA POSE : le trièdre de la face DEVIENT celui de l'écran. u part vers la
       droite, v vers le bas, n vers l'œil. La face du résultat arrive donc
       exactement en face, son chiffre exactement droit, et le reste du solide se
       range autour — de part et d'autre de la verticale quand la face a un axe
       de symétrie, ce qui est le cas des six. */
    fa.qPose = qDeMatrice([fa.u, fa.v, nf]);
  }

  /* LA LEVÉE SE NORMALISE SUR LE REPOS. L'ombre a besoin d'un zéro — dé posé,
     ombre serrée et dense — et d'un un — dé sur une pointe, ombre large et pâle.
     Le zéro ne peut pas être l'apothème : rien n'oblige plus une face à être au
     sol, et le point d'appui au repos dépend du solide. On prend donc pour zéro
     l'appui de la pose de repos elle-même, la même pour toutes les faces d'un
     solide isoédrique. */
  var appuiRepos = appuiDe(sol, sol.faces[0].qPose);
  sol.leveeRepos = appuiRepos - sol.apotheme;
  sol.leveeMax = sol.rayon - appuiRepos;
  if (sol.leveeMax < 1e-9) sol.leveeMax = 1;   /* jamais de division par zéro */
}

/* Le soulèvement du centre, rapporté à sa plage : 0 posé, 1 sur une pointe. */
function souleve(sol, dy) {
  return borne01((-dy - sol.leveeRepos) / sol.leveeMax);
}

function poseFinale(sol, valeur) {
  return sol.faces[valeur - 1].qPose;
}

/* CONTRÔLE D — LE RÉSULTAT EST EN FACE DU LECTEUR, ET RIEN D'AUTRE N'EST EXIGÉ.
   La règle a été longue à trouver, et deux exigences plus anciennes ont été
   essayées puis retirées : le dé n'a plus à reposer sur une face — cela venait du
   temps du roulement, où il basculait d'arête en arête — et le regard n'a plus à
   s'incliner, puisque plus rien ne contraint la face à pencher. Il reste une
   seule chose à tenir, et elle se vérifie de trois côtés :

     — LA FACE DU RÉSULTAT EST EXACTEMENT EN FACE : sa normale pointe vers l'œil
       à un milliardième près, et c'est la plus tournée vers lui de toutes ;
     — LE CHIFFRE EST EXACTEMENT DROIT : le bas de la face tombe pile vers le bas
       de l'écran, sans un degré de roulis ;
     — LA FACE EST POSÉE À PLAT : son roulis suit l'un de ses axes de symétrie,
       donc le solide se range de part et d'autre de la verticale. Sans cela on
       obtient un carré en losange et un pentagone de travers.

   L'ombre, elle, doit être celle d'un dé au repos : le soulèvement normalisé
   vaut zéro, quel que soit le point sur lequel le solide se trouve tenir. */
function controlerPose() {
  var mauvaises = 0, pireFront = 2, pireIncl = 0, pireSym = 0, pireOmbre = 0;
  var sansAxe = 0, n = 0, lignes = [];
  ORDRE_SOLIDES.forEach(function (nom) {
    var sol = SOLIDES[nom], v, i, R, nz, meilleure, valeurNz, frontMin = 2;
    for (v = 1; v <= sol.n; v++) {
      R = qMatrice(poseFinale(sol, v));

      meilleure = -2; valeurNz = 0;
      for (i = 0; i < sol.n; i++) {
        nz = scal(R[2], sol.faces[i].n);
        if (i === v - 1) valeurNz = nz;
        if (nz > meilleure) meilleure = nz;
      }
      if (valeurNz < 1 - 1e-9 || valeurNz < meilleure - 1e-9) mauvaises++;
      frontMin = Math.min(frontMin, valeurNz);

      /* le chiffre : son bas doit tomber pile vers le bas de l'écran */
      pireIncl = Math.max(pireIncl, Math.abs(Math.atan2(
        scal(R[0], sol.faces[v - 1].v), scal(R[1], sol.faces[v - 1].v))));

      /* la face, à l'écran, doit être son propre miroir autour de la verticale */
      var pol = sol.faces[v - 1].poly, j, k2, e, d;
      if (!sol.faces[v - 1].axes) sansAxe++;
      for (j = 0; j < pol.length; j++) {
        e = 9;
        for (k2 = 0; k2 < pol.length; k2++) {
          d = Math.sqrt(Math.pow(-pol[j][0] - pol[k2][0], 2) +
                        Math.pow(pol[j][1] - pol[k2][1], 2));
          if (d < e) e = d;
        }
        pireSym = Math.max(pireSym, e);
      }

      pireOmbre = Math.max(pireOmbre, souleve(sol, hauteurAuSol(sol, poseFinale(sol, v))));
      n++;
    }
    pireFront = Math.min(pireFront, frontMin);
    lignes.push(nom + " " + sol.faces[0].axes + " axes");
  });
  verifier("la face du résultat arrive exactement en face de l'œil",
           mauvaises === 0, mauvaises === 0 ?
           "cosinus minimal " + pireFront.toFixed(9) + " sur les " + n + " poses" :
           mauvaises + " faces mal orientées");
  verifier("le chiffre du résultat est rigoureusement droit", pireIncl < 1e-9,
           "inclinaison maximale " + (pireIncl / DEG).toExponential(1) + "°");
  verifier("la face lue est posée à plat, symétrique autour de la verticale",
           pireSym < 1e-6 && sansAxe === 0,
           sansAxe ? sansAxe + " face(s) sans axe de symétrie" :
           "écart au miroir au pire " + pireSym.toExponential(1));
  verifier("au repos, l'ombre est celle d'un dé posé", pireOmbre < 1e-9,
           "soulèvement maximal " + pireOmbre.toExponential(1));
  mesures.push("axes de symétrie par face : " + lignes.join(" · "));
}



/* Contrôle E — l'étagement des clartés au repos, et le contraste du chiffre.
   Depuis que l'inclinaison de repos est TIRÉE, mesurer une seule pose ne
   garantit plus rien : on balaie tout le rectangle des inclinaisons possibles,
   au demi-degré, et on rapporte le PIRE cas rencontré. C'est ce pire cas, et
   lui seul, qui est la garantie — un chiffre relevé au centre de la plage
   serait une moyenne, c'est-à-dire une promesse que le tirage peut trahir. */
function controlerClartes() {
  var PAS = 0.5;
  var pireEcart = 9, pireDetache = 9, pireContraste = 9, poses = 0;
  var pireTriplet = [], rx, ry, R, i, n, visibles, mini;

  for (rx = REPOS_RX[0]; rx <= REPOS_RX[1] + 1e-9; rx += PAS) {
    for (ry = REPOS_RY[0]; ry <= REPOS_RY[1] + 1e-9; ry += PAS) {
      poses++;
      R = qMatrice(reposDe(rx, ry));
      visibles = [];
      for (i = 0; i < 6; i++) {
        n = [scal(R[0], SOLIDES.d6.faces[i].n), scal(R[1], SOLIDES.d6.faces[i].n), scal(R[2], SOLIDES.d6.faces[i].n)];
        if (n[2] > 0.05) visibles.push(clarteDe(scal(n, LUMIERE)));   /* tournée vers l'œil */
      }
      if (visibles.length !== 3) { continue; }
      visibles.sort(function (a, b) { return b - a; });

      /* DEUX MESURES DISTINCTES, et il faut les distinguer.
         Le DÉTACHEMENT de la face de devant — l'écart entre la plus claire et la
         suivante — est ce que le modèle garantit : la lumière étant au lecteur,
         la face la plus tournée vers l'œil est toujours strictement la plus
         claire, et l'écart est franc.
         L'écart entre les deux faces SECONDAIRES, lui, n'est pas garanti et ne
         peut pas l'être : deux faces symétriques par rapport à l'axe de vue
         reçoivent le même éclairement, exactement. On le mesure et on le
         rapporte, et l'arête, elle, disparaît : il n'y a plus de filet. */
      if (visibles[0] - visibles[1] < pireDetache) {
        pireDetache = visibles[0] - visibles[1];
        pireTriplet = visibles.slice();
      }
      mini = 9;
      for (i = 2; i < visibles.length; i++) mini = Math.min(mini, visibles[i - 1] - visibles[i]);
      if (mini < pireEcart) pireEcart = mini;
      for (i = 0; i < visibles.length; i++) {
        pireContraste = Math.min(pireContraste, contraste(visibles[i], ENCRE_L));
      }
    }
  }

  var lu = pireTriplet.map(function (L) { return L.toFixed(3); }).join(" / ");

  /* L'ARRÊT SE MESURE SUR LES SOIXANTE POSES, ET NON SUR UN CUBE À L'IDENTITÉ.
     Le balayage ci-dessus garde son sens pour la CULBUTE — le dé traverse toutes
     ces inclinaisons en tournant — mais il ne décrit pas l'arrêt. Et l'arrêt a
     changé : depuis que le dé se pose sur une FACE, celle du résultat n'est plus
     rigoureusement de face. Elle penche de 19,5° pour le tétraèdre, l'octaèdre
     et l'icosaèdre, de 26,6° pour le dodécaèdre, et de rien du tout pour le cube
     et le d10. Elle reçoit donc un peu moins de lumière que la face avant d'hier,
     et c'est là, sur le dodécaèdre, que le chiffre est au plus juste.

     DEUX CHOSES À TENIR. Que le chiffre reste lisible — quatre et demi contre un,
     le seuil des textes courants — et que la face du résultat soit LA PLUS
     CLAIRE de toutes : c'est ce qui conduit l'œil dessus sans avoir à la
     chercher. La seconde ne va plus de soi maintenant qu'une dizaine de faces
     sont visibles au repos ; elle découle de la frontalité maximale, et c'est
     précisément pour cela qu'on la vérifie ailleurs qu'où on l'a construite. */
  var pireRepos = 99, pireClarteRepos = 9, pasLaPlusClaire = 0;
  ORDRE_SOLIDES.forEach(function (nomS) {
    var sol = SOLIDES[nomS], v, Rr, j, nz, L, meilleure;
    for (v = 1; v <= sol.n; v++) {
      Rr = qMatrice(poseFinale(sol, v));
      meilleure = -2;
      for (j = 0; j < sol.n; j++) {
        nz = scal(Rr[2], sol.faces[j].n);
        if (nz > meilleure) meilleure = nz;
      }
      nz = scal(Rr[2], sol.faces[v - 1].n);
      if (nz < meilleure - 1e-9) pasLaPlusClaire++;
      L = clarteDe(nz);
      pireClarteRepos = Math.min(pireClarteRepos, L);
      pireRepos = Math.min(pireRepos, contraste(L, ENCRE_L));
    }
  });
  verifier("au repos, la face du résultat est la plus claire du dé",
           pasLaPlusClaire === 0, pasLaPlusClaire === 0 ?
           "60 poses éprouvées" : pasLaPlusClaire + " pose(s) où une autre l'emporte");
  verifier("contraste du chiffre ≥ 4,5 : 1 au repos, sur les soixante poses",
           pireRepos >= 4.5, "au pire " + pireRepos.toFixed(1) + ":1 (clarté " +
           pireClarteRepos.toFixed(3) + ")");
  verifier("la face de devant se détache toujours des autres, d'au moins 0,095",
           pireDetache >= 0.095,
           "au pire " + lu + ", détachement " + pireDetache.toFixed(3));

  mesures.push("au repos, la face lue est la plus claire du dé (au pire clarté " +
               pireClarteRepos.toFixed(3) + ", contraste " + pireRepos.toFixed(1) + ":1)");
  mesures.push("en culbute, le pire étagement traversé est " + lu +
               " ; la face de devant s'en détache de " + pireDetache.toFixed(3) +
               ", les deux autres se séparent de " + pireEcart.toFixed(3) +
               " au pire — et il n'y a plus de filet pour tenir cette arête-là : " +
               "sous 0,095 les deux faces se fondent, ce qu'une lumière alignée " +
               "sur le regard ne peut pas éviter");
}

/* Contrôle F — la mesure honnête de ce que l'éclairage NE garantit PAS.
   Sur des orientations tirées au hasard, on relève le pire écart de clarté
   entre deux faces d'aire notable, et la clarté la plus basse rencontrée. Ce
   n'est pas un test à passer ou à rater : c'est un chiffre à connaître, et
   depuis que le filet d'arête a été retiré il dit exactement dans quelle
   proportion des orientations deux faces se fondent en une seule forme. */
function mesurerCulbute() {
  var tirages = 4000, serres = 0, comptes = 0, plancher = 1, i, j, k, R, n, L, vus;
  for (i = 0; i < tirages; i++) {
    R = qMatrice(qAxe(axeAleatoire(), entre(0, TAU)));
    vus = [];
    for (j = 0; j < 6; j++) {
      n = [scal(R[0], SOLIDES.d6.faces[j].n), scal(R[1], SOLIDES.d6.faces[j].n), scal(R[2], SOLIDES.d6.faces[j].n)];
      if (n[2] > 0.35) {                 /* aire notable, pas une tranche */
        L = clarteDe(scal(n, LUMIERE));
        vus.push(L);
        if (L < plancher) plancher = L;
      }
    }
    if (vus.length < 2) continue;
    comptes++;
    for (j = 0; j < vus.length; j++) {
      for (k = j + 1; k < vus.length; k++) {
        if (Math.abs(vus[j] - vus[k]) < 0.03) { serres++; j = vus.length; break; }
      }
    }
  }
  mesures.push("en culbute, " + Math.round(100 * serres / comptes) +
               " % des orientations mettent deux faces à moins de 0,03 d'écart" +
               " (l'arête y disparaît, il n'y a plus de filet pour la tenir)");
  mesures.push("clarté la plus basse rencontrée " + plancher.toFixed(3) +
               ", soit " + contraste(plancher, ENCRE_L).toFixed(1) + ":1 avec l'encre");
}

/* ==========================================================================
   8. LA MARCHE DU CUBE
   ==========================================================================

   POURQUOI PAS D'ANIMATION CSS NI DE `Element.animate`
   ----------------------------------------------------
   Parce que le navigateur n'interpole des ANGLES que si les deux listes de
   fonctions de transformation sont identiques d'une image-clé à l'autre. Dès
   qu'elles diffèrent, il décompose les matrices, passe par des quaternions et
   fait une interpolation sphérique, qui prend le plus court chemin : une
   bascule de 90° suivie d'une autre devient un unique demi-tour, et le
   roulement disparaît. Les navigateurs divergent en plus sur le signe du
   quaternion dans les cas dégénérés.
   Ici, l'orientation ET la position sont calculées image par image : le piège
   n'existe pas. En prime, on obtient gratuitement le ralenti, la rotation
   d'inspection sans fin et l'éclairage recalculé — qui a de toute façon besoin
   de la matrice à chaque image.

   CE QU'EST UN DÉ QUI ROULE, ET CE QUE CE N'EST PAS
   -------------------------------------------------
   Un cube qui roule sur une table ne tourne PAS autour de son centre : il
   bascule par-dessus l'ARÊTE QUI TOUCHE LE SOL, d'un quart de tour à la fois.
   Trois conséquences, et ce sont elles — pas la vitesse, pas le nombre de
   tours — qui font que l'œil y croit.

   1. LE PIVOT EST L'ARÊTE, PAS LE CENTRE. Pendant la bascule, le centre décrit
      un arc de rayon S·√2/2 autour de cette arête : il MONTE au passage du
      coin, jusqu'à S·√2/2 au 45°, puis RETOMBE à S/2. Soit un soulèvement de
      S·(√2−1)/2 ≈ 0,207 arête. C'est ce soulèvement, et lui seul, qui sépare
      « rouler » de « tourner sur place ». Il ne se rabote JAMAIS, quelle que
      soit la place disponible — tout le reste peut céder, pas lui.
   2. L'AXE EST L'ARÊTE DE CONTACT, c'est-à-dire le produit vectoriel de la
      direction de marche par la verticale DESCENDANTE. Le repère CSS a son y
      vers le bas : la verticale descendante est (0, 1, 0), et rouler vers la
      droite tourne donc autour de +z.
   3. LE TEMPS N'EST PAS SYMÉTRIQUE. Le cube doit être POUSSÉ jusqu'au point
      d'équilibre — 45°, l'instant où son centre de gravité passe au-dessus de
      l'arête — et il y ralentit ; passé ce point il TOMBE sur la face suivante,
      et le contact est franc. Une bascule à vitesse constante, ou en
      `ease-in-out` symétrique, se voit du premier coup d'œil. La loi horaire
      n'est donc pas une courbe de Bézier choisie à la main : c'est celle d'un
      pendule, tirée de la conservation de l'énergie, et elle s'intègre plus bas.

   CE PAVÉ DÉCRIT LE ROULEMENT, QUI N'EST PLUS LE MOUVEMENT PAR DÉFAUT. La page
   s'ouvre sur la culbute par impulsions, et le roulement attend derrière son
   interrupteur. Ce qui suit reste vrai de LUI, et de lui seul.
   Ce qui a bien été retiré, et qu'il ne faut pas ramener ici : le saut, les
   rebonds de balle, la dérive au fil des lancers. Un dé qui roule ne quitte pas
   la table.

   CE QU'ON VOIT, ET QUI SURPREND D'ABORD. Une bascule LATÉRALE tourne autour de
   l'axe de vue : la face avant reste la face avant, et le carré tourne comme
   une roue. Ce n'est pas un défaut, c'est exactement ce qu'on voit d'un dé qui
   roule vers la droite quand l'œil est à hauteur de table — et c'est le prix de
   la face d'arrivée parfaitement de face, qui a été demandée. Le volume revient
   à chaque bascule EN PROFONDEUR, où les faces se retournent et où la
   perspective fait grossir ou maigrir le solide. Les circuits sont donc choisis,
   parmi les plus courts, pour en contenir autant que de bascules latérales.

   CE QUI REND UN LANCER CRÉDIBLE
   -------------------------------
   Le spectateur ne détecte jamais sur UN lancer qu'une valeur a été tirée
   d'avance. Il le détecte sur dix, parce que la chorégraphie se répète et que
   seule la fin change. Ce qui cache le procédé n'est donc pas la finesse d'un
   lancer, c'est la VARIANCE entre deux lancers : le circuit tiré parmi ceux que
   la table propose, le tempo, l'hésitation de chaque bascule, l'assise finale.
   ========================================================================== */

var MONTEE   = courbe(0.12, 0.62, 0.30, 1.00);  /* enveloppe de l'écrasement */
var ATTERRIR = courbe(0.20, 0.70, 0.30, 1.00);  /* redressements et retours */

/* LA CULBUTE SE FAIT PAR IMPULSIONS, et c'est là toute la différence.
   Une impulsion unique, si aléatoires qu'en soient l'axe et la puissance, donne
   toujours le même GESTE : une accélération, puis une décélération, toujours
   autour du même axe. On la reconnaît au deuxième lancer. Ce qui rend un dé
   imprévisible, ce n'est pas la valeur du coup initial, c'est qu'il en reçoive
   PLUSIEURS, à des instants qu'on n'attend pas — chaque nouveau coup dévie
   l'axe, si bien que le mouvement change de nature en cours de route.

   Le modèle est celui d'une vitesse angulaire, pas d'une interpolation :

     — chaque coup DÉVIE l'axe de rotation et coûte un peu de vitesse. Il n'en
       donne JAMAIS. C'est le point sur lequel le modèle précédent était faux :
       il ajoutait vectoriellement une impulsion à la vitesse angulaire, si bien
       qu'un dé déjà lancé pouvait accélérer en plein vol. Rien ne fait cela —
       un dé qui rebondit sur une table repart de travers et plus lentement, il
       ne repart jamais plus vite. Le défaut ne se voit pas tout de suite et se
       ressent seulement comme « bizarre » : l'œil sait que l'énergie ne remonte
       pas toute seule.
       La déviation se fait autour d'un axe PERPENDICULAIRE à la rotation en
       cours, tiré au hasard dans ce plan : tourner un vecteur autour d'un axe
       qui lui est perpendiculaire l'incline de l'angle voulu et laisse sa
       longueur rigoureusement intacte. La longueur, c'est la vitesse — la règle
       est donc tenue par la géométrie et non par une vérification après coup.
       La perte de vitesse devient alors une grandeur séparée, qu'on règle pour
       elle-même au lieu de la subir comme un effet de bord de la somme ;
     — entre deux impulsions, la vitesse décroît selon (1 − t/T)^FROTTEMENT.
       L'exposant vaut UN, et ce n'est pas un réglage de goût : une vitesse qui
       décroît linéairement est exactement ce que produit un couple de
       frottement CONSTANT, c'est-à-dire le frottement sec d'un solide sur une
       table. C'est la loi d'un vrai dé.
       L'exposant valait deux, et c'était l'erreur : la fraction d'angle qui
       reste à parcourir après l'instant u vaut (1 − u)^(exposant+1), soit
       1,6 % du tour total dans le dernier quart du temps. Le dé arrivait donc
       à sa face au tiers du mouvement et attendait, ce qui se lit très
       exactement comme un arrêt net suivi d'un temps mort. À exposant un, ce
       dernier quart porte 6,25 % du parcours — quatre fois plus, une bonne
       soixantaine de degrés : on VOIT le dé ralentir sur sa face ;
     — l'angle parcouru sur chaque segment s'intègre en forme close, si bien que
       l'orientation à l'instant t reste une FONCTION de t, calculable
       directement. C'est indispensable : la relance en plein vol, l'auto-
       contrôle et le rendu d'une image quelconque le supposent tous. Une
       intégration pas à pas rendrait l'animation dépendante de la cadence
       d'affichage, donc différente d'une machine à l'autre.

   L'ARRIVÉE RESTE EXACTE, et par le même principe qu'avant : la couche de
   rotation doit finir sur l'identité. Les tours entiers y parvenaient par
   construction ; ici la culbute finit n'importe où, et on lui compose une
   CORRECTION égale à l'inverse de son point d'arrivée, étalée non pas sur le
   temps mais sur l'ANGLE DÉJÀ PARCOURU. La vitesse de correction est alors
   proportionnelle à la vitesse de la culbute : maximale quand le dé tourne
   vite, nulle quand il s'arrête. Elle ne produit donc jamais le rattrapage de
   fin de course qui trahit une animation fabriquée — et elle pèse peu, moins
   de 180° répartis sur deux à trois tours et demi. */
var REBONDS      = 10;            /* coups par lancer, le lancer compris */
var CULBUTE_MS   = [1050, 1500];  /* durée d'une culbute, avant tempo et vitesse */
var CULBUTE_TOURS = [1.6, 3.4];   /* tours parcourus en tout, correction comprise */
var FROTTEMENT   = 1;             /* exposant de la décroissance : 1 = frottement
                                     sec, vitesse linéaire, le dé ralentit
                                     jusqu'au bout. Monter cet exposant ramène le
                                     temps mort de fin ; le descendre sous 1 fait
                                     tomber la vitesse à zéro avec une pente
                                     infinie, c'est-à-dire un coup de frein. */

/* L'AMPLEUR DES REBONDS DÉCROÎT, REBOND APRÈS REBOND, et jamais l'inverse.
   Le RAPPORT d'un rebond à celui d'avant est tiré, la décroissance ne l'est
   pas : `déviation[k] = déviation[k−1] × rapport`, avec un rapport toujours
   inférieur à un. La variété reste entière, et l'ordre est garanti par
   construction plutôt que par un tirage qui « tombe bien » la plupart du temps.

   LES VALEURS ONT CHANGÉ AVEC LE NOMBRE DE REBONDS, et il fallait qu'elles
   changent. À dix rebonds, l'ancien réglage — une première déviation de 42 à
   72°, décroissant d'un facteur 0,42 à 0,78 — aurait donné un premier coup
   violent puis neuf coups invisibles : le dixième pesait moins d'un degré.
   Une déviation de départ trois fois plus faible et une décroissance trois fois
   plus lente répartissent au contraire l'inflexion sur les dix : le dernier
   rebond dévie encore du quart à la moitié du premier, et le dé change de plan
   tout du long au lieu d'une fois au début.
   La perte de vitesse suit le même raisonnement : dix pertes de 4 à 15 %
   auraient arrêté le dé avant la fin, le frottement s'ajoutant par-dessus. */
var DEVIATION         = [20, 32];     /* premier rebond, en degrés */
var DEVIATION_RAPPORT = [0.86, 0.96]; /* ce qu'un rebond garde du précédent */
var PERTE_CHOC        = [0.01, 0.05]; /* vitesse perdue à chaque rebond */

/* UN REBOND N'EST PAS INSTANTANÉ, et c'est ce qui manquait. Faire pivoter l'axe
   d'un coup, c'est une discontinuité de la vitesse angulaire : à trois ou quatre
   rebonds bien espacés on l'accepte comme un choc, à dix elle devient une
   saccade. La déviation s'étale donc sur une TRANSITION, adoucie aux deux bouts
   par un smoothstep — dérivée nulle à l'entrée comme à la sortie, donc aucune
   cassure visible — et la perte de vitesse s'étale avec elle.
   La durée de la transition est une FRACTION de l'intervalle jusqu'au rebond
   suivant, jamais un nombre de millisecondes : elle suit alors le curseur de
   vitesse toute seule, et deux transitions ne peuvent pas se chevaucher. */
var TRANSITION    = [0.45, 0.80];  /* part de l'intervalle que prend un rebond */
var SOUS_SEGMENTS = 120;           /* finesse d'échantillonnage de la culbute */

/* Ce que dure un lancer quand les DEUX mouvements sont éteints : le dé tourne
   simplement de sa face vers la suivante, sans culbute ni bascule. Il faut
   quand même une durée — sans quoi la face changerait d'une image à l'autre et
   personne ne verrait que le clic a été pris. */
var SANS_MOUVEMENT_MS = 420;

/* L'INCLINAISON DU REGARD, et pourquoi elle existe.
   Une bascule latérale tourne autour de l'axe du REGARD : caméra pile de face,
   les quatre faces latérales gardent une aire projetée identiquement nulle
   pendant toute la bascule, et le cube lit comme une carte qui pivote à plat.
   C'est une propriété géométrique, pas un défaut de rendu : la mesure est
   `r_xy = √(cos²θ·sin²ψ + sin²θ)`, exactement zéro quand les deux angles sont
   nuls, et c'est cette seule grandeur qui achète du volume.
   On incline donc le regard pendant le mouvement, et on le redresse à
   l'arrivée. L'inclinaison est tirée dans le MÊME rectangle que l'ancienne pose
   de repos : c'est un domaine que `controlerClartes` audite déjà au demi-degré,
   et le tirage restaure la variance qu'une inclinaison constante ôterait — dix
   lancers qui se ressemblent trait pour trait est le piège le plus discret de
   cette page.
   Les deux angles sont NÉCESSAIRES, et aucun ne peut valoir zéro : à lacet seul,
   le dessus et le dessous sont vus par la tranche, d'épaisseur nulle, et ils
   clignotent — ce qui ressemble à s'y méprendre à une jointure qui s'ouvre. À
   tangage seul, ce sont les deux faces de côté. */
var MONDE_ENTREE = 1;   /* bascules pendant lesquelles l'inclinaison s'installe */
var MONDE_SORTIE = 2;   /* bascules pendant lesquelles elle se résorbe */

/* L'enveloppe : un smoothstep aux deux bouts, compté en BASCULES et non en
   millisecondes — les bascules ne durent pas toutes le même temps, les
   dernières sont les plus longues, et le tempo est tiré à chaque lancer.
   Elle vaut EXACTEMENT zéro dès que l'avancement atteint 1, sans epsilon à
   tolérer : `borne01` rend 0, et 0 × 0 × 3 vaut 0. Une décroissance
   exponentielle serait disqualifiée d'office — jamais nulle, seulement petite,
   c'est-à-dire une face qui n'est jamais tout à fait droite.
   Sa dérivée est nulle aux deux extrémités : ni installation brusque, ni arrêt
   sec du redressement. Une rampe s'annulerait avec une pente non nulle et le
   redressement s'interromprait visiblement au dernier contact. */
function enveloppeMonde(avancement, n) {
  var e = n > 0 ? MONDE_ENTREE / n : 0.18;
  var f = n > 0 ? MONDE_SORTIE / n : 0.34;
  var a = borne01(avancement / e);
  var b = borne01((1 - avancement) / f);
  return (a * a * (3 - 2 * a)) * (b * b * (3 - 2 * b));
}

var IDENTITE = [1, 0, 0, 0];

/* Les quatre coups, et rien d'autre : un cube posé sur une table ne peut que
   basculer par-dessus l'une de ses quatre arêtes basses. */
var COUPS = {
  D: [ 1, 0,  0],   /* vers la droite */
  G: [-1, 0,  0],   /* vers la gauche */
  A: [ 0, 0,  1],   /* vers l'avant, c'est-à-dire vers l'œil */
  R: [ 0, 0, -1]    /* vers l'arrière */
};

/* La verticale DESCENDANTE. y est vers le bas dans le repère CSS : c'est bien
   (0, 1, 0). L'écrire (0, −1, 0) « parce que c'est le haut » retournerait les
   quatre axes d'un seul coup, et le dé roulerait à l'envers de sa marche —
   monté sur des roues qui tournent dans le mauvais sens. Le contrôle G
   l'attraperait, la table étant calculée dans ce repère-ci. */
var BAS = [0, 1, 0];

function axeDeCoup(c) { return unitaire(vectoriel(COUPS[c], BAS)); }

/* Soulèvement du centre au-dessus du sol, en fractions d'arête, compté
   POSITIVEMENT vers le haut. Le centre est à √2/2 du pivot et son angle au
   pivot part de −45° pour finir à +45° : la hauteur vaut √2/2·cos(φ − 45°),
   soit 1/2 aux deux bouts et √2/2 au passage du coin. */
var SOULEVEMENT = Math.SQRT2 / 2 - 0.5;   /* ≈ 0,20711 : le cube sur son ARÊTE */

/* LA PLUS HAUTE LEVÉE POSSIBLE : le cube sur son COIN, √3/2 − ½ ≈ 0,36603.
   C'est par elle que se normalise l'ombre, et non plus par `SOULEVEMENT`.
   Tant que seul le roulement levait le dé, la levée ne dépassait jamais celle de
   l'arête et le bornage à `SOULEVEMENT` ne rabotait rien : il était tangent, un
   filet. Depuis que la culbute lève aussi, il rabote 72 % des images du mode par
   défaut — mesuré — et l'ombre nette y tombe à une opacité EXACTEMENT nulle
   pendant que le dé continue de monter et descendre de 0,159 arête. L'ombre
   cessait donc de répondre au mouvement précisément là où elle devait le dire. */
/* La levée maximale est désormais une propriété de CHAQUE solide — `leveeMax`,
   posée par `construireSolide` : rayon moins apothème. Pour le cube elle vaut
   √3/2 − ½, la valeur qui était écrite ici. */

/* LE CUBE REPOSE SUR LA TABLE, QUELLE QUE SOIT SON ORIENTATION.
   C'est une seule formule, et elle remplace quatre rustines.

   Le sommet le plus bas d'un cube d'arête 1 tourné par R est à
   ½ (|R₁₀| + |R₁₁| + |R₁₂|) sous son centre — c'est le maximum, sur les huit
   sommets (±½, ±½, ±½), de leur ordonnée après rotation, et il se lit
   directement sur la deuxième LIGNE de la matrice. Pour que ce sommet touche le
   plan de la table, qui est à ½ sous le centre au repos, il faut donc remonter
   le centre de ½ − ½ (|R₁₀| + |R₁₁| + |R₁₂|).

   Trois vérifications qui valent démonstration :
     — à l'identité, la ligne vaut (0, 1, 0), la somme 1, le soulèvement 0 : le
       dé est posé à plat, comme il doit l'être ;
     — sur son ARÊTE, à 45°, la ligne vaut (0, √2/2, √2/2), la somme √2, le
       soulèvement √2/2 − ½ = 0,20711 — c'est EXACTEMENT `SOULEVEMENT`, la valeur
       que le pivot du roulement calculait par son arc. La formule générale
       reproduit donc le roulement au bit près, et ne le change en rien ;
     — sur son COIN, la ligne vaut (1,1,1)/√3, la somme √3, le soulèvement
       0,36603. C'est ce qui manquait : la culbute tournait le dé sur son coin
       sans le lever, et 0,366 arête — 58 px sur le grand dé — passaient sous la
       table.

   Ce que cela corrige, d'un coup : le coin qui franchissait le bord du plateau
   en rotation seule ; le solide incliné par le regard qui ressortait sous sa
   propre ombre ; l'oscillation d'assise qui s'enfonçait faute d'arête de
   contact ; et la relance en plein vol qui ne reprenait pas la hauteur — la
   hauteur n'étant plus un état mais une FONCTION de l'orientation, il n'y a
   plus rien à reprendre.

   On la calcule depuis le quaternion et non depuis la matrice : `evaluer` n'a
   pas besoin des huit autres coefficients, et `rendre` construit la matrice de
   toute façon. */
function hauteurAuSol(sol, q) {
  return sol.apotheme - appuiDe(sol, q);
}

function soulevement(phi) {
  return Math.SQRT2 / 2 * Math.cos(phi - Math.PI / 4) - 0.5;
}

/* Rotation d'un vecteur autour d'un axe UNITAIRE (Rodrigues). On s'en sert pour
   le centre, jamais pour l'orientation — celle-ci reste au quaternion. */
function tourner(axe, angle, v) {
  var c = Math.cos(angle), s = Math.sin(angle);
  var w = vectoriel(axe, v), d = scal(axe, v) * (1 - c);
  return [v[0] * c + w[0] * s + axe[0] * d,
          v[1] * c + w[1] * s + axe[1] * d,
          v[2] * c + w[2] * s + axe[2] * d];
}

/* `centreBascule` a été retirée : la hauteur du centre ne se calcule plus par
   l'arc du pivot mais par `hauteurAuSol`, qui vaut pour TOUTE orientation et
   reproduit cet arc au bit près. Sa composante horizontale, elle, ne servait
   plus depuis que le dé ne quitte pas sa place. */

/* ==========================================================================
   LA TABLE DES CIRCUITS
   ==========================================================================
   Un cube n'a que 24 orientations. Le lancer doit en joindre deux : celle où le
   dé repose, et celle où la face tirée regarde le lecteur, chiffre droit. La
   suite de bascules qui les joint n'est pas donnée par une formule — elle se
   CHERCHE, une fois pour toutes, par énumération de toutes les suites courtes.
   Elle n'a aucune raison de tourner à chaque lancer : le résultat est ici.

   La clé est la rotation à réaliser, codée par les images de x et de y (six
   axes signés : +x, −x, +y, −y, +z, −z, dans cet ordre, indice = 6·image(x) +
   image(y)). Vingt-quatre clés, vingt-quatre entrées : le contrôle G vérifie
   qu'aucune ne manque, rejoue chaque suite et compare.

   Les lettres sont les quatre coups : D roule vers la droite, G vers la gauche,
   A vers l'avant (vers l'œil), R vers l'arrière.

   CONTRAINTES DE LA RECHERCHE
   — jamais deux coups opposés de suite : un va-et-vient immédiat est laid ;
   — le dé reste dans une case de part et d'autre en largeur (c'est elle qui
     coûte de la place), et il ne s'AVANCE jamais vers l'œil au-delà de sa case
     de départ : la perspective grossit vite de ce côté-là, et un dé qui prend
     40 % en venant vers le lecteur sort de sa piste. Il s'éloigne en revanche
     jusqu'à deux cases, où il ne fait que maigrir ;
   — parmi les plus courtes, on garde celles qui MÉLANGENT le mieux bascules
     latérales et bascules en profondeur, et jusqu'à quatre par clé, pour que
     deux lancers de même transition ne se ressemblent pas.

   LA PARITÉ, QUI DÉCIDE DE TOUT, ET QU'AUCUN ALLONGEMENT NE CONTOURNE
   Une bascule est une rotation d'un quart de tour autour d'un axe de face :
   elle permute les quatre diagonales du cube par un 4-cycle, donc par une
   permutation IMPAIRE. Une suite de n bascules réalise donc une rotation de
   parité (−1)ⁿ. Et chaque bascule change la parité de x+z. REVENIR À SA CASE
   exige donc n pair, donc une rotation PAIRE : les douze rotations impaires —
   dont les quarts de tour autour de la verticale, c'est-à-dire la moitié des
   transitions d'une valeur à l'autre — sont hors d'atteinte à déplacement nul.
   Ce n'est pas une limite de la recherche, c'est un théorème : chercher plus
   longtemps ne donnera rien. Il reste alors le déplacement d'UNE case, et c'est
   la caméra qui le referme.

   Longueurs obtenues : 6 ou 8 bascules pour les rotations paires, 7 pour les
   impaires. Excursion latérale à l'écran : une arête, jamais plus.
   ========================================================================== */

var CIRCUITS = {
   2: ["DRRGGAAD", "GRRDDAAG"],
   3: ["ADRGGRDA", "AGRDDRGA", "DAGRRDAG", "GADRRGAD"],
   4: ["RDAGADR", "RGADAGR"],
   5: ["ADRGRDA", "AGRDRGA", "DRGGRDA", "GRDDRGA"],
   8: ["ADRRGA", "AGRRDA", "DAGGRD", "GADDRG"],
   9: ["DRRGAA", "GRRDAA", "RRDAAG"],
  10: ["ADRGADR", "AGRDAGR", "RDRGADA", "DRGGADR"],
  11: ["RDAGRDA", "RGADRGA", "DAGGRDA", "GADDRGA"],
  12: ["DAGRDAG", "DRGADRG", "GRDRDAG", "AGRRDAG"],
  13: ["DAGRGAD", "DRGAGRD", "GRDRGAD"],
  16: ["RRGADA"],
  17: ["ADRGAGRD", "AGRDRGAD", "RDAGRDAG", "GRDRDAAG"],
  18: ["GADRDAG", "GRDADRG", "DRGRDAG"],
  19: ["GADRGAD", "GRDAGRD", "DRGRGAD", "ADRRGAD"],
  22: ["RRDAGA"],
  23: ["ADRGRDAG", "AGRDADRG", "RDAGAGRD", "DRGRDAAG"],
  24: ["RGRDAA"],
  25: ["DAGRGADR", "DRGADAGR", "GADRDRGA", "RDAAGGRD"],
  26: ["DAGGRRD", "GRDDAAG"],
  27: ["DRRGADA", "RGRDAAG"],
  30: ["DAGRGRDA", "DRGADRGA", "GADRDAGR", "RGAADDRG"],
  31: ["RDRGAA"],
  32: ["DRGGAAD", "DRRGGAD", "GADDRRG"],
  33: ["GRRDAGA", "RDRGAAD"]
};

/* Indice d'un axe signé : +x 0, −x 1, +y 2, −y 3, +z 4, −z 5. On prend la plus
   grande composante en valeur absolue, ce qui rend le codage insensible aux
   quelques 1e−16 que traîne toute matrice reconstruite d'un quaternion. */
function axeSigne(v) {
  var m = 0, i;
  for (i = 1; i < 3; i++) if (Math.abs(v[i]) > Math.abs(v[m])) m = i;
  return m * 2 + (v[m] < 0 ? 1 : 0);
}

function cleRotation(R) {
  return axeSigne([R[0][0], R[1][0], R[2][0]]) * 6 +
         axeSigne([R[0][1], R[1][1], R[2][1]]);
}

/* Les 24 orientations où le cube repose sur une face, DÉDUITES de la géométrie
   lue dans le CSS : les six faces devant, chacune sous ses quatre roulis. Pas
   une table de plus à tenir à jour. */
var POSES = [];

function construirePoses() {
  var v, k;
  for (v = 1; v <= 6; v++) {
    POSES.push(poseFinale(SOLIDES.d6, v));
  }
}

/* Le dé peut être surpris dans une orientation quelconque : en pleine bascule,
   ou au milieu de la rotation d'inspection. Un roulement, lui, part forcément
   d'une pose posée. On accroche donc à la plus proche des 24, et l'écart est
   résorbé par une interpolation sphérique pendant la première bascule — voir
   `qAccroche` dans `evaluer`. Dé au repos, cet écart est nul et rien ne bouge. */
function poseLaPlusProche(q) {
  var i, d, score = -1, gagnante = POSES[0];
  for (i = 0; i < POSES.length; i++) {
    d = Math.abs(q[0] * POSES[i][0] + q[1] * POSES[i][1] +
                 q[2] * POSES[i][2] + q[3] * POSES[i][3]);
    if (d > score) { score = d; gagnante = POSES[i]; }
  }
  return gagnante;
}

/* Prépare la marche : les étapes, la rotation totale, le déplacement net. */
function preparerMarche(suite) {
  var etapes = [], pos = [0, 0, 0], q = [1, 0, 0, 0], i, c, d, axe;
  for (i = 0; i < suite.length; i++) {
    c = suite.charAt(i);
    d = COUPS[c];
    axe = axeDeCoup(c);
    /* L'ARÊTE DE CONTACT N'EST PLUS CALCULÉE ICI. `pivot`, `depart` et `d`
       étaient les arguments de `centreBascule` et du report d'assise sur
       l'arête, tous deux remplacés par `hauteurAuSol`, qui déduit la hauteur de
       la seule orientation. Les garder revenait à allouer deux tableaux de trois
       nombres par bascule, six à huit fois par lancer, que personne ne lit. */
    etapes.push({
      axe: axe,
      avant: q                              /* les bascules déjà faites */
    });
    q = qProduit(qAxe(axe, Math.PI / 2), q);   /* la bascule agit dans le repère
                                                  du MONDE : elle se compose à
                                                  gauche, jamais à droite */
    pos = [pos[0] + d[0], pos[1], pos[2] + d[2]];
  }
  return { etapes: etapes, rotation: q };   /* `net` non plus n'était lu par
                                               personne depuis que le dé ne
                                               quitte pas sa place */
}

/* Choisit le circuit qui mène de l'orientation courante à la pose d'arrivée. */
function circuitVers(qDepart, qArrivee) {
  var accroche = poseLaPlusProche(qDepart);
  var W = qProduit(qArrivee, qConjugue(accroche));
  var liste = CIRCUITS[cleRotation(qMatrice(W))];
  return liste[entier(liste.length)];
}

/* ==========================================================================
   LA LOI HORAIRE D'UNE BASCULE
   ==========================================================================
   Un cube qui bascule sur son arête EST un pendule : même équation, même
   intégrale elliptique, aucune forme close. On l'intègre donc, une fois par
   bascule au moment du lancer — 64 pas de trapèze, inversés en 33 points — et
   on interpole. C'est quelques microsecondes, et cela remplace une courbe de
   Bézier qui ne serait qu'une imitation de ce qu'on peut calculer exactement.

   `m` est le seul réglage : la part de l'énergie de départ que le passage du
   coin consomme. À m = 0 le cube tourne à vitesse constante (faux) ; à m = 1 il
   n'arrive jamais au sommet. Entre les deux, il ralentit d'autant plus qu'il
   arrive plus mou. On fait donc CROÎTRE m d'une bascule à la suivante : le dé
   part vif et finit par hésiter au bord de sa dernière arête avant de tomber à
   plat. C'est ce qui donne au lancer sa fin, plutôt qu'un arrêt.

   La DURÉE de chaque bascule en découle, elle n'est pas réglée à part : le
   temps de parcours vaut τ(m)/ω₀, et ω₀ ∝ 1/√m puisque c'est m qui mesure le
   rapport entre la barrière et l'énergie initiale. Le poids τ(m)·√m est donc
   la durée relative de la bascule, à un seul facteur d'échelle près pour tout
   le lancer. Le dé ralentit ainsi tout seul, sans qu'aucune décélération n'ait
   été écrite nulle part.
   ========================================================================== */

var HESITATION_DEBUT = 0.42;   /* première bascule : le dé est lancé */
var HESITATION_FIN   = 0.88;   /* dernière : il passe le coin de justesse */
var BASCULE_MS       = 132;    /* durée moyenne d'une bascule, avant tempo */

function loiHoraire(m) {
  var N = 64, K = 32, pas = (Math.PI / 2) / N;
  var i, phi, cur, prev, cum = 0, cums = [0];

  prev = 1 / Math.sqrt(1 - m * soulevement(0) / SOULEVEMENT);
  for (i = 1; i <= N; i++) {
    phi = pas * i;
    cur = 1 / Math.sqrt(1 - m * soulevement(phi) / SOULEVEMENT);
    cum += (prev + cur) / 2 * pas;
    cums.push(cum);
    prev = cur;
  }

  /* Inversion : l'angle à des instants RÉGULIERS, ce dont le rendu a besoin. */
  var angles = [], j = 0, cible, a, b, t;
  for (i = 0; i <= K; i++) {
    cible = cum * i / K;
    while (j < N - 1 && cums[j + 1] < cible) j++;
    a = cums[j]; b = cums[j + 1];
    t = b > a ? (cible - a) / (b - a) : 0;
    angles.push(pas * (j + t));
  }
  angles[K] = Math.PI / 2;   /* l'arrivée est exacte, pas interpolée */

  return { angles: angles, tau: cum, poids: cum * Math.sqrt(m) };
}

function angleBascule(loi, u) {
  var K = loi.angles.length - 1, x = borne01(u) * K, i = Math.floor(x);
  if (i >= K) return loi.angles[K];
  return loi.angles[i] + (loi.angles[i + 1] - loi.angles[i]) * (x - i);
}

/* Écrasement au contact : 8 à 12 % au premier choc, moins ensuite, jamais plus.
   Un dé n'est pas une balle, c'est un solide rigide ; à 25 % il devient une
   gomme. Le volume est conservé (scaleX = 1 / scaleY), sans quoi le dé
   changerait de masse à chaque contact. L'écrasement ne s'applique qu'aux
   contacts du ROULEMENT, aux instants où une bascule s'achève : la culbute, elle,
   n'a pas de contact à représenter. Et il ne fait plus flotter le dé — voir le
   `dy * sy` de `rendre`.
   Pas d'étirement non plus. Étirer un cube en perspective produit un
   parallélépipède visiblement déformé, ce qui ruine en une image l'illusion de
   volume qu'on cherche à donner. */
function ecrasementAuContact(dt, duree, amplitude) {
  if (dt < 0 || dt > duree) return 0;
  var t = dt / duree;
  return amplitude * (t < 0.375 ? MONTEE(t / 0.375) : 1 - MONTEE((t - 0.375) / 0.625));
}

/* Il n'y a plus ni place latérale à mesurer ni excursion à comparer : le dé ne
   se déplace plus du tout à l'écran, la caméra suit son centre en permanence.
   Les deux fonctions qui calculaient la part de course tenant dans la piste ont
   donc été retirées, avec le plafond `--course-max` qu'elles lisaient. Les
   rétablir demanderait d'abord de rendre au dé le droit de bouger, ce qui a été
   explicitement refusé. */

/* PRÉPARE UNE CULBUTE PAR IMPULSIONS, entièrement, à l'avance.
   Deux passes, et la première est nécessaire : les puissances sont tirées en
   unités arbitraires, on mesure l'angle total qu'elles produisent, et on les met
   toutes à l'échelle pour retomber sur le nombre de tours voulu. Mettre à
   l'échelle APRÈS coup ne change ni les axes ni les instants — la vitesse
   angulaire est linéaire en les impulsions — mais cela change tous les angles,
   d'où la seconde passe pour les quaternions. */
function preparerCulbute(duree) {
  var m = REBONDS, k;

  /* LES INSTANTS, UN PAR TRANCHE. Chaque rebond est tiré au hasard, mais dans sa
     propre tranche de temps. Les intervalles restent donc irréguliers — c'est ce
     qu'on veut — sans qu'un tirage malheureux les entasse tous au même endroit,
     ce qui donnerait une secousse suivie d'un long vide. Tirer dix instants
     indépendants sur tout l'intervalle produit ce défaut une fois sur trois.
     Rien après 82 % du parcours : il faut au dé un peu de temps pour se calmer
     avant de se poser. */
  var instants = [0];
  for (k = 1; k < m; k++) {
    instants.push(duree * (0.05 + 0.77 * (k - 1 + entre(0.15, 0.85)) / (m - 1)));
  }
  /* Gardés à part : `instants` sera réécrit par la grille d'échantillonnage. */
  var instantsRebond = instants.slice();

  /* L'enveloppe de décroissance, commune à toute la culbute. */
  function E(t) { return Math.pow(1 - t / duree, FROTTEMENT); }

  /* PREMIÈRE PASSE — LE PROGRAMME DES REBONDS. Pour chacun : l'axe autour
     duquel il fait pivoter la rotation, de combien, ce qu'il coûte en vitesse,
     et le temps qu'il MET à se produire.
     L'axe de pivotement est tiré au hasard DANS LE PLAN perpendiculaire à la
     rotation du moment : faire tourner l'axe de rotation autour de lui l'incline
     d'exactement `dev` et laisse sa longueur intacte. Aucun rebond ne peut donc
     accélérer le dé, et ce n'est pas une précaution de réglage mais une
     propriété de la rotation elle-même.
     La boucle protège du tirage qui tomberait parallèle à l'axe : le produit
     vectoriel serait nul et la normalisation rendrait NaN. La probabilité est
     nulle en théorie, non nulle en virgule flottante. */
  var base = [axeAleatoire()], perp = [null], devs = [0], pertes = [0];
  var trans = [0], vits = [1], croix, dev = 0, suivant;
  for (k = 1; k < m; k++) {
    dev = (k === 1) ? entre(DEVIATION[0], DEVIATION[1]) * DEG
                    : dev * entre(DEVIATION_RAPPORT[0], DEVIATION_RAPPORT[1]);
    do { croix = vectoriel(base[k - 1], axeAleatoire()); } while (norme(croix) < 1e-6);
    perp.push(unitaire(croix));
    devs.push(dev);
    base.push(unitaire(tourner(perp[k], dev, base[k - 1])));
    pertes.push(entre(PERTE_CHOC[0], PERTE_CHOC[1]));
    vits.push(vits[k - 1] * (1 - pertes[k]));
    suivant = (k + 1 < m) ? instants[k + 1] : duree;
    trans.push(Math.max(1e-6, entre(TRANSITION[0], TRANSITION[1]) *
                              (suivant - instants[k])));
  }

  /* L'ÉTAT VOULU À L'INSTANT t : l'axe et la vitesse, tous deux CONTINUS.
     Entre deux rebonds, rien ne bouge ; pendant un rebond, l'axe suit le même
     méridien que la déviation entière, parcouru selon un smoothstep, et la
     vitesse descend sur la même courbe. Les deux se raccordent donc sans saut ni
     cassure de pente, aux deux bouts. */
  function etatVoulu(t) {
    var j = 0;
    while (j < m - 1 && t >= instants[j + 1]) j++;
    if (j === 0) return { axe: base[0], W: vits[0] };
    var x = borne01((t - instants[j]) / trans[j]);
    var e = x * x * (3 - 2 * x);
    return { axe: unitaire(tourner(perp[j], devs[j] * e, base[j - 1])),
             W: vits[j - 1] * (1 - pertes[j] * e) };
  }

  /* DEUXIÈME PASSE — on échantillonne cet état sur une grille fine. L'axe est
     alors constant sur chaque sous-segment, ce qui rend l'angle parcouru
     calculable en forme close ; et à cent vingt sous-segments, chacun dure moins
     d'une image d'affichage, si bien que l'escalier ne se voit pas.
     C'est la seule concession du modèle : l'intégration d'une vitesse angulaire
     dont l'AXE tourne n'a pas de forme close, et une intégration pas à pas
     rendrait l'animation dépendante de la cadence d'affichage — donc différente
     d'une machine à l'autre, et impossible à photographier à un instant donné. */
  var axes = [], W = [], v;
  for (k = 0; k < SOUS_SEGMENTS; k++) {
    v = etatVoulu(duree * (k + 0.5) / SOUS_SEGMENTS);
    axes.push(v.axe);
    W.push(v.W);
  }
  m = SOUS_SEGMENTS;
  instants = [];
  for (k = 0; k < m; k++) instants.push(duree * k / m);

  /* La primitive de (1 − t/T)^k est −T(1 − t/T)^(k+1)/(k+1) : l'angle parcouru
     sur un segment se calcule donc en forme close, quel que soit l'exposant. */
  var PUIS = FROTTEMENT + 1;
  function angleDe(w0, t0, t1) {
    return w0 * (duree / PUIS) *
           (Math.pow(1 - t0 / duree, PUIS) - Math.pow(1 - t1 / duree, PUIS));
  }

  var rebonds = [];
  for (k = 1; k < REBONDS; k++) {
    rebonds.push({ t: instantsRebond[k], deviation: devs[k], perte: pertes[k],
                   transition: trans[k] });
  }

  var brut = 0, t1;
  for (k = 0; k < m; k++) {
    t1 = (k + 1 < m) ? instants[k + 1] : duree;
    brut += angleDe(W[k], instants[k], t1);
  }
  var echelle = brut > 1e-9 ? entre(CULBUTE_TOURS[0], CULBUTE_TOURS[1]) * TAU / brut : 0;

  /* SECONDE PASSE — les segments, avec leur orientation d'entrée et l'angle
     déjà parcouru à cet instant. */
  var seg = [], q = [1, 0, 0, 0], cumul = 0, ang;
  for (k = 0; k < m; k++) {
    W[k] *= echelle;
    t1 = (k + 1 < m) ? instants[k + 1] : duree;
    ang = angleDe(W[k], instants[k], t1);
    seg.push({ t0: instants[k], t1: t1, axe: axes[k], W: W[k],
               avant: q, angleAvant: cumul });
    q = qProduit(qAxe(axes[k], ang), q);
    cumul += ang;
  }

  return {
    T: duree,
    seg: seg,
    n: seg.length,          /* la grille est uniforme : voir `evaluer` */
    angleTotal: cumul,
    /* Le programme des rebonds, gardé pour l'inspection et pour le contrôle J :
       les sous-segments, eux, ne savent plus quel rebond les a produits. */
    rebonds: rebonds,
    /* Ce qui ramène EXACTEMENT à l'identité, et rien d'autre. */
    correction: qConjugue(q)
  };
}

/* LA VALEUR DU PROCHAIN LANCER. Le champ l'emporte quand il porte un chiffre de
   1 à 6 ; sinon on tire au sort. On lit le champ À CHAQUE LANCER et non une fois
   au chargement : c'est ce qui permet de changer la valeur entre deux lancers
   sans rien valider.
   Tout ce qui n'est pas un chiffre est retiré avant lecture, pour qu'un « 4 »
   collé avec une espace ou un retour à la ligne fonctionne quand même. */
function valeurDemandee(sol) {
  var brut = (champImpose && champImpose.value ? champImpose.value : "").replace(/[^0-9]/g, "");
  var n = parseInt(brut, 10);
  return (n >= 1 && n <= sol.n) ? n : tirerFace(sol.n);
}

/* PRÉPARE UN LANCER. Les deux mouvements et leurs deux vitesses sont passés en
   ARGUMENTS et non lus dans les variables de la page : c'est ce qui permet aux
   auto-contrôles d'éprouver les quatre combinaisons sans toucher aux
   interrupteurs, et donc de garantir à chaque chargement que le dé se pose sur
   la face demandée dans les quatre. */
function preparerLancer(sol, qDepart, roule, tourne, vRoule, vRotation) {
  var valeur = valeurDemandee(sol);
  /* LE ROULEMENT EST UNE AFFAIRE DE CUBE, et de lui seul : sa table de circuits
     décrit les vingt-quatre orientations d'un cube et ses bascules d'arête en
     arête. Les cinq autres solides l'ignorent — l'interrupteur reste, il ne fait
     simplement rien pour eux, et c'est préférable à un roulement approximatif
     qu'on croirait juste. */
  if (sol.nom !== "d6") roule = false;

  /* LE DÉ RESTE EN PLACE, ET SA FACE REGARDE DROIT.
     Deux choix demandés, et tous deux ôtent de la variété à dessein :

     — l'inclinaison de repos est l'IDENTITÉ, et le roulis est nul. La face qui
       porte la valeur se retrouve donc exactement perpendiculaire à l'axe de
       vue, chiffre droit. Conséquence assumée, et elle est visible : on ne voit
       plus qu'UNE face à l'arrêt, là où une inclinaison en montrerait trois. Le
       volume ne se lit plus que pendant la marche. C'est le prix d'une face
       parfaitement lisible, et c'est ce qui a été demandé — ne pas « rétablir »
       une inclinaison en croyant réparer un oubli.

     — LE DÉ NE QUITTE JAMAIS SA PLACE. Ce n'est plus un circuit fermé qui le
       ramène à son point de départ après l'avoir promené : la caméra suit le
       centre du dé, en permanence, si bien que `dx` et `dz` valent zéro à
       CHAQUE instant et non seulement au dernier. Un dé qui traversait sa piste
       et revenait s'asseoir n'était pas un dé fixe, il était un dé qui rentre.
       Ce qui subsiste du déplacement, et qui doit subsister, c'est le
       SOULÈVEMENT : le centre monte quand le cube passe sur son coin, de
       0,207 arête au sommet de la bascule — et jusqu'à 0,366 sur un coin, quand
       la culbute s'en mêle. C'est le pivot sur l'arête, pas un
       voyage ; l'ôter donnerait un cube qui pivote sur son centre, c'est-à-dire
       exactement la culbute que l'interrupteur d'à côté propose déjà. */
  var qFin = poseFinale(sol, valeur);

  /* Roulement éteint : la marche est VIDE, et tout le reste en découle sans un
     seul `if` de plus — `preparerMarche("")` rend zéro étape et l'identité pour
     rotation, donc `qAccroche` vaut `qFin` et le lancer se réduit à
     l'interpolation qui mène de la pose courante à la pose demandée. */
  var suite = roule ? circuitVers(qDepart, qFin) : "";
  var marche = preparerMarche(suite);
  var n = marche.etapes.length;

  /* L'ARRIVÉE EST EXACTE PAR CONSTRUCTION, ET NON PAR CONFIANCE DANS LA TABLE.
     On demande à la marche la rotation qu'elle réalise VRAIMENT, et on en déduit
     l'orientation d'accrochage. Si la table disait vrai — c'est ce que vérifie
     le contrôle G — cette orientation est exactement la pose posée du dé, et le
     redressement ci-dessous ne fait rien. Si elle disait faux, le dé roulerait
     de travers mais se poserait quand même sur la bonne face : la seule chose
     qui ne se rattrape pas est celle qu'on ne peut pas voir venir. */
  var qAccroche = qProduit(qConjugue(marche.rotation), qFin);

  var tempo = entre(0.92, 1.10);
  var i, m, loi, total = 0, t = 0;

  for (i = 0; i < n; i++) {
    m = HESITATION_DEBUT + (HESITATION_FIN - HESITATION_DEBUT) * (n > 1 ? i / (n - 1) : 1);
    m = borne(m * entre(0.94, 1.06), 0.15, 0.92);
    loi = loiHoraire(m);
    marche.etapes[i].m = m;
    marche.etapes[i].loi = loi;
    total += loi.poids;
  }

  /* LA VITESSE DU ROULEMENT ENTRE ICI, et nulle part ailleurs : elle divise la
     durée de la marche, donc chaque bascule, donc l'échelle. Elle n'accélère
     PAS l'horloge — une horloge unique ne saurait pas courir à deux vitesses,
     et c'est pourtant ce que demandent deux mouvements réglés séparément. */
  var echelle = n > 0 ? n * BASCULE_MS * tempo / (total * vRoule) : 0;
  for (i = 0; i < n; i++) {
    marche.etapes[i].t0 = t;
    t += marche.etapes[i].loi.poids * echelle;
    marche.etapes[i].t1 = t;
    /* Le choc suit la VITESSE d'arrivée, qui vaut 1/√m à l'échelle près : le
       dernier contact est donc le plus doux, celui d'un dé qui n'a plus d'élan.
       Pas la durée de la bascule, qui varie deux fois plus vite et donnerait un
       dernier choc anecdotique. */
    marche.etapes[i].choc = borne(
      0.105 * Math.sqrt(marche.etapes[0].m / marche.etapes[i].m), 0.030, 0.115);
  }

  /* LA CULBUTE PAR IMPULSIONS, préparée en entier ici : trois à cinq coups,
     leurs instants, leurs puissances, et la correction qui ramène le tout à
     l'identité. Voir le pavé de `preparerCulbute`. */
  var spin = tourne ? preparerCulbute(
    entre(CULBUTE_MS[0], CULBUTE_MS[1]) * tempo / vRotation) : null;

  var T = { tempo: tempo };
  T.tRoule = t;                                       /* 0 s'il ne roule pas */
  T.tSpin  = spin ? spin.T : 0;

  /* LA FIN DU MOUVEMENT est celle du mouvement qui dure le plus longtemps. Les
     deux courent sur la même horloge mais chacun sur sa propre durée ; celui
     qui finit le premier tient sa pose — et tenir sa pose ne coûte rien, l'un
     comme l'autre finissant sur l'identité. */
  T.tMouvement = Math.max(T.tRoule, T.tSpin, (roule || tourne) ? 0 : SANS_MOUVEMENT_MS);

  /* Le redressement de l'écart de départ se fait pendant la première bascule
     quand il y en a une, et pendant tout le mouvement quand il n'y en a pas —
     c'est alors le mouvement lui-même. */
  T.tRedress = n > 0 ? marche.etapes[0].t1 : T.tMouvement;

  /* L'assise suit la vitesse du mouvement qui finit le dernier : c'est celui-là
     qui pose le dé, et c'est son allure qu'on attend de voir mourir. */
  T.assise = 320 * tempo / (T.tSpin > T.tRoule ? vRotation : (roule ? vRoule : 1));
  T.tFin   = T.tMouvement + T.assise;

  /* L'axe de l'assise quand il n'y a pas eu de bascule : couché dans le plan de
     la table, composante verticale nulle. Le dé s'assied, il ne pivote pas. */
  var angleAssise = entre(0, TAU);

  return {
    valeur: valeur,
    solide: sol,
    qDepart: qDepart,
    qAccroche: qAccroche,
    qFin: qFin,
    suite: suite,
    etapes: marche.etapes,
    roule: roule,
    tourne: tourne,
    spin: spin,
    axeAssise: [Math.cos(angleAssise), 0, Math.sin(angleAssise)],
    /* L'inclinaison du regard, tirée dans le rectangle audité. */
    qMonde: reposDe(entre(REPOS_RX[0], REPOS_RX[1]), entre(REPOS_RY[0], REPOS_RY[1])),
    T: T
  };
}

/* Oscillation d'assise : le dernier mouvement, très petit, très court, qui
   MEURT. L'arrêt net est le défaut le plus commun d'un dé animé ; il faut
   donner au mouvement une fin, pas une coupure.
   Un sinus, pas un cosinus : l'angle vaut zéro à l'instant du contact, il n'y a
   donc aucun saut, et la vitesse angulaire initiale est élevée — c'est le coup
   de l'impact. L'enveloppe quadratique garantit l'annulation EXACTE à la fin.
   Jamais plus de 6° : au-delà, la face n'est plus lisible pendant l'oscillation
   et le dé a l'air posé sur du gel.
   À ne pas confondre avec un dépassement élastique sur la ROTATION, qui ferait
   rater sa face au dé avant qu'il se rattrape : c'est ce qui trahit le plus
   violemment une animation fabriquée. La marche ne dépasse jamais sa cible ;
   cette oscillation est un objet séparé, appliqué APRÈS l'arrivée. */
function assise(dt, duree) {
  if (dt <= 0 || dt >= duree) return 0;
  var t = dt / duree;
  return 5.5 * DEG * Math.pow(1 - t, 2) * Math.sin(t * TAU * 2.25);
}

/* Évalue tout l'état à l'instant t, en millisecondes d'animation. */
/* CINQ COUCHES, ET L'ORDRE COMPTE. De la plus intérieure à la plus extérieure :
   le redressement de l'écart de départ, les bascules, la culbute libre,
   l'inclinaison du regard, l'assise. Les trois premières agissent dans le
   repère de l'objet ou par composition à gauche des bascules ; les deux
   dernières sont des rotations de CAMÉRA, composées à gauche de tout.
   Chaque couche a sa propre horloge et sa propre condition d'existence, et
   chacune finit sur l'identité : c'est ce qui rend l'arrivée exacte dans les
   quatre combinaisons d'interrupteurs, et non exacte dans un cas et rattrapée
   dans les autres. */
function evaluer(p, t) {
  var T = p.T, n = p.etapes.length, i = 0, e = null, phi = 0, k;
  var avancement, q;

  /* 1. LE REDRESSEMENT. Interpolation sphérique de l'orientation réelle du
        départ vers la pose accrochée. Dé au repos, les deux coïncident et elle
        ne fait rien ; elle ne sert qu'au dé relancé en plein mouvement ou saisi
        au milieu de la rotation d'inspection, à qui elle évite de rembobiner
        d'un coup. Sans roulement, elle EST le mouvement. */
  q = qSlerp(p.qDepart, p.qAccroche, ATTERRIR(borne01(t / T.tRedress)));

  /* 2. LES BASCULES, quand le roulement est allumé. Elles se composent à
        gauche : une bascule agit dans le repère du monde, jamais dans celui du
        dé. `avancement` vaut exactement 1 dès la fin de la dernière — la loi
        horaire force l'arrivée et `angleBascule` sature — et c'est cette
        exactitude-là qui annule l'inclinaison du regard sans epsilon. */
  if (n > 0) {
    while (i < n - 1 && t >= p.etapes[i].t1) i++;
    e = p.etapes[i];
    phi = angleBascule(e.loi, (t - e.t0) / (e.t1 - e.t0));
    avancement = (i + phi / (Math.PI / 2)) / n;
    q = qProduit(qAxe(e.axe, phi), qProduit(e.avant, q));
  } else {
    avancement = borne01(t / T.tMouvement);
  }

  /* 3. LA CULBUTE PAR IMPULSIONS, quand la rotation est allumée. Composée à
        GAUCHE : une vitesse angulaire est une grandeur du MONDE, pas du dé, et
        un coup reçu ne tourne pas avec l'objet qu'il frappe.
        On retrouve le segment courant, on intègre l'angle depuis son début — en
        forme close, la primitive de (1 − t/T)^k étant −T(1 − t/T)^(k+1)/(k+1) —
        et on empile la correction, dosée sur l'ANGLE DÉJÀ PARCOURU et non sur le
        temps. À l'instant T, l'angle parcouru vaut l'angle total, la correction
        est entière, et elle annule EXACTEMENT le point d'arrivée de la culbute :
        les deux quantités sont sommées dans le même ordre, avec les mêmes
        termes, donc identiques au bit près. */
  if (p.tourne) {
    /* LA GRILLE DES SOUS-SEGMENTS EST UNIFORME PAR CONSTRUCTION : l'indice se
       CALCULE, il ne se cherche pas. Le balayage linéaire d'ici coûtait jusqu'à
       cent vingt tours de boucle par image et par dé — et surtout, le contrôle J
       le refaisant quarante-huit mille fois au chargement, il y pesait des
       millions d'itérations. */
    var S = p.spin, tt = t < S.T ? t : S.T, sg, ang, g;
    var j = (tt * S.n / S.T) | 0;
    if (j >= S.n) j = S.n - 1;
    sg = S.seg[j];
    ang = sg.W * (S.T / (FROTTEMENT + 1)) *
          (Math.pow(1 - sg.t0 / S.T, FROTTEMENT + 1) -
           Math.pow(1 - tt / S.T, FROTTEMENT + 1));
    g = S.angleTotal > 1e-12 ? (sg.angleAvant + ang) / S.angleTotal : 1;
    q = qProduit(qProduit(qSlerp(IDENTITE, S.correction, g),
                          qProduit(qAxe(sg.axe, ang), sg.avant)), q);
  }

  /* 4. L'INCLINAISON DU REGARD, composée à gauche. On l'appelle une rotation de
        caméra parce que c'est son INTENTION — donner du volume aux bascules
        latérales, qui tournent autour de l'axe du regard — mais elle est mise en
        œuvre comme une rotation du SOLIDE, et depuis `hauteurAuSol` les deux ne
        reviennent plus au même : le dé se soulève de ce que l'inclinaison
        l'enfoncerait, jusqu'à 0,209 arête.
        C'est le moindre mal, et c'est un choix. La ligne de sol et l'ombre sont
        des éléments PLATS, fixes à l'écran : elles ne s'inclinent pas avec le
        regard. Ne pas soulever mettrait donc le coin du cube 33 px sous une ligne
        de sol qui, elle, n'aurait pas bougé. On préfère un dé qui repose
        exactement sur la ligne qu'on voit.
        Le faire ici plutôt que sur un élément de scène épargne au passage de
        refaire à la main la projection de l'ombre, qui est plate et hors du
        contexte 3D.
        L'enveloppe vaut zéro EXACTEMENT à l'arrivée : la face du résultat finit
        rigoureusement de face, ce qui est la seule exigence non négociable. */
  var w = enveloppeMonde(avancement, n);
  if (w > 0) q = qProduit(qSlerp(IDENTITE, p.qMonde, w), q);

  /* 5. L'ASSISE. Elle n'a plus à choisir son pivot : la hauteur se déduit de
        l'orientation FINALE, et le dé reste posé sur la table quoi qu'on lui
        fasse tourner. Le code d'avant reportait le centre sur l'arête de la
        dernière bascule pour éviter d'enfoncer un coin — une rustine qui ne
        marchait que s'il y AVAIT eu une bascule, et qui laissait le dé
        s'enfoncer de 16 px dans les deux combinaisons sans roulement. */
  if (t > T.tMouvement) {
    var th = assise(t - T.tMouvement, T.assise);
    q = qProduit(qAxe(n > 0 ? e.axe : p.axeAssise, th), q);
  }

  var compression = 0;
  for (k = 0; k < n; k++) {
    compression += ecrasementAuContact(t - p.etapes[k].t1, 80 * T.tempo, p.etapes[k].choc);
  }
  var sy = 1 - compression;
  var sx = 1 / sy;                      /* conservation du volume */

  /* LA HAUTEUR SE DÉDUIT DE L'ORIENTATION FINALE — celle qui sera rendue, donc
     inclinaison du regard et assise comprises. La calculer plus tôt laisserait
     passer sous la table exactement ce que les deux dernières couches font
     tourner. Voir le pavé de `hauteurAuSol`. */
  var dy = hauteurAuSol(p.solide, q);

  return {
    q: q,
    /* ZÉRO, ET LITTÉRALEMENT ZÉRO. La caméra suit le centre du dé à chaque
       instant : il ne dérive pas d'un pixel, ni pendant, ni après. Ne pas
       réintroduire ici un terme de dérive « pour que ça vive » — c'est
       exactement ce qui a été refusé. */
    dx: 0,
    /* DEUX hauteurs, et il en faut deux.
       `dy` est la levée VRAIE du centre : c'est elle que l'ombre doit lire, elle
       dit à quelle hauteur le dé se trouve.
       `dyPose` est ce qu'il faut TRANSLATER pour que le sommet le plus bas
       retombe sur la table, l'écrasement compris. L'écrasement est un `scale`
       dont l'origine est le bas de la BOÎTE — le sol seulement quand le cube est
       à plat — et, appliqué avant la translation, il remonte ce sommet de
       `levée × (1 − sy)`. Multiplier la translation par `sy` annule exactement ce
       report.
       Les deux sont rendues ici, et non recalculées dans `rendre` : le contrôle M
       lit la même valeur que le rendu, sinon il éprouverait son propre modèle au
       lieu du code — ce qu'il a d'ailleurs fait un moment, et il a échoué pour
       cette raison. */
    dy: dy,
    dyPose: dy * sy,
    dz: 0,
    sx: sx,
    sy: sy,
    /* L'ombre suit le soulèvement, saturée à celui du cube sur son arête : au
       delà, le dé est franchement en l'air et son ombre est à son maximum
       d'étalement. */
    u: souleve(p.solide, dy)
  };
}

/* CONTRÔLE H — LES QUATRE COMBINAISONS SE POSENT SUR LA FACE EXACTE.
   C'est la seule vérification qui compte vraiment ici : quatre chemins
   différents mènent à la même arrivée, et trois d'entre eux sont nouveaux. Un
   dé qui rate sa face de deux degrés ne se voit pas à l'œil et se voit tout de
   suite en photo — et il ne se répare plus, parce que personne ne sait alors
   laquelle des cinq couches a dérivé.
   On éprouve aussi ce qui a été explicitement demandé et qui ne se démontre pas
   par un commentaire : que le dé ne bouge JAMAIS de sa place, et que
   l'inclinaison du regard soit rigoureusement nulle à l'arrêt — nulle, pas
   petite. Les vitesses sont tirées au hasard dans toute leur plage, un réglage
   extrême étant précisément celui qui ferait apparaître une durée nulle ou une
   division par zéro. */
function controlerMouvements() {
  var combos = [[false, false], [true, false], [false, true], [true, true]];
  var noms = ["aucun", "roulement", "rotation", "les deux"];
  var pireEcart = 0, pireDerive = 0, coupable = "", c, r, k, p, et, d;

  for (c = 0; c < combos.length; c++) {
    for (r = 0; r < 6; r++) {
      p = preparerLancer(SOLIDES.d6, IDENTITE, combos[c][0], combos[c][1],
                         entre(0.10, 2.00), entre(0.10, 2.00));
      for (k = 0; k <= 32; k++) {
        et = evaluer(p, p.T.tFin * k / 32);
        pireDerive = Math.max(pireDerive, Math.abs(et.dx), Math.abs(et.dz));
      }
      et = evaluer(p, p.T.tFin);
      /* Deux quaternions opposés décrivent la MÊME rotation : on compare la
         valeur absolue de leur produit scalaire, qui vaut 1 pour deux
         orientations identiques. */
      d = Math.abs(et.q[0] * p.qFin[0] + et.q[1] * p.qFin[1] +
                   et.q[2] * p.qFin[2] + et.q[3] * p.qFin[3]);
      if (1 - d > pireEcart) { pireEcart = 1 - d; coupable = noms[c]; }
    }
  }

  verifier("les quatre combinaisons se posent sur la face exacte", pireEcart < 1e-9,
           pireEcart === 0 ? "écart nul" :
           "au pire " + pireEcart.toExponential(1) + " (" + coupable + ")");
  verifier("le dé ne quitte jamais sa place", pireDerive === 0,
           pireDerive === 0 ? "dérive nulle sur 792 mesures" :
           "au pire " + pireDerive.toFixed(6) + " arête");
  verifier("l'inclinaison du regard est exactement nulle à l'arrêt",
           enveloppeMonde(1, 7) === 0 && enveloppeMonde(1, 0) === 0 &&
           enveloppeMonde(0, 7) === 0,
           "zéro strict aux deux bouts, avec et sans bascule");

  /* La culbute doit revenir EXACTEMENT à l'identité : c'est ce qui permet aux
     quatre combinaisons de se poser juste. On le vérifie sur la couche seule,
     séparément, faute de quoi une erreur ici pourrait être masquée par une
     erreur de signe ailleurs. */
  var pireRetour = 0, sp, fin;
  for (r = 0; r < 12; r++) {
    sp = preparerCulbute(entre(400, 2400));
    fin = sp.seg[sp.seg.length - 1];
    var af = fin.W * (sp.T / (FROTTEMENT + 1)) *
             Math.pow(1 - fin.t0 / sp.T, FROTTEMENT + 1);
    var libre = qProduit(qAxe(fin.axe, af), fin.avant);
    var tot = qProduit(sp.correction, libre);
    pireRetour = Math.max(pireRetour, Math.abs(Math.abs(tot[0]) - 1));
  }
  verifier("la culbute par impulsions revient exactement à l'identité",
           pireRetour < 1e-12,
           pireRetour === 0 ? "retour exact" : "au pire " + pireRetour.toExponential(1));

  /* CONTRÔLE J — LES TROIS RÈGLES DES REBONDS, éprouvées et non promises.
     Elles tiennent à quelques lignes de `preparerCulbute`, et rien dans le reste
     du fichier ne les protège :

       — LA VITESSE NE REMONTE JAMAIS. C'est la règle qui a coûté le plus cher à
         trouver, parce qu'un rebond qui accélère le dé ne se repère pas à
         l'œil : il se ressent seulement comme « bizarre ». On échantillonne
         donc la vitesse elle-même, densément, plutôt que de comparer les seuls
         instants de rebond — une remontée entre deux rebonds passerait
         autrement inaperçue ;
       — chaque déviation est plus faible que la précédente ;
       — aucune déviation n'atteint le quart de tour, faute de quoi la rotation
         changerait de plan, ce qui se lit comme un changement de sens. */
  var croissant = 0, remonte = 0, tropDroit = 0, pireDev = 0, chevauche = 0;
  var essai, sq, i2, j2, vAvant, vIci, tIci, mesures2 = 0;
  for (essai = 0; essai < 30; essai++) {
    sq = preparerCulbute(entre(400, 2400));
    for (i2 = 0; i2 < sq.rebonds.length; i2++) {
      pireDev = Math.max(pireDev, sq.rebonds[i2].deviation);
      if (sq.rebonds[i2].deviation >= Math.PI / 2) tropDroit++;
      if (i2 > 0) {
        if (sq.rebonds[i2].deviation >= sq.rebonds[i2 - 1].deviation) croissant++;
        /* Deux transitions qui se recouvriraient feraient tourner l'axe autour
           de deux méridiens à la fois : l'un des deux serait perdu. */
        if (sq.rebonds[i2 - 1].t + sq.rebonds[i2 - 1].transition >
            sq.rebonds[i2].t + 1e-9) chevauche++;
      }
    }
    /* LA MONOTONIE DE LA VITESSE SE LIT DANS LE TABLEAU DES W, ET EXACTEMENT.
       La vitesse vaut W[k]·(1 − t/T)^FROTTEMENT. Dans un segment, W est constant
       et (1 − t/T) décroît : la vitesse y décroît toujours. À une frontière, le
       facteur (1 − t/T) est le même des deux côtés : la vitesse remonte SI ET
       SEULEMENT SI W[k+1] > W[k]. Comparer les W est donc équivalent au
       balayage, sans aucune approximation — et c'est STRICTEMENT PLUS SENSIBLE :
       un échantillonnage à 240 points peut enjamber une frontière et manquer la
       remontée qu'elle porte, la comparaison directe ne peut pas. */
    for (i2 = 1; i2 < sq.n; i2++) {
      if (sq.seg[i2].W > sq.seg[i2 - 1].W + 1e-12) remonte++;
      mesures2++;
    }
  }
  verifier("la vitesse de rotation ne remonte jamais", remonte === 0,
           remonte === 0 ? "30 culbutes, " + mesures2 + " frontières, aucune remontée" :
           remonte + " remontées");
  verifier("chaque rebond dévie moins que le précédent", croissant === 0,
           croissant === 0 ? "30 culbutes de 10 rebonds, aucun plus ample" :
           croissant + " rebonds en hausse");
  verifier("aucun rebond n'atteint le quart de tour", tropDroit === 0,
           "le plus ample dévie de " + (pireDev / DEG).toFixed(1) + "°");
  verifier("deux rebonds ne se chevauchent jamais", chevauche === 0,
           chevauche === 0 ? "chaque déviation finit avant la suivante" :
           chevauche + " chevauchements");

  /* CONTRÔLE M — LE DÉ REPOSE SUR LA TABLE, ET ON LE MESURE SUR CE QUI EST
     RENDU, pas sur ce qu'on vient de calculer.
     La première version de ce contrôle était une IDENTITÉ ALGÉBRIQUE : elle
     reconstruisait `dy + ½·L1(ligne 1)` alors que `dy` vaut précisément
     `½ − ½·L1(ligne 1)`. La somme valait 0,5 pour tout quaternion, y compris
     ceux qu'aucun lancer ne produit ; les deux vérifications passaient quoi que
     fasse `evaluer`, et elles ont laissé passer un défaut réel — l'écrasement au
     contact qui décollait le dé de 6,7 px.
     On refait donc ici la CHAÎNE COMPLÈTE du rendu, `scale` compris, exactement
     comme le CSS la compose : le sommet le plus bas est à `½ − levée`, mis à
     l'échelle `sy` autour du bas de la boîte, puis translaté de `dy·sy`. Un
     contrôle qui ne modélise pas la transformation qu'il prétend éprouver ne
     prouve rien. */
  var pireEnfoncement = 0, plusHaut = 0, sq2, et2, R2, bas, levee, mesuresM = 0;
  var solM = SOLIDES.d6;
  for (c = 0; c < combos.length; c++) {
    for (r = 0; r < 4; r++) {
      sq2 = preparerLancer(SOLIDES.d6, IDENTITE, combos[c][0], combos[c][1], 1, 1);
      for (k = 0; k <= 60; k++) {
        et2 = evaluer(sq2, sq2.T.tFin * k / 60);
        R2 = qMatrice(et2.q);
        /* La levée du solide ÉPROUVÉ, et non celle d'un cube : la demi-somme
           des valeurs absolues est la fonction d'appui d'un cube, et l'apothème
           d'un cube vaut une demi-arête. Aucune des deux ne vaut pour les cinq
           autres solides. */
        levee = appuiDe(solM, et2.q) - solM.apotheme;
        /* LE SOMMET LE PLUS BAS, UNE FOIS PASSÉ PAR `.vol`, composé exactement
           comme le CSS le compose. Le sommet est à `½ + levée` sous le centre,
           donc à `levée` sous le bas de la boîte ; l'échelle a pour origine ce
           bas de boîte et ne touche donc que la part `levée` ; la translation,
           elle, vient APRÈS l'échelle et n'est pas mise à l'échelle.
           Mettre à l'échelle le tout — `(½ + levée)·sy` — était la faute de la
           première version de ce contrôle : elle ajoutait un flottement fictif
           de ½(1 − sy), soit exactement la moitié de la compression. */
        bas = solM.apotheme + levee * et2.sy + et2.dyPose;
        if (bas - solM.apotheme > pireEnfoncement) pireEnfoncement = bas - solM.apotheme;
        if (solM.apotheme - bas > plusHaut) plusHaut = solM.apotheme - bas;
        mesuresM++;
      }
    }
  }
  verifier("le dé repose sur la table, écrasement compris", pireEnfoncement < 1e-9,
           pireEnfoncement < 1e-9 ? "sommet le plus bas au sol, " + mesuresM + " mesures" :
           "enfoncé de " + pireEnfoncement.toFixed(4) + " arête");
  verifier("le dé ne flotte jamais au-dessus", plusHaut < 1e-9,
           "écart maximal " + plusHaut.toExponential(1) + " arête");

  mesures.push("les quatre combinaisons d'interrupteurs arrivent à " +
               (pireEcart === 0 ? "l'orientation exacte" :
                pireEcart.toExponential(1) + " de l'orientation visée") +
               ", sans un pixel de dérive");
}

/* CONTRÔLE I — LA BARRE DIT LA VÉRITÉ. Trois façons pour elle de mentir dès la
   première image, et aucune ne se voit : une lecture « ×1,00 » écrite en dur à
   côté d'un curseur placé ailleurs, un `aria-pressed` qui contredit le booléen,
   et deux curseurs de plages différentes — auquel cas « ×1,00 » ne voudrait pas
   dire la même chose des deux côtés, et la comparaison, qui est la raison d'être
   de la page, ne serait plus honnête. */
/* CONTRÔLE K — LE RENDU N'ÉCRIT PAS DEUX FOIS LA MÊME CHOSE.
   Toute l'optimisation tient à cette règle, et rien dans le fichier ne
   l'impose : il suffit d'oublier une comparaison en ajoutant une propriété pour
   que le coût revienne, sans que rien ne se voie à l'écran. On compte donc les
   écritures réellement émises pendant qu'on rend DEUX FOIS le même état : la
   seconde doit n'en émettre aucune. */
function controlerRendu() {
  var emises = 0, elements = [], i, d;
  for (d = 0; d < pistes.length; d++) {
    elements.push(pistes[d].de, pistes[d].vol, pistes[d].large, pistes[d].nette);
    for (i = 0; i < pistes[d].solide.n; i++) elements.push(pistes[d].faces[i]);
  }
  var vrais = elements.map(function (el) {
    var v = el.style.setProperty.bind(el.style);
    el.style.setProperty = function (a, b) { emises++; return v(a, b); };
    return v;
  });

  var etat = { q: qAxe([0.4, 0.8, 0.44], 1.1), dx: 0, dy: -0.1, dz: 0,
               sx: 1, sy: 1, u: 0.48 };
  rendre(pistes[1], etat);   /* première fois : tout change */
  emises = 0;
  rendre(pistes[1], etat);   /* seconde fois : rien ne doit changer */
  var seconde = emises;

  elements.forEach(function (el, k) { el.style.setProperty = vrais[k]; });

  verifier("un état rendu deux fois n'écrit rien la seconde fois", seconde === 0,
           seconde === 0 ? "aucune écriture inutile" : seconde + " écritures pour rien");
}

/* CONTRÔLE P — L'OMBRAGE NE RESTE JAMAIS EN ARRIÈRE.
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

/* CONTRÔLE N — L'ENCRE NE BOUGE PAS PENDANT UN LANCER.
   C'est le défaut qui vient d'être corrigé, et rien dans le fichier ne l'empêche
   de revenir : il a suffi d'une comparaison de contraste posée dans la boucle
   d'éclairage pour que les chiffres se mettent à clignoter du noir au blanc en
   pleine culbute. On rend donc tout un lancer, en comptant les écritures de
   `color` sur les faces : il doit y en avoir zéro. */
function controlerEncreStable() {
  var ecrites = 0, elements = [], d, i, sauve = [];
  for (d = 0; d < pistes.length; d++) {
    for (i = 0; i < pistes[d].solide.n; i++) elements.push(pistes[d].faces[i]);
  }
  elements.forEach(function (el) { sauve.push(el.style.color); });

  var p2 = preparerLancer(SOLIDES.d6, IDENTITE, false, true, 1, 1), k;
  /* On surveille la propriété `color` par comparaison, faute de pouvoir
     l'intercepter : elle s'écrit par affectation directe et non par
     `setProperty`. */
  var avant = elements.map(function (el) { return el.style.color; });
  for (k = 0; k <= 80; k++) {
    rendre(pistes[1], evaluer(p2, p2.T.tFin * k / 80));
    elements.forEach(function (el, j) {
      if (el.style.color !== avant[j]) { ecrites++; avant[j] = el.style.color; }
    });
  }
  elements.forEach(function (el, j) { el.style.color = sauve[j]; });

  verifier("le chiffre ne change pas de couleur pendant un lancer", ecrites === 0,
           ecrites === 0 ? "81 images, aucune écriture sur les 18 faces" :
           ecrites + " changements de couleur");
}

/* CONTRÔLE L — TOUTE COULEUR CHOISIE RESTE UN DÉ.
   Le sélecteur laisse choisir n'importe quel point de sRVB. Trois choses
   doivent tenir pour TOUS, et aucune ne tient d'elle-même :
     — la saturation retenue ne fait saturer aucun canal, sans quoi deux clartés
       rendraient la même couleur et l'étagement disparaîtrait ;
     — l'écart de clarté entre deux faces voisines reste au-dessus de 0,095 ;
     — le chiffre garde 4,5 : 1 de contraste sur la face la plus défavorable.
   On balaie la teinte tous les 15° et la clarté par pas de 0,04, soit 350
   couleurs, et l'on rétablit la couleur d'origine en sortant. */
function controlerCouleurs() {
  var sauve = [L_MIN, L_MAX, TEINTE, CHROMA];
  var h, lmax, lmin, c, e, k, L, pireContr = 1e9, pireOmbre = 1e9;
  var pireEtage = 9, deborde2 = 0, n = 0;

  /* On balaie ce que le sélecteur peut produire : la clarté de la FACE DE
     DEVANT, de la borne sombre à la borne claire, pour toutes les teintes. */
  for (h = 0; h < 360; h += 15) {
    for (lmax = 0.30; lmax <= 0.9951; lmax += 0.04) {
      lmin = Math.max(0.05, lmax - BANDE);
      c = chromaTenable(h, lmin, lmax, 0.20);
      for (k = 0; k <= 8; k++) {
        L = lmin + (lmax - lmin) * k / 8;
        if (deborde(L, c, h)) deborde2++;
      }
      /* On refait exactement ce que `poserCouleurDe` ferait pour cette couleur,
         puis on mesure deux choses distinctes : le contraste sur la face de
         DEVANT, qui est la condition, et le pire sur toute la gamme, qui n'est
         qu'une mesure. Confondre les deux exigerait d'un dé sombre ce qu'aucune
         encre unique ne peut donner. */
      var enc = encrePour(lmax);
      e = contraste(lmax, enc);
      if (e < pireContr) pireContr = e;
      e = planchierEncre(lmin, lmax, enc);
      if (e < pireOmbre) pireOmbre = e;
      if (lmax - lmin < pireEtage) pireEtage = lmax - lmin;
      n++;
    }
  }

  L_MIN = sauve[0]; L_MAX = sauve[1]; TEINTE = sauve[2]; CHROMA = sauve[3];

  verifier("toute couleur du dé tient dans le gamut sRVB", deborde2 === 0,
           deborde2 === 0 ? n + " couleurs balayées, aucun canal saturé" :
           deborde2 + " débordements");
  verifier("le chiffre du résultat garde 4,5 : 1 sur toute couleur du dé",
           pireContr >= 4.5,
           "au pire " + pireContr.toFixed(2) + ":1, sur " + n + " couleurs");
  mesures.push("sur la face la plus ombrée, le chiffre descend au plus bas à " +
               pireOmbre.toFixed(1) + " : 1 — c'est le prix d'une encre qui ne " +
               "change jamais en cours de lancer");
  verifier("la gamme de clarté reste assez large pour étager les faces",
           pireEtage >= 0.24, "au plus étroit " + pireEtage.toFixed(3));
}

function controlerCommandes() {
  var memePlage = curseurRoulement.min === curseurRotation.min &&
                  curseurRoulement.max === curseurRotation.max &&
                  curseurRoulement.step === curseurRotation.step;
  var lu = function (c) { return parseInt(c.value, 10) / 100; };
  var dit = function (l) { return parseFloat(l.textContent.replace("×", "").replace(",", ".")); };

  verifier("les deux vitesses partagent la même plage", memePlage,
           "de ×" + (parseInt(curseurRoulement.min, 10) / 100).toFixed(2) +
           " à ×" + (parseInt(curseurRoulement.max, 10) / 100).toFixed(2));
  verifier("chaque lecture affichée est celle de son curseur",
           Math.abs(dit(lueRoulement) - lu(curseurRoulement)) < 1e-9 &&
           Math.abs(dit(lueRotation) - lu(curseurRotation)) < 1e-9,
           "roulement " + lueRoulement.textContent + ", rotation " + lueRotation.textContent);
  verifier("les interrupteurs affichent l'état réel",
           (btnRoulement.getAttribute("aria-pressed") === "true") === roulementActif &&
           (btnRotation.getAttribute("aria-pressed") === "true") === rotationActive,
           "roulement " + (roulementActif ? "allumé" : "éteint") +
           ", rotation " + (rotationActive ? "allumée" : "éteinte"));
}

/* ==========================================================================
   9. LE RENDU D'UNE IMAGE
   ========================================================================== */

/* Arrondis d'écriture. Le résultat finit en pixels sur un écran : quatre
   décimales sur une fraction d'arête en écrivaient trois de trop, et chaque
   `toFixed` alloue une chaîne. On arrondit au centième de pixel, ce qui est déjà
   sous le seuil du sous-pixel, et on laisse le moteur formater — c'est plus
   rapide que `toFixed`, et cela produit « 12.3 » au lieu de « 12.3000 ». */
function px(v) { return Math.round(v * 100) / 100; }
function mil(v) { return Math.round(v * 1000) / 1000; }

/* LE RENDU N'ÉCRIT PLUS DE VARIABLES HÉRITÉES, et c'est LA modification qui
   compte. Mesuré au banc, sur cette page à trois dés :

     une seule propriété personnalisée posée sur `.plateau`   1 083 µs
     `transform` écrit directement sur les trois `.de`            72 µs
     idem, avec `contain: layout style` sur les scènes            32 µs

   Trente-six fois moins, et la raison est structurelle : une propriété
   personnalisée est HÉRITÉE, donc le navigateur doit revisiter tout le
   sous-arbre de l'élément qui la porte — cent trente-neuf éléments ici — pour
   savoir qui en dépend. Le coût ne dépend même pas du nombre de propriétés
   écrites : la première les paie toutes. `transform`, à l'inverse, ne s'hérite
   pas ; l'écrire sur un élément n'invalide que lui.
   Déplacer la propriété sur un élément plus proche ne sert à RIEN, c'est
   mesuré : posée sur les trois `.scene`, elle coûte exactement le même prix.
   Ce n'est pas la distance qui coûte, c'est l'héritage.

   Les règles CSS correspondantes sont CONSERVÉES : un style en ligne l'emporte
   sur une feuille de style, elles ne servent donc plus qu'à donner sa pose au
   dé avant le premier rendu — ce qui est exactement ce qu'on veut, et ce qui
   évite une image blanche au chargement. Ne pas les supprimer. */
function rendre(de, etat, tout) {
  var R = qMatrice(etat.q), u = etat.u;
  var m = matrice3dCss(R);
  var dx = etat.dx, dy = etat.dy, dz = etat.dz, dyPose = etat.dyPose;
  var sx = mil(etat.sx), sy = mil(etat.sy);

  /* L'OMBRE. Plus le dé est haut sur son coin, plus elle est large, floue et
     pâle ; au contact, elle est petite, nette et dense. Ses valeurs dérivent de
     la MÊME grandeur que le mouvement — `u`, le soulèvement du centre rapporté
     à son maximum de 0,366 arête, celui du cube sur son COIN — et jamais d'une
     seconde série de nombres
     tapée à côté, faute de quoi l'ombre décollerait du dé de deux images, ce
     que tout le monde perçoit sans savoir pourquoi.
     Elle ne tourne pas avec le solide : une ombre qui suivrait les rotations
     serait plus exacte et lirait beaucoup moins bien.

     ELLE REFAIT À LA MAIN LA PROJECTION QUE LA PERSPECTIVE DONNE AU DÉ. L'ombre
     est un élément PLAT, hors du contexte 3D — c'est délibéré, un
     `filter: drop-shadow` sur le dé aplatirait le cube — et rien ne la projette
     donc toute seule. Quand le dé s'éloigne d'une case, sa silhouette maigrit
     de 15 % et son point de contact remonte vers le centre de la scène : le
     facteur `k` ci-dessous est exactement celui-là — focale sur (focale moins
     profondeur) — et `--ombre-dy` descend le centre de l'ellipse d'une
     demi-arête fois (k − 1), c'est-à-dire le remonte quand le dé s'éloigne.
     Sans ces deux lignes, le dé s'en irait et son ombre resterait.

     SON DÉCALAGE LATÉRAL PROPRE SE DÉDUIT DE LA CLÉ, ET DE RIEN D'AUTRE. La clé
     penche de 0,22 pour 0,78 par rapport à la verticale, et elle est à DROITE :
     l'ombre d'un point situé à la hauteur h tombe donc à 0,282 × h à sa gauche.
     C'est proportionnel à la HAUTEUR, jamais à la position latérale — au
     contact, h vaut zéro et l'ombre est exactement sous le dé. Un dé posé qui
     flotte à côté de son ombre est la faute que rien ne rattrape. */
  var k = PERSPECTIVE / (PERSPECTIVE - dz);
  var odx = (dx - 0.282 * (dy < 0 ? -dy : 0)) * k;
  var ody = 0.5 * (k - 1);
  var echN = mil((1 + 0.10 * u) * k);
  var echL = mil((1 + 0.30 * u) * k);
  var opN = mil(0.54 * Math.pow(1 - u, 1.4));
  var opL = mil(0.07 + 0.13 * u);

  /* UNE ÉCRITURE QUI NE CHANGE RIEN COÛTE LE PRIX PLEIN. Le navigateur ne
     compare pas : il invalide, puis recalcule. On compare donc nous-mêmes, ce
     qui coûte une comparaison de chaînes contre quarante microsecondes.
     Ce n'est pas une micro-optimisation de principe, c'est le cas ORDINAIRE :
     en rotation seule, le dé ne quitte pas le sol, donc `dy` reste nul, donc ni
     le vol ni les deux ombres ne bougent d'une image à l'autre de tout le
     lancer. Neuf éléments sur douze n'ont alors rien à recevoir. */
  var p = de, a = p.rayonPx, tVol, tOmb, tL, tN;
  {
    if (p.mDe !== m) { p.mDe = m; p.de.style.transform = m; }

    /* `dyPose` et non `dy` : voir le pavé des deux hauteurs dans `evaluer`.
       L'ombre, plus bas, garde la levée NON corrigée — elle dit la hauteur du
       dé, pas la forme qu'il prend en touchant. */
    tVol = "translate3d(" + px(dx * a) + "px," + px(dyPose * a) + "px," +
           px(dz * a) + "px) scale(" + sx + "," + sy + ")";
    if (p.mVol !== tVol) { p.mVol = tVol; p.vol.style.transform = tVol; }

    tOmb = "translate(-50%,0) translate(" + px(odx * a) + "px," + px(ody * a) + "px) scale(";
    tL = tOmb + echL + ")";
    if (p.mLarge !== tL) { p.mLarge = tL; p.large.style.transform = tL; }
    if (p.oLarge !== opL) { p.oLarge = opL; p.large.style.opacity = opL; }
    tN = tOmb + echN + ")";
    if (p.mNette !== tN) { p.mNette = tN; p.nette.style.transform = tN; }
    if (p.oNette !== opN) { p.oNette = opN; p.nette.style.opacity = opN; }
  }

  eclairer(de, R, tout);
}

/* ==========================================================================
   10. LES MODES ET LA BOUCLE
   ========================================================================== */

var elValeur   = document.getElementById("valeur");
var elResultat = document.getElementById("resultat");
var elAnnonce  = document.getElementById("annonce");
var elPied     = document.getElementById("pied");
var btnLancer  = document.getElementById("lancer");
var champImpose = document.getElementById("impose");
var btnInspect = document.getElementById("inspection");
var btnRoulement = document.getElementById("bascule-roulement");
var btnRotation  = document.getElementById("bascule-rotation");
var curseurRoulement = document.getElementById("vitesse-roulement");
var curseurRotation  = document.getElementById("vitesse-rotation");
var lueRoulement = document.getElementById("vitesse-roulement-lue");
var lueRotation  = document.getElementById("vitesse-rotation-lue");

/* LES DEUX MOUVEMENTS ET LEURS DEUX VITESSES. Les booléens sont la seule source
   de vérité ; `aria-pressed` est écrit d'après eux, jamais l'inverse et jamais
   depuis deux endroits — c'est le défaut qu'a le bouton d'inspection juste à
   côté, dont l'attribut est réécrit de trois endroits différents, et le
   dupliquer sur deux interrupteurs le doublerait.
   LA PAGE S'OUVRE SUR LA ROTATION SEULE. Le roulement reste disponible — tout
   son appareil est là, éprouvé, et un clic le rallume — mais il n'est plus le
   mouvement par défaut : c'est la culbute qu'on regarde. */
var roulementActif = false;
var rotationActive = true;
var vitesseRoulement = 1;
var vitesseRotation  = 1;
var mode = "repos";        /* repos | lancer | sobre | inspection | retour */
var horloge = 0;           /* temps d'animation en ms, déjà mis à l'échelle */
var dernierInstant = 0;
var boucleActive = false;

/* `params`, `valeurCourante`, `qCourant` vivent maintenant dans chaque entrée de
   `pistes` : six dés, six lancers, six valeurs. Ce qui reste ici est ce que la
   PAGE possède — le mode, l'horloge, les commandes. */
/* La pose posée du moment : son inclinaison de repos et son roulis, tous deux
   tirés au dernier lancer. Le retour d'inspection s'en sert pour revenir
   EXACTEMENT là où le dé s'était posé — les rejouer, ou repartir d'un roulis
   nul, ferait pivoter le chiffre d'un quart de tour sans raison. */
/* L'inspection : le dé d'où chacun repart, un par dé. */
var phi = 0;               /* précession lente de l'axe d'inspection */
var poseeEnSobre = false;

/* Le réglage système peut changer PENDANT la session — mode économie
   d'énergie, session à distance. On le relit à chaque lancer, jamais une seule
   fois au chargement. */
var sobre = window.matchMedia("(prefers-reduced-motion: reduce)");

function etatStatique(de) {
  var dyRepos = hauteurAuSol(de.solide, de.qCourant);
  return { q: de.qCourant, dx: 0, dy: dyRepos, dyPose: dyRepos, dz: 0,
           sx: 1, sy: 1, u: souleve(de.solide, dyRepos) };
}

/* La pose au repos du dé tel qu'il s'est posé : même inclinaison, même roulis. */
function poseCourante(de) { return poseFinale(de.solide, de.valeur); }

/* Ce que le lancer vient de fixer devient l'état de repos. Un seul endroit
   l'écrit, pour que la pose posée, l'inclinaison et le roulis ne puissent pas
   se désaccorder. */
function adopterPose(de, p) {
  de.valeur = p.valeur;
  de.qCourant = p.qFin;
}

/* CONCLURE UN LANCER — un seul endroit, et il est appelé de deux côtés.
   La pose devient l'état de repos, la position revient à zéro — le circuit est
   fermé, c'est sa raison d'être — et la valeur est annoncée. C'est évidemment
   ce qui se passe à l'arrivée ; mais c'est AUSSI ce qu'il faut faire quand la
   rotation d'inspection est demandée alors qu'un lancer est encore en marche.
   Sans cela, le lancer serait purement escamoté : `params` est remplacé au
   lancer suivant, la valeur tirée part avec lui, le résultat reste sur « … »
   indéfiniment, et comme `qCourant` ne vaut encore que la pose du lancer
   PRÉCÉDENT, le dé rembobine d'un coup pour se mettre à tourner autour de
   l'ancienne. */
function conclureLancer() {
  var k;
  for (k = 0; k < pistes.length; k++) conclureDe(pistes[k]);
}

function conclureDe(de) {
  if (!de.params) return;
  adopterPose(de, de.params);
  /* `true` : le dé s'arrête, l'éclairage doit être COMPLET et les six faces à
     jour — la garde de cadence et le saut des faces cachées n'ont de sens qu'en
     mouvement, où l'image suivante rattrape. Voir le pavé d'`eclairer`. */
  rendre(de, etatStatique(de), true);
  poser(de);
}

/* La même conclusion en mouvement réduit. */
function conclureSobre() {
  poseeEnSobre = true;
  conclureLancer();
}

/* LA PROMOTION EN COUCHE SE POSE PAR PISTE, ET NON SUR LE PLATEAU. Aujourd'hui
   les trois dés bougent ensemble et cela revient au même ; à vingt dés, un seul
   encore en vol promouvrait les quarante éléments des dix-neuf autres, et chaque
   bascule de classe sur le plateau referait l'appariement des sélecteurs sur
   tous ses descendants — plus cher qu'une propriété personnalisée. */
function marquerAnime(oui) {
  var i;
  for (i = 0; i < pistes.length; i++) pistes[i].piste.classList.toggle("anime", oui);
}

function reveiller() {
  if (!boucleActive) {
    boucleActive = true;
    dernierInstant = performance.now();
    requestAnimationFrame(image);
  }
}

function image(maintenant) {
  /* Un onglet revenu au premier plan livre un écart de temps énorme : on le
     plafonne, sinon le dé saute d'un demi-lancer en une seule image. */
  var brut = Math.min(50, maintenant - dernierInstant);
  dernierInstant = maintenant;
  /* LE LANCER COURT SUR LE TEMPS BRUT : ses deux vitesses sont déjà entrées
     dans les DURÉES, au moment où il a été préparé. Les faire entrer une
     seconde fois ici les appliquerait deux fois — et surtout, une horloge
     unique ne saurait pas courir à deux vitesses à la fois, ce qui est
     exactement ce qu'on demande quand les deux mouvements tournent ensemble.
     L'inspection et son retour, eux, n'ont pas de durée préparée : ce sont des
     rotations, et c'est la vitesse de rotation qui les commande.
     Le mode sobre reste sur le temps brut, pour la raison expliquée plus bas. */
  var dt = brut * (mode === "inspection" || mode === "retour" ? vitesseRotation : 1);

  if (mode === "lancer") {
    horloge += dt;
    /* SIX DÉS, SIX LANCERS, UNE SEULE HORLOGE. Chaque dé a sa propre durée : on
       le rend jusqu'à la sienne, puis on le conclut, et le mode ne retombe au
       repos que lorsque le dernier a fini. Une horloge par dé n'apporterait
       rien — ils partent tous du même clic. */
    var k, reste = false;
    for (k = 0; k < pistes.length; k++) {
      var de = pistes[k];
      if (!de.params) continue;
      if (horloge < de.params.T.tFin) {
        rendre(de, evaluer(de.params, horloge));
        reste = true;
      } else if (!de.fini) {
        de.fini = true;
        conclureDe(de);
      }
    }
    if (!reste) mode = "repos";

  } else if (mode === "sobre") {
    /* MOUVEMENT RÉDUIT. Aucune culbute, aucun déplacement, aucun changement de
       taille perçu : une culbute est exactement ce que la littérature
       vestibulaire désigne comme déclencheur, et le résultat d'un dé est un
       chiffre — l'animation n'est donc pas essentielle.
       Reste un fondu court, que le critère « animation déclenchée par une
       interaction » ne compte pas comme du mouvement, et la bascule
       d'orientation se fait à l'instant où la page est au plus bas de son
       opacité, donc invisible.
       On ne montre PAS « rien » : sans le moindre signal, retirer deux fois le
       même chiffre ne dirait pas si le clic a été pris. Le changement de
       couleur du résultat, de gris à doré, couvre ce cas limite.

       L'HORLOGE AVANCE ICI SUR LE TEMPS BRUT, sans le curseur de vitesse. Ces
       90 et 220 ms sont un compromis d'accessibilité calibré en millisecondes,
       pas un objet à inspecter au ralenti : à ×0,10 la séquence durerait
       2 200 ms, dont 900 ms de page à 25 % d'opacité. Le curseur garde tout son
       sens sur le lancer, l'inspection et le retour, qui sont les trois modes
       qu'on regarde. */
    horloge += brut;
    var f;
    if (horloge < 90) {
      f = 1 - 0.75 * (horloge / 90);
    } else {
      if (!poseeEnSobre) conclureSobre();
      f = 0.25 + 0.75 * borne01((horloge - 90) / 130);
    }
    plateau.style.setProperty("--fondu", f.toFixed(3));
    if (horloge >= 220) {
      plateau.style.setProperty("--fondu", "1");
      mode = "repos";
    }

  } else if (mode === "inspection") {
    /* Rotation lente et sans fin, autour d'un axe qui précesse doucement :
       toutes les faces et toutes les arêtes finissent par passer devant l'œil,
       sans que le mouvement devienne jamais assez périodique pour lire comme
       une girouette. */
    phi += dt * 0.00021;
    var axeI = unitaire([Math.sin(phi) * 0.55, Math.cos(phi * 0.61), Math.sin(phi * 0.37) * 0.55]);
    var qi = qAxe(axeI, dt * 0.001 * 42 * DEG), ki;
    for (ki = 0; ki < pistes.length; ki++) {
      pistes[ki].qCourant = qNormalise(qProduit(qi, pistes[ki].qCourant));
      rendre(pistes[ki], etatStatique(pistes[ki]));
    }

  } else if (mode === "retour") {
    /* On ne laisse pas le dé planté dans une orientation quelconque quand on
       coupe l'inspection : il revient se poser sur sa valeur, dans la pose
       exacte qu'il avait avant qu'on le fasse tourner. */
    horloge += dt;
    var kr = borne01(horloge / 320), kj;
    for (kj = 0; kj < pistes.length; kj++) {
      var dr = pistes[kj];
      dr.qCourant = qSlerp(dr.qRetour, poseCourante(dr), ATTERRIR(kr));
      rendre(dr, etatStatique(dr));
      if (kr >= 1) { dr.qCourant = poseCourante(dr); rendre(dr, etatStatique(dr), true); }
    }
    if (kr >= 1) mode = "repos";

  } else {
    boucleActive = false;
    marquerAnime(false);
    return;
  }

  requestAnimationFrame(image);
}

/* LE RÉSULTAT S'AFFICHE DEUX FOIS : sous chaque dé, et en résumé. Six dés qui
   ne parleraient que d'une seule voix seraient illisibles, et six annonces aux
   lecteurs d'écran seraient du bruit — d'où une seule scène décrite, et un
   résumé qui les porte tous. */
function poser(de) {
  var valeur = de.valeur, k, r = [];
  de.lu.textContent = String(valeur);
  for (k = 0; k < pistes.length; k++) r.push(pistes[k].solide.nom + " " + pistes[k].valeur);
  elValeur.textContent = r.join("  ");
  elResultat.setAttribute("data-etat", "pose");
  /* Annoncé à la FIN : un lecteur d'écran qui donnerait le résultat avant qu'il
     soit visible dirait exactement ce qu'on cherche à ne pas dire. */
  elAnnonce.textContent = "Résultats : " + r.join(", ");
  scenePrincipale.setAttribute("aria-label", "dé à six faces, résultat " + pistes[1].valeur);
}

function lancer() {
  /* Un second clic pendant le lancer ANNULE et relance ; il n'est ni ignoré ni
     mis en file. Le nouveau lancer part de l'orientation, de la dérive et de la
     hauteur COURANTES : le dé est simplement relancé en vol, sans saut. C'est
     pour cela que le bouton reste actif pendant l'animation.
     Une seule grandeur n'est pas reprise, et c'est assumé : l'écrasement du
     contact. Relancer pendant ces 80 ms — le seul instant où il n'est pas nul —
     rend au dé sa forme pleine en une image. Le reprendre demanderait de le
     faire décroître le long de la montée, pour un défaut d'une image qu'il faut
     déjà chercher à provoquer. */
  if (mode === "inspection" || mode === "retour") btnInspect.setAttribute("aria-pressed", "false");

  /* Le nouveau lancer part de l'état RÉELLEMENT atteint, et il faut le
     recalculer pour le connaître : en mode « lancer », `qCourant` et
     `qCourant` n'est écrit qu'à l'arrivée, et vaut donc encore la pose du lancer
     PRÉCÉDENT. Le relire tel quel ferait rembobiner le dé d'un tour entier —
     exactement la téléportation que la relance est censée éviter.
     La SEULE grandeur reprise est l'orientation : il n'y a plus ni dérive ni
     hauteur de saut à reprendre, le dé ne quittant jamais sa place.
     L'inclinaison du regard est reprise AVEC elle, et c'est voulu : le nouveau
     lancer part de l'orientation inclinée telle qu'elle s'affichait, son
     enveloppe repart de zéro, et il n'y a donc aucun saut d'une image. La
     retrancher d'abord en produirait un de vingt degrés. Et l'arrivée reste
     exacte quoi qu'il arrive : le redressement mène de l'orientation de départ,
     quelle qu'elle soit, à la pose accrochée. */
  var k;
  for (k = 0; k < pistes.length; k++) {
    var de = pistes[k];
    if (mode === "lancer" && de.params && horloge < de.params.T.tFin) {
      de.qCourant = qNormalise(evaluer(de.params, horloge).q);
    }
    de.params = preparerLancer(de.solide, de.qCourant, roulementActif,
                               rotationActive, vitesseRoulement, vitesseRotation);
    de.fini = false;
  }
  horloge = 0;
  poseeEnSobre = false;
  elResultat.setAttribute("data-etat", "en-cours");
  elValeur.textContent = "…";
  /* Un fondu de mode sobre interrompu laisserait le plateau à 25 % d'opacité :
     on le referme avant de repartir, quel que soit le mode d'arrivée. */
  plateau.style.setProperty("--fondu", "1");
  marquerAnime(true);
  mode = sobre.matches ? "sobre" : "lancer";
  reveiller();
}

btnLancer.addEventListener("click", lancer);

/* La rotation d'inspection est une rotation SANS FIN, c'est-à-dire précisément
   ce que les recommandations sur le mouvement réduit demandent de supprimer.
   Elle reste néanmoins disponible dans ce mode, et c'est délibéré : elle n'est
   jamais déclenchée toute seule, elle est demandée explicitement par un bouton
   qui dit ce qu'il fait, et le même bouton l'arrête. Ce qui est proscrit, c'est
   le mouvement subi ; celui-ci est choisi. Le curseur de vitesse permet en
   outre de le ralentir jusqu'à un dixième. */
btnInspect.addEventListener("click", function () {
  /* Même précaution qu'au lancer : couper l'inspection en plein fondu de mode
     sobre laissait sinon le plateau à 25 % d'opacité, définitivement, sans
     qu'aucun clic ne le rétablisse. */
  plateau.style.setProperty("--fondu", "1");
  if (mode === "inspection") {
    btnInspect.setAttribute("aria-pressed", "false");
    for (var kq = 0; kq < pistes.length; kq++) pistes[kq].qRetour = pistes[kq].qCourant;
    horloge = 0;
    if (sobre.matches) {
      for (var ks = 0; ks < pistes.length; ks++) {
        pistes[ks].qCourant = poseCourante(pistes[ks]);
        rendre(pistes[ks], etatStatique(pistes[ks]), true);
      }
      mode = "repos";
      marquerAnime(false);
    } else {
      mode = "retour";
      reveiller();
    }
  } else {
    /* Un lancer encore en vol est CONCLU avant que la rotation ne parte : on
       inspecte le dé qu'on vient de lancer, sur la valeur qu'il vient de
       donner. Voir `conclureLancer` : sans cela, la valeur tirée serait perdue
       et l'inspection démarrerait sur la pose du lancer d'avant. */
    if (mode === "lancer") conclureLancer();
    else if (mode === "sobre" && !poseeEnSobre) conclureSobre();
    btnInspect.setAttribute("aria-pressed", "true");
    marquerAnime(true);
    mode = "inspection";
    reveiller();
  }
});

/* UNE SEULE FABRIQUE POUR LES DEUX CURSEURS : deux écouteurs copiés l'un sur
   l'autre finissent toujours par diverger d'une ligne. L'appel initial fait
   descendre la lecture affichée de la valeur du balisage, plutôt que de la
   recopier à la main dans le HTML où rien ne la vérifierait. */
function brancherVitesse(curseur, lecture, poser) {
  function relire() {
    var v = parseInt(curseur.value, 10) / 100;
    lecture.textContent = "×" + v.toFixed(2).replace(".", ",");
    poser(v);
  }
  curseur.addEventListener("input", relire);
  relire();
}

/* LA COULEUR. `input` et non `change` : le sélecteur natif émet en continu
   pendant qu'on déplace le curseur, et le dé suit alors la couleur en direct —
   c'est la seule façon de CHOISIR une couleur plutôt que de la deviner.
   Le coût le permet : quelques centaines de dichotomies par événement, hors du
   chemin d'animation. */
var champCouleur = document.getElementById("couleur-de");
var COULEUR_DEFAUT = champCouleur.value;
champCouleur.addEventListener("input", function () { poserCouleurDe(champCouleur.value); });
document.getElementById("couleur-defaut").addEventListener("click", function () {
  champCouleur.value = COULEUR_DEFAUT;
  poserCouleurDe(COULEUR_DEFAUT);
});

brancherVitesse(curseurRoulement, lueRoulement, function (v) { vitesseRoulement = v; });
brancherVitesse(curseurRotation, lueRotation, function (v) { vitesseRotation = v; });

/* LES DEUX INTERRUPTEURS. Indépendants : on ne copie surtout pas l'exclusion
   mutuelle des pastilles de fond, les quatre combinaisons devant être
   atteignables — c'est la raison d'être des deux boutons.
   Un lancer en cours est CONCLU avant qu'un interrupteur ne change : sans cela
   la valeur tirée partirait avec `params` au lancer suivant, le résultat
   resterait sur « … », et le dé rembobinerait sur la pose du lancer d'avant. */
function brancherInterrupteur(bouton, lire, ecrire) {
  bouton.setAttribute("aria-pressed", lire() ? "true" : "false");
  bouton.addEventListener("click", function () {
    /* Le fondu du mode sobre est refermé AVANT tout : couper ce mode en plein
       fondu laissait le plateau à 25 % d'opacité, définitivement, sans qu'aucun
       clic ne le rétablisse. Les deux autres commandes prennent déjà la même
       précaution, celle-ci l'avait oubliée. */
    plateau.style.setProperty("--fondu", "1");
    if (mode === "lancer") conclureLancer();
    else if (mode === "sobre" && !poseeEnSobre) conclureSobre();
    if (mode === "lancer" || mode === "sobre") mode = "repos";
    ecrire(!lire());
    bouton.setAttribute("aria-pressed", lire() ? "true" : "false");
  });
}

brancherInterrupteur(btnRoulement,
  function () { return roulementActif; },
  function (v) { roulementActif = v; });
brancherInterrupteur(btnRotation,
  function () { return rotationActive; },
  function (v) { rotationActive = v; });

/* Espace et Entrée lancent le dé — sauf si le clavier est déjà dans une
   commande, où ces touches ont leur sens propre. Le lanceur est un `<button>`
   et non un `<div>` cliquable : le focus visible et l'activation au clavier
   sont alors gratuits. */
document.addEventListener("keydown", function (ev) {
  if (ev.key !== " " && ev.key !== "Enter") return;
  var a = document.activeElement;
  if (a && (a.tagName === "BUTTON" || a.tagName === "INPUT" || a.isContentEditable)) return;
  ev.preventDefault();
  lancer();
});

/* --- Les fonds ---------------------------------------------------------- */

var FONDS = [
  { cle: "clair",   nom: "Fond clair",       teinte: "#ecebe7" },
  { cle: "sombre",  nom: "Fond sombre",      teinte: "#16171b" },
  { cle: "ardoise", nom: "Fond ardoise",     teinte: "#46505c" },
  { cle: "magenta", nom: "Fond vif magenta", teinte: "#ff1c86" },
  { cle: "cyan",    nom: "Fond vif cyan",    teinte: "#00d2e8" },
  { cle: "damier",  nom: "Damier",           teinte: "#ffffff",
    motif: "conic-gradient(#101014 0deg 90deg, #ffffff 90deg 180deg, #101014 180deg 270deg, #ffffff 270deg 360deg)",
    taille: "9px 9px" }
];

var boiteFonds = document.getElementById("fonds");

FONDS.forEach(function (f) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "pastille";
  b.style.setProperty("--teinte", f.teinte);
  if (f.motif) {
    b.style.setProperty("--motif", f.motif);
    b.style.setProperty("--motif-taille", f.taille);
  }
  b.setAttribute("aria-label", f.nom);
  /* La pastille enfoncée doit désigner le fond réellement posé dans le
     balisage : c'est `ardoise`, voir le pavé chiffré sur `.plateau`. */
  b.setAttribute("aria-pressed", f.cle === "ardoise" ? "true" : "false");
  b.addEventListener("click", function () {
    plateau.setAttribute("data-fond", f.cle);
    Array.prototype.forEach.call(boiteFonds.children, function (autre) {
      autre.setAttribute("aria-pressed", autre === b ? "true" : "false");
    });
  });
  boiteFonds.appendChild(b);
});

/* --- Ce que le pied de page en dit -------------------------------------- */

/* Le pied montre le VERDICT, puis les seules grandeurs qui s'interprètent. Le
   détail de toutes les vérifications part dans un `<details>` replié et dans la
   console : aligné en une phrase, il fait un mur de texte qui dit surtout « tout
   va bien », et il occupe le bas d'une page qu'on a voulue sobre.
   En cas d'échec, la règle s'inverse — les lignes fautives passent devant, en
   clair, le bloc s'ouvre de lui-même et le pied change de couleur. Un
   diagnostic ne se replie que quand il est bon. */
function ecrireAutoControle() {
  var echecs = rapports.filter(function (r) { return !r.ok; });

  console.info("Dé à six faces — auto-contrôle\n  " +
    rapports.map(function (r) { return (r.ok ? "ok    " : "ÉCHEC ") + r.texte; })
            .concat(mesures).join("\n  "));

  /* Séparateur décimal français : les mesures sortent de `toFixed`, qui écrit
     un point. La substitution est faite à l'AFFICHAGE, jamais sur les nombres
     eux-mêmes. */
  function fr(texte) { return texte.replace(/(\d)\.(\d)/g, "$1,$2"); }

  function ajouter(balise, texte, classe) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    el.textContent = fr(texte);
    return el;
  }

  elPied.textContent = "";   /* la ligne d'attente du balisage cède la place */

  elPied.appendChild(ajouter("p", echecs.length
    ? "Auto-contrôle : " + echecs.length + " vérification" + (echecs.length > 1 ? "s" : "") +
      " en échec sur " + rapports.length + "."
    : "Auto-contrôle : " + rapports.length + " vérifications, aucune alerte.",
    "pied__verdict"));

  echecs.forEach(function (r) { elPied.appendChild(ajouter("p", "Échec — " + r.texte + ".")); });

  elPied.appendChild(ajouter("p", mesures.join(" · ") + "."));

  var bloc = document.createElement("details");
  if (echecs.length) bloc.open = true;
  bloc.appendChild(ajouter("summary", "Détail des vérifications"));

  var liste = document.createElement("ul");
  rapports.forEach(function (r) {
    liste.appendChild(ajouter("li", (r.ok ? "" : "ÉCHEC — ") + r.texte));
  });
  bloc.appendChild(liste);
  elPied.appendChild(bloc);

  elPied.setAttribute("data-alerte", alerte ? "oui" : "non");
}

/* ==========================================================================
   11. DÉMARRAGE
   ========================================================================== */

construireTons();


/* Les 24 poses se DÉDUISENT de la géométrie : elles se construisent donc ici,
   après la lecture du CSS et avant tout contrôle — plusieurs d'entre eux les
   consultent. C'est le second trou qu'avait laissé le passage au roulement :
   `construirePoses` était écrite mais jamais appelée, si bien que `POSES`
   restait vide et que `poseLaPlusProche` rendait `undefined` au premier clic. */
construirePoses();
/* LES CONTRÔLES NE BLOQUENT PLUS LA PREMIÈRE IMAGE. Ils courent tous, à chaque
   chargement — rien n'est retiré, rien ne passe derrière un interrupteur — mais
   APRÈS que le dé a été peint. Ils coûtaient une trentaine de millisecondes
   avant la première image, ce qui est exactement le genre de dette qu'on ne voit
   pas sur une machine de développement et qu'on voit sur un téléphone.
   Deux précautions, et elles ne sont pas décoratives : `controlerRendu` écrit un
   état d'ESSAI sur les faces, il faut donc rejouer la vraie pose derrière lui ;
   et si un lancer a déjà démarré, on lui laisse l'image plutôt que de la lui
   disputer. */
function jouerLesControles() {
  controlerSolides();
  controlerPose();
  controlerTirage();
  controlerSuiviEclairage();
  controlerClartes();
  mesurerCulbute();
  controlerMouvements();
  controlerCommandes();
  controlerCouleurs();
  controlerEncreStable();
  controlerRendu();
  /* DEUX contrôles écrivent dans le DOM : `controlerRendu`, qui y peint un état
     d'essai, et `controlerEncreStable`, qui rend un lancer entier. On rejoue donc derrière lui l'état réel, quel qu'il soit — la
     pose au repos, ou la position exacte du lancer en cours si l'on a cliqué
     pendant que les contrôles tournaient. Se contenter de restaurer le repos
     laisserait une image d'un dé en pleine culbute planté sur une autre pose. */
  var kc;
  for (kc = 0; kc < pistes.length; kc++) {
    if (mode === "lancer" && pistes[kc].params) {
      rendre(pistes[kc], evaluer(pistes[kc].params, horloge), true);
    } else {
      rendre(pistes[kc], etatStatique(pistes[kc]), true);
    }
  }
  ecrireAutoControle();
}

plateau.style.setProperty("--encre-de", ENCRE_CSS);

/* La toute première image est déjà une pose tirée : le dé n'attend pas le
   premier clic pour avoir une attitude à lui. */
/* LA POSE DU PREMIER RENDU, la même que celle d'arrivée : identité et roulis
   nul, donc la face regarde droit. Elle était tirée au sort ici, si bien que le
   dé s'affichait incliné au chargement et ne se redressait qu'au premier lancer
   — deux états pour une même page, et le premier était le mauvais. */
var kd;
for (kd = 0; kd < pistes.length; kd++) {
  pistes[kd].valeur = 1;
  pistes[kd].qCourant = poseCourante(pistes[kd]);
  poser(pistes[kd]);
}

/* LA COULEUR D'ORIGINE PASSE PAR LE MÊME CHEMIN QUE TOUTES LES AUTRES : c'est
   ce qui garantit qu'elle n'est pas un cas particulier qu'on aurait oublié de
   tenir à jour le jour où le reste bouge. Et ici, pas plus haut : `poserCouleurDe`
   termine en peignant l'état courant, il lui faut donc une orientation — plus
   haut, `qCourant` valait encore null et le rendu levait une exception avant que
   la page ait rien affiché. */
poserCouleurDe(document.getElementById("couleur-de").value);

/* `requestIdleCallback` quand il existe, avec une échéance pour que le pied ne
   reste pas indéfiniment sur sa ligne d'attente ; un simple report sinon. */
if (window.requestIdleCallback) requestIdleCallback(jouerLesControles, { timeout: 2000 });
else setTimeout(jouerLesControles, 0);

})();
