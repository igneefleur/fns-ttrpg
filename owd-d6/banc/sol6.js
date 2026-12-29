(function () {
  "use strict";
  var A = window.__d6;
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:12px/1.35 monospace";
  document.body.appendChild(b);
  var L = [], NL = String.fromCharCode(10);
  function dire(x) { L.push(x); b.textContent = L.join(NL); }

  A.construire();
  var S = A.solides(), noms = A.ordre();
  dire("solide  faces  sommets  apotheme  rayon   appuiRepos  leveeMax  plan  diedre");
  noms.forEach(function (nom) {
    var s = S[nom], i, j, pire = 0, aretes = {}, di = {};
    /* planeite : chaque sommet de la face est-il sur son plan ? */
    for (i = 0; i < s.faces.length; i++) {
      var f = s.faces[i], d = f.n[0]*f.c[0] + f.n[1]*f.c[1] + f.n[2]*f.c[2];
      for (j = 0; j < f.poly.length; j++) {
        var p = [f.c[0] + f.poly[j][0]*f.u[0] + f.poly[j][1]*f.v[0],
                 f.c[1] + f.poly[j][0]*f.u[1] + f.poly[j][1]*f.v[1],
                 f.c[2] + f.poly[j][0]*f.u[2] + f.poly[j][1]*f.v[2]];
        pire = Math.max(pire, Math.abs(f.n[0]*p[0]+f.n[1]*p[1]+f.n[2]*p[2] - d));
      }
    }
    /* angle diedre : entre deux faces qui partagent une arete */
    for (i = 0; i < s.faces.length; i++) for (j = i+1; j < s.faces.length; j++) {
      var a = s.faces[i].n, c = s.faces[j].n;
      var cos = a[0]*c[0] + a[1]*c[1] + a[2]*c[2];
      /* deux faces adjacentes : leurs centroides sont proches */
      var dc = Math.sqrt(Math.pow(s.faces[i].c[0]-s.faces[j].c[0],2) +
                         Math.pow(s.faces[i].c[1]-s.faces[j].c[1],2) +
                         Math.pow(s.faces[i].c[2]-s.faces[j].c[2],2));
      di[dc.toFixed(3)] = Math.round(Math.acos(Math.max(-1,Math.min(1,-cos)))*18000/Math.PI)/100;
    }
    var cles = Object.keys(di).sort(function(x,y){return x-y;});
    dire("  " + nom + new Array(7-nom.length).join(" ") + "  " +
         (s.n < 10 ? " " : "") + s.n + "     " +
         (s.sommets.length < 10 ? " " : "") + s.sommets.length + "     " +
         s.apotheme.toFixed(4) + "   " + s.rayon.toFixed(4) + "   " +
         s.appuiRepos.toFixed(4) + "     " + s.leveeMax.toFixed(4) + "   " +
         pire.toExponential(0) + "   " + di[cles[0]]);
  });
  dire("");
  dire("attendus : d4 70,53  d6 90,00  d8 109,47  d10 116,57  d12 116,57  d20 138,19");
})();
