/* LE DÉFAUT LE PLUS GRAVE, ÉPROUVÉ DIRECTEMENT.
   Le diviseur d'éclairage montait à 3 dès le premier lancer et n'en redescendait
   jamais ; un changement de couleur fait à l'arrêt ne repeignait alors le dé
   qu'une fois sur trois, et les cinq faces cachées jamais. On simule la
   séquence exacte — un lancer, puis un changement de couleur à l'arrêt — et on
   lit les six tons réellement posés. */
(function () {
  "use strict";
  var A = window.__d6;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:12px/1.35 monospace";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }

  var faces = document.querySelectorAll(".piste--grand .face");

  function tons() {
    var t = [], i;
    for (i = 0; i < 6; i++) {
      t.push(faces[i].style.getPropertyValue("--ton") || "AUCUN");
    }
    return t;
  }

  dire("cadence : " + A.cadence() + " images sautées sur " + A.cadence());
  dire("");

  /* On force la dégradation la plus sévère, celle qu'un écran 60 Hz produisait
     systématiquement au premier lancer. */
  A.degrader();
  dire("diviseur forcé à " + A.cadence() + " (le cas d'un écran 60 Hz après un lancer)");
  dire("");

  var couleurs = ["#dcd9cc", "#2c3550", "#ffffff", "#000000"];
  var k, t, i, distincts, tousPoses;
  for (k = 0; k < couleurs.length; k++) {
    A.couleur(couleurs[k]);
    t = tons();
    tousPoses = true;
    for (i = 0; i < 6; i++) if (t[i] === "AUCUN") tousPoses = false;
    distincts = {};
    for (i = 0; i < 6; i++) distincts[t[i]] = 1;
    dire(couleurs[k] + "   six faces posées : " + (tousPoses ? "OUI" : "NON") +
         "   tons distincts : " + Object.keys(distincts).length);
    dire("   face 1 = " + t[0] + "   face 6 = " + t[5]);
  }
  dire("");
  dire("chiffre : " + getComputedStyle(faces[0]).color);
  dire("face    : " + getComputedStyle(faces[0]).backgroundColor);
})();
