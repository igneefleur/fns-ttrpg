# -*- coding: utf-8 -*-
"""LE BOUTON DU DE DEVIENT UN BOUTON DU PIED : vide, pose PAR-DESSUS le de.

LE SEUL FAIT QU'ON AIT SUR LE VRAI ROLL20, et il vaut mieux que trois
hypotheses : les boutons du PIED repondent, ceux des DES non. Meme carte, meme
feuille, meme `addEventListener("click")`. La difference n'est donc ni dans le
tchat, ni dans l'ecouteur, ni dans la visibilite — elle est dans ce que le
bouton CONTIENT.

  bouton du pied    <button>re-animer</button>              vide, du texte
  bouton du de      <button><div><div class=owd-d3>…        toute la scene 3D

Le second enferme un sous-arbre `contain: layout style`, un contexte 3D avec
`perspective` et `preserve-3d`, et une dizaine de faces reecrites a chaque image
par le moteur. C'est aussi, accessoirement, un <div> dans un <button>, que le
modele de contenu HTML interdit — invisible tant que personne ne reserialise,
fatal si quelqu'un le fait.

ON SUPPRIME LA DIFFERENCE PLUTOT QUE DE LA CONTOURNER. Le bouton ne contient
plus rien : il devient un carre transparent pose SUR le de, frere et non parent.

    <div class="owd-de-case">          position: relative
      <div class="owd-de">…le de…</div>
      <button class="owd-de-choix">    absolu, 2 rayons de cote, centre
    </div>

Il est alors, structurellement, exactement le bouton du pied — vide, sans
contenu transforme, sans contexte 3D. Et il est PAR-DESSUS : dernier enfant
positionne, donc dernier peint et premier touche.

DEUX BENEFICES EN PRIME. L'anneau se dessine desormais sur le bouton lui-meme,
qui est au-dessus du de — plus besoin du `::after`. Et le carre de deux rayons
est la boite de la sphere circonscrite : quelle que soit la rotation, le solide
y tient, donc on clique le de partout ou on le voit.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

VIEUX = u"""      // ON CHOISIT LES DÉS EN CLIQUANT DESSUS, et le dé lui-même est le bouton :
      // c'est la plus grande cible de la carte, et la seule qui désigne sans
      // ambiguïté celui qu'on vise. Une case à cocher posée à côté aurait
      // demandé de viser deux fois — le dé pour le lire, la case pour le
      // prendre.
      // UN <button aria-pressed> et non une case : ce n'est pas un formulaire
      // qu'on soumet, c'est un état qu'on bascule, et `aria-pressed` le dit
      // exactement. Le dé non relançable, lui, reste un simple <div> : un bouton
      // qui refuse tous les clics est un piège, pas une commande.
      if (liste[i].relancable) {
        var b = el("button", "owd-de-choix");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("title", "Cliquer pour relancer ce dé ; recliquer pour le garder.");
        b.appendChild(de.noeud);
        // LE MÊME MOTIF QUE LES BOUTONS DU PIED : un écouteur sur le bouton.
        // La fermeture garde le rang du dé ; c'est la forme la plus simple, et
        // c'est celle dont on sait qu'elle répond dans le tchat de Roll20.
        (function (b2, k) {"""

NEUF = u"""      // ON CHOISIT LES DÉS EN CLIQUANT DESSUS, et c'est la plus grande cible de
      // la carte — la seule qui désigne sans ambiguïté celui qu'on vise. Une
      // case à cocher posée à côté aurait demandé de viser deux fois : le dé
      // pour le lire, la case pour le prendre.
      //
      // MAIS LE BOUTON NE CONTIENT PAS LE DÉ, IL SE POSE DESSUS — et c'est le
      // point qui a coûté le plus cher de toute cette carte.
      //
      // LE SEUL FAIT DONT ON DISPOSE SUR LE VRAI ROLL20 : les boutons du PIED
      // répondent, ceux des dés non. Même carte, même feuille de style, même
      // `addEventListener("click")`. La différence n'était donc ni dans le
      // tchat, ni dans l'écouteur, ni dans l'anneau — elle était dans ce que le
      // bouton CONTENAIT. Celui du pied ne porte que du texte ; celui d'un dé
      // enfermait toute la scène : un sous-arbre `contain: layout style`, un
      // contexte 3D avec sa perspective, et une dizaine de faces réécrites à
      // chaque image. C'était aussi un <div> dans un <button>, que le modèle de
      // contenu HTML interdit — sans conséquence tant que personne ne
      // resérialise le message, fatal le jour où quelqu'un le fait.
      //
      // ON SUPPRIME LA DIFFÉRENCE AU LIEU DE LA CONTOURNER. Le bouton devient
      // un carré transparent, VIDE, frère du dé et posé par-dessus lui. Il est
      // alors structurellement le bouton du pied, dont on SAIT qu'il répond.
      // Sa taille est celle de la sphère circonscrite — deux rayons de côté,
      // centrée sur le centre du solide : quelle que soit la rotation, le dé y
      // tient tout entier, donc on le clique partout où on le voit.
      //
      // UN <button aria-pressed> et non une case : ce n'est pas un formulaire
      // qu'on soumet, c'est un état qu'on bascule. Le dé non relançable, lui,
      // n'en reçoit aucun : un bouton qui refuse tous les clics est un piège.
      if (liste[i].relancable) {
        var etui = el("div", "owd-de-case");
        etui.appendChild(de.noeud);
        var b = el("button", "owd-de-choix");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("title", "Cliquer pour relancer ce dé ; recliquer pour le garder.");
        // le bouton est VIDE : il lui faut donc un nom dit à voix haute
        b.setAttribute("aria-label", "dé " + (i + 1) + " sur " + liste.length +
                       ", d" + liste[i].taille + ", valeur " + liste[i].valeur);
        // deux rayons de côté, écrits ici parce que c'est ici qu'on connaît le
        // rayon ; la feuille de style, elle, ne peut pas le deviner
        b.style.width = (2 * DE_RAYON) + "px";
        b.style.height = (2 * DE_RAYON) + "px";
        etui.appendChild(b);
        (function (b2, k) {"""

FIN_VIEUX = u"""        })(b, choisis.length - 1);
        choix.push(b);
        piste.appendChild(b);"""

FIN_NEUF = u"""        })(b, choisis.length - 1);
        choix.push(b);
        piste.appendChild(etui);"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()
    assert s.count(VIEUX) == 1, u"ARRET -- le bloc de la piste (%s)" % mode
    s = s.replace(VIEUX, NEUF)
    assert s.count(FIN_VIEUX) == 1, u"ARRET -- la pose dans la piste (%s)" % mode
    s = s.replace(FIN_VIEUX, FIN_NEUF)
    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : le bouton se pose sur le dé au lieu de l'enfermer" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()

i = t.index(u".owd-de-choix {")
j = t.index(u"/* RELANCER : la seule commande de la carte qui ÉCRIVE au tchat")
t = t[:i] + u"""/* L'ÉTUI TIENT LE DÉ ET SON BOUTON CÔTE À CÔTE, l'un sur l'autre. Il a la
   boîte de la scène ; le bouton, lui, déborde en haut et en bas jusqu'à la
   sphère circonscrite, et c'est voulu — le dé aussi déborde. */
.owd-de-case {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  align-items: flex-end;
}

/* LE BOUTON EST VIDE ET SE POSE SUR LE DÉ. Voir le long commentaire du côté du
   script : il enfermait la scène 3D, et c'est la seule chose qui le distinguait
   des boutons du pied, dont on sait qu'ils répondent dans Roll20. Vide, il leur
   est désormais identique.
   IL EST AU-DESSUS : dernier enfant positionné de l'étui, donc dernier peint et
   premier touché par le hit-test. Sa taille est écrite par le script — deux
   rayons —, la feuille ne pouvant pas la deviner. */
.owd-de-choix {
  position: absolute;
  left: 50%; top: 50%;
  transform: translate(-50%, -50%);
  padding: 0; border: 0; background: transparent;
  border-radius: 12px; cursor: pointer;
  transition: box-shadow .12s, background-color .12s;
}
.owd-de-choix:focus-visible { outline: 2px solid var(--vert); outline-offset: 2px; }

/* L'ANNEAU SE DESSINE SUR LE BOUTON, qui est maintenant PAR-DESSUS le dé — il
   était sous lui tant que le dé était son enfant, une `box-shadow` se peignant
   avec le fond, donc avant le contenu. On le trace en `inset` : le bouton a la
   taille du dé, un anneau extérieur mordrait sur le voisin.
   LE SURVOL EXISTE AUSSI, et il manquait : les boutons du pied ont l'air de
   boutons, un dé n'a l'air que d'un dé. Rien ne disait qu'il se clique. */
.owd-de-choix:hover { box-shadow: inset 0 0 0 2px rgb(70 84 59 / .40); }
.owd-de-choix[aria-pressed="true"] {
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 3px rgb(70 84 59 / .22);
  background-color: rgb(70 84 59 / .12);
}
.owd-des.owd-nuit .owd-de-choix:hover { box-shadow: inset 0 0 0 2px rgb(255 255 255 / .34); }
.owd-des.owd-nuit .owd-de-choix[aria-pressed="true"] {
  box-shadow: inset 0 0 0 2px var(--vert), 0 0 0 3px rgb(255 255 255 / .14);
  background-color: rgb(255 255 255 / .08);
}

""" + t[j:]

a2 = u"  .owd-de-choix, .owd-de-choix::after { transition: none !important; }"
b2 = u"  .owd-de-choix { transition: none !important; }"
assert t.count(a2) == 1, u"ARRET -- moins de mouvement"
t = t.replace(a2, b2)

io.open(G, "w", encoding="utf-8", newline="").write(t)
print(u"  overlay.css : l'étui, le bouton vide, l'anneau au-dessus")
