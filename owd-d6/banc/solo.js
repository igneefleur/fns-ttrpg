/* Un solide seul, en grand, au repos : ce qu'on voit quand le dé vient de se
   poser. Paramètre ?d=d10 */
(function () {
  var H = window.__d6;
  ".tete .commandes .resultat".split(" ").forEach(function (s) {
    var e = document.querySelector(s); if (e) e.style.display = "none";
  });
  var det = document.querySelector("details"); if (det) det.style.display = "none";
  document.querySelector(".plateau").style.zoom = "3.4";

  var nom = new URLSearchParams(location.search).get("d") || "d10";
  var P = H.pistes(), i, cible = null;
  for (i = 0; i < P.length; i++) {
    if (P[i].solide.nom === nom) cible = P[i];
    else P[i].piste.style.display = "none";
  }
  /* le point le plus bas du solide, en unités de rayon, sous le centre */
  var R = H.qMatrice(cible.qCourant), s = cible.solide, bas = -1e9, k, y;
  for (k = 0; k < s.sommets.length; k++) {
    y = R[1][0] * s.sommets[k][0] + R[1][1] * s.sommets[k][1] + R[1][2] * s.sommets[k][2];
    if (y > bas) bas = y;
  }
  /* combien de sommets touchent ce plancher : 1 = pointe, 2 = arête, 3+ = face */
  var touchent = 0;
  for (k = 0; k < s.sommets.length; k++) {
    y = R[1][0] * s.sommets[k][0] + R[1][1] * s.sommets[k][1] + R[1][2] * s.sommets[k][2];
    if (y > bas - 1e-6) touchent++;
  }
  var b = document.createElement("div");
  b.style.cssText = "color:#e7e2d6;font:13px monospace;text-align:center;padding:26px 0";
  b.textContent = nom + " au repos — " + touchent + " sommet(s) au sol ("
    + (touchent === 1 ? "POINTE" : touchent === 2 ? "ARÊTE" : "face") + ")";
  document.body.insertBefore(b, document.body.firstChild);
})();
