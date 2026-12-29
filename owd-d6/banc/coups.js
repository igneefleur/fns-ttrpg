/* PROFIL DE VITESSE d'une culbute : on veut voir les COUPS, pas les supposer.
   On échantillonne la vitesse angulaire réelle (par différence finie sur
   l'orientation rendue) et on la dessine en caractères. Un coup doit se lire
   comme une remontée nette de la courbe. */
(function () {
  "use strict";
  var API = window.__d6;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:11px/1.15 monospace;overflow:hidden";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }

  var N = 2;
  for (var essai = 0; essai < N; essai++) {
    var sp = API.culbute(1200);
    dire("lancer " + (essai + 1) + " : " + sp.seg.length + " impulsions, " +
         (sp.angleTotal / (2 * Math.PI)).toFixed(2) + " tours en " +
         Math.round(sp.T) + " ms");
    dire("  rebonds : " + sp.rebonds.map(function (s) {
      return Math.round(s.t) + "ms " + (s.deviation * 180 / Math.PI).toFixed(0) + "d";
    }).join("  "));
    dire("  transitions : " + sp.rebonds.map(function (s) {
      return Math.round(s.transition) + "ms";
    }).join("  "));
    dire("  perte de vitesse : " + sp.rebonds.map(function (s) {
      return (s.perte * 100).toFixed(1) + "%";
    }).join("  ") + "   (" + sp.seg.length + " sous-segments)");

    /* La vitesse instantanée, en tours par seconde, sur 60 points. */
    var P = 60, v = [], max = 0, i, t, w;
    for (i = 0; i < P; i++) {
      t = sp.T * i / (P - 1);
      /* vitesse = W · E(t), directement le modèle, pas une différence finie */
      var j = 0;
      while (j < sp.seg.length - 1 && t >= sp.seg[j].t1) j++;
      var u = 1 - t / sp.T;
      w = sp.seg[j].W * u / (2 * Math.PI);
      v.push(w); if (w > max) max = w;
    }
    var lignes = 7, r, s2;
    for (r = lignes; r >= 1; r--) {
      s2 = "  ";
      for (i = 0; i < P; i++) s2 += (v[i] / max * lignes >= r - 0.5) ? "#" : " ";
      dire(s2 + (r === lignes ? "  " + (max * 1000).toFixed(1) + " tours/s" : ""));
    }
    dire("  " + new Array(P + 1).join("-") + "  0");
    dire("  0 ms" + new Array(P - 12).join(" ") + Math.round(sp.T) + " ms");
    dire("");
  }
})();
