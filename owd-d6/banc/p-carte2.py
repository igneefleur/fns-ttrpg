# -*- coding: utf-8 -*-
"""L'etiquette se colle, et « detail Roll20 » devient un bouton de la carte."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ---- 1. « 1 d20 » devient « 1d20 » -----------------------------------
    rem(u"""    // L'ÉTIQUETTE DIT CE QU'ON A VRAIMENT LANCÉ, dé par dé : « 3 d6 · 1 d4 »
    // plutôt qu'un « 4 d6 » qui serait faux dès qu'un jet mélange les dés.""",
        u"""    // L'ÉTIQUETTE DIT CE QU'ON A VRAIMENT LANCÉ, dé par dé : « 3d6 · 1d4 »
    // plutôt qu'un « 4d6 » qui serait faux dès qu'un jet mélange les dés.
    // COLLÉ, sans espace entre le compte et le dé : « 1d20 » est la notation du
    // jet telle qu'on l'écrit à la table et telle que Roll20 la lit ; « 1 d20 »
    // n'est la notation de personne, et fait lire deux mots là où il n'y a
    // qu'une seule chose.""",
        u"le commentaire de l'étiquette")
    rem(u"""    for (i = 0; i < ordre.length; i++) bouts.push(compte[ordre[i]] + " d" + ordre[i]);""",
        u"""    for (i = 0; i < ordre.length; i++) bouts.push(compte[ordre[i]] + "d" + ordre[i]);""",
        u"l'étiquette colle le compte au dé")

    # ---- 2. le bouton de détail, dans le pied de la carte ----------------
    rem(u"""    var rej = el("button", "owd-des-rejouer", "re-animer");
    rej.type = "button";
    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    rej.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      for (var k = 0; k < rejeux.length; k++) rejeux[k]();
    });
    pied.appendChild(rej);
    carte.appendChild(pied);
    return carte;
  }""",
        u"""    var rej = el("button", "owd-des-rejouer", "re-animer");
    rej.type = "button";
    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    rej.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      for (var k = 0; k < rejeux.length; k++) rejeux[k]();
    });
    pied.appendChild(rej);

    // LE DÉTAIL DE ROLL20, PAR UN BOUTON DE LA CARTE. Le message d'origine était
    // replié dans un <details> posé SOUS la carte, avec son propre libellé : deux
    // commandes, deux endroits, deux styles, pour une carte qui n'en demande
    // qu'un. Le bouton rejoint donc « re-animer » dans le pied, et le <details>
    // devient une simple boîte que ce bouton montre ou cache.
    // C'est `desRhabille` qui les marie : lui seul a les deux sous la main.
    var det = el("button", "owd-des-rejouer owd-des-detail", "détail Roll20");
    det.type = "button";
    det.setAttribute("aria-expanded", "false");
    det.setAttribute("title", "Montre le message que Roll20 a réellement écrit.");
    pied.appendChild(det);

    carte.appendChild(pied);
    return { noeud: carte, detail: det };
  }""",
        u"le pied porte le bouton de détail")

    # ---- 3. desRhabille marie les deux ----------------------------------
    rem(u"""      var hote = el("div", "owd-des-hote");
      hote.appendChild(desCarte(liste));
      var repli = document.createElement("details");
      repli.className = "owd-des-repli";
      var res = document.createElement("summary");
      res.textContent = "détail Roll20";
      repli.appendChild(res);
      // le gabarit d'origine est DÉPLACÉ, jamais recopié : une copie se
      // désynchroniserait d'une éventuelle mise à jour de Roll20
      tpl.parentNode.insertBefore(hote, tpl);
      repli.appendChild(tpl);
      hote.appendChild(repli);
      return true;""",
        u"""      var hote = el("div", "owd-des-hote");
      var fait = desCarte(liste);
      hote.appendChild(fait.noeud);

      // LE REPLI N'EST PLUS UN <details>, C'EST UNE BOÎTE QU'UN BOUTON MONTRE.
      // Un <details> apporte son propre <summary> — donc un second libellé, une
      // seconde commande, un second style — là où la carte en a déjà un dans son
      // pied. Cacher ce <summary> aurait laissé un élément interactif invisible,
      // ce qui est pire que pas d'élément du tout. Une boîte et `hidden` disent
      // exactement la même chose, et `aria-expanded` sur le bouton porte l'état
      // aux lecteurs d'écran, ce que le <summary> caché ne faisait plus.
      var repli = el("div", "owd-des-repli");
      repli.hidden = true;
      repli.id = "owd-des-repli-" + (++desCompteur);
      fait.detail.setAttribute("aria-controls", repli.id);
      fait.detail.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        repli.hidden = !repli.hidden;
        fait.detail.setAttribute("aria-expanded", repli.hidden ? "false" : "true");
      });

      // le gabarit d'origine est DÉPLACÉ, jamais recopié : une copie se
      // désynchroniserait d'une éventuelle mise à jour de Roll20
      tpl.parentNode.insertBefore(hote, tpl);
      repli.appendChild(tpl);
      hote.appendChild(repli);
      return true;""",
        u"le repli devient une boîte pilotée par le bouton")

    rem(u"""  var DES_NOM = "owd action dice";      // ce que {{name=…}} doit dire, normalisé""",
        u"""  var DES_NOM = "owd action dice";      // ce que {{name=…}} doit dire, normalisé
  var desCompteur = 0;                  // pour donner un id unique à chaque repli""",
        u"le compteur des replis")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : étiquette collée, détail en bouton" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()
a = u"""/* le message d'origine, replié : on peut toujours vérifier un jet contesté */
.owd-des-repli { margin-top: 5px; }
.owd-des-repli > summary {
  cursor: pointer; font-size: 10px; color: var(--ink-2);
  list-style: none; opacity: .7;
}
.owd-des-repli > summary:hover { opacity: 1; }
.owd-des-repli > summary::-webkit-details-marker { display: none; }"""
b = u"""/* LE MESSAGE D'ORIGINE, CACHÉ MAIS PRÉSENT : on peut toujours vérifier un jet
   contesté, et le jour où cette réécriture se trompera, l'original sera là pour
   le dire. Ce n'est plus un <details> avec son propre libellé — c'est une boîte
   que le bouton « détail Roll20 » du pied de carte montre ou cache. */
.owd-des-repli { margin-top: 5px; }
.owd-des-repli[hidden] { display: none; }

/* Le bouton de détail porte le même habit que « re-animer » — ce sont deux
   commandes de même rang, dans le même pied. Seule sa couleur d'accent diffère,
   pour que l'œil ne les confonde pas au moment de cliquer. */
.owd-des-detail:hover { border-color: var(--ink-2); color: var(--ink); }
.owd-des-detail[aria-expanded="true"] {
  opacity: 1; border-color: var(--ink-2); color: var(--ink);
}"""
assert t.count(a) == 1, "ancre CSS du repli"
io.open(G, "w", encoding="utf-8", newline="").write(t.replace(a, b))
print("  overlay.css : le repli se cache, le bouton s'habille")
