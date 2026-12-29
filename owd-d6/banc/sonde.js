/* SONDE D'ESSAI — tout est SYNCHRONE.
   Firefox photographie la page au chargement, avant que le moindre minuteur ait
   couru : un diagnostic posé dans un setTimeout n'apparaît jamais sur la
   capture. On clique donc tout de suite, et l'erreur éventuelle est attrapée et
   écrite avant que l'image soit prise.
   Le script de la page est enfermé dans une IIFE : on ne peut appeler aucune de
   ses fonctions, on agit par le DOM comme le ferait un utilisateur. */
(function () {
  "use strict";
  var boite = document.createElement("pre");
  boite.style.cssText = "position:fixed;left:0;top:0;right:0;z-index:99999;margin:0;" +
    "padding:10px;background:#12100c;color:#ffd479;font:12px/1.4 monospace;" +
    "white-space:pre-wrap;max-height:70vh;overflow:auto";
  var L = [];
  var NL = String.fromCharCode(10);

  function dire(s) {
    L.push(s);
    boite.textContent = L.join(NL);
  }

  /* Capté en phase de CAPTURE (true) : on veut l'erreur même si la page en
     installe un autre plus bas. */
  window.addEventListener("error", function (e) {
    dire("!! ERREUR : " + e.message);
    dire("   " + (e.filename || "?") + " ligne " + e.lineno + ", colonne " + e.colno);
  }, true);

  function tr(sel) {
    var d = document.querySelector(sel);
    if (!d) { return "(" + sel + " absent)"; }
    var t = getComputedStyle(d).transform || "(aucune)";
    return t.length > 64 ? t.slice(0, 64) + "…" : t;
  }

  document.body.appendChild(boite);
  dire("--- état au chargement ---");
  dire("bouton Lancer : " + (document.getElementById("lancer") ? "trouvé" : "ABSENT"));
  dire("champ impose  : " + (document.getElementById("impose") ? "trouvé" : "ABSENT"));
  dire(".de           : " + document.querySelectorAll(".de").length +
       "   .vol : " + document.querySelectorAll(".vol").length);
  dire("transform .de : " + tr(".de"));

  var ch = document.getElementById("impose");
  if (ch) { ch.value = "5"; }

  dire("--- clic synchrone sur Lancer ---");
  var avant = tr(".de");
  try {
    document.getElementById("lancer").click();
    dire("le gestionnaire n'a rien jeté");
  } catch (e) {
    dire("!! LE CLIC A JETÉ : " + e.message);
    dire("   " + String(e.stack || "").split(NL).slice(0, 3).join(" | "));
  }
  var apres = tr(".de");
  dire("transform avant : " + avant);
  dire("transform après : " + apres);
  dire(avant === apres ? ">>> AUCUN CHANGEMENT : le lancer n'a rien fait"
                       : ">>> la transformation a changé");

  /* Le résultat affiché, et l'attribut d'état que la page pose pendant le vol. */
  var r = document.getElementById("resultat") || document.querySelector("[data-etat]");
  if (r) {
    dire("résultat : " + JSON.stringify(r.textContent.trim().slice(0, 30)) +
         "  data-etat=" + (r.getAttribute("data-etat") || "(aucun)"));
  }
})();
