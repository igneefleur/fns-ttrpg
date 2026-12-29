# -*- coding: utf-8 -*-
"""Le regard s'incline : la face du resultat arrive exactement en face."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ============================================================ poserLesFaces
i = s.index(u"function poserLesFaces(sol) {")
j = s.index("\n}\n", i) + 3
s = s[:i] + u"""function poserLesFaces(sol) {
  var f, g, nf, ng, c, s2, e1, e2, e3, i;
  for (f = 0; f < sol.n; f++) {
    nf = sol.faces[f].n;
    var meilleurS = -1, meilleurC = 2, retenue = null, gardeC = 0;
    for (g = 0; g < sol.n; g++) {
      if (g === f) continue;
      ng = sol.faces[g].n;
      c = scal(nf, ng);
      s2 = 1 - c * c;
      if (s2 < 1e-12) continue;         /* faces parallèles : aucun tour ne sauve */
      s2 = Math.sqrt(s2);
      /* À FRONTALITÉ ÉGALE, ON PREND LE PLUS PETIT c, et le signe compte.
         c est le cosinus entre la normale du résultat et celle du sol : négatif,
         la face du résultat penche vers le HAUT, et il suffit alors d'abaisser
         le regard pour l'avoir en face — ce qui découvre le dessus du dé, la vue
         que l'on a d'un dé sur une table. Positif, elle penche vers le bas et il
         faudrait relever le regard, c'est-à-dire regarder le dé PAR DESSOUS. */
      if (s2 > meilleurS + 1e-9 || (s2 > meilleurS - 1e-9 && c < meilleurC - 1e-9)) {
        if (s2 > meilleurS) meilleurS = s2;
        meilleurC = c;
        gardeC = c;
        e2 = ng;
        e3 = [(nf[0] - c * ng[0]) / s2, (nf[1] - c * ng[1]) / s2, (nf[2] - c * ng[2]) / s2];
        e1 = vectoriel(e2, e3);
        retenue = [e1, e2, e3];
        /* LE BAS DE LA FACE EST LA PROJECTION DE LA NORMALE DU SOL, et c'est ce
           qui redresse le chiffre. On prenait auparavant la projection de l'axe
           y du MODÈLE, ce qui donnait un chiffre droit seulement si le solide
           reposait dans son orientation de construction — vrai du cube, faux des
           cinq autres, et le 1 du d10 penchait de vingt degrés. */
        sol.faces[f].v = [(ng[0] - c * nf[0]) / s2, (ng[1] - c * nf[1]) / s2,
                          (ng[2] - c * nf[2]) / s2];
        sol.faces[f].u = vectoriel(sol.faces[f].v, nf);
      }
    }
    /* L'ASSISE : le dé posé bien à plat, vu de face. La rotation qui l'amène
       envoie la normale du résultat sur (0, c, s) et le bas du chiffre sur
       (0, s, −c) — la face est donc RACCOURCIE de s, jamais tournée. */
    sol.faces[f].qAssise = qDeMatrice(retenue);

    /* LE REGARD, ET POURQUOI IL S'INCLINE. On voudrait la face du résultat
       exactement en face. Cela demanderait que deux normales du solide soient
       perpendiculaires — l'une au sol, l'autre vers l'œil — et seuls DEUX des six
       le permettent : le cube, et le d10 dont le dièdre équatorial vaut 90°. Pour
       le tétraèdre, l'octaèdre, le dodécaèdre et l'icosaèdre, aucune paire de
       faces n'est à angle droit, et c'est une propriété du solide : rien dans le
       code ne peut y changer quoi que ce soit.
       On abaisse donc le REGARD de l'angle qui manque — 19,5° pour trois d'entre
       eux, 26,6° pour le dodécaèdre — au lieu de tourner le dé. C'est une
       rotation d'écran, autour de l'horizontale, composée à GAUCHE de l'assise ;
       elle envoie (0, c, s) exactement sur (0, 0, 1) et (0, s, −c) exactement sur
       (0, 1, 0). La face du résultat arrive donc pile en face, le chiffre pile
       droit, et l'on découvre le dessus du dé — un dé sur une table regardé d'un
       peu au-dessus, ce qui est la vue juste. */
    var alpha = Math.atan2(gardeC, meilleurS);
    sol.faces[f].regard = alpha;
    sol.faces[f].qPose = qProduit(qAxe([1, 0, 0], alpha), sol.faces[f].qAssise);
  }
  /* Toutes les faces d'un solide isoédrique se valent : le regard est le sien. */
  sol.regard = sol.faces[0].regard;

  /* LA LEVÉE SE NORMALISE SUR LE REPOS, ET NON SUR L'APOTHÈME. L'ombre a besoin
     d'un zéro — dé posé, ombre serrée et dense — et d'un un — dé sur une pointe,
     ombre large et pâle. Le zéro était l'apothème, ce qui n'est plus juste : le
     regard incliné éloigne la silhouette de sa position bien à plat, et les
     quatre dés inclinés auraient traîné une ombre de dé soulevé alors qu'ils sont
     posés. On prend donc pour zéro l'appui de la POSE DE REPOS elle-même. */
  var appuiRepos = appuiDe(sol, sol.faces[0].qPose);
  sol.leveeRepos = appuiRepos - sol.apotheme;
  sol.leveeMax = sol.rayon - appuiRepos;
}

/* Le soulèvement du centre, rapporté à sa plage : 0 posé, 1 sur une pointe. */
function souleve(sol, dy) {
  return borne01((-dy - sol.leveeRepos) / sol.leveeMax);
}
""" + s[j:]
print("    - poserLesFaces incline le regard")

rem(u"""  sol.leveeMax = sol.rayon - sol.apotheme;
  return sol;""", u"""  return sol;""", u"leveeMax vient de poserLesFaces")

rem(u"""    u: borne01(-dy / p.solide.leveeMax)""",
    u"""    u: souleve(p.solide, dy)""", u"le vol se normalise sur le repos")
rem(u"""           sx: 1, sy: 1, u: borne01(-dyRepos / de.solide.leveeMax) };""",
    u"""           sx: 1, sy: 1, u: souleve(de.solide, dyRepos) };""",
    u"l'arrêt se normalise sur le repos")

# ================================================================ contrôle D
rem(u"""      R = qMatrice(poseFinale(sol, v));

      /* le plancher, et combien de sommets s'y trouvent */
      bas = -1e9; touchent = 0;
      for (i = 0; i < sol.sommets.length; i++) {
        y = scal(R[1], sol.sommets[i]);
        if (y > bas) bas = y;
      }
      for (i = 0; i < sol.sommets.length; i++) {
        if (scal(R[1], sol.sommets[i]) > bas - 1e-9) touchent++;
      }
      if (touchent < 3) pasAssis++;
      pireLevee = Math.max(pireLevee, Math.abs(hauteurAuSol(sol, poseFinale(sol, v))));""",
    u"""      R = qMatrice(poseFinale(sol, v));

      /* L'ASSISE se vérifie sur la pose SANS le regard : c'est le dé sur sa
         table, avant qu'on décide d'où on le regarde. Trois sommets au moins
         doivent toucher le plancher — deux seraient une arête, un une pointe. */
      var Ra = qMatrice(sol.faces[v - 1].qAssise);
      bas = -1e9; touchent = 0;
      for (i = 0; i < sol.sommets.length; i++) {
        y = scal(Ra[1], sol.sommets[i]);
        if (y > bas) bas = y;
      }
      for (i = 0; i < sol.sommets.length; i++) {
        if (scal(Ra[1], sol.sommets[i]) > bas - 1e-9) touchent++;
      }
      if (touchent < 3) pasAssis++;
      pireLevee = Math.max(pireLevee, Math.abs(hauteurAuSol(sol, sol.faces[v - 1].qAssise)));
      pireOmbre = Math.max(pireOmbre, souleve(sol, hauteurAuSol(sol, poseFinale(sol, v))));""",
    u"l'assise se vérifie sans le regard")

rem(u"""      /* la frontalité : le maximum théorique sur le choix de la face au sol */
      var theorique = 0;
      for (j = 0; j < sol.n; j++) {
        if (j === v - 1) continue;
        var cc = scal(sol.faces[v - 1].n, sol.faces[j].n);
        theorique = Math.max(theorique, Math.sqrt(Math.max(0, 1 - cc * cc)));
      }
      meilleure = -2; valeurNz = 0;
      for (i = 0; i < sol.n; i++) {
        nz = scal(R[2], sol.faces[i].n);
        if (i === v - 1) valeurNz = nz;
        if (nz > meilleure) meilleure = nz;
      }
      if (valeurNz < meilleure - 1e-9 || valeurNz < theorique - 1e-9) mauvaises++;""",
    u"""      /* LA FRONTALITÉ, UNE FOIS LE REGARD ABAISSÉ, DOIT ÊTRE PARFAITE : la
         normale du résultat pointe exactement vers l'œil, à un milliardième. */
      meilleure = -2; valeurNz = 0;
      for (i = 0; i < sol.n; i++) {
        nz = scal(R[2], sol.faces[i].n);
        if (i === v - 1) valeurNz = nz;
        if (nz > meilleure) meilleure = nz;
      }
      if (valeurNz < 1 - 1e-9 || valeurNz < meilleure - 1e-9) mauvaises++;""",
    u"la frontalité doit être parfaite")

rem(u"""  var mauvaises = 0, pasAssis = 0, pireFront = 2, pireLevee = 0, pireIncl = 0;
  var n = 0, lignes = [];""",
    u"""  var mauvaises = 0, pasAssis = 0, pireFront = 2, pireLevee = 0, pireIncl = 0;
  var pireOmbre = 0, n = 0, lignes = [];""",
    u"le contrôle D suit aussi l'ombre au repos")

rem(u"""    pireFront = Math.min(pireFront, frontMin);
    pireIncl = Math.max(pireIncl, inclMax);
    lignes.push(nom + " " + (Math.acos(borne(frontMin, -1, 1)) / DEG).toFixed(1) + "°");""",
    u"""    pireFront = Math.min(pireFront, frontMin);
    pireIncl = Math.max(pireIncl, inclMax);
    lignes.push(nom + " " + (Math.abs(sol.regard) / DEG).toFixed(1) + "°");""",
    u"la mesure rapporte l'inclinaison du regard")

rem(u"""  verifier("la face du résultat est aussi frontale que le solide le permet",
           mauvaises === 0, mauvaises === 0 ?
           "cosinus minimal " + pireFront.toFixed(6) + ", soit " +
           (Math.acos(borne(pireFront, -1, 1)) / DEG).toFixed(1) + "° au pire" :
           mauvaises + " faces mal orientées");""",
    u"""  verifier("la face du résultat arrive exactement en face de l'œil",
           mauvaises === 0, mauvaises === 0 ?
           "cosinus minimal " + pireFront.toFixed(9) + " sur les 60 poses" :
           mauvaises + " faces mal orientées");
  verifier("au repos, l'ombre est celle d'un dé posé", pireOmbre < 1e-9,
           "soulèvement maximal " + pireOmbre.toExponential(1));""",
    u"le contrôle exige la frontalité parfaite")

rem(u"""  mesures.push("raccourci de la face lue au repos : " + lignes.join(" · "));""",
    u"""  mesures.push("inclinaison du regard, par solide : " + lignes.join(" · "));""",
    u"la ligne de mesure suit")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
