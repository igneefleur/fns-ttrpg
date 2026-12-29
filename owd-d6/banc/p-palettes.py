# -*- coding: utf-8 -*-
"""La couleur devient une PALETTE, objet, une par de et par mode."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# =========================================================== 1. les constantes
rem(u"""var TEINTE = 95;        /* h OKLCH : un ivoire à peine chaud, pas un gris de bureau */
var CHROMA = 0.018;
var ENCRE_L = 0.20;     /* presque noir, légèrement froid : lit comme un pigment,
                           pas comme un trou percé dans la face */
var ENCRE_C = 0.020;
var ENCRE_H = 255;
""",
u"""/* LA COULEUR N'EST PLUS UNE GLOBALE, C'EST UNE PALETTE — et il y en a douze.
   Chaque type de dé porte la sienne, en deux versions : claire pour le jour, avec
   un chiffre noir, sombre pour la nuit, avec un chiffre blanc. Tout ce qu'une
   couleur entraîne — la gamme de clarté, la saturation tenable, l'encre du
   chiffre, la table des tons — vit désormais dans un OBJET, et les fonctions qui
   s'en servent le reçoivent en argument. Voir `construirePalette`.
   Ce qui reste global ci-dessous, ce sont les constantes du MODÈLE, celles qui ne
   dépendent d'aucune couleur : la direction de la lumière et la largeur de la
   bande de clarté. */
""",
    u"les globales de couleur s'effacent")

rem(u"""var BANDE = 0.415;
var L_MAX = 0.885, L_MIN = L_MAX - BANDE;

var ENCRE_CSS = oklch(ENCRE_L, ENCRE_C, ENCRE_H);

/* `e` est le cosinus de l'inclinaison vers l'œil, donc dans [−1, 1] ; les faces
   vues l'ont positif. La face de devant vaut 1 et prend `L_MAX`, une face vue
   par la tranche vaut 0 et prend `L_MIN`. */
function clarteDe(e) { return L_MIN + (L_MAX - L_MIN) * borne01(e); }""",
u"""var BANDE = 0.415;

/* `e` est le cosinus de l'inclinaison vers l'œil, donc dans [−1, 1] ; les faces
   vues l'ont positif. La face de devant vaut 1 et prend le `L_MAX` de la palette,
   une face vue par la tranche vaut 0 et prend son `L_MIN`. */
function clarteDe(pal, e) { return pal.L_MIN + (pal.L_MAX - pal.L_MIN) * borne01(e); }""",
    u"clarteDe prend sa palette")

# =========================================================== 2. la fabrique
rem(u"""/* Pose la couleur, et RECONSTRUIT tout ce qui en dépend. Appelée à chaque
   mouvement du sélecteur : quelques centaines de dichotomies, une fois, hors du
   chemin d'animation. Jamais depuis une image. */
function poserCouleurDe(hex) {
  var lch = oklchDeHex(hex);
""",
u"""/* CONSTRUIT UNE PALETTE À PARTIR D'UNE COULEUR, et tout ce qui en découle.
   Quelques centaines de dichotomies, une fois par couleur, hors du chemin
   d'animation — jamais depuis une image. Le résultat est un objet qu'on garde :
   c'est lui qui circule ensuite, et plus aucune globale ne décide de la couleur.

   L'ENCRE SUIT LA CLARTÉ, ET C'EST CE QUI FAIT LE JOUR ET LA NUIT. On ne choisit
   pas « noir » ou « blanc » à la main : `encrePour` cherche le ton le plus proche
   du pigment d'origine qui tienne 4,5 : 1 sur la face de devant, et bascule sur
   l'encre claire quand aucun noir n'y arrive — c'est-à-dire précisément quand le
   dé est sombre. Un dé clair reçoit donc un chiffre noir et un dé sombre un
   chiffre blanc, sans qu'aucune ligne ne le décide : cela tombe du contraste.
   Le contrôle S le vérifie sur les douze. */
function construirePalette(hex) {
  var lch = oklchDeHex(hex), p = { hex: hex };
""",
    u"construirePalette remplace poserCouleurDe")

rem(u"""  L_MAX = borne(lch[0], 0.30, 0.995);
  L_MIN = Math.max(0.05, L_MAX - BANDE);

  TEINTE = lch[2];
  CHROMA = chromaTenable(TEINTE, L_MIN, L_MAX, Math.min(lch[1], 0.20));

  ENCRE_H = (TEINTE + 180) % 360;   /* un soupçon de complémentaire : l'encre ne
                                       doit pas lire comme une tache de la même
                                       matière que la face */""",
u"""  p.L_MAX = borne(lch[0], 0.30, 0.995);
  p.L_MIN = Math.max(0.05, p.L_MAX - BANDE);

  p.TEINTE = lch[2];
  p.CHROMA = chromaTenable(p.TEINTE, p.L_MIN, p.L_MAX, Math.min(lch[1], 0.20));

  p.ENCRE_H = (p.TEINTE + 180) % 360;   /* un soupçon de complémentaire : l'encre
                                           ne doit pas lire comme une tache de la
                                           même matière que la face */""",
    u"la palette porte sa gamme")

rem(u"""  var lrepos = L_MAX;   /* la face de devant, la seule qu'on lise à l'arrêt */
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
}""",
u"""  p.ENCRE_L = encrePour(p.L_MAX);   /* la face de devant, la seule qu'on lise */
  p.ENCRE_C = chromaTenable(p.ENCRE_H, p.ENCRE_L, p.ENCRE_L, 0.020);
  p.ENCRE_CSS = oklch(p.ENCRE_L, p.ENCRE_C, p.ENCRE_H);

  construireTons(p);
  return p;
}

/* LES DOUZE PALETTES, ET POURQUOI ELLES SE CONSTRUISENT À LA DEMANDE.
   Six types de dés, deux modes : douze tables de tons, chacune quelques centaines
   de dichotomies. Les payer toutes à l'ouverture serait les payer surtout pour
   les modes qu'on ne regardera pas. On les garde donc en cache, et chacune naît
   au premier dé qui la demande. */
var PALETTES = {};

function paletteDe(nomSolide, nuit) {
  var cle = nomSolide + (nuit ? "-nuit" : "-jour");
  if (!PALETTES[cle]) {
    var t = COULEURS_DES[nomSolide] || COULEURS_DES.d6;
    PALETTES[cle] = construirePalette(nuit ? t.nuit : t.jour);
  }
  return PALETTES[cle];
}

/* POSE UNE PALETTE SUR UN DÉ. Le cache de l'éclairage porte des indices de
   l'ANCIENNE table : il faut l'oublier, sinon les faces gardent leurs couleurs
   jusqu'au prochain changement de cran. Et l'encre est posée sur la SCÈNE, pas
   sur un plateau commun : chaque dé a la sienne. */
function poserPalette(de, pal) {
  de.palette = pal;
  de.dernierTon = [];
  de.scene.style.setProperty("--encre-de", pal.ENCRE_CSS);
}""",
    u"la fabrique rend la palette, et la table des douze")

# =========================================================== 3. la table des tons
rem(u"""var TONS = [];         /* les chaînes, clartés croissantes */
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
  var ha = TEINTE * DEG, ca = CHROMA * Math.cos(ha), cb = CHROMA * Math.sin(ha);""",
u"""var TON_CELLULES = 512;

/* La table vit dans la PALETTE : `pal.TONS`, `pal.TON_SEUILS`, `pal.TON_INDEX`,
   `pal.TON_ECHELLE`. Douze palettes, douze tables, aucune qui se marche dessus. */
function construireTons(pal) {
  var o = [0, 0, 0], seuils = [], i, j, b, bas, haut, lo, hi, mid, p, L;
  var TONS = [], TON_SEUILS = [];
  var TEINTE = pal.TEINTE, CHROMA = pal.CHROMA;
  var L_MIN = pal.L_MIN, L_MAX = pal.L_MAX;
  var ha = TEINTE * DEG, ca = CHROMA * Math.cos(ha), cb = CHROMA * Math.sin(ha);""",
    u"construireTons remplit une palette")

rem(u"""  TON_ECHELLE = (TON_CELLULES - 1) / (L_MAX - L_MIN);
  TON_INDEX = new Int16Array(TON_CELLULES);
  p = 0;
  for (i = 0; i < TON_CELLULES; i++) {
    L = L_MIN + i / TON_ECHELLE;
    while (p + 1 < TON_SEUILS.length && L >= TON_SEUILS[p + 1]) p++;
    TON_INDEX[i] = p;
  }
}""",
u"""  var TON_ECHELLE = (TON_CELLULES - 1) / (L_MAX - L_MIN);
  var TON_INDEX = new Int16Array(TON_CELLULES);
  p = 0;
  for (i = 0; i < TON_CELLULES; i++) {
    L = L_MIN + i / TON_ECHELLE;
    while (p + 1 < TON_SEUILS.length && L >= TON_SEUILS[p + 1]) p++;
    TON_INDEX[i] = p;
  }
  pal.TONS = TONS;
  pal.TON_SEUILS = TON_SEUILS;
  pal.TON_INDEX = TON_INDEX;
  pal.TON_ECHELLE = TON_ECHELLE;
}""",
    u"la table est rangée dans la palette")

rem(u"""function tonIndex(L) {
  var c = (L - L_MIN) * TON_ECHELLE;
  var p = TON_INDEX[c <= 0 ? 0 : (c >= TON_CELLULES - 1 ? TON_CELLULES - 1 : c | 0)];
  while (p > 0 && L < TON_SEUILS[p]) p--;
  while (p + 1 < TON_SEUILS.length && L >= TON_SEUILS[p + 1]) p++;
  return p;
}""",
u"""function tonIndex(pal, L) {
  var S = pal.TON_SEUILS;
  var c = (L - pal.L_MIN) * pal.TON_ECHELLE;
  var p = pal.TON_INDEX[c <= 0 ? 0 : (c >= TON_CELLULES - 1 ? TON_CELLULES - 1 : c | 0)];
  while (p > 0 && L < S[p]) p--;
  while (p + 1 < S.length && L >= S[p + 1]) p++;
  return p;
}""",
    u"tonIndex prend sa palette")

# =========================================================== 4. eclairer
rem(u"""function eclairer(de, R, tout) {
  var i, f, nz, L, q, sol = de.solide, cache = cacheTons(de);
  var R2 = R[2];""",
u"""function eclairer(de, R, tout) {
  var i, f, nz, L, q, sol = de.solide, cache = cacheTons(de);
  var pal = de.palette, R2 = R[2];""",
    u"eclairer lit la palette du dé")

rem(u"""    L = clarteDe(nz);

    q = tonIndex(L);
    if (q !== cache[i]) {
      cache[i] = q;
      de.faces[i].style.setProperty("--ton", TONS[q]);
    }""",
u"""    L = clarteDe(pal, nz);

    q = tonIndex(pal, L);
    if (q !== cache[i]) {
      cache[i] = q;
      de.faces[i].style.setProperty("--ton", pal.TONS[q]);
    }""",
    u"l'écriture de la teinte passe par la palette")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html : le moteur porte des palettes")
