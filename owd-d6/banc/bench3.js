/* BANC DE MESURE, TROISIÈME PASSE — l'expérience décisive.
   La seconde passe a montré que le coût n'est pas dans le calcul mais dans le
   RECALCUL DE STYLE déclenché par une propriété personnalisée posée sur un
   ancêtre : elle est héritée, donc tout le sous-arbre doit être revisité, et
   cela coûte une milliseconde quel que soit le nombre de propriétés écrites.
   On éprouve ici les trois remèdes possibles, sur la même page et avec la même
   mesure forcée :
     A. écrire `transform` DIRECTEMENT sur l'élément qui tourne ;
     B. poser la propriété personnalisée sur l'élément le plus PROCHE ;
     C. borner l'invalidation avec `contain`.
   Rien n'est conclu sans chiffre. */
(function () {
  "use strict";
  var A = window.__d6;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:11px/1.25 monospace;overflow:hidden";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }
  if (!A || !A.plateau) { dire("!! passerelle absente"); return; }

  var plateau = A.plateau;
  var des = document.querySelectorAll(".de");
  var vols = document.querySelectorAll(".vol");
  var faces = document.querySelectorAll(".face");
  var scenes = document.querySelectorAll(".scene");
  var sonde = document.querySelector(".face");

  var p = A.preparer([1, 0, 0, 0], true, true, 1, 1);
  var mats = [], k;
  for (k = 0; k < 64; k++) {
    mats.push(A.matrice3dCss(A.qMatrice(A.evaluer(p, p.T.tFin * k / 63).q)));
  }

  function vider() { return getComputedStyle(sonde).transform.length; }

  function chrono(nom, n, f) {
    var i, t0, t1, poubelle = 0;
    for (i = 0; i < 30; i++) { f(i); poubelle += vider(); }
    t0 = performance.now();
    for (i = 0; i < n; i++) { f(i); poubelle += vider(); }
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / n;
    dire("  " + nom + new Array(Math.max(1, 46 - nom.length)).join(" ") +
         us.toFixed(1) + " us");
    return us;
  }

  dire("TROIS REMEDES, MESURES SUR LA MEME PAGE (3 des, 139 elements)");
  var ref = chrono("propriete personnalisee sur .plateau (actuel)", 400, function (i) {
    plateau.style.setProperty("--m3d", mats[i % 64]);
  });
  var aDe = chrono("transform ecrit sur les 3 .de", 400, function (i) {
    for (var j = 0; j < des.length; j++) des[j].style.transform = mats[i % 64];
  });
  var aVol = chrono("transform sur .vol + .de (6 ecritures)", 400, function (i) {
    for (var j = 0; j < des.length; j++) {
      vols[j].style.transform = "translate3d(0px,0px,0px)";
      des[j].style.transform = mats[i % 64];
    }
  });
  var bScene = chrono("propriete personnalisee sur les 3 .scene", 400, function (i) {
    for (var j = 0; j < scenes.length; j++) {
      scenes[j].style.setProperty("--m3d", mats[i % 64]);
    }
  });
  var bFace = chrono("propriete personnalisee sur les 18 .face", 400, function (i) {
    for (var j = 0; j < faces.length; j++) {
      faces[j].style.setProperty("--ton", i % 2 ? "#eee" : "#eed");
    }
  });
  dire("");

  /* --- C. le confinement --- */
  for (k = 0; k < scenes.length; k++) scenes[k].style.contain = "layout paint style";
  var avecContain = chrono("propriete sur .plateau AVEC contain sur .scene", 400,
    function (i) { plateau.style.setProperty("--m3d", mats[i % 64]); });
  var deContain = chrono("transform sur .de AVEC contain sur .scene", 400,
    function (i) {
      for (var j = 0; j < des.length; j++) des[j].style.transform = mats[i % 64];
    });
  for (k = 0; k < scenes.length; k++) scenes[k].style.contain = "";
  dire("");

  dire("GAINS, rapportes a l'etat actuel (" + ref.toFixed(0) + " us)");
  function gain(nom, v) {
    dire("  " + nom + new Array(Math.max(1, 46 - nom.length)).join(" ") +
         (ref / v).toFixed(1) + " x plus rapide   (" + v.toFixed(1) + " us)");
  }
  gain("transform direct sur .de", aDe);
  gain("transform sur .vol + .de", aVol);
  gain("propriete sur .scene", bScene);
  gain("propriete sur les faces", bFace);
  gain("plateau + contain", avecContain);
  gain("transform direct + contain", deContain);
  dire("");
  dire("PROJECTION a 20 des, budget 16 667 us par image");
  dire("  actuel                " + (ref / 3 * 20).toFixed(0) + " us  " +
       (ref / 3 * 20 / 16667 * 100).toFixed(0) + " %");
  dire("  transform direct      " + (aDe / 3 * 20).toFixed(0) + " us  " +
       (aDe / 3 * 20 / 16667 * 100).toFixed(0) + " %");
  dire("  transform + contain   " + (deContain / 3 * 20).toFixed(0) + " us  " +
       (deContain / 3 * 20 / 16667 * 100).toFixed(0) + " %");
})();
