# -*- coding: utf-8 -*-
"""RECONNAITRE SANS BALAYER : un portillon, puis une remontee.

CE QUI A FAIT RAMER ROLL20, et il faut le dire precisement. Le premier essai
enumerait TOUS les noeuds du sous-arbre (`querySelectorAll("*")`) et appelait sur
chacun `desJets`, qui relance lui-meme des selecteurs sur le sous-arbre de ce
noeud. Quadratique. Il lisait de surcroit `textContent` de chaque noeud — donc,
pour un ancetre, tout le texte de sa descendance, reconstruit et normalise.

ET SURTOUT IL TOURNAIT A CHAQUE MUTATION. `desBalaye` est appele pour chaque
noeud ajoute au tchat, et l'editeur Roll20 en produit des centaines par seconde.
La borne a 400 noeuds protegeait le balayage d'ouverture ; rien ne protegeait de
la REPETITION. Une borne sur la taille ne remplace pas une borne sur le travail.

LA REGLE : ce qui s'execute sur chaque mutation d'une page tierce doit couter un
nombre FIXE de selecteurs. Pas un par noeud.

CE QUI LA RESPECTE, EN TROIS TEMPS :

  1. LE CHEMIN CONNU — un selecteur. Si ca mord, c'est fini.

  2. LE PORTILLON — une seule lecture de texte sur le noeud ajoute. S'il ne
     porte pas « owd action dice », on s'arrete la, et c'est le cas de la
     quasi-totalite des mutations. Lire le texte du noeud AJOUTE est le minimum
     qu'une reconnaissance par contenu puisse couter ; ce qui etait fautif,
     c'etait de le lire pour chacun de ses descendants.

  3. LA REMONTEE — et seulement ici, sur NOS messages, donc quelques fois par
     partie. On trouve d'abord les jets en ligne (un selecteur), puis on REMONTE
     depuis le premier jusqu'a l'ancetre qui les contient tous et qui porte
     notre nom. C'est O(profondeur), pas O(noeuds), et il n'y a plus une seule
     enumeration de sous-arbre.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

BLOC = u"""  // ==================================================================
  // RECONNAITRE LE MESSAGE SANS BALAYER LE TCHAT
  // ==================================================================
  // Il n'y avait qu'un chemin d'entrée : `.sheet-rolltemplate-default`. Il a
  // suffi que Roll20 change de moteur — « jumpgate » — pour que la carte cesse
  // d'exister, sans la moindre erreur à lire : pas de gabarit reconnu, pas de
  // carte, pas de bouton, et un écouteur parfaitement sain qui n'a jamais rien
  // à écouter. UN NOM DE CLASSE N'EST PAS UN CONTRAT.
  //
  // MAIS CE QUI TOURNE ICI TOURNE SUR CHAQUE MUTATION DU TCHAT, et l'éditeur
  // Roll20 en produit des centaines par seconde. Une première tentative
  // énumérait tous les nœuds et relançait des sélecteurs sur chacun : Roll20
  // est devenu inutilisable, et ce n'était pas un ralentissement, c'était un
  // blocage. La règle qui en sort : un nombre FIXE de sélecteurs par mutation.
  // Une borne sur la TAILLE du sous-arbre ne remplace pas une borne sur le
  // TRAVAIL — c'est la répétition qui coûte, pas l'exemplaire.

  // LES JETS EN LIGNE. `inlinerollresult` est le nom historique ; on accepte le
  // même mot écrit autrement, puis — sans plus aucun nom — l'infobulle, seule
  // chose que Roll20 garantisse vraiment : « Rolling 1d8 = 4 ». On en dépend
  // déjà entièrement, puisque c'est d'elle qu'on tire la taille du dé.
  // TROIS SÉLECTEURS AU PIRE, et jamais un par nœud.
  function desJets(tpl) {
    var l = tpl.querySelectorAll(".inlinerollresult");
    if (l.length) return l;
    l = tpl.querySelectorAll("[class*='inlineroll'], [class*='inline-roll']");
    if (l.length) return l;
    return tpl.querySelectorAll("[title*='=']");
  }

  // LE BLOC QUI PORTE CE JET, trouvé en REMONTANT et non en cherchant. On part
  // du premier jet en ligne et l'on monte jusqu'au premier ancêtre qui les
  // contient tous ET qui porte notre nom. C'est O(profondeur) — une dizaine de
  // pas —, là où chercher aurait coûté O(nœuds).
  // ON S'ARRÊTE AU PLUS PETIT qui satisfait les deux conditions : l'enveloppe
  // d'un message porte aussi l'avatar et l'heure, qu'on n'a aucune raison de
  // replier sous la carte.
  function desRemonte(racine, jets) {
    var n = jets[0], i, tous;
    while (n && n !== racine.parentNode) {
      tous = true;
      for (i = 1; i < jets.length; i++) {
        if (!n.contains(jets[i])) { tous = false; break; }
      }
      if (tous && !n.getAttribute(DES_MARQUE) &&
          norm(n.textContent).indexOf(DES_NOM) >= 0) return n;
      n = n.parentNode;
      if (!n || n.nodeType !== 1) return null;
    }
    return null;
  }

"""

BALAYE = u"""  function desBalaye(racine) {
    if (!racine || !racine.querySelectorAll) return;

    // 1. LE CHEMIN CONNU — un sélecteur, et l'on s'arrête là s'il mord.
    var l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    var i, fait = 0;
    for (i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); fait++; }
    // le noeud ajouté PEUT être le gabarit lui-même, pas seulement son parent
    if (racine.classList && racine.classList.contains("sheet-rolltemplate-default") &&
        !racine.getAttribute(DES_MARQUE)) {
      desSignaleGabarit(racine); desRhabille(racine); fait++;
    }
    if (fait) return;

    // 2. LE PORTILLON, ET C'EST LUI QUI REND TOUT LE RESTE POSSIBLE. Une seule
    //    lecture de texte sur le nœud ajouté ; s'il ne porte pas notre nom, on
    //    ne fait rien de plus. C'est le cas de la quasi-totalité des mutations
    //    de l'éditeur — jetons, calques, minuteurs, frappe au clavier.
    if (norm(racine.textContent).indexOf(DES_NOM) < 0) return;

    // 3. NOTRE MESSAGE, sous un nom qu'on ne connaît pas. Quelques fois par
    //    partie, jamais dans le flot ordinaire : le travail cher est ici, et il
    //    ne coûte de toute façon plus que trois sélecteurs et une remontée.
    var jets = desJets(racine);
    if (!jets.length) return;
    var tpl = desRemonte(racine, jets);
    if (tpl) { desSignaleGabarit(tpl); desRhabille(tpl); }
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

    coupe(u"  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.",
          u"  function desBalaye(racine) {",
          BLOC + u"""  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois. C'est le dernier angle
  // mort du diagnostic : si aucune carte n'apparaît, il faut pouvoir dire si
  // c'est parce qu'aucun gabarit n'a été RECONNU, ou parce qu'un gabarit a bien
  // été vu mais qu'il ne portait pas notre nom. Sans cette ligne, les deux cas
  // sont muets et se ressemblent exactement.
  var desGabaritDit = false;
  function desSignaleGabarit(tpl) {
    if (desGabaritDit) return;
    desGabaritDit = true;
    var t = norm(tpl.textContent).slice(0, 90);
    desDit("premier gabarit vu — nom " +
           (t.indexOf(DES_NOM) >= 0 ? "RECONNU" : "étranger") + " : « " + t + " »");
  }

""", u"le bloc de reconnaissance")

    coupe(u"  function desBalaye(racine) {",
          u"  // Le tchat, quel que soit le nom que Roll20 donne à sa boîte cette année.",
          BALAYE, u"desBalaye")

    a = u"""    var brut = tpl.querySelectorAll(".inlinerollresult");"""
    assert s.count(a) == 1, u"ARRET -- desConcerne (%s)" % mode
    s = s.replace(a, u"    var brut = desJets(tpl);")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : portillon puis remontée, coût fixe par mutation" % mode)
