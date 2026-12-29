/* BANC DE MESURE, CINQUIÈME PASSE — quel confinement, sans rogner le dé.
   `contain: paint` clippe le sous-arbre à la boîte de l'élément. Or le cube
   déborde franchement de sa scène : en perspective il en sort latéralement, et
   son coin bas descend sous la ligne de sol. Le gain mesuré à la passe
   précédente était donc payé d'un rognage inacceptable. On mesure ici ce que
   rapportent les confinements qui NE rognent PAS, et on vérifie le débord. */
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

  var des = document.querySelectorAll(".de");
  var scenes = document.querySelectorAll(".scene");
  var sonde = document.querySelector(".face");
  var p = A.preparer([1, 0, 0, 0], true, true, 1, 1);
  var mats = [], k;
  for (k = 0; k < 64; k++) {
    mats.push(A.matrice3dCss(A.qMatrice(A.evaluer(p, p.T.tFin * k / 63).q)));
  }

  /* LE DÉBORD, mesuré et non supposé : de combien la silhouette du dé sort-elle
     de la boîte de sa scène, au pire de la culbute ? */
  var sc = scenes[2].getBoundingClientRect(), pireH = 0, pireB = 0, pireL = 0;
  for (k = 0; k < 64; k++) {
    des[2].style.transform = mats[k];
    var r = des[2].getBoundingClientRect();
    pireH = Math.max(pireH, sc.top - r.top);
    pireB = Math.max(pireB, r.bottom - sc.bottom);
    pireL = Math.max(pireL, sc.left - r.left, r.right - sc.right);
  }
  des[2].style.transform = "";
  dire("DEBORD DU DE HORS DE SA SCENE (grand de, boite " +
       Math.round(sc.width) + " x " + Math.round(sc.height) + " px)");
  dire("  en haut " + pireH.toFixed(0) + " px   en bas " + pireB.toFixed(0) +
       " px   sur les cotes " + pireL.toFixed(0) + " px");
  dire("  -> `contain: paint` rognerait tout ce qui depasse.");
  dire("");

  function vider() { return getComputedStyle(sonde).transform.length; }
  function chrono(nom, n, f) {
    var i, t0, t1, poubelle = 0;
    for (i = 0; i < 30; i++) { f(i); poubelle += vider(); }
    t0 = performance.now();
    for (i = 0; i < n; i++) { f(i); poubelle += vider(); }
    t1 = performance.now();
    var us = (t1 - t0) * 1000 / n;
    dire("  " + nom + new Array(Math.max(1, 44 - nom.length)).join(" ") +
         us.toFixed(1) + " us");
    return us;
  }
  function ecrire(i) {
    for (var j = 0; j < des.length; j++) des[j].style.transform = mats[i % 64];
  }
  function poser(v) { for (var j = 0; j < scenes.length; j++) scenes[j].style.contain = v; }

  dire("TRANSFORM DIRECT, selon le confinement pose sur .scene");
  poser("");            var sans = chrono("aucun confinement", 400, ecrire);
  poser("layout");      var cl   = chrono("contain: layout", 400, ecrire);
  poser("style");       var cs   = chrono("contain: style", 400, ecrire);
  poser("layout style");var cls  = chrono("contain: layout style  (ne rogne pas)", 400, ecrire);
  poser("paint");       var cp   = chrono("contain: paint  (ROGNE)", 400, ecrire);
  poser("layout paint style"); var cx = chrono("contain: layout paint style  (ROGNE)", 400, ecrire);
  poser("");
  dire("");
  dire("Le confinement retenu doit ne PAS rogner : `layout style`.");
  dire("  gain contre l'absence de confinement : " + (sans / cls).toFixed(2) + " x");
  dire("  ce que le rognage aurait rapporte en plus : " + (cls / cx).toFixed(2) + " x");
})();
