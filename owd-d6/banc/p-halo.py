# -*- coding: utf-8 -*-
"""LE DECOR PASSE SOUS LE DE, ET LA RELANCE DECOCHE.

1. LE HALO RONGEAIT LE DE. L'anneau etait dessine sur le BOUTON, qui doit rester
   au-dessus — c'est cette position qui a fini par rendre le clic possible. Mais
   un decor pose au-dessus mange le dessin qu'il entoure : le de passait derriere
   son propre surlignage.

   ON SEPARE DONC LES DEUX ROLES, qui n'ont aucune raison de tenir sur le meme
   element :

       <div class="owd-de-case">
         <div class="owd-de-halo">     le DECOR, sous le de
         <div class="owd-de">…         le de
         <button class="owd-de-choix"> la CIBLE, transparente, au-dessus

   Le halo vient en premier dans l'arbre, donc il est peint en premier, donc le
   de passe par-dessus. Le bouton vient en dernier : il ne montre rien mais il
   recoit tout. Chacun a un seul role, et aucun ne gene l'autre.

   L'ETAT VOYAGE PAR UNE CLASSE SUR L'ETUI, pas par `:has()`. Le survol se prend
   deja sur l'etui — `:hover` remonte a tous les ancetres de l'element survole,
   et le bouton est un enfant de l'etui —, et la selection est ecrite par le
   script, qui la connait de toute facon. Aucune dependance a une regle CSS
   recente pour quelque chose d'aussi simple.

2. LA RELANCE DECOCHE. Les des choisis restaient coches apres l'envoi, sur une
   carte qui ne les concerne plus : le message suivant est une carte NEUVE, et
   celle-ci n'est plus qu'un historique. Laisser un anneau allume dessus laissait
   croire qu'un choix y attendait encore.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, u"ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ---------------------------------------------- 1. le halo, sous le dé
    rem(u"""        var etui = el("div", "owd-de-case");
        etui.appendChild(de.noeud);
        var b = el("button", "owd-de-choix");""",
        u"""        var etui = el("div", "owd-de-case");
        // LE DÉCOR D'ABORD, ET C'EST TOUT L'INTÉRÊT : premier dans l'arbre donc
        // premier peint, il passe SOUS le dé au lieu de le ronger. Le bouton,
        // lui, reste au-dessus — mais il ne montre plus rien.
        etui.appendChild(el("div", "owd-de-halo"));
        etui.appendChild(de.noeud);
        var b = el("button", "owd-de-choix");""",
        u"le halo entre dans l'étui")

    rem(u"""            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();""",
        u"""            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            // l'état sur l'ÉTUI : c'est lui qui porte le halo, et le halo est
            // le frère du bouton, qu'aucun sélecteur simple ne saurait viser
            // depuis lui.
            etui2.classList.toggle("owd-choisi", choisis[k]);
            majRelance();""",
        u"l'étui porte l'état")

    rem(u"""        })(b, choisis.length - 1);""",
        u"""        })(b, choisis.length - 1, etui);""",
        u"l'étui est passé à la fermeture")
    rem(u"""        (function (b2, k) {""",
        u"""        (function (b2, k, etui2) {""",
        u"la fermeture reçoit l'étui")

    # ---------------------------------------------- 2. la relance décoche
    rem(u"""      desDit("relance : " + bouts.join(""));
      sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                 bouts.join("") + "}}");
    });""",
        u"""      desDit("relance : " + bouts.join(""));
      sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                 bouts.join("") + "}}");

      // ON DÉCOCHE TOUT, LA COMMANDE PARTIE. Le jet suivant arrive dans une
      // carte NEUVE ; celle-ci n'est plus qu'un historique, et un anneau resté
      // allumé dessus laisserait croire qu'un choix y attend encore. Le geste
      // est fini : la carte doit le montrer.
      for (k = 0; k < choisis.length; k++) {
        choisis[k] = false;
        if (choix[k]) {
          choix[k].setAttribute("aria-pressed", "false");
          if (choix[k].parentNode) choix[k].parentNode.classList.remove("owd-choisi");
        }
      }
      majRelance();
    });""",
        u"la relance décoche")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : halo sous le dé, et la relance décoche" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()

i = t.index(u"/* LE BOUTON EST VIDE ET SE POSE SUR LE DÉ.")
j = t.index(u"/* RELANCER : la seule commande de la carte qui ÉCRIVE au tchat")
t = t[:i] + u"""/* LE BOUTON EST VIDE, SE POSE SUR LE DÉ, ET NE MONTRE RIEN.
   Il enfermait la scène 3D — sous-arbre `contain: layout`, contexte 3D, faces
   réécrites à chaque image —, et c'était la seule chose qui le distinguait des
   boutons du pied, dont on sait qu'ils répondent dans Roll20. Vide, il leur est
   identique.
   IL EST AU-DESSUS : dernier enfant positionné de l'étui, donc dernier peint et
   premier touché par le hit-test. Sa taille est écrite par le script — deux
   rayons, la boîte de la sphère circonscrite —, la feuille ne pouvant pas la
   deviner.
   MAIS IL NE PORTE PLUS AUCUN DÉCOR. Un anneau dessiné là se peint PAR-DESSUS
   le dé et le ronge. Le décor est descendu sur `.owd-de-halo`, plus bas. */
.owd-de-choix {
  position: absolute;
  left: 50%; top: 50%;
  transform: translate(-50%, -50%);
  padding: 0; border: 0; background: transparent;
  cursor: pointer;
}
.owd-de-choix:focus-visible { outline: 2px solid var(--vert); outline-offset: 2px; }

/* LE HALO — LE DÉCOR, ET IL PASSE SOUS LE DÉ.
   Premier enfant de l'étui, donc premier peint : le dé se dessine par-dessus et
   garde ses arêtes. Il occupe le même carré que la cible du clic — deux rayons,
   la sphère circonscrite —, si bien que ce qu'on voit s'allumer est exactement
   ce qu'on peut cliquer.
   L'ÉTAT VIENT DE L'ÉTUI, pas du bouton : `:hover` remonte à tous les ancêtres
   de l'élément survolé, et la classe de sélection est posée par le script. Un
   frère ne se sélectionne pas depuis un frère sans `:has()`, et il n'y a aucune
   raison d'en dépendre pour si peu. */
.owd-de-halo {
  position: absolute;
  left: 50%; top: 50%;
  width: 46px; height: 46px;          /* deux rayons — voir DE_RAYON */
  transform: translate(-50%, -50%);
  border-radius: 14px;
  background: transparent;
  transition: background-color .14s, box-shadow .14s;
  pointer-events: none;               /* le clic appartient au bouton */
}
.owd-de-case:hover .owd-de-halo {
  background: rgb(70 84 59 / .09);
  box-shadow: inset 0 0 0 1px rgb(70 84 59 / .28);
}
.owd-de-case.owd-choisi .owd-de-halo {
  background: rgb(70 84 59 / .15);
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 4px rgb(70 84 59 / .13);
}
.owd-des.owd-nuit .owd-de-case:hover .owd-de-halo {
  background: rgb(255 255 255 / .07);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .22);
}
.owd-des.owd-nuit .owd-de-case.owd-choisi .owd-de-halo {
  background: rgb(255 255 255 / .11);
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 4px rgb(255 255 255 / .10);
}

""" + t[j:]

a2 = u"  .owd-de-choix { transition: none !important; }"
b2 = u"  .owd-de-halo { transition: none !important; }"
assert t.count(a2) == 1, u"ARRET -- moins de mouvement"
t = t.replace(a2, b2)

io.open(G, "w", encoding="utf-8", newline="").write(t)
print(u"  overlay.css : le halo sous le dé, le bouton sans décor")
