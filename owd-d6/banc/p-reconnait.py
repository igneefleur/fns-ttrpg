# -*- coding: utf-8 -*-
"""ON RECONNAIT LE MESSAGE PAR SON CONTENU, ET PLUS PAR UN NOM DE CLASSE.

CE QUE LE JOURNAL DIT, ET CE QU'IL NE DIT PAS. Sur le vrai Roll20 on lit
« active » et « tchat trouve » ; on ne lit JAMAIS « premier gabarit vu » ni
« premiere carte de des posee ». La carte n'est donc pas construite — et
l'ecouteur d'un bouton qui n'existe pas ne peut evidemment pas repondre. Trois
corrections ont porte sur l'interieur de cette carte : sa cible, son anneau, la
structure de son bouton. Toutes justes, toutes sans effet, parce que le defaut
etait en amont.

TOUT TENAIT A UN NOM DE CLASSE. `.sheet-rolltemplate-default` etait le seul
chemin d'entree. Roll20 a change de moteur — le journal de la partie affiche
« VTT Engine: jumpgate » — et rien n'oblige un moteur neuf a garder les noms de
classe de l'ancien. Un nom de classe n'est pas un contrat.

TROIS NIVEAUX, DU PLUS PRECIS AU PLUS AVEUGLE :
    1. `.sheet-rolltemplate-default`      le chemin connu, garde en premier
    2. `[class*='rolltemplate']`          si le moteur a renomme autour
    3. le bloc le plus PROFOND qui porte notre nom et un jet en ligne —
       sans aucun nom de classe, donc insensible a tout renommage

Le niveau 3 ne peut pas se tromper de message : il exige NOTRE nom dans le texte
ET au moins un resultat de jet. Et il prend le plus profond, jamais un conteneur
qui engloberait tout le tchat.

ET L'ON REGARDE CE QUI ARRIVE, tant qu'aucune carte n'a ete posee : trois
messages, une ligne chacun, avec leurs classes. Des qu'une carte est posee, ce
journal se tait pour toujours — il ne sert qu'a la panne qu'on ne peut pas voir.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

GABARITS = u"""  // ==================================================================
  // RECONNAITRE LE MESSAGE — PAR SON CONTENU, PAS PAR UN NOM DE CLASSE
  // ==================================================================
  // Il n'y avait qu'un chemin d'entrée : `.sheet-rolltemplate-default`. Il a
  // suffi que Roll20 change de moteur — « jumpgate » — pour que la carte cesse
  // d'exister, sans la moindre erreur à lire : pas de gabarit reconnu, pas de
  // carte, pas de bouton, et un écouteur parfaitement sain qui n'a jamais rien
  // à écouter. UN NOM DE CLASSE N'EST PAS UN CONTRAT.
  //
  // On garde le chemin connu en premier — il est le plus précis et le moins
  // cher —, puis on élargit, et le dernier niveau ne nomme plus aucune classe.
  function desGabarits(racine) {
    if (!racine || !racine.querySelectorAll) return [];
    var i, out = [], l;

    // 1. LE CHEMIN CONNU.
    l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) out.push(l[i]);
    if (out.length) return out;

    // 2. LE MOTEUR A PU RENOMMER AUTOUR du mot « rolltemplate ». On exige alors
    //    notre nom ET un jet en ligne : un gabarit étranger ne doit pas entrer.
    l = racine.querySelectorAll("[class*='rolltemplate']:not([" + DES_MARQUE + "])");
    for (i = 0; i < l.length; i++) {
      if (norm(l[i].textContent).indexOf(DES_NOM) >= 0 && desJets(l[i]).length) out.push(l[i]);
    }
    if (out.length) return out;

    // 3. PLUS AUCUN NOM DE CLASSE. Le bloc le plus PROFOND qui porte notre nom
    //    et au moins un résultat de jet. `querySelectorAll` rend l'ordre du
    //    document : le dernier qui satisfait les deux conditions est le plus
    //    profond de sa branche, donc le message et non le tchat entier.
    //
    //    ET SEULEMENT SUR UN PETIT SOUS-ARBRE. Ce niveau lit le texte de CHAQUE
    //    nœud ; sur un message qui arrive, c'est quelques dizaines de nœuds et
    //    cela ne se sent pas. Sur le balayage d'ouverture, qui reçoit tout un
    //    historique de tchat, ce serait des dizaines de milliers — et un gel de
    //    la page à l'entrée en partie. Un message de jet ne fait jamais 400
    //    nœuds ; au-delà, c'est qu'on regarde un conteneur, pas un message.
    l = racine.querySelectorAll("*");
    if (l.length > 400) return out;
    var fond = null;
    for (i = 0; i < l.length; i++) {
      if (l[i].getAttribute(DES_MARQUE)) continue;
      if (norm(l[i].textContent).indexOf(DES_NOM) < 0) continue;
      if (!desJets(l[i]).length) continue;
      fond = l[i];
    }
    if (fond) out.push(fond);
    return out;
  }

  // LES JETS EN LIGNE, eux aussi sans dépendre d'un seul nom. `inlinerollresult`
  // est le nom historique ; on accepte toute classe qui contient « inlineroll »,
  // pour la même raison qu'au-dessus.
  function desJets(tpl) {
    var l = tpl.querySelectorAll(".inlinerollresult");
    return l.length ? l : tpl.querySelectorAll("[class*='inlineroll']");
  }

"""

BALAYE_NEUF = u"""  function desBalaye(racine) {
    if (!racine || !racine.nodeType) return;
    var l = desGabarits(racine), i;
    for (i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); }
    if (!l.length) desRegarde(racine);
  }

  // ON REGARDE CE QUI ARRIVE VRAIMENT, et seulement tant qu'on a échoué.
  // Trois messages, une ligne chacune, avec leurs classes et leur texte. Dès
  // qu'une carte est posée, ce journal se tait définitivement : il ne sert qu'à
  // la panne qu'on ne peut pas voir depuis ici, et le journal de Roll20 est
  // déjà un mur.
  var desRegards = 0;
  function desRegarde(n) {
    if (desPosees || desRegards >= 3 || !n || n.nodeType !== 1) return;
    desRegards++;
    var t = norm(n.textContent).slice(0, 70);
    desDit("message " + desRegards + " NON reconnu — <" + n.tagName.toLowerCase() +
           " class=\\"" + (n.getAttribute("class") || "") + "\\">, " +
           n.querySelectorAll("*").length + " nœuds, « " + t + " »");
  }
"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, u"ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ---- 1. la reconnaissance, posee juste avant le signalement du gabarit
    rem(u"""  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.""",
        GABARITS + u"""  // LE PREMIER GABARIT VU SE SIGNALE, une seule fois.""",
        u"desGabarits et desJets")

    # ---- 2. desBalaye passe par elle, et regarde ce qu'il rate
    rem(u"""  function desBalaye(racine) {
    if (!racine || !racine.querySelectorAll) return;
    var l = racine.querySelectorAll(".sheet-rolltemplate-default:not([" + DES_MARQUE + "])");
    for (var i = 0; i < l.length; i++) { desSignaleGabarit(l[i]); desRhabille(l[i]); }
    // le noeud ajouté PEUT être le gabarit lui-même, pas seulement son parent
    if (racine.classList && racine.classList.contains("sheet-rolltemplate-default")) {
      desSignaleGabarit(racine); desRhabille(racine);
    }
  }""", BALAYE_NEUF, u"desBalaye passe par desGabarits")

    # ---- 3. le noeud ajoute PEUT etre le gabarit lui-meme : desGabarits ne
    #         regarde que les DESCENDANTS, on l'inclut donc lui aussi
    rem(u"""  function desGabarits(racine) {
    if (!racine || !racine.querySelectorAll) return [];
    var i, out = [], l;
""", u"""  function desGabarits(racine) {
    if (!racine || !racine.querySelectorAll) return [];
    var i, out = [], l;

    // LE NŒUD AJOUTÉ PEUT ÊTRE LE GABARIT LUI-MÊME. `querySelectorAll` ne rend
    // que les descendants : sans ce test, un tchat qui insère le gabarit à nu —
    // sans conteneur de message autour — ne serait jamais vu.
    if (racine.matches && !racine.getAttribute(DES_MARQUE) &&
        racine.matches(".sheet-rolltemplate-default, [class*='rolltemplate']") &&
        norm(racine.textContent).indexOf(DES_NOM) >= 0) return [racine];
""", u"le nœud ajouté peut être le gabarit")

    # ---- 4. desConcerne lit les jets par la meme voie
    rem(u"""    var brut = tpl.querySelectorAll(".inlinerollresult");""",
        u"""    var brut = desJets(tpl);""",
        u"desConcerne passe par desJets")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : la reconnaissance ne tient plus a un nom de classe" % mode)
