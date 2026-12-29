/* Comparaison A/B RIGOUREUSE : on impose l'ÉTAT, pas la graine.
   Deux versions du fichier ne consomment pas le même nombre de tirages au
   démarrage ; comparer deux lancers « de même graine » compare alors deux
   lancers différents. On construit donc ici un état entièrement déterministe,
   sans le moindre appel au hasard, et on demande à `rendre` de le peindre. */
(function () {
  "use strict";
  var A = window.__d6;
  var n = parseInt((location.search.match(/[?&]p=(\d+)/) || [])[1] || "0", 10);

  /* Huit orientations fixes, couvrant les cas qui comptent : la pose de repos,
     trois quarts, arête vers l'oeil, coin vers l'oeil. */
  var axes = [[0,0,1],[1,0,0],[0,1,0],[0.577,0.577,0.577],[0.707,0,0.707],
              [0,0.707,0.707],[0.577,-0.577,0.577],[0.267,0.535,0.802]];
  var angs = [0, 0.42, 0.9, 1.31, 2.0, 2.6, 3.6, 5.1];
  var a = axes[n % 8], t = angs[n % 8];
  var c = Math.cos(t / 2), s = Math.sin(t / 2);
  var q = [c, a[0] * s, a[1] * s, a[2] * s];

  var dy = [0, -0.05, -0.12, -0.207, -0.16, -0.09, -0.03, 0][n % 8];
  var etat = { q: q, dx: 0, dy: dy, dz: 0,
               sx: 1 + 0.02 * (n % 3), sy: 1 - 0.02 * (n % 3),
               u: dy < 0 ? -dy / 0.20710678 : 0 };
  A.rendre(etat);

  var e = document.createElement("div");
  e.style.cssText = "position:fixed;left:6px;top:6px;z-index:9;padding:2px 6px;" +
    "background:#12100c;color:#ffd479;font:11px monospace";
  e.textContent = "pose " + n;
  document.body.appendChild(e);
})();
