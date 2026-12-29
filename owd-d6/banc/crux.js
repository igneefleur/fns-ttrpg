/* L'EXPERIENCE DECISIVE : propriete PERSONNALISEE contre propriete REELLE,
   a nombre d'elements egal. Si la personnalisee coute cher quel que soit
   l'element qui la porte, c'est le mecanisme qu'il faut quitter, pas le lieu. */
(function () {
  "use strict";
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:12px/1.3 monospace";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }

  var plateau = document.querySelector(".plateau");
  var faces = document.querySelectorAll(".face");
  var des = document.querySelectorAll(".de");
  var sonde = faces[0];
  function vider() { return getComputedStyle(sonde).transform.length; }
  function chrono(nom, f) {
    var i, t0, t1, p = 0;
    for (i = 0; i < 40; i++) { f(i); p += vider(); }
    t0 = performance.now();
    for (i = 0; i < 500; i++) { f(i); p += vider(); }
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / 500;
    dire("  " + nom + new Array(Math.max(1, 46 - nom.length)).join(" ") + us.toFixed(1) + " us");
    return us;
  }
  var TE = [];
  for (var z = 0; z < 32; z++) TE.push("rgb(" + (150 + z) + "," + (150 + z) + "," + (146 + z) + ")");

  dire("PERSONNALISEE CONTRE REELLE");
  chrono("1 personnalisee sur .plateau", function (i) {
    plateau.style.setProperty("--ton-1", TE[i % 32]); });
  chrono("1 personnalisee sur UNE face", function (i) {
    faces[0].style.setProperty("--ton", TE[i % 32]); });
  chrono("1 reelle (backgroundColor) sur UNE face", function (i) {
    faces[0].style.backgroundColor = TE[i % 32]; });
  chrono("1 reelle (transform) sur UN de", function (i) {
    des[0].style.transform = "rotate(" + (i % 32) + "deg)"; });
  dire("");
  chrono("18 personnalisees, une par face", function (i) {
    for (var j = 0; j < 18; j++) faces[j].style.setProperty("--ton", TE[(i + j) % 32]); });
  chrono("18 reelles (backgroundColor)", function (i) {
    for (var j = 0; j < 18; j++) faces[j].style.backgroundColor = TE[(i + j) % 32]; });
  chrono("9 reelles (les 3 faces vues seulement)", function (i) {
    for (var j = 0; j < 18; j += 2) faces[j].style.backgroundColor = TE[(i + j) % 32]; });
  chrono("3 reelles (transform sur les 3 de)", function (i) {
    for (var j = 0; j < 3; j++) des[j].style.transform = "rotate(" + (i % 32) + "deg)"; });
})();
