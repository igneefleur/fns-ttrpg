/* BANC D'ESSAI — rend UNE image choisie du mouvement, et rien d'autre.
   Paramètres d'adresse : t = fraction de la durée, v = valeur imposée,
   r = 1/0 roulement, s = 1/0 rotation. */
(function () {
  "use strict";
  var API = window.__d6;
  function par(n, d) { var m = location.search.match(new RegExp("[?&]" + n + "=([-\\d.]+)")); return m ? m[1] : d; }
  var t = parseFloat(par("t", "0"));
  var v = par("v", "5");
  var r = par("r", "1") === "1";
  var sp = par("s", "0") === "1";

  var eti = document.createElement("div");
  eti.style.cssText = "position:fixed;left:8px;top:8px;z-index:99999;padding:4px 9px;" +
    "background:#12100c;color:#ffd479;font:13px/1.3 monospace;border-radius:3px";
  document.body.appendChild(eti);
  function dire(x) { eti.textContent = x; }
  if (!API) { dire("!! window.__d6 absent"); return; }

  /* Les interrupteurs sont réglés AVANT le lancer : ils lisent leur état dans
     `aria-pressed`, on ne clique donc que s'il faut changer. */
  function regler(id, veut) {
    var b = document.getElementById(id);
    if ((b.getAttribute("aria-pressed") === "true") !== veut) b.click();
  }
  regler("bascule-roulement", r);
  regler("bascule-rotation", sp);

  var mc = location.search.match(/[?&]c=([0-9a-fA-F]{6})/);
  if (mc && window.__d6.couleur) {
    document.getElementById("couleur-de").value = "#" + mc[1];
    window.__d6.couleur("#" + mc[1]);
  }

  var ch = document.getElementById("impose");
  if (ch) { ch.value = v; }

  try { document.getElementById("lancer").click(); }
  catch (e) { dire("!! le clic a jeté : " + e.message); return; }

  var p = API.params();
  if (!p) { dire("!! params nul après le clic"); return; }

  var ms = t * p.T.tFin;
  try { API.rendre(API.evaluer(p, ms)); }
  catch (e) { dire("!! rendu jeté : " + e.message); return; }

  dire((r ? "roulement" : "—") + " + " + (sp ? "rotation" : "—") +
       "   t=" + t.toFixed(2) + "  (" + Math.round(ms) + "/" + Math.round(p.T.tFin) + " ms)   " +
       p.etapes.length + " bascules, " + Math.abs(p.toursA) + "+" + Math.abs(p.toursB) + " tours");
})();
