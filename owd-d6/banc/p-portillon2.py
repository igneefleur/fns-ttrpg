# -*- coding: utf-8 -*-
"""LA REMONTEE PART DE CHAQUE JET, ET S'ARRETE AVANT D'AVALER LE VOISIN.

DEUX DEFAUTS DE LA PREMIERE ECRITURE, tous deux vus par le banc :

1. `if (fait) return;` court-circuitait tout le reste. Au balayage d'ouverture,
   le tchat contient l'historique de l'ancien moteur ET les messages du nouveau ;
   le chemin connu mordait sur les premiers, et les seconds n'etaient jamais
   regardes. C'est exactement la situation d'une partie ouverte le jour de la
   bascule.

2. La remontee cherchait UN bloc pour tout le sous-arbre. L'ancetre commun de
   deux messages, c'est le tchat : une seule carte aurait avale toute la partie.

ON REMONTE DONC DEPUIS CHAQUE JET, et l'on saute ceux qui sont deja sous une
carte. Le cout reste O(jets x profondeur) : quelques dizaines de pas, sans une
seule enumeration de sous-arbre.

ET UN GARDE-FOU : un candidat qui contient deja un gabarit rhabille est refuse.
C'est le signe qu'on est monte trop haut — au-dessus du message, dans le
conteneur qui porte aussi ses voisins.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

REMONTE = u"""  // LE BLOC QUI PORTE CE JET, trouvé en REMONTANT et non en cherchant. On part
  // du jet en ligne et l'on monte jusqu'au premier ancêtre qui porte notre nom.
  // C'est O(profondeur) — une dizaine de pas —, là où chercher aurait coûté
  // O(nœuds), et c'est cette différence-là qui a bloqué Roll20 une fois.
  //
  // ON S'ARRÊTE AU PLUS PETIT qui satisfait la condition : l'enveloppe d'un
  // message porte aussi l'avatar et l'heure, qu'on n'a aucune raison de replier
  // sous la carte.
  //
  // ET L'ON REFUSE CE QUI CONTIENT DÉJÀ UNE CARTE. Un candidat qui enferme un
  // gabarit déjà rhabillé n'est pas un message : c'est le conteneur qui porte
  // aussi ses voisins, et le replier avalerait toute la conversation. C'est le
  // seul garde-fou nécessaire, et il coûte un sélecteur par pas.
  function desRemonte(racine, jet) {
    var n = jet, haut = racine.parentNode;
    while (n && n.nodeType === 1 && n !== haut) {
      if (!n.getAttribute(DES_MARQUE) &&
          norm(n.textContent).indexOf(DES_NOM) >= 0) {
        return n.querySelector("[" + DES_MARQUE + "]") ? null : n;
      }
      n = n.parentNode;
    }
    return null;
  }
"""

BALAYE = u"""  function desBalaye(racine) {
    if (!racine || !racine.querySelectorAll) return;

    // 1. LE CHEMIN CONNU — un sélecteur pour tout le sous-arbre.
    var l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    var i;
    for (i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); }
    // le noeud ajouté PEUT être le gabarit lui-même, pas seulement son parent
    if (racine.classList && racine.classList.contains("sheet-rolltemplate-default") &&
        !racine.getAttribute(DES_MARQUE)) {
      desSignaleGabarit(racine); desRhabille(racine);
    }

    // 2. LE PORTILLON, ET C'EST LUI QUI REND TOUT LE RESTE POSSIBLE. Une seule
    //    lecture de texte sur le nœud reçu ; s'il ne porte nulle part notre nom,
    //    on ne fait rien de plus. C'est le cas de la quasi-totalité des
    //    mutations de l'éditeur — jetons, calques, minuteurs, frappe au clavier
    //    — et c'est ce qui garde le coût constant dans le flot ordinaire.
    if (norm(racine.textContent).indexOf(DES_NOM) < 0) return;

    // 3. NOTRE NOM EST LÀ, mais sous un balisage qu'on ne connaît pas. On part
    //    de chaque jet en ligne et l'on remonte. JET PAR JET, et non un bloc
    //    pour tout le sous-arbre : l'ancêtre commun de deux messages est le
    //    tchat entier, et une seule carte aurait avalé la partie.
    var jets = desJets(racine);
    for (i = 0; i < jets.length; i++) {
      // déjà sous une carte : son message a été pris au tour d'avant
      if (jets[i].closest("[" + DES_MARQUE + "]")) continue;
      var tpl = desRemonte(racine, jets[i]);
      if (tpl) { desSignaleGabarit(tpl); desRhabille(tpl); }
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

    coupe(u"  // LE BLOC QUI PORTE CE JET, trouvé en REMONTANT et non en cherchant.",
          u"  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.",
          REMONTE + u"\n", u"desRemonte")

    coupe(u"  function desBalaye(racine) {",
          u"  // Le tchat, quel que soit le nom que Roll20 donne à sa boîte cette année.",
          BALAYE, u"desBalaye")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : remontée jet par jet, garde-fou compris" % mode)
