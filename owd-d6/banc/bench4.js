/* BANC DE MESURE, QUATRIÈME PASSE — l'ÉCLAIRAGE, devenu le poste dominant.
   Une fois la matrice écrite directement sur l'élément, le solide ne coûte plus
   que 72 µs pour trois dés. L'éclairage, lui, en coûtait 110 : il devient le
   premier poste. On éprouve donc ses variantes, de la plus fidèle à la plus
   économe, pour savoir ce qu'on achète et ce qu'on paie. */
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

  var plateau = A.plateau, faces = document.querySelectorAll(".face");
  var sonde = faces[0];
  function vider() { return getComputedStyle(sonde).transform.length; }
  function chrono(nom, n, f) {
    var i, t0, t1, poubelle = 0;
    for (i = 0; i < 30; i++) { f(i); poubelle += vider(); }
    t0 = performance.now();
    for (i = 0; i < n; i++) { f(i); poubelle += vider(); }
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / n;
    dire("  " + nom + new Array(Math.max(1, 48 - nom.length)).join(" ") +
         us.toFixed(1) + " us");
    return us;
  }

  /* Seize teintes pré-calculées : la clarté d'une face varie continûment, mais
     l'œil ne distingue pas deux gris à 0,5 % près. On quantifie, et on ne
     réécrit que si la case a changé. */
  var TEINTES = [], j;
  for (j = 0; j < 64; j++) {
    var v = Math.round(140 + j * 1.8);
    TEINTES.push("rgb(" + v + "," + v + "," + (v - 4) + ")");
  }

  dire("VARIANTES D'ECLAIRAGE, 18 faces (3 des)");
  var ref = chrono("24 proprietes personnalisees sur .plateau", 300, function (i) {
    for (var k = 1; k <= 6; k++) {
      plateau.style.setProperty("--ton-" + k, TEINTES[(i + k) % 64]);
      plateau.style.setProperty("--spec-" + k, "0." + ((i + k) % 9));
      plateau.style.setProperty("--sx-" + k, ((i + k) % 90) + "%");
      plateau.style.setProperty("--sy-" + k, ((i + k) % 90) + "%");
    }
  });
  var direct = chrono("backgroundColor ecrit sur chaque face", 300, function (i) {
    for (var k = 0; k < faces.length; k++) {
      faces[k].style.backgroundColor = TEINTES[(i + k) % 64];
    }
  });
  var degrade = chrono("backgroundImage (degrade) sur chaque face", 300, function (i) {
    for (var k = 0; k < faces.length; k++) {
      faces[k].style.backgroundImage =
        "radial-gradient(118% 96% at " + ((i + k) % 90) + "% " + ((i + k) % 90) +
        "%, #fff, " + TEINTES[(i + k) % 64] + ")";
    }
  });
  var opacite = chrono("opacity seule sur chaque face", 300, function (i) {
    for (var k = 0; k < faces.length; k++) {
      faces[k].style.opacity = (0.80 + ((i + k) % 20) * 0.01).toFixed(2);
    }
  });
  var filtre = chrono("filter: brightness() sur chaque face", 300, function (i) {
    for (var k = 0; k < faces.length; k++) {
      faces[k].style.filter = "brightness(" + (0.80 + ((i + k) % 20) * 0.01).toFixed(2) + ")";
    }
  });
  var quantifie = chrono("backgroundColor, ecrit seulement si change", 300, function (i) {
    for (var k = 0; k < faces.length; k++) {
      var t = TEINTES[Math.floor((i + k) / 8) % 64];
      if (faces[k].__t !== t) { faces[k].__t = t; faces[k].style.backgroundColor = t; }
    }
  });
  dire("");
  dire("GAINS rapportes a l'etat actuel (" + ref.toFixed(0) + " us)");
  [["backgroundColor direct", direct], ["degrade complet", degrade],
   ["opacity seule", opacite], ["filter brightness", filtre],
   ["couleur quantifiee", quantifie]].forEach(function (o) {
    dire("  " + o[0] + new Array(Math.max(1, 34 - o[0].length)).join(" ") +
         (ref / o[1]).toFixed(1) + " x   (" + o[1].toFixed(1) + " us)");
  });
  dire("");
  dire("AVEC contain sur les scenes");
  var scenes = document.querySelectorAll(".scene"), s;
  for (s = 0; s < scenes.length; s++) scenes[s].style.contain = "layout paint style";
  chrono("24 proprietes sur .plateau + contain", 300, function (i) {
    for (var k = 1; k <= 6; k++) plateau.style.setProperty("--ton-" + k, TEINTES[(i + k) % 64]);
  });
  chrono("backgroundColor direct + contain", 300, function (i) {
    for (var k = 0; k < faces.length; k++) faces[k].style.backgroundColor = TEINTES[(i + k) % 64];
  });
  for (s = 0; s < scenes.length; s++) scenes[s].style.contain = "";
})();
