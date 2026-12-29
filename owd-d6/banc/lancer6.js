(function () {
  "use strict";
  var A = window.__d6;
  var m = location.search.match(/[?&]t=([\d.]+)/);
  var t = m ? parseFloat(m[1]) : 0;
  document.getElementById("lancer").click();
  var p = A.pistes();
  var tmax = 0, i;
  for (i = 0; i < p.length; i++) if (p[i].params) tmax = Math.max(tmax, p[i].params.T.tFin);
  for (i = 0; i < p.length; i++) {
    if (p[i].params) A.rendre(p[i], A.evaluer(p[i].params, t * tmax), true);
  }
  var e = document.createElement("div");
  e.style.cssText = "position:fixed;left:6px;top:6px;z-index:9;padding:2px 8px;" +
    "background:#12100c;color:#ffd479;font:12px monospace";
  e.textContent = "t = " + t.toFixed(2) + "  (" + Math.round(t * tmax) + " / " +
    Math.round(tmax) + " ms)   valeurs " + p.map(function (d) { return d.params ? d.params.valeur : "?"; }).join(" ");
  document.body.appendChild(e);
})();
