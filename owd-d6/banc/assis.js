/* ESSAI : le dé POSÉ SUR UNE FACE, comme sur une table, et tourné autour de la
   verticale pour amener la face la plus frontale possible vers l'œil.
   À comparer avec la pose actuelle, qui met une face droit devant et laisse le
   solide en équilibre sur une pointe. Paramètre ?d=d10 */
(function () {
  var H = window.__d6;
  ".tete .commandes .resultat".split(" ").forEach(function (s) {
    var e = document.querySelector(s); if (e) e.style.display = "none";
  });
  var det = document.querySelector("details"); if (det) det.style.display = "none";
  document.querySelector(".plateau").style.zoom = "3.4";

  var nom = new URLSearchParams(location.search).get("d") || "d10";
  var P = H.pistes(), i, de = null;
  for (i = 0; i < P.length; i++) {
    if (P[i].solide.nom === nom) de = P[i];
    else P[i].piste.style.display = "none";
  }
  var s = de.solide;

  /* 1. le quaternion qui met la normale de la face 0 vers le BAS */
  function versLeBas(n) {
    var cible = [0, 1, 0];
    var ax = H.vectoriel(n, cible), l = Math.sqrt(ax[0]*ax[0] + ax[1]*ax[1] + ax[2]*ax[2]);
    var c = n[0]*cible[0] + n[1]*cible[1] + n[2]*cible[2];
    if (l < 1e-9) return c > 0 ? [1,0,0,0] : [0,1,0,0];
    var a = Math.atan2(l, c);
    return H.qAxe([ax[0]/l, ax[1]/l, ax[2]/l], a);
  }

  var iBas = parseInt(new URLSearchParams(location.search).get("f") || "0", 10);
  var q0 = versLeBas(s.faces[iBas].n);

  /* 2. tour autour de la verticale : on cherche l'angle qui rend la MEILLEURE
        face frontale, c'est-à-dire la plus grande composante z de normale */
  var meilleur = -2, qBon = q0, aBon = 0, k, a, q, R, j, nz;
  for (k = 0; k < 720; k++) {
    a = k * Math.PI / 360;
    q = H.qProduit(H.qAxe([0, 1, 0], a), q0);
    R = H.qMatrice(q);
    for (j = 0; j < s.n; j++) {
      nz = R[2][0]*s.faces[j].n[0] + R[2][1]*s.faces[j].n[1] + R[2][2]*s.faces[j].n[2];
      if (nz > meilleur) { meilleur = nz; qBon = q; aBon = a; }
    }
  }
  de.qCourant = qBon;
  H.rendre(de, H.etatStatique(de), true);

  R = H.qMatrice(qBon);
  var bas = -1e9, touchent = 0, y;
  for (k = 0; k < s.sommets.length; k++) {
    y = R[1][0]*s.sommets[k][0] + R[1][1]*s.sommets[k][1] + R[1][2]*s.sommets[k][2];
    if (y > bas) bas = y;
  }
  for (k = 0; k < s.sommets.length; k++) {
    y = R[1][0]*s.sommets[k][0] + R[1][1]*s.sommets[k][1] + R[1][2]*s.sommets[k][2];
    if (y > bas - 1e-6) touchent++;
  }
  var b = document.createElement("div");
  b.style.cssText = "color:#e7e2d6;font:13px monospace;text-align:center;padding:26px 0";
  b.textContent = nom + " posé sur une face — " + touchent + " sommets au sol, "
    + "meilleure face frontale à cos " + meilleur.toFixed(3)
    + " (" + (Math.acos(Math.min(1, meilleur)) * 180 / Math.PI).toFixed(1) + "°)";
  document.body.insertBefore(b, document.body.firstChild);
})();
