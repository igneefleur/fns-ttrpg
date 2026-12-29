# -*- coding: utf-8 -*-
"""RETRAIT DE LA RECONNAISSANCE ELARGIE — elle fait ramer Roll20.

CE QUE J'AI ECRIT, ET CE QUE CA COUTE. Le niveau 3 de `desGabarits` parcourait
TOUS les noeuds du sous-arbre et appelait `desJets(n)` sur chacun ; `desJets`
lance a son tour jusqu'a trois `querySelectorAll` sur le sous-arbre de ce noeud.
C'est quadratique. Il lisait en plus `textContent` de chaque noeud — donc, pour
un ancetre, tout le texte de sa descendance, reconstruit et normalise a chaque
fois.

ET IL TOURNAIT SANS ARRET. `desBalaye` est appele pour CHAQUE noeud ajoute au
tchat, et le niveau 3 s'executait des que les niveaux 1 et 2 ne trouvaient rien
— c'est-a-dire a chaque mutation ordinaire de l'editeur, qui en produit des
centaines par seconde. La borne a 400 noeuds protegeait le balayage
d'ouverture ; elle ne protegeait pas de la REPETITION.

La regle que je n'ai pas appliquee : ce qui tourne sur chaque mutation d'une
page tierce doit etre O(1) en nombre de selecteurs, pas O(n) — et surtout pas
O(n) fois un selecteur de sous-arbre.

ON REVIENT DONC A L'ETAT DE p-bouton, qui tournait sans peser. Le probleme de
fond — la carte n'est jamais construite parce que Jumpgate a peut-etre renomme
`.sheet-rolltemplate-default` — reste entier, et se reprendra autrement : par
une reconnaissance a COUT CONSTANT, pas par un balayage.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

BALAYE_ORIGINE = u"""  function desBalaye(racine) {
    if (!racine || !racine.querySelectorAll) return;
    var l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (var i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); }
    // le noeud ajouté PEUT être le gabarit lui-même, pas seulement son parent
    if (racine.classList && racine.classList.contains("sheet-rolltemplate-default")) {
      desSignaleGabarit(racine); desRhabille(racine);
    }
  }

"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def coupe(deb, fin, neuf, nom):
        global s
        assert s.count(deb) == 1 and s.count(fin) == 1, u"ARRET -- %s (%s)" % (nom, mode)
        i = s.index(deb)
        j = s.index(fin, i)
        s = s[:i] + neuf + s[j:]

    # 1. desGabarits et desJets s'en vont
    coupe(u"  // ==================================================================\n"
          u"  // RECONNAITRE LE MESSAGE — PAR SON CONTENU, PAS PAR UN NOM DE CLASSE",
          u"  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.",
          u"", u"desGabarits et desJets")

    # 2. desBalaye redevient ce qu'il etait, et desRegarde disparait avec lui
    coupe(u"  function desBalaye(racine) {",
          u"  // Le tchat, quel que soit le nom que Roll20 donne à sa boîte cette année.",
          BALAYE_ORIGINE, u"desBalaye")

    # 3. desConcerne relit les jets directement
    a = u"    var brut = desJets(tpl);"
    assert s.count(a) == 1, u"ARRET -- desConcerne (%s)" % mode
    s = s.replace(a, u"""    var brut = tpl.querySelectorAll(".inlinerollresult");""")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : reconnaissance élargie retirée" % mode)
