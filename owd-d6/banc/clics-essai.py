# -*- coding: utf-8 -*-
"""Le delegue de clics survit-il a un tchat qui intercepte ?

`poseDesClics` est EXTRAIT de content-roll20.js et evalue tel quel. On lui pose
ensuite, a differents niveaux, un ecouteur hostile qui fait ce que Roll20 fait :
arreter la course de l'evenement en phase de capture.
"""
import io
import os
import re

SRC = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\beta\content-roll20.js"
ICI = os.path.dirname(os.path.abspath(__file__))
s = io.open(SRC, encoding="utf-8").read()

m = re.search(r"  var desClicsPoses = false;\n  function poseDesClics\(\) \{.*?\n  \}\n", s, re.S)
assert m, "poseDesClics introuvable"
delegue = m.group(0).replace("  var ", "var ").replace("  function ", "function ")

PAGE = u"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>les clics de la carte — essai</title>
<style>body{margin:0;background:#101014;color:#e7e2d6;font:12px/1.6 ui-monospace,monospace;padding:14px}
pre{white-space:pre-wrap;margin:0}.mal{background:#5a1420;color:#fff;padding:10px}
.bon{background:#14301c;padding:10px}#scene{position:absolute;left:-9999px}</style>
</head><body><pre id="s">…</pre><div id="scene"></div>
<script>
%s

(function () {
  var L = [], mal = 0;
  function dire(t) { L.push(t); }
  function eq(nom, a, b) {
    var ok = String(a) === String(b);
    if (!ok) mal++;
    dire((ok ? "  ok    " : "  ÉCHEC ") + nom + "  →  " + a + (ok ? "" : "   attendu " + b));
  }

  /* Une carte comme en fabrique `desCarte` : ce que le délégué doit retrouver. */
  var compteur = { choisir: 0, reanimer: 0, relancer: 0, detail: 0 };
  function carteFactice() {
    var c = document.createElement("div");
    c.className = "owd-des";
    var de = document.createElement("button");
    de.className = "owd-de-choix";
    de.setAttribute("data-owd-rang", "0");
    de.setAttribute("aria-pressed", "false");
    /* le dé porte des enfants, comme la vraie scène : le clic tombe sur EUX */
    var dedans = document.createElement("div");
    dedans.className = "owd-d3";
    var face = document.createElement("div");
    face.className = "owd-d3-f";
    dedans.appendChild(face); de.appendChild(dedans);
    var ra = document.createElement("button"); ra.className = "owd-des-rejouer";
    var dt = document.createElement("button"); dt.className = "owd-des-rejouer owd-des-detail";
    var rl = document.createElement("button"); rl.className = "owd-des-rejouer owd-des-relancer";
    c.appendChild(de); c.appendChild(ra); c.appendChild(dt); c.appendChild(rl);
    c.__owd = {
      choisir: function (b) { compteur.choisir++;
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); },
      reanimer: function () { compteur.reanimer++; },
      relancer: function () { compteur.relancer++; },
      detail: function () { compteur.detail++; }
    };
    return { carte: c, de: de, face: face, ra: ra, dt: dt, rl: rl };
  }

  var scene = document.getElementById("scene");
  poseDesClics();

  /* l'écouteur hostile : ce que fait Roll20 — il arrête tout, en capture */
  function hostile(cible, nom) {
    cible.addEventListener("click", function (ev) { ev.stopPropagation(); }, true);
    cible.addEventListener("mousedown", function (ev) { ev.stopPropagation(); }, true);
    return nom;
  }

  function clic(n) {
    n.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    n.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  }

  dire("LE DÉLÉGUÉ, SANS PERSONNE POUR LE GÊNER");
  var A = carteFactice(); scene.appendChild(A.carte);
  clic(A.face);                          /* on clique une FACE, pas le bouton */
  eq("cliquer une face coche le dé", compteur.choisir, 1);
  eq("l'état est porté par aria-pressed", A.de.getAttribute("aria-pressed"), "true");
  clic(A.face);
  eq("recliquer le décoche", A.de.getAttribute("aria-pressed"), "false");
  clic(A.ra); eq("« re-animer »", compteur.reanimer, 1);
  clic(A.dt); eq("« détail Roll20 »", compteur.detail, 1);
  clic(A.rl); eq("« relancer »", compteur.relancer, 1);

  dire("");
  dire("ET CE QU'IL NE DOIT PAS FAIRE — éprouvé AVANT de poser le moindre");
  dire("écouteur hostile, sans quoi c'est le banc lui-même qui étoufferait le clic");
  var dehors = document.createElement("button");
  dehors.className = "un-bouton-de-roll20";
  var vus = 0;
  dehors.addEventListener("click", function () { vus++; });
  scene.appendChild(dehors);
  clic(dehors);
  eq("un bouton de Roll20 garde ses clics", vus, 1);
  var avChoisir = compteur.choisir, avRel = compteur.relancer;
  eq("et n'éveille aucune action de carte", (compteur.choisir - avChoisir) + (compteur.relancer - avRel), 0);

  dire("");
  dire("AVEC UN TCHAT QUI INTERCEPTE, EN CAPTURE");
  var B = carteFactice(); var boite = document.createElement("div");
  boite.appendChild(B.carte); scene.appendChild(boite);
  hostile(boite, "le conteneur du message");
  var av = compteur.choisir;
  clic(B.face);
  eq("intercepté sur le conteneur du message", compteur.choisir - av, 1);

  var C = carteFactice(); scene.appendChild(C.carte);
  hostile(document, "document");
  av = compteur.choisir;
  clic(C.face);
  eq("intercepté sur document", compteur.choisir - av, 1);

  var D = carteFactice(); scene.appendChild(D.carte);
  hostile(document.body, "body");
  av = compteur.choisir;
  clic(D.face);
  eq("intercepté sur body", compteur.choisir - av, 1);

  dire("");
  dire("LA LIMITE CONNUE");
  dire("  Un écouteur hostile posé sur window EN CAPTURE et enregistré AVANT le");
  dire("  nôtre passerait devant : à cible égale, c'est l'ordre d'enregistrement");
  dire("  qui décide, et rien ne peut l'emporter sur ce point. Aucun tchat connu");
  dire("  ne le fait — Roll20 écoute son conteneur — mais la garantie s'arrête là.");

  dire("");
  dire(mal ? (mal + " ÉCHEC(S)") : "aucune anomalie");
  var p = document.getElementById("s");
  p.textContent = L.join("\\n");
  p.className = mal ? "mal" : "bon";
})();
</script></body></html>
""" % delegue

out = os.path.join(ICI, "clics-essai.html")
io.open(out, "w", encoding="utf-8").write(PAGE)
print("  " + out)
