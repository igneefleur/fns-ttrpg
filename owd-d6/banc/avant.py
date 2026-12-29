# -*- coding: utf-8 -*-
"""Refabrique la boucle D'AVANT dans une copie du moteur.

Un correctif qu'aucun essai ne distingue de l'ancien code n'est pas un
correctif. Cette copie remet exactement la boucle qui a cassé en partie ;
`rejeu-essai.html` fait passer le MEME essai aux deux.
"""
import io
import os

ICI = os.path.dirname(os.path.abspath(__file__))
SRC = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\des3d.js"

s = io.open(SRC, encoding="utf-8").read()

i = s.index("  var vivants = [];")
j = s.index("  /* Le réglage système « réduire les animations »")

ANCIENNE = """  var vivants = [];
  var bat = false;
  var instant = 0;

  function battre(maintenant) {
    var dt = Math.min(50, maintenant - instant);
    instant = maintenant;
    var i, d, reste = false;
    for (i = vivants.length - 1; i >= 0; i--) {
      d = vivants[i];
      if (!d.scene.isConnected) { vivants.splice(i, 1); continue; }
      d.horloge += dt;
      if (d.horloge < d.params.T.tFin) {
        rendre(d, evaluer(d.params, d.horloge));
        reste = true;
      } else {
        d.horloge = d.params.T.tFin;
        rendre(d, evaluer(d.params, d.horloge), true);
        vivants.splice(i, 1);
      }
    }
    if (reste) requestAnimationFrame(battre); else bat = false;
  }

  function reveiller() {
    if (bat) return;
    bat = true;
    instant = (window.performance && performance.now) ? performance.now() : 0;
    requestAnimationFrame(battre);
  }

"""

s = s[:i] + ANCIENNE + s[j:]
# l'ancienne version ne gardait pas non plus `poser`
s = s.replace("""      var poser = function (anime) {
        try {
          var depart""", """      var poser = function (anime) {
        {
          var depart""")
s = s.replace("""            reveiller();
          }
        } catch (e) {}
      };""", """            reveiller();
          }
        }
      };""")
io.open(os.path.join(ICI, "_des3d-avant.js"), "w", encoding="utf-8", newline="\n").write(s)
print("  -> banc/_des3d-avant.js  (la boucle d'avant, pour comparaison)")
