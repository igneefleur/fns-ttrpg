# -*- coding: utf-8 -*-
"""Les controles de clarte couvrent les DOUZE palettes."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()

i = s.index(u"function controlerClartes() {")
j = s.index("\n}\n", i) + 3

NEUF = u"""function controlerClartes() {
  var PAS = 0.5;
  var pireEcartNz = 9, pireDetacheNz = 9, poses = 0;
  var tripletNz = [], rx, ry, R, i, n, visibles, mini;

  /* LE BALAYAGE SE FAIT EN INCLINAISON, PAS EN CLARTÉ, et c'est ce qui permet de
     l'écrire une fois pour douze palettes. La clarté est AFFINE en l'inclinaison
     — `L = L_MIN + bande · nz` — donc un écart de clarté vaut l'écart
     d'inclinaison multiplié par la bande de la palette, et rien d'autre. Balayer
     les orientations douze fois donnerait exactement les mêmes rapports, douze
     fois plus lentement. */
  for (rx = REPOS_RX[0]; rx <= REPOS_RX[1] + 1e-9; rx += PAS) {
    for (ry = REPOS_RY[0]; ry <= REPOS_RY[1] + 1e-9; ry += PAS) {
      poses++;
      R = qMatrice(reposDe(rx, ry));
      visibles = [];
      for (i = 0; i < 6; i++) {
        n = [scal(R[0], SOLIDES.d6.faces[i].n), scal(R[1], SOLIDES.d6.faces[i].n),
             scal(R[2], SOLIDES.d6.faces[i].n)];
        if (n[2] > 0.05) visibles.push(borne01(scal(n, LUMIERE)));   /* tournée vers l'œil */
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
      if (visibles[0] - visibles[1] < pireDetacheNz) {
        pireDetacheNz = visibles[0] - visibles[1];
        tripletNz = visibles.slice();
      }
      mini = 9;
      for (i = 2; i < visibles.length; i++) mini = Math.min(mini, visibles[i - 1] - visibles[i]);
      if (mini < pireEcartNz) pireEcartNz = mini;
    }
  }

  /* LES DOUZE PALETTES, ÉPROUVÉES UNE À UNE. C'est ici que les couleurs choisies
     cessent d'être un goût pour devenir une propriété vérifiée : chacune doit
     garder à la face de devant son détachement, et au chiffre son contraste, sur
     TOUTE la gamme que l'ombrage traverse. Une couleur trop sombre le jour ou
     trop claire la nuit tombe ici, pas à l'œil d'un joueur en pleine partie. */
  var pireDetache = 9, pireEcart = 9, pireContraste = 9, lu = "", coupable = "";
  var pireBande = 9, nPal = 0;
  ORDRE_SOLIDES.forEach(function (nomS) {
    [false, true].forEach(function (nuit) {
      var pal = paletteDe(nomS, nuit), bande = pal.L_MAX - pal.L_MIN, k, L;
      nPal++;
      pireBande = Math.min(pireBande, bande);
      if (bande * pireDetacheNz < pireDetache) {
        pireDetache = bande * pireDetacheNz;
        coupable = nomS + (nuit ? " nuit" : " jour");
        lu = tripletNz.map(function (x) {
          return (pal.L_MIN + bande * x).toFixed(3);
        }).join(" / ");
      }
      pireEcart = Math.min(pireEcart, bande * pireEcartNz);
      /* le contraste sur toute la gamme, pas seulement aux deux bouts */
      for (k = 0; k <= 20; k++) {
        L = pal.L_MIN + bande * k / 20;
        pireContraste = Math.min(pireContraste, contraste(L, pal.ENCRE_L));
      }
    });
  });

  /* L'ARRÊT SE MESURE SUR LES SOIXANTE POSES, ET DANS LES DEUX MODES.
     Le balayage ci-dessus garde son sens pour la CULBUTE — le dé traverse toutes
     ces inclinaisons en tournant — mais il ne décrit pas l'arrêt. Et l'arrêt a sa
     propre difficulté : depuis que le dé se pose sur une FACE, celle du résultat
     n'est plus rigoureusement de face. Elle penche de 19,5° pour le tétraèdre,
     l'octaèdre et l'icosaèdre, de 26,6° pour le dodécaèdre, et de rien du tout
     pour le cube et le d10. Elle reçoit donc un peu moins de lumière, et c'est là,
     sur le dodécaèdre, que le chiffre est au plus juste.

     DEUX CHOSES À TENIR. Que le chiffre reste lisible — quatre et demi contre un,
     le seuil des textes courants — et que la face du résultat soit LA PLUS
     CLAIRE de toutes : c'est ce qui conduit l'œil dessus sans avoir à la
     chercher. */
  var pireRepos = 99, pireClarteRepos = 9, pasLaPlusClaire = 0, ouRepos = "";
  ORDRE_SOLIDES.forEach(function (nomS) {
    [false, true].forEach(function (nuit) {
      var sol = SOLIDES[nomS], pal = paletteDe(nomS, nuit), v, Rr, j, nz, L, meilleure;
      for (v = 1; v <= sol.n; v++) {
        Rr = qMatrice(poseFinale(sol, v));
        meilleure = -2;
        for (j = 0; j < sol.n; j++) {
          nz = scal(Rr[2], sol.faces[j].n);
          if (nz > meilleure) meilleure = nz;
        }
        nz = scal(Rr[2], sol.faces[v - 1].n);
        if (nz < meilleure - 1e-9) pasLaPlusClaire++;
        L = clarteDe(pal, nz);
        pireClarteRepos = Math.min(pireClarteRepos, L);
        if (contraste(L, pal.ENCRE_L) < pireRepos) {
          pireRepos = contraste(L, pal.ENCRE_L);
          ouRepos = nomS + (nuit ? " nuit" : " jour");
        }
      }
    });
  });
  verifier("au repos, la face du résultat est la plus claire du dé",
           pasLaPlusClaire === 0, pasLaPlusClaire === 0 ?
           "120 poses éprouvées, les deux modes" :
           pasLaPlusClaire + " pose(s) où une autre l'emporte");
  verifier("contraste du chiffre ≥ 4,5 : 1 au repos, sur les douze palettes",
           pireRepos >= 4.5, "au pire " + pireRepos.toFixed(1) + ":1 sur le " + ouRepos +
           " (clarté " + pireClarteRepos.toFixed(3) + ")");
  verifier("la face de devant se détache toujours des autres, d'au moins 0,095",
           pireDetache >= 0.095,
           "au pire " + lu + " sur le " + coupable + ", détachement " +
           pireDetache.toFixed(3));

  mesures.push("les " + nPal + " palettes gardent une bande de clarté d'au moins " +
               pireBande.toFixed(3) + " ; le chiffre y descend au plus bas à " +
               pireContraste.toFixed(1) + ":1");
  mesures.push("en culbute, le pire étagement traversé est " + lu +
               " ; la face de devant s'en détache de " + pireDetache.toFixed(3) +
               ", les deux autres se séparent de " + pireEcart.toFixed(3) +
               " au pire — et il n'y a plus de filet pour tenir cette arête-là : " +
               "sous 0,095 les deux faces se fondent, ce qu'une lumière alignée " +
               "sur le regard ne peut pas éviter");
}
"""
s = s[:i] + NEUF + s[j:]
print("    - controlerClartes couvre les douze palettes")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
