# -*- coding: utf-8 -*-
"""Le controle du repos porte sur les soixante poses reelles."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()

A = u"""  /* LA POSE DE REPOS EST L'IDENTITÉ, et une seule. Le balayage ci-dessus garde
     son sens pour la CULBUTE — le dé traverse toutes ces inclinaisons en
     tournant — mais il ne décrit plus l'arrêt. On mesure donc l'arrêt tel qu'il
     est : la face qui porte la valeur, droit devant, et elle seule.
     Ne pas rétablir l'exigence des trois faces : elle appartenait à une pose
     inclinée qui a été retirée sur demande. */
  var Rr = qMatrice([1, 0, 0, 0]), vues = 0, clarteVue = 0, j;
  for (j = 0; j < 6; j++) {
    var nn = [scal(Rr[0], SOLIDES.d6.faces[j].n), scal(Rr[1], SOLIDES.d6.faces[j].n), scal(Rr[2], SOLIDES.d6.faces[j].n)];
    if (nn[2] > 0.05) { vues++; clarteVue = clarteDe(scal(nn, LUMIERE)); }
  }
  verifier("1 seule face visible au repos, droit devant", vues === 1, vues + " comptée(s)");
  verifier("contraste du chiffre ≥ 4,5 : 1 au repos", contraste(clarteVue, ENCRE_L) >= 4.5,
           contraste(clarteVue, ENCRE_L).toFixed(1) + ":1");"""

B = u"""  /* L'ARRÊT SE MESURE SUR LES SOIXANTE POSES, ET NON SUR UN CUBE À L'IDENTITÉ.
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
           pireClarteRepos.toFixed(3) + ")");"""

assert s.count(A) == 1, "ancre du repos introuvable"
s = s.replace(A, B)
print("    - le contrôle du repos porte sur les soixante poses")

A2 = u"""  mesures.push("au repos, une face droit devant (clarté " + clarteVue.toFixed(3) +
               ", contraste " + contraste(clarteVue, ENCRE_L).toFixed(1) + ":1)");"""
B2 = u"""  mesures.push("au repos, la face lue est la plus claire du dé (au pire clarté " +
               pireClarteRepos.toFixed(3) + ", contraste " + pireRepos.toFixed(1) + ":1)");"""
assert s.count(A2) == 1, "ancre de la mesure introuvable"
s = s.replace(A2, B2)
print("    - la ligne de mesure suit")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html récrit")
