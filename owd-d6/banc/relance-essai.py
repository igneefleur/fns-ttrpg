# -*- coding: utf-8 -*-
"""Eprouve la lecture des expressions et la commande composee par « relancer ».

Les fonctions ne sont pas recopiees : elles sont EXTRAITES de
content-roll20.js et evaluees telles quelles. Un banc qui retranscrirait la
regle qu'il verifie ne verifierait que lui-meme.
"""
import io
import os
import re
import subprocess

SRC = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\beta\content-roll20.js"
ICI = os.path.dirname(os.path.abspath(__file__))
s = io.open(SRC, encoding="utf-8").read()


def bloc(nom, motif):
    m = re.search(motif, s, re.S)
    assert m, "introuvable : " + nom
    return m.group(0)


morceaux = [
    bloc("RE_SIMPLE", r"  var RE_SIMPLE = .*?\n"),
    bloc("RE_TENU", r"  var RE_TENU = .*?\n"),
    bloc("desExpr", r"  function desExpr\(detail\) \{.*?\n  \}\n"),
    bloc("desTaille", r"  function desTaille\(detail\) \{.*?\n  \}\n"),
]

PAGE = u"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>relancer — essai</title>
<style>body{margin:0;background:#101014;color:#e7e2d6;font:12px/1.6 ui-monospace,monospace;padding:14px}
pre{white-space:pre-wrap;margin:0}.mal{background:#5a1420;color:#fff;padding:10px}
.bon{background:#14301c;padding:10px}</style></head><body><pre id="s">…</pre>
<script>
%s
/* La composition de la commande, recopiee du bouton « relancer » — c'est la
   SEULE part que ce banc retranscrit, faute de pouvoir extraire un corps
   d'ecouteur ; elle tient en quatre lignes et se relit d'un coup d'oeil. */
function commande(liste, choisis) {
  var k, bouts = [];
  for (k = 0; k < liste.length; k++) {
    if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
    else bouts.push("[[0d" + liste[k].taille + "+" + liste[k].valeur + "]]");
  }
  return "&{template:default}{{name=OWD Action Dice}}{{rolls=" + bouts.join("") + "}}";
}

(function () {
  var L = [], mal = 0;
  function dire(t) { L.push(t); }
  function eq(nom, a, b) {
    var ok = String(a) === String(b);
    if (!ok) mal++;
    dire((ok ? "  ok    " : "  ÉCHEC ") + nom + "  →  " + a + (ok ? "" : "   attendu " + b));
  }

  dire("LES INFOBULLES DE ROLL20, LUES");
  var cas = [
    ["Rolling 1d8 = 4",            "1d8",        8],
    ["Rolling d8 = 4",             "d8",         8],
    ["Rolling 1d20 = 20",          "1d20",      20],
    ["Rolling 1d100 = 73",         "1d100",    100],
    ["Rolling 0d8+7 = 7",          "0d8+7",      8],
    ["Rolling 0d10+3 = 3",         "0d10+3",    10],
    ["Rolling 0d20+20 = 20",       "0d20+20",   20],
    /* l ancienne ecriture n est plus acceptee : un seul contrat */
    ["Rolling 1d8*0+7 = (5)*0+7",  "1d8*0+7",    0],
    ["Rolling 2d6 = (3+4)",        "2d6",        0],
    ["Rolling 1d6+2 = (4)+2",      "1d6+2",      0],
    ["Rolling 3d8kh1 = (5+2+7)",   "3d8kh1",     0],
    ["Rolling 4d6kh3 = (5+2+7)",   "4d6kh3",     0],
    ["Rolling 1d8-1 = (5)-1",      "1d8-1",      0],
    ["",                           "",           0],
    /* le préfixe n'est pas nommé : une autre langue, un autre mot, même lecture */
    ["Lancer 1d8 = 4",             "1d8",        8],
    ["Roll 1d12 = 9",              "1d12",      12],
    ["1d8 = 4",                    "1d8",        8],
    ["d8 = 4",                     "d8",         8]
  ];
  for (var i = 0; i < cas.length; i++) {
    var c = cas[i];
    eq("expr « " + c[0] + " »", desExpr(c[0]), c[1]);
    eq("taille", desTaille(c[0]), c[2]);
  }

  dire("");
  dire("LA COMMANDE COMPOSÉE — l'exemple de la demande");
  /* [[d8]][[d8]][[d6]] donne 4, 7, 2 ; on relance le premier et le dernier. */
  var jet = [
    { valeur: 4, taille: 8 },
    { valeur: 7, taille: 8 },
    { valeur: 2, taille: 6 }
  ];
  var cmd = commande(jet, [true, false, true]);
  dire("  " + cmd);
  eq("les trois dés sont là", (cmd.match(/\\[\\[/g) || []).length, 3);
  eq("le premier est relancé", cmd.indexOf("[[1d8]]") >= 0, true);
  eq("le deuxième est tenu à 7, en d8", cmd.indexOf("[[0d8+7]]") >= 0, true);
  eq("le troisième est relancé", cmd.indexOf("[[1d6]]") >= 0, true);
  eq("une seule ligne", /[\\r\\n]/.test(cmd), false);
  eq("gabarit default", /^&\\{template:default\\}/.test(cmd), true);
  eq("le nom que la carte cherche", cmd.toLowerCase().indexOf("owd action dice") >= 0, true);

  dire("");
  dire("ET CE QUE LA CARTE RELIRA DE CE MESSAGE");
  /* Roll20 rendra « 1d8*0+7 » avec l'infobulle correspondante : la carte doit y
     retrouver un d8 de valeur 7, donc un vrai d8 dessine, pas un jeton. */
  eq("le d8 tenu se relit en d8", desTaille("Rolling 0d8+7 = 7"), 8);
  eq("et il reste relançable au tour suivant", desTaille("Rolling 0d8+7 = 7"), 8);
  eq("un 0d8 sans valeur reste hors contrat", desTaille("Rolling 0d8 = 0"), 0);

  dire("");
  dire("RIEN NE SE RELANCE QUI NE SE RECOMPOSE");
  eq("une somme 2d6 est hors contrat", desTaille("Rolling 2d6 = (3+4)"), 0);
  eq("un jet modifié est hors contrat", desTaille("Rolling 1d6+2 = (4)+2"), 0);
  eq("une sélection kh est hors contrat", desTaille("Rolling 4d6kh3 = (5+2+7)"), 0);

  dire("");
  dire(mal ? (mal + " ÉCHEC(S)") : "aucune anomalie");
  var p = document.getElementById("s");
  p.textContent = L.join("\\n");
  p.className = mal ? "mal" : "bon";
})();
</script></body></html>
""" % ("\n".join(m.replace("  var ", "var ").replace("  function ", "function ")
                 for m in morceaux))

out = os.path.join(ICI, "relance-essai.html")
io.open(out, "w", encoding="utf-8").write(PAGE)
print("  " + out)
