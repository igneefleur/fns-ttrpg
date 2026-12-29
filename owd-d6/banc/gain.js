/* Le gain, mesuré des deux côtés avec exactement le même protocole. */
(function () {
  "use strict";
  var A = window.__d6;
  var MODE = location.search.indexOf("roule") >= 0 ? 1 : 0;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:12px/1.3 monospace";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }

  var sonde = document.querySelector(".face");
  function vider() { return getComputedStyle(sonde).transform.length; }

  /* 64 états déterministes, sans le moindre tirage. */
  var etats = [], k;
  for (k = 0; k < 64; k++) {
    var t = k * 0.098, c = Math.cos(t / 2), s = Math.sin(t / 2);
    var ax = Math.cos(t * 0.7), ay = Math.sin(t * 0.7) * 0.6, az = Math.sin(t * 0.31);
    var nn = Math.sqrt(ax * ax + ay * ay + az * az);
    var dy = MODE ? -0.207 * Math.abs(Math.sin(t * 1.7)) : 0;
    etats.push({ q: [c, ax / nn * s, ay / nn * s, az / nn * s],
                 dx: 0, dy: dy, dyPose: dy, dz: 0, sx: 1, sy: 1, u: -dy / 0.36602540 });
  }

  var i, t0, t1, poubelle = 0;
  for (i = 0; i < 60; i++) { A.rendre(etats[i % 64]); poubelle += vider(); }
  t0 = performance.now();
  for (i = 0; i < 600; i++) { A.rendre(etats[i % 64]); poubelle += vider(); }
  t1 = performance.now();
  var us = (t1 - t0) * 1000 / 600;

  /* Combien d'écritures de style, réellement, par image ? */
  var n = 0;
  var cibles = [document.querySelector(".plateau")].concat(
    [].slice.call(document.querySelectorAll(".de,.vol,.ombre,.face")));
  cibles.forEach(function (el) {
    var v = el.style.setProperty.bind(el.style);
    el.style.setProperty = function (a, c) { n++; return v(a, c); };
    var d = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "transform");
    void d;
  });
  var avant = n;
  for (i = 0; i < 20; i++) A.rendre(etats[i % 64]);
  var parImage = (n - avant) / 20;

  dire((MODE ? "AVEC ROULEMENT" : "ROTATION SEULE (le de ne quitte pas le sol)") + String.fromCharCode(10) + "rendre + recalcul de style force : " + us.toFixed(1) + " us par image (3 des)");
  dire("proprietes personnalisees ecrites : " + parImage.toFixed(1) + " par image");
  dire("(les ecritures de transform et d'opacity ne passent pas par setProperty)");
  dire("");
  dire("PROJECTION a 60 Hz, budget 16 667 us");
  [1, 5, 20, 50].forEach(function (m) {
    var v = us / 3 * m;
    dire("  " + m + " des" + new Array(6 - String(m).length).join(" ") + "  " +
         v.toFixed(0) + " us   " + (v / 16667 * 100).toFixed(1) + " %" +
         (v > 16667 ? "   DEPASSE" : ""));
  });
})();
