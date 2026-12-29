/* Relevé de la trajectoire d'UN lancer, en un seul chargement.
   Deux images qui se ressemblent ne prouvent rien tant qu'on n'a pas lu ce que
   la page calcule : on lui demande donc son circuit, ses repères de temps, et
   la pose échantillonnée régulièrement. */
(function () {
  "use strict";
  var API = window.__d6;
  var boite = document.createElement("pre");
  boite.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:10px;" +
    "background:#12100c;color:#ffd479;font:11px/1.25 monospace;overflow:hidden";
  document.body.appendChild(boite);
  var L = [], NL = String.fromCharCode(10);
  function dire(s) { L.push(s); boite.textContent = L.join(NL); }

  if (!API) { dire("!! window.__d6 absent"); return; }
  var ch = document.getElementById("impose");
  if (ch) { ch.value = "5"; }
  document.getElementById("lancer").click();
  var p = API.params();
  if (!p) { dire("!! params nul"); return; }

  dire("circuit  : " + p.suite + "   (" + p.etapes.length + " bascules)");
  dire("net      : [" + p.net.join(", ") + "]   course " + p.course.toFixed(3));
  dire("T        : roule " + Math.round(p.T.tRoule) + "  assise " +
       Math.round(p.T.assise) + "  fin " + Math.round(p.T.tFin));
  var bornes = [];
  for (var i = 0; i < p.etapes.length; i++) {
    bornes.push(Math.round(p.etapes[i].t0) + "-" + Math.round(p.etapes[i].t1));
  }
  dire("bascules : " + bornes.join("  "));
  dire("");
  dire("   t/T      ms    dx      dy      dz     face devant   quaternion");

  /* La face qui regarde le lecteur : celle dont la normale tournée pointe le
     plus vers +z. On la lit dans l'état rendu, pas dans une table à part. */
  function qMat(q) {
    var w = q[0], x = q[1], y = q[2], z = q[3];
    return [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
            [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
            [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]];
  }
  var N = [[0,0,1],[0,-1,0],[-1,0,0],[1,0,0],[0,1,0],[0,0,-1]];  /* faces 1..6, repère CSS */

  for (var k = 0; k <= 24; k++) {
    var t = k / 24, ms = t * p.T.tFin, e = API.evaluer(p, ms), R = qMat(e.q);
    var best = -2, quelle = 0;
    for (var f = 0; f < 6; f++) {
      var nz = R[2][0]*N[f][0] + R[2][1]*N[f][1] + R[2][2]*N[f][2];
      if (nz > best) { best = nz; quelle = f + 1; }
    }
    dire("  " + t.toFixed(3) + "  " + String(Math.round(ms)) + "\t" +
         e.dx.toFixed(3) + "  " + e.dy.toFixed(3) + "  " + e.dz.toFixed(3) +
         "\t  " + quelle + " (" + best.toFixed(2) + ")   " +
         e.q.map(function (v) { return v.toFixed(2); }).join(" "));
  }
})();
