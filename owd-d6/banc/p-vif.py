# -*- coding: utf-8 -*-
"""La saturation suit le gamut face par face : les des peuvent enfin etre vifs."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ================================================= 1. la saturation par clarté
rem(u"""function chromaTenable(h, lmin, lmax, voulu) {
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
}""",
u"""/* LA PLUS FORTE SATURATION QUI TIENNE À UNE CLARTÉ DONNÉE.
   C'est la fonction qui a débloqué les couleurs vives, et il vaut la peine de
   dire ce qu'elle a remplacé.

   ON PRENAIT UNE SEULE SATURATION POUR TOUTE LA GAMME, celle qui tenait à la
   fois sur la face la plus claire et sur la plus sombre. Or le gamut sRVB se
   referme en pointe vers le noir : à clarté 0,25, un rouge ne peut pas dépasser
   0,12 de chroma là où il monte à 0,26 vers 0,60. Exiger UNE valeur commune,
   c'était donc imposer à la face lue la saturation que supporte la face
   d'ombre — et rendre tout le dé aussi terne que son coin le plus sombre. Six
   couleurs choisies vives ressortaient en pastel, et c'était le modèle, pas le
   choix des couleurs.

   MAINTENANT LA SATURATION SUIT LA CLARTÉ. La face lue porte la saturation
   demandée, pleine ; les faces d'ombre gardent la même TEINTE et ne perdent en
   saturation que ce que le gamut leur retire. C'est d'ailleurs ce que fait la
   matière : un objet vif à l'ombre reste de sa couleur, il ne devient pas gris,
   il devient une version sombre de lui-même — et sombre, en sRVB, veut dire
   moins saturé, faute de place. */
function chromaA(h, L, voulu) {
  if (!deborde(L, voulu, h)) return voulu;
  var lo = 0, hi = voulu, mid, i;
  for (i = 0; i < 24; i++) {
    mid = (lo + hi) / 2;
    if (deborde(L, mid, h)) hi = mid; else lo = mid;
  }
  return lo;
}

/* La saturation qui tient sur TOUTE une plage. Elle ne sert plus au dé — dont
   chaque face a la sienne — mais à l'encre du chiffre, qui n'a qu'une clarté, et
   aux contrôles. */
function chromaTenable(h, lmin, lmax, voulu) {
  var pire = voulu, k, L;
  for (k = 0; k <= 8; k++) {
    L = lmin + (lmax - lmin) * k / 8;
    pire = Math.min(pire, chromaA(h, L, voulu));
  }
  return pire;
}""",
    u"chromaA : la saturation tenable à une clarté")

# ============================================ 2. la palette veut du vif
rem(u"""  p.TEINTE = lch[2];
  p.CHROMA = chromaTenable(p.TEINTE, p.L_MIN, p.L_MAX, Math.min(lch[1], 0.20));""",
u"""  p.TEINTE = lch[2];
  /* LA SATURATION DE LA FACE LUE, ET RIEN NE LA BRIDE QU'ELLE-MÊME.
     Le plafond de 0,20 est tombé avec la saturation commune : il n'existait que
     pour empêcher les faces sombres de déborder, ce dont elles se chargent
     maintenant seules. Ce qui reste est la borne du gamut à CETTE clarté-ci. */
  p.CHROMA = chromaA(p.TEINTE, p.L_MAX, lch[1]);""",
    u"la palette prend la saturation pleine de sa face lue")

# ============================================ 3. la table des tons suit
rem(u"""  var ha = TEINTE * DEG, ca = CHROMA * Math.cos(ha), cb = CHROMA * Math.sin(ha);

  function canaux(L, out) {
    var l_ = L + 0.3963377774 * ca + 0.2158037573 * cb;
    var m_ = L - 0.1055613458 * ca - 0.0638541728 * cb;
    var s_ = L - 0.0894841775 * ca - 1.2914855480 * cb;""",
u"""  var ha = TEINTE * DEG, cosH = Math.cos(ha), sinH = Math.sin(ha);

  /* LA SATURATION DE CHAQUE CLARTÉ, tabulée puis interpolée. La calculer par
     dichotomie à chaque appel coûterait vingt-quatre tours de boucle DANS la
     dichotomie qui cherche les seuils d'octet, soit quelques centaines de
     milliers d'évaluations par palette. Le bord du gamut est lisse en clarté :
     soixante-cinq points et une droite entre eux ne s'en écartent pas d'un
     millième, et la table des tons reste EXACTE — elle est bâtie sur cette
     fonction-ci, quelle qu'elle soit, pas sur une autre. */
  var NC = 64, tabC = [], iC;
  for (iC = 0; iC <= NC; iC++) {
    tabC.push(chromaA(TEINTE, L_MIN + (L_MAX - L_MIN) * iC / NC, CHROMA));
  }
  function chromaDe(L) {
    var x = (L - L_MIN) / (L_MAX - L_MIN) * NC;
    if (x <= 0) return tabC[0];
    if (x >= NC) return tabC[NC];
    var j0 = x | 0;
    return tabC[j0] + (tabC[j0 + 1] - tabC[j0]) * (x - j0);
  }

  function canaux(L, out) {
    var c = chromaDe(L), ca = c * cosH, cb = c * sinH;
    var l_ = L + 0.3963377774 * ca + 0.2158037573 * cb;
    var m_ = L - 0.1055613458 * ca - 0.0638541728 * cb;
    var s_ = L - 0.0894841775 * ca - 1.2914855480 * cb;""",
    u"les canaux prennent la saturation de leur clarté")

rem(u"""  for (i = 0; i < TON_SEUILS.length; i++) TONS.push(oklch(TON_SEUILS[i], CHROMA, TEINTE));""",
u"""  for (i = 0; i < TON_SEUILS.length; i++) {
    TONS.push(oklch(TON_SEUILS[i], chromaDe(TON_SEUILS[i]), TEINTE));
  }""",
    u"chaque ton porte la saturation de sa clarté")

# ============================================ 4. le contrôle L suit le modèle
rem(u"""      lmin = Math.max(0.05, lmax - BANDE);
      c = chromaTenable(h, lmin, lmax, 0.20);
      for (k = 0; k <= 8; k++) {
        L = lmin + (lmax - lmin) * k / 8;
        if (deborde(L, c, h)) deborde2++;
      }""",
u"""      lmin = Math.max(0.05, lmax - BANDE);
      /* On refait ce que la palette fait : la face lue prend tout ce que le
         gamut lui laisse, et chaque face d'ombre ce que le gamut lui laisse à
         ELLE. Aucune ne peut donc déborder — et c'est ce qu'on vérifie, parce
         que c'est ce qui a changé. */
      c = chromaA(h, lmax, 0.40);
      for (k = 0; k <= 8; k++) {
        L = lmin + (lmax - lmin) * k / 8;
        if (deborde(L, chromaA(h, L, c), h)) deborde2++;
      }""",
    u"le contrôle L éprouve la saturation par clarté")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html : la saturation suit la clarté")
