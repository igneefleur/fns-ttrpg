/* BANC DE MESURE, SECONDE PASSE — le coût CÔTÉ NAVIGATEUR.
   Le premier banc ne chronométrait que le JavaScript. Or écrire une propriété
   personnalisée ne coûte presque rien sur le moment : la facture arrive quand le
   navigateur recalcule les styles et repeint, c'est-à-dire APRÈS, hors de notre
   boucle. On la force donc à venir tout de suite, en lisant un style calculé
   juste après les écritures, et on chronomètre l'ensemble. C'est la seule façon
   d'attribuer le temps à ce qui le consomme. */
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

  var plateau = A.plateau;
  var face = document.querySelector(".face");
  var p = A.preparer([1, 0, 0, 0], true, true, 1, 1);
  var etats = [], k;
  for (k = 0; k < 64; k++) etats.push(A.evaluer(p, p.T.tFin * k / 63));

  /* Force la mise à jour du style : sans cette lecture, les écritures
     s'accumulent et le navigateur les traite une seule fois, hors mesure. */
  function vider() { return getComputedStyle(face).transform.length; }

  function chrono(nom, n, f) {
    var i, t0, t1, poubelle = 0;
    for (i = 0; i < 30; i++) { f(i); poubelle += vider(); }
    t0 = performance.now();
    for (i = 0; i < n; i++) { f(i); poubelle += vider(); }
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / n;
    dire("  " + nom + new Array(Math.max(1, 40 - nom.length)).join(" ") +
         us.toFixed(1) + " us" + (poubelle < 0 ? "!" : ""));
    return us;
  }

  dire("COUT REEL D'UNE IMAGE, recalcul de style compris");
  var vide = chrono("rien ecrit (le plancher de la mesure)", 600, function () {});
  var mUne = chrono("une seule propriete (--dx)", 600, function (i) {
    plateau.style.setProperty("--dx", (i % 17) * 0.01);
  });
  var mM3d = chrono("--m3d seule (la matrice du solide)", 600, function (i) {
    plateau.style.setProperty("--m3d", A.matrice3dCss(A.qMatrice(etats[i % 64].q)));
  });
  var mSans = chrono("rendre SANS eclairage", 600, function (i) {
    A.rendreSansEclairage(etats[i % 64]);
  });
  var mPlein = chrono("rendre COMPLET (l'etat actuel)", 600, function (i) {
    A.rendre(etats[i % 64]);
  });
  dire("");
  dire("  ce que coute le seul eclairage : " + (mPlein - mSans).toFixed(1) +
       " us par image et par de");
  dire("  ce que coute une ecriture de plus : environ " +
       ((mUne - vide)).toFixed(1) + " us la premiere, puis le recalcul est mutualise");
  dire("");

  dire("PROJECTION a 60 Hz, budget 16 667 us");
  [1, 5, 20, 50].forEach(function (n) {
    dire("  " + n + " des" + new Array(6 - String(n).length).join(" ") +
         "  actuel " + (mPlein * n).toFixed(0) + " us (" +
         (mPlein * n / 16667 * 100).toFixed(1) + " %)" +
         "   sans eclairage " + (mSans * n).toFixed(0) + " us (" +
         (mSans * n / 16667 * 100).toFixed(1) + " %)" +
         "   matrice seule " + (mM3d * n).toFixed(0) + " us (" +
         (mM3d * n / 16667 * 100).toFixed(1) + " %)");
  });
  dire("");
  dire("ELEMENTS DANS LA PAGE : " + document.querySelectorAll("*").length +
       "   dont " + document.querySelectorAll(".face").length + " faces, " +
       document.querySelectorAll(".ombre").length + " ombres, pour 3 des");
})();
