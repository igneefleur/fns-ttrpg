/* Le d10 en grand, sous quatre orientations, pour juger la SILHOUETTE.
   Une capture au repos ne montre qu'une face droit devant : c'est précisément la
   pose qui cache si le solide est un fuseau. On le fait donc basculer. */
(function () {
  var H = window.__d6;
  ".tete .commandes .resultat".split(" ").forEach(function (s) {
    var e = document.querySelector(s); if (e) e.style.display = "none";
  });
  var d = document.querySelector("details"); if (d) d.style.display = "none";
  var plateau = document.querySelector(".plateau");
  plateau.style.zoom = "3.4";

  /* on ne garde que le d10, répété quatre fois si possible ; sinon on le tourne */
  var angles = [0, 22, 45, 72];
  var bande = document.createElement("div");
  bande.style.cssText = "display:flex;gap:26px;justify-content:center;padding:30px 0";
  document.body.insertBefore(bande, document.body.firstChild);

  var d10 = null, i, P = H.pistes();
  for (i = 0; i < P.length; i++) {
    if (P[i].solide.nom === "d10") d10 = P[i];
    else P[i].piste.style.display = "none";
  }
  /* quatre poses successives, chacune capturée dans une image distincte n'est pas
     possible en une seule capture : on se contente de tourner le d10 réel. */
  var k = parseFloat(new URLSearchParams(location.search).get("a") || "0");
  d10.qCourant = H.qProduit(H.qAxe([1, 0, 0], k * Math.PI / 180),
                            H.qProduit(H.qAxe([0, 0, 1], k * 0.6 * Math.PI / 180),
                                       d10.qCourant));
  H.rendre(d10, H.etatStatique(d10), true);
  bande.textContent = "d10 tourné de " + k + "°";
  bande.style.color = "#e7e2d6";
  bande.style.font = "13px monospace";
})();
