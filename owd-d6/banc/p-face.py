# -*- coding: utf-8 -*-
"""Une seule contrainte : la face du resultat en face du lecteur."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ---- pass 1 garde les sommets de la face, pour trouver ses axes de symétrie
rem(u"""    faces.push({ n: p.n, c: c, u: null, v: null, poly: null, qPose: null });""",
    u"""    /* les sommets de la face, rapportés à son centroïde : `poserLesFaces` y
       cherche les axes de symétrie, et la troisième passe en tire le découpage */
    var bruts = [];
    for (j = 0; j < idx[k].length; j++) bruts.push(difference(som[idx[k][j]], c));
    faces.push({ n: p.n, c: c, bruts: bruts, u: null, v: null, poly: null, qPose: null });""",
    u"la face garde ses sommets")

rem(u"""  for (k = 0; k < idx.length; k++) {
    var f = faces[k], poly = [], j3;
    for (j3 = 0; j3 < idx[k].length; j3++) {
      var q = difference(som[idx[k][j3]], f.c);
      poly.push([scal(q, f.u), scal(q, f.v)]);
    }
    f.poly = poly;
  }""",
    u"""  for (k = 0; k < idx.length; k++) {
    var f = faces[k], poly = [], j3;
    for (j3 = 0; j3 < f.bruts.length; j3++) {
      poly.push([scal(f.bruts[j3], f.u), scal(f.bruts[j3], f.v)]);
    }
    f.poly = poly;
  }""",
    u"le découpage repart des sommets gardés")

# ------------------------------------------------------------ poserLesFaces
i = s.index(u"function poserLesFaces(sol) {")
j = s.index(u"/* Le soulèvement du centre")
s = s[:i] + u"""function poserLesFaces(sol) {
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

""" + s[j:]
print("    - poserLesFaces : la face en face, roulis sur son axe de symétrie")

# ---------------------------------------------------------------- contrôle D
i = s.index(u"/* CONTRÔLE D — LE DÉ EST ASSIS, ET SON RÉSULTAT SE LIT.")
j = s.index("\n}\n", s.index(u"function controlerPose() {")) + 3
s = s[:i] + u"""/* CONTRÔLE D — LE RÉSULTAT EST EN FACE DU LECTEUR, ET RIEN D'AUTRE N'EST EXIGÉ.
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

""" + s[j:]
print("    - le contrôle D ne demande plus que la face en face")

# --------------------------------------------------- le libellé du regard
rem(u"""  /* LA BASCULE DU REGARD, ET NON LE REGARD LUI-MÊME. Chaque solide a désormais
     une inclinaison de regard CONSTANTE, celle qui lui amène sa face du résultat
     droit devant — nulle pour le cube et le d10, 19,5° ou 26,6° pour les quatre
     autres. Ce qui doit revenir à zéro, c'est la bascule qui s'ouvre PENDANT le
     lancer et se referme à l'arrivée : sans quoi le dé se poserait sous un angle
     qui n'est pas celui d'où on le lit. */
  verifier("la bascule du regard se referme exactement à l'arrivée",""",
    u"""  verifier("l'inclinaison du regard est exactement nulle à l'arrêt",""",
    u"le regard redevient nul à l'arrêt")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
