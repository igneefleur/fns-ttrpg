# -*- coding: utf-8 -*-
"""RETOUR A LA CARTE TOLERANTE — l'inverse exact de p-strict, plus le retrait de
p-boite.

CE QUI EST DEFAIT, ET POURQUOI. p-strict avait fondu DEUX lectures en une seule,
stricte : celle qui sert a DESSINER un de et celle qui sert a le RELANCER. La
consequence n'etait pas une carte plus severe, c'etait une carte ABSENTE — un
seul jet illisible, et `desConcerne` refusait le message ENTIER. Dans une page
qu'on ne peut pas ouvrir, une lecture qui rate ne se voit alors pas : elle
s'ecrit « rien ne se passe ».

LES DEUX LECTURES N'ONT PAS LE MEME DROIT A L'ERREUR, et c'est tout le sujet :
  - DESSINER est indulgent. Se tromper de solide n'affirme rien de faux : le
    CHIFFRE vient de Roll20 et reste vrai. Un d6 par defaut est lisible.
  - RELANCER est strict. Recomposer une commande a partir d'une lecture
    approximative remplacerait un total par un de unique sans que personne ne le
    voie. Ce qu'on ne sait pas recomposer ne se selectionne pas.

Une carte qui se pose toujours, quitte a dessiner un jeton, vaut mieux qu'une
carte qui s'abstient des qu'elle doute.

CE QUI EST GARDE : le moteur 3D, les couleurs, l'etiquette collee, le pied a
trois commandes, la selection des des, l'ecriture [[0dX+V]] du de tenu — et le
journal de p-diagnostic, qui ne change aucun comportement et reste la seule
lampe allumee dans une page qu'on ne peut pas ouvrir.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

LECTEUR = u"""  // ==================================================================
  // DEUX LECTURES, ET ELLES N'ONT PAS LE MÊME DROIT À L'ERREUR
  // ==================================================================
  // DESSINER est indulgent : on cherche « NdM » n'importe où dans l'infobulle,
  // et à défaut on prend six faces. Se tromper de solide n'affirme rien de faux
  // — le CHIFFRE affiché vient de Roll20 et reste exact, et c'est lui qu'on lit.
  //
  // RELANCER est strict : recomposer une commande de jet à partir d'une lecture
  // approximative remplacerait un total par un dé unique sans que personne ne le
  // voie. Un jet qu'on ne sait pas recomposer n'est simplement pas
  // sélectionnable — il s'affiche, il ne se relance pas.
  //
  // C'EST LA LEÇON LA PLUS CHÈREMENT PAYÉE DE CE FICHIER. Les deux lectures ont
  // été fondues en une seule, stricte, au nom de la rigueur ; le résultat n'a pas
  // été une carte plus sévère mais une carte ABSENTE, car le moindre jet illisible
  // refusait le message entier. Et dans une page qu'on ne peut pas ouvrir, une
  // lecture qui rate ne se voit pas : elle s'écrit « rien ne se passe ».

  // L'EXPRESSION D'UN JET, NETTOYÉE. L'infobulle de Roll20 dit « Rolling 1d8 = 4 »,
  // ou « Rolling 0d8+7 = 7 » pour un dé tenu. On garde ce qui précède le « = ».
  // LE PRÉFIXE EST RETIRÉ SANS ÊTRE NOMMÉ : un mot de lettres en tête s'en va,
  // quel qu'il soit. Écrire « Rolling » en toutes lettres, c'était parier sur la
  // langue de l'interface et sur le mot que Roll20 emploie cette année.
  function desExpr(detail) {
    var t = String(detail || "").replace(/^[A-Za-zÀ-ÿ]+\\s+/, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }

  // CE DÉ PEUT-IL ÊTRE RELANCÉ SEUL ? Il faut pour cela savoir le RECOMPOSER, et
  // on ne le sait que de deux formes :
  //     « 1d8 », « d8 »   un dé simple, qu'on relance à l'identique ;
  //     « 0d8+7 »         un dé TENU à sa valeur par une relance précédente,
  //                       qu'on peut donc relancer pour de bon cette fois.
  // Tout le reste — « 2d6 », « 1d6+2 », « 4d6kh3 » — rend zéro : le dé s'affiche,
  // mais il n'offre pas de case à cocher.
  var RE_SIMPLE = /^(?:1)?d(\\d{1,3})$/i;
  var RE_TENU = /^0d(\\d{1,3})\\+(\\d+)$/i;
  function desRelancable(detail) {
    var e = desExpr(detail);
    var m = RE_SIMPLE.exec(e) || RE_TENU.exec(e);
    return m ? parseInt(m[1], 10) : 0;
  }

  // LA TAILLE POUR LE DESSIN, et elle ne renonce jamais. Le premier « NdM »
  // rencontré donne le solide ; à défaut, six faces. Ce défaut n'est pas un
  // aveu de paresse : il vaut mieux un d6 portant le bon chiffre qu'un blanc.
  function desTaille(detail) {
    var m = /(\\d*)\\s*d\\s*(\\d{1,3})/i.exec(String(detail || ""));
    var n = m ? parseInt(m[2], 10) : 0;
    return n >= 2 ? n : 6;
  }
"""

CONCERNE = u"""    var brut = tpl.querySelectorAll(".inlinerollresult");
    var out = [];
    for (var i = 0; i < brut.length; i++) {
      var v = desValeur(brut[i]);
      if (v === null) continue;       // un jet illisible est sauté, pas fatal
      var det = brut[i].getAttribute("title") || "";
      out.push({ valeur: v, detail: det, taille: desTaille(det),
                 relancable: desRelancable(det) });
    }
"""

FACE = u"""  // LE DÉ D'UN JET, ET IL SORT TOUJOURS QUELQUE CHOSE. Quand le moteur sait
  // dessiner le solide, c'est un vrai dé qui roule. Quand il ne sait pas — un
  // d100, une somme, une taille qu'aucun des six solides ne porte —, c'est un
  // JETON : une pastille ronde avec le chiffre. Le chiffre est ce qui compte,
  // et il est juste dans les deux cas.
  function desFace(d, rang, lot) {
    var fait = null;
    try {
      if (window.OwdDes3d && window.OwdDes3d.connait(d.taille, d.valeur)) {
        fait = window.OwdDes3d.creer(d.taille, d.valeur, rang, DE_RAYON, lot,
                                     nuitEffective());
      }
    } catch (e) {}
    var boite = el("div", "owd-de");
    if (d.valeur >= d.taille) boite.classList.add("owd-de-haut");
    if (d.valeur <= 1) boite.classList.add("owd-de-bas");
    if (fait) {
      if (d.detail) fait.noeud.setAttribute("title", d.detail);
      boite.appendChild(fait.noeud);
      return { noeud: boite, rejoue: fait.rejoue };
    }
    var jeton = el("div", "owd-jeton", String(d.valeur));
    if (d.detail) jeton.setAttribute("title", d.detail);
    boite.appendChild(jeton);
    return { noeud: boite, rejoue: function () {} };
  }

"""

POSE_SIMPLE = u"""  function poseDes() {
    if (desObs) return;
    var boite = desBoite();
    if (!boite) return;
    desBalaye(boite);   // les messages DÉJÀ là (rechargement en cours de partie)
    try {
      desObs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var aj = muts[i].addedNodes;
          for (var j = 0; j < aj.length; j++) {
            if (aj[j].nodeType === 1) desBalaye(aj[j]);
          }
        }
      });
      desObs.observe(boite, { childList: true, subtree: true });
    } catch (e) {}
  }
"""

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, u"ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    def coupe(deb, fin, neuf, nom):
        global s
        assert s.count(deb) == 1 and s.count(fin) == 1, u"ARRET -- %s (%s)" % (nom, mode)
        i = s.index(deb)
        j = s.index(fin, i)
        s = s[:i] + neuf + s[j:]

    # -------------------------------------------------- 1. les deux lectures
    coupe(u"  // ==================================================================\n"
          u"  // LE CONTRAT, ET IL EST ÉTROIT À DESSEIN",
          u"  // Le gabarit porte-t-il NOS dés d'action ?",
          LECTEUR + u"\n", u"les deux lectures")

    # -------------------------------------------------- 2. plus de tout-ou-rien
    # L'ANCRE DE FIN EST LA LIGNE DE RETOUR DE `desConcerne`, ET PAS AU-DELÀ.
    # Viser le commentaire suivant du fichier avait paru commode : il se trouve
    # 250 lignes plus bas, et la coupe emportait `desFace` et toute la carte.
    # L'assert l'a dit avant l'écriture — c'est exactement à ça qu'il sert.
    coupe(u"    var moteur = window.OwdDes3d;\n    if (!moteur) return null;",
          u"    return out.length ? out : null;",
          CONCERNE, u"desConcerne redevient tolérant")

    # -------------------------------------------------- 3. le jeton revient
    coupe(u"  // LE DÉ D'UN JET.", u"  function desCarte(liste) {",
          FACE, u"desFace retrouve son repli")

    # -------------------------------------------------- 4. la piste
    rem(u"""      var de = desFace(liste[i], i, lot);
      if (!de) continue;              /* ne peut arriver : le contrat l'a exclu */
      rejeux.push(de.rejoue);""",
        u"""      var de = desFace(liste[i], i, lot);
      rejeux.push(de.rejoue);""",
        u"la piste n'a plus de dé absent à craindre")

    rem(u"""      {
        var b = el("button", "owd-de-choix");""",
        u"""      if (liste[i].relancable) {
        var b = el("button", "owd-de-choix");""",
        u"seul un dé recomposable se coche")

    rem(u"""        piste.appendChild(b);
      }""",
        u"""        piste.appendChild(b);
      } else {
        // pas de case à cocher : ce jet-là, on sait l'afficher mais pas le refaire
        piste.appendChild(de.noeud);
      }""",
        u"le non-recomposable s'affiche sans bouton")

    # -------------------------------------------------- 5. la commande
    rem(u"""        if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
        else bouts.push("[[0d" + liste[k].taille + "+" + liste[k].valeur + "]]");""",
        u"""        if (choisis[k]) bouts.push("[[1d" + liste[k].relancable + "]]");
        else bouts.push("[[0d" + (liste[k].relancable || liste[k].taille) +
                        "+" + liste[k].valeur + "]]");""",
        u"la commande lit la taille RECOMPOSABLE")

    # -------------------------------------------------- 6. p-boite s'en va
    coupe(u"  function poseDes() {", u"  // Le tchat n'existe pas forcément",
          POSE_SIMPLE + u"\n", u"la surveillance de boîte, retirée")
    rem(u"""  var desVues = 0;                      // mouvements recus dans la boite observee
  var desBoiteObs = null;               // la boite qu'on observe en ce moment
  var desLargi = false;                 // a-t-on deja elargi au document entier ?
""", u"", u"l'état de la surveillance, retiré")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print(u"  %s : la carte redevient tolérante" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()
a = u"""/* LE JETON A DISPARU AVEC LE LECTEUR PERMISSIF. Il affichait, sous forme de
   pastille ronde portant son chiffre, ce que la carte ne savait pas dessiner —
   une somme, un jet modifié, un d100. Le contrat ne laisse plus rien passer de
   tel : ou bien les six solides, ou bien le message reste celui de Roll20. */
"""
b = u"""/* LE JETON : ce que la carte ne sait pas dessiner s'affiche QUAND MÊME, en
   pastille ronde portant son chiffre — une somme, un jet modifié, un d100. Il
   n'anime pas et ne se coche pas ; il ne prétend à rien d'autre qu'à montrer le
   résultat, qui lui est exact. Il vaut mieux qu'un blanc : sans lui, un seul jet
   inconnu au milieu de cinq d8 faisait disparaître la carte entière. */
.owd-jeton {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-family: inherit; font-size: 17px; font-weight: 700;
  color: var(--ink); background: var(--line-2);
  border: 1px solid var(--line-2);
  font-variant-numeric: tabular-nums;
}
"""
assert t.count(a) == 1, u"ARRET -- le jeton (CSS)"
io.open(G, "w", encoding="utf-8", newline="").write(t.replace(a, b))
print(u"  overlay.css : le jeton revient")
