# -*- coding: utf-8 -*-
"""Un seul contrat : [[1dX]], [[dX]], [[1dX*0+V]]. Tout le reste s'en va."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ---------------------------------------- 1. le lecteur, seul et strict
    rem(u"""  // L'EXPRESSION D'UN JET, NETTOYÉE. L'infobulle de Roll20 dit « Rolling 1d8 = 4 »
  // ou, pour un calcul, « Rolling 1d8*0+7 = (5)*0+7 ». Ce qui nous intéresse est
  // ce qui précède le « = » : la formule telle que le joueur l'a écrite.
  function desExpr(detail) {
    var t = String(detail || "").replace(/^\\s*rolling\\s+/i, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }

  // CE DÉ PEUT-IL ÊTRE RELANCÉ SEUL ? Il faut pour cela savoir le RECOMPOSER, et
  // on ne le sait que de deux formes :
  //   « 1d8 » ou « d8 »   — un dé simple, qu'on relance à l'identique ;
  //   « 1d8*0+7 »         — un dé TENU par une relance précédente (voir plus bas),
  //                         qu'on peut donc relancer pour de bon cette fois.
  // Tout le reste — « 2d6 », « 1d6+2 », « 1d100 » — est refusé : une somme ou un
  // jet modifié ne se relance pas dé par dé, et prétendre le contraire
  // remplacerait un total par un seul dé sans que personne ne le voie.
  var RE_SIMPLE = /^(?:1)?d(\\d{1,3})$/i;
  var RE_TENU = /^(?:1)?d(\\d{1,3})\\*0\\+(\\d+)$/i;
  function desRelancable(detail) {
    var e = desExpr(detail);
    var m = RE_SIMPLE.exec(e) || RE_TENU.exec(e);
    return m ? parseInt(m[1], 10) : 0;
  }

  function desTaille(detail) {
    var m = /(\\d*)\\s*d\\s*(\\d{1,3})/i.exec(String(detail || ""));
    var n = m ? parseInt(m[2], 10) : 0;
    return n >= 2 ? n : 6;
  }
""",
u"""  // ==================================================================
  // LE CONTRAT, ET IL EST ÉTROIT À DESSEIN
  // ==================================================================
  // Cette carte ne connaît que TROIS formes de jet, et rien d'autre :
  //
  //     [[1d8]]        un dé, écrit avec son compte
  //     [[d8]]         le même, écrit sans
  //     [[1d8*0+7]]    un dé TENU à sa valeur par une relance (voir plus bas)
  //
  // TOUT LE RESTE EST REFUSÉ, et le message reste alors tel que Roll20 l'a
  // écrit. Ni somme (« 2d6 »), ni modificateur (« 1d6+2 »), ni sélection
  // (« 4d6kh3 »), ni formule d'aucune sorte. Il y avait pour cela un lecteur
  // permissif — il cherchait « NdM » n'importe où dans l'infobulle et se rabattait
  // sur six faces quand il ne trouvait rien — et un JETON rond pour afficher ce
  // qu'il ne savait pas dessiner. Les deux ont été retirés.
  //
  // POURQUOI C'EST MIEUX, ET PAS SEULEMENT PLUS SIMPLE. Le lecteur permissif
  // MENTAIT : « [[1d6+2]] » qui sort 5 se dessinait en d6 portant un 5, alors que
  // le dé avait fait 3 — une face que personne n'avait lancée, affirmée par une
  // carte qui a l'air de savoir. Un contrat étroit ne peut pas mentir : ou bien
  // il reconnaît le jet et le dessine exactement, ou bien il ne touche à rien et
  // Roll20 affiche le sien, complet et vrai.
  //
  // CE QUE ÇA COÛTE : un jet qui sort du contrat n'est pas rhabillé du tout. Un
  // seul « [[2d6]] » au milieu de cinq d8 laisse le message entier en tableau
  // Roll20. C'est voulu — une carte qui n'afficherait que cinq dés sur six serait
  // pire qu'une carte absente.

  // L'EXPRESSION D'UN JET, NETTOYÉE. L'infobulle de Roll20 dit « Rolling 1d8 = 4 »,
  // ou « Rolling 1d8*0+7 = (5)*0+7 » pour un dé tenu. On garde ce qui précède le
  // « = », c'est-à-dire la formule telle qu'elle a été écrite.
  // LE PRÉFIXE EST RETIRÉ SANS ÊTRE NOMMÉ : toute suite de lettres et d'espaces
  // en tête s'en va, quelle qu'elle soit. Écrire « Rolling » en toutes lettres,
  // c'était parier sur la langue de l'interface et sur le mot que Roll20 emploie
  // cette année — un pari qu'on n'a aucun moyen de vérifier d'ici.
  function desExpr(detail) {
    var t = String(detail || "").replace(/^[^\\d(\\[]*/, "");
    var i = t.indexOf("=");
    if (i >= 0) t = t.slice(0, i);
    return t.replace(/\\s+/g, "");
  }

  // LA TAILLE DU DÉ, ou zéro si le jet n'entre pas dans le contrat. Une seule
  // lecture pour tout : ce qui sert à DESSINER le dé est ce qui sert à le
  // RELANCER, et il ne peut donc plus y avoir de désaccord entre les deux.
  var RE_SIMPLE = /^(?:1)?d(\\d{1,3})$/i;
  var RE_TENU = /^(?:1)?d(\\d{1,3})\\*0\\+(\\d+)$/i;
  function desTaille(detail) {
    var e = desExpr(detail);
    var m = RE_SIMPLE.exec(e) || RE_TENU.exec(e);
    return m ? parseInt(m[1], 10) : 0;
  }
""",
        u"un seul lecteur, strict")

    # ---------------------------------------- 2. desConcerne : tout ou rien
    rem(u"""    var brut = tpl.querySelectorAll(".inlinerollresult");
    var out = [];
    for (var i = 0; i < brut.length; i++) {
      var v = desValeur(brut[i]);
      if (v === null) continue;
      var det = brut[i].getAttribute("title") || "";
      out.push({ valeur: v, detail: det, taille: desTaille(det),
                 relancable: desRelancable(det) });
    }
    return out.length ? out : null;""",
u"""    var moteur = window.OwdDes3d;
    if (!moteur) return null;
    var brut = tpl.querySelectorAll(".inlinerollresult");
    var out = [];
    for (var i = 0; i < brut.length; i++) {
      var v = desValeur(brut[i]);
      var det = brut[i].getAttribute("title") || "";
      var t = desTaille(det);
      // TOUT OU RIEN : un seul jet hors contrat, et le message reste celui de
      // Roll20. Voir le pavé du contrat, plus haut.
      if (v === null || !t || !moteur.connait(t, v)) return null;
      out.push({ valeur: v, detail: det, taille: t });
    }
    return out.length ? out : null;""",
        u"desConcerne applique le contrat, tout ou rien")

    # ---------------------------------------- 3. le jeton et ses restes
    i = s.index(u"  // LA CULBUTE DU JETON.")
    j = s.index(u"  // LE DÉ D'UN JET.")
    s = s[:i] + s[j:]
    print("    - le jeton et sa culbute, retirés")

    rem(u"""  // Le réglage système « réduire les animations ». Interrogé à chaque dé plutôt
  // que retenu une fois pour toutes : il se change sans recharger la page, et un
  // joueur pris de vertiges en pleine partie doit être soulagé au message
  // suivant, pas au prochain redémarrage de Roll20.
  function moinsDeMouvement() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

""", u"""  // Le réglage « réduire les animations » n'est plus interrogé ICI : le moteur des
  // dés le fait lui-même, à chaque dé, et il est désormais le seul à animer quoi
  // que ce soit sur cette carte. Voir `moinsDeMouvement` dans des3d.js.

""", u"moinsDeMouvement n'a plus d'emploi ici")

    # ---------------------------------------- 4. desFace, sans repli
    i = s.index(u"  // LE DÉ D'UN JET.")
    j = s.index(u"  function desCarte(liste) {")
    s = s[:i] + u"""  // LE DÉ D'UN JET. Le contrat garantit que le moteur sait le dessiner —
  // `desConcerne` a refusé le message entier sinon —, donc il n'y a plus de repli
  // à prévoir. Le `try` reste : une exception ne doit pas emporter la carte.
  function desFace(d, rang, lot) {
    var fait = null;
    try {
      fait = window.OwdDes3d.creer(d.taille, d.valeur, rang, DE_RAYON, lot,
                                   nuitEffective());
    } catch (e) {}
    if (!fait) return null;
    if (d.detail) fait.noeud.setAttribute("title", d.detail);
    var boite = el("div", "owd-de");
    if (d.valeur >= d.taille) boite.classList.add("owd-de-haut");
    if (d.valeur <= 1) boite.classList.add("owd-de-bas");
    boite.appendChild(fait.noeud);
    return { noeud: boite, rejoue: fait.rejoue };
  }

""" + s[j:]
    print("    - desFace n'a plus de repli")

    # ---------------------------------------- 5. la piste : plus de non-relançable
    rem(u"""      var de = desFace(liste[i], i, lot);
      rejeux.push(de.rejoue);""",
u"""      var de = desFace(liste[i], i, lot);
      if (!de) continue;              /* ne peut arriver : le contrat l'a exclu */
      rejeux.push(de.rejoue);""",
        u"la piste se garde d'un dé absent")

    rem(u"""      if (liste[i].relancable) {
        var b = el("button", "owd-de-choix");""",
u"""      {
        var b = el("button", "owd-de-choix");""",
        u"tous les dés sont sélectionnables")

    rem(u"""        piste.appendChild(b);
      } else {
        piste.appendChild(de.noeud);
      }""",
u"""        piste.appendChild(b);
      }""",
        u"plus de branche pour le non-sélectionnable")

    rem(u"""        if (choisis[k]) bouts.push("[[1d" + liste[k].relancable + "]]");
        else bouts.push("[[1d" + (liste[k].relancable || liste[k].taille) +
                        "*0+" + liste[k].valeur + "]]");""",
u"""        if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
        else bouts.push("[[1d" + liste[k].taille + "*0+" + liste[k].valeur + "]]");""",
        u"la commande n'a plus qu'une taille à lire")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s récrit" % mode)

# ------------------------------------------------------------------ le CSS
G = RACINE + "\\overlay.css"
t = io.open(G, encoding="utf-8", newline="").read()
i = t.index(u"/* LE JETON :")
j = t.index(u".owd-des-chiffres {")
t = t[:i] + u"""/* LE JETON A DISPARU AVEC LE LECTEUR PERMISSIF. Il affichait, sous forme de
   pastille ronde portant son chiffre, ce que la carte ne savait pas dessiner —
   une somme, un jet modifié, un d100. Le contrat ne laisse plus rien passer de
   tel : ou bien les six solides, ou bien le message reste celui de Roll20. */

""" + t[j:]
a = u"""  .owd-cube { transition: none !important; }"""
b = u"""  .owd-de-choix { transition: none !important; }"""
assert t.count(a) == 1
t = t.replace(a, b)
t = t.replace(u"""   ne gouverne que ce que la feuille déclare. Voir moinsDeMouvement(). Le dé se
   pose alors directement sur sa face — même valeur, même lecture. */""",
u"""   ne gouverne que ce que la feuille déclare. Le moteur des dés l'interroge
   lui-même, à chaque dé : voir moinsDeMouvement() dans des3d.js. Le dé se pose
   alors directement sur sa face — même valeur, même lecture. */""")
io.open(G, "w", encoding="utf-8", newline="").write(t)
print("  overlay.css : le jeton retiré")
