/* UN VRAI LANCER, ARRÊTÉ EN PLEINE CULBUTE. Les six dés sont rendus à l'instant
   demandé (?t=0.55), avec leur ombrage tel que la boucle l'aurait écrit.
   C'est la vue qui montre d'un coup si l'éclairage suit : chaque face doit
   porter une teinte cohérente avec son inclinaison, et deux dés voisins ne
   doivent pas être figés pendant que les autres tournent. */
(function () {
  var bandeau = document.createElement("pre");
  bandeau.style.cssText = "margin:0;padding:10px 16px;background:#101014;" +
    "color:#e7e2d6;font:12px monospace;white-space:pre-wrap";
  try {
    var H = window.__d6, P = H.pistes(), d, i, lignes = [];
    var t = parseFloat(new URLSearchParams(location.search).get("t") || "0.55");

    /* mille lancers par solide : les valeurs tirées restent-elles chez elles ? */
    var bornes = [];
    for (d = 0; d < P.length; d++) {
      var lo = 99, hi = 0, p;
      for (i = 0; i < 400; i++) {
        p = H.preparerLancer(P[d].solide, P[d].qCourant, false, true, 1, 1);
        if (p.valeur < lo) lo = p.valeur;
        if (p.valeur > hi) hi = p.valeur;
      }
      bornes.push(P[d].solide.nom + " " + lo + "–" + hi + "/" + P[d].solide.n);
    }
    lignes.push("400 lancers par solide, valeurs tirées : " + bornes.join("  "));

    /* la culbute, arrêtée à t */
    var tons = [];
    for (d = 0; d < P.length; d++) {
      P[d].params = H.preparerLancer(P[d].solide, P[d].qCourant, false, true, 1, 1);
      P[d].dernierTon = [];
      var n = 0;
      for (i = 0; i <= 40; i++) {
        H.rendre(P[d], H.evaluer(P[d].params, P[d].params.T.tFin * t * i / 40));
      }
      /* combien de teintes distinctes portent les faces visibles */
      var vues = {};
      var R = H.qMatrice(H.evaluer(P[d].params, P[d].params.T.tFin * t).q);
      var s = P[d].solide, j, nz;
      for (j = 0; j < s.n; j++) {
        nz = R[2][0]*s.faces[j].n[0] + R[2][1]*s.faces[j].n[1] + R[2][2]*s.faces[j].n[2];
        if (nz > 0) { vues[P[d].faces[j].style.getPropertyValue("--ton")] = 1; n++; }
      }
      var c = 0, k; for (k in vues) if (vues.hasOwnProperty(k)) c++;
      tons.push(s.nom + " " + c + "/" + n);
    }
    lignes.push("teintes distinctes sur les faces visibles à t=" + t + " : " + tons.join("  "));
    bandeau.textContent = lignes.join("\n");
  } catch (e) {
    bandeau.style.background = "#5a1420";
    bandeau.textContent = "ERREUR : " + e.message + "\n" + e.stack;
  }
  document.body.insertBefore(bandeau, document.body.firstChild);
  var det = document.querySelector("details"); if (det) det.style.display = "none";
})();
