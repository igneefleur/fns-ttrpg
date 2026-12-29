/* ÉPREUVE DES BORNES — on balaie les quatre combinaisons croisées avec les deux
   extrémités de chaque curseur, et on regarde ce que la page calcule vraiment :
   durées, exactitude de l'arrivée, dérive, valeurs non finies. Tout est écrit
   dans la page, synchrone, pour que la capture le voie. */
(function () {
  "use strict";
  var API = window.__d6;
  var boite = document.createElement("pre");
  boite.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:11px/1.22 monospace;overflow:hidden";
  document.body.appendChild(boite);
  var L = [], NL = String.fromCharCode(10);
  function dire(s) { L.push(s); boite.textContent = L.join(NL); }
  if (!API || !API.preparer) { dire("!! passerelle absente"); return; }

  var VIT = [0.10, 1.00, 2.00];
  var COMBOS = [[false, false], [true, false], [false, true], [true, true]];
  var NOMS = ["—        ", "roulement", "rotation ", "les deux "];

  dire("combinaison  vRoul vRot   tRoule  tSpin  tMouv  assise   tFin   n  tours" +
       "   écart arrivée   dérive max   non fini");
  var pireEcart = 0, pireDerive = 0, nonFinis = 0, mini = 1e9;

  for (var c = 0; c < COMBOS.length; c++) {
    for (var a = 0; a < VIT.length; a++) {
      for (var b = 0; b < VIT.length; b++) {
        var p = API.preparer([1, 0, 0, 0], COMBOS[c][0], COMBOS[c][1], VIT[a], VIT[b]);
        var T = p.T, mauvais = 0, derive = 0, k, et;
        for (k = 0; k <= 24; k++) {
          et = API.evaluer(p, T.tFin * k / 24);
          if (!isFinite(et.q[0]) || !isFinite(et.q[1]) || !isFinite(et.q[2]) ||
              !isFinite(et.q[3]) || !isFinite(et.dx) || !isFinite(et.dy) ||
              !isFinite(et.dz) || !isFinite(et.sx) || !isFinite(et.sy)) { mauvais++; }
          derive = Math.max(derive, Math.abs(et.dx), Math.abs(et.dz));
        }
        et = API.evaluer(p, T.tFin);
        var d = Math.abs(et.q[0] * p.qFin[0] + et.q[1] * p.qFin[1] +
                         et.q[2] * p.qFin[2] + et.q[3] * p.qFin[3]);
        var ec = 1 - d;
        pireEcart = Math.max(pireEcart, ec);
        pireDerive = Math.max(pireDerive, derive);
        nonFinis += mauvais;
        mini = Math.min(mini, T.tFin);

        function n4(x) { var s = String(Math.round(x)); while (s.length < 6) s = " " + s; return s; }
        dire(" " + NOMS[c] + "   " + VIT[a].toFixed(2) + "  " + VIT[b].toFixed(2) + "  " +
             n4(T.tRoule) + " " + n4(T.tSpin) + " " + n4(T.tMouvement) + " " +
             n4(T.assise) + " " + n4(T.tFin) + "  " + p.etapes.length + "  " +
             (p.spin ? p.spin.seg.length + " coups" : "  —    ") + "  " +
             (ec === 0 ? "0 exact    " : ec.toExponential(1) + "  ") + "   " +
             derive.toFixed(3) + "        " + (mauvais ? "!! " + mauvais : "aucun"));
      }
    }
  }
  dire("");
  dire("BILAN  pire écart d'arrivée " + (pireEcart === 0 ? "0 EXACT" : pireEcart.toExponential(2)) +
       "   pire dérive " + pireDerive.toFixed(6) +
       "   valeurs non finies " + nonFinis +
       "   durée la plus courte " + Math.round(mini) + " ms");
  dire("enveloppeMonde(1, n) = " + [0, 1, 6, 8].map(function (n) {
    return n + ":" + API.enveloppe(1, n);
  }).join("  ") + "   (zéro strict attendu partout)");
})();
