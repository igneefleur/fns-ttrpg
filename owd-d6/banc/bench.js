/* BANC DE MESURE — le coût réel, par image et par lancer.
   Tout est micro-mesuré : on répète assez pour sortir du bruit de l'horloge,
   et on rapporte en microsecondes par appel. La projection à vingt dés suppose
   que chaque dé a son propre état, donc son propre evaluer + rendre. */
(function () {
  "use strict";
  var A = window.__d6;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:11px/1.25 monospace;overflow:hidden";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }
  if (!A || !A.preparer) { dire("!! passerelle absente"); return; }

  /* --- 1. combien d'écritures de style par image --- */
  var el = A.plateau;
  var vrai = el.style.setProperty.bind(el.style);
  var compte = 0, vues = {};
  el.style.setProperty = function (n, v) { compte++; vues[n] = v; return vrai(n, v); };

  var p = A.preparer([1, 0, 0, 0], true, true, 1, 1);
  compte = 0;
  A.rendre(A.evaluer(p, p.T.tFin * 0.4));
  var parImage = compte;
  var noms = Object.keys(vues).sort();
  el.style.setProperty = vrai;

  dire("ECRITURES DE STYLE PAR IMAGE : " + parImage + " proprietes personnalisees");
  dire("  " + noms.join(" "));
  dire("");

  /* --- 2. le temps, par étape --- */
  function chrono(nom, n, f) {
    var i, t0, t1;
    for (i = 0; i < 200; i++) f(i);          /* chauffe le compilateur */
    t0 = performance.now();
    for (i = 0; i < n; i++) f(i);
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / n;
    dire("  " + nom + new Array(Math.max(1, 34 - nom.length)).join(" ") +
         us.toFixed(2) + " us/appel");
    return us;
  }

  dire("TEMPS PAR APPEL (un seul de)");
  var etats = [], k;
  for (k = 0; k < 64; k++) etats.push(A.evaluer(p, p.T.tFin * k / 63));

  var uEval = chrono("evaluer (les deux mouvements)", 20000,
    function (i) { A.evaluer(p, p.T.tFin * (i % 64) / 63); });
  var pRoule = A.preparer([1, 0, 0, 0], true, false, 1, 1);
  chrono("evaluer (roulement seul)", 20000,
    function (i) { A.evaluer(pRoule, pRoule.T.tFin * (i % 64) / 63); });
  var pRien = A.preparer([1, 0, 0, 0], false, false, 1, 1);
  chrono("evaluer (aucun mouvement)", 20000,
    function (i) { A.evaluer(pRien, pRien.T.tFin * (i % 64) / 63); });
  var uRendre = chrono("rendre (ecritures comprises)", 5000,
    function (i) { A.rendre(etats[i % 64]); });
  var uEclairer = chrono("dont eclairer", 5000,
    function (i) { A.eclairer(A.qMatrice(etats[i % 64].q)); });
  var uMat = chrono("dont matrice3dCss", 20000,
    function (i) { A.matrice3dCss(A.qMatrice(etats[i % 64].q)); });
  dire("");

  /* --- 3. le coût d'un lancer --- */
  dire("TEMPS PAR LANCER (preparation)");
  var uCulb = chrono("preparerCulbute (120 sous-seg.)", 400,
    function () { A.culbute(1200); });
  var uPrep = chrono("preparerLancer (les deux)", 400,
    function () { A.preparer([1, 0, 0, 0], true, true, 1, 1); });
  dire("");

  /* --- 4. la projection --- */
  var image = uEval + uRendre;
  dire("PROJECTION, budget de 16 667 us par image a 60 Hz");
  dire("  un de           " + image.toFixed(1) + " us   " +
       (image / 16667 * 100).toFixed(2) + " % du budget");
  [5, 20, 50].forEach(function (n) {
    dire("  " + n + " des" + new Array(14 - String(n).length).join(" ") +
         (image * n).toFixed(1) + " us   " +
         (image * n / 16667 * 100).toFixed(1) + " % du budget" +
         (image * n > 16667 ? "   >>> DEPASSE" : ""));
  });
  dire("  (ecritures de style : " + parImage + " x N, dont " +
       (parImage - 12) + " pour le seul eclairage)");
  dire("");

  /* --- 5. le chargement --- */
  dire("COUT AU CHARGEMENT");
  dire("  controle J : 200 culbutes = " + (uCulb * 200 / 1000).toFixed(1) + " ms");
  dire("  + 200 x 241 echantillons de vitesse");
  dire("  controlerMouvements : 24 lancers = " + (uPrep * 24 / 1000).toFixed(1) +
       " ms de preparation");
})();
