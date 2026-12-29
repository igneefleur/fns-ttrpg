# -*- coding: utf-8 -*-
"""Les clics de la carte passent en phase de CAPTURE, sur window."""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # ------------------------------------------- 1. le délégué, posé une fois
    rem(u"""  var DES_NOM = "owd action dice";      // ce que {{name=…}} doit dire, normalisé
  var desCompteur = 0;                  // pour donner un id unique à chaque repli""",
u"""  var DES_NOM = "owd action dice";      // ce que {{name=…}} doit dire, normalisé
  var desCompteur = 0;                  // pour donner un id unique à chaque repli

  // ==================================================================
  // LES CLICS DE LA CARTE PASSENT EN PHASE DE CAPTURE, SUR window
  // ==================================================================
  // ET SANS CELA ILS NE PASSENT PAS DU TOUT. Les boutons de la carte portaient
  // chacun leur `addEventListener("click")`, ce qui est la façon normale de faire
  // et ce qui n'a JAMAIS fonctionné ici : Roll20 écoute les clics de son tchat
  // AVANT la cible, en capture, et interrompt leur course. Un écouteur posé sur
  // le bouton lui-même ne voit alors rien passer — le dé ne se coche pas, et rien
  // dans la console ne le dit.
  //
  // ON ÉCOUTE DONC PLUS TÔT QUE LUI. `window` en capture est le tout premier
  // point de la course d'un événement : personne ne peut l'arrêter avant. Le
  // fichier employait déjà ce tour pour le lien « Prendre » d'un objet donné
  // (voir `posePriseTake`), qui se heurtait au même mur.
  //
  // UN SEUL ÉCOUTEUR POUR TOUTE LA PAGE, et non un par carte : le tchat d'une
  // soirée compte des centaines de messages, donc des centaines de cartes, et
  // autant d'écouteurs à poser, à retenir et à retirer. Le délégué les remplace
  // tous — il retrouve la carte à partir du bouton cliqué, et la carte porte ce
  // qu'il faut faire.
  //
  // ON N'INTERCEPTE QUE NOS BOUTONS. Le `closest` échoue sur tout le reste, et
  // l'événement repart sans avoir été touché : Roll20 garde son tchat intact.
  var desClicsPoses = false;
  function poseDesClics() {
    if (desClicsPoses) return;
    desClicsPoses = true;

    function notre(ev) {
      var t = ev.target;
      if (!t || !t.closest) return null;
      var b = t.closest(".owd-de-choix, .owd-des-rejouer");
      if (!b) return null;
      var carte = b.closest(".owd-des");
      return (carte && carte.__owd) ? { bouton: b, etat: carte.__owd } : null;
    }

    // Le `mousedown` est arrêté lui aussi : Roll20 s'en sert pour sélectionner
    // du texte et pour ses propres menus, et un `preventDefault` de sa part au
    // milieu du geste peut faire que le `click` n'arrive jamais.
    window.addEventListener("mousedown", function (ev) {
      if (notre(ev)) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);

    window.addEventListener("click", function (ev) {
      var n = notre(ev);
      if (!n) return;
      ev.preventDefault(); ev.stopPropagation();
      var b = n.bouton, e = n.etat;
      if (b.classList.contains("owd-de-choix")) e.choisir(b);
      else if (b.classList.contains("owd-des-relancer")) e.relancer();
      else if (b.classList.contains("owd-des-detail")) e.detail();
      else e.reanimer();
    }, true);
  }""",
        u"le délégué de clics, en capture sur window")

    # ------------------------------------------- 2. le dé : plus d'écouteur propre
    rem(u"""        (function (b2, k) {
          b2.addEventListener("click", function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();
          });
        })(b, i);
        piste.appendChild(b);""",
u"""        // AUCUN ÉCOUTEUR ICI : c'est le délégué de `poseDesClics` qui reçoit le
        // clic, en capture. Le rang du dé voyage dans un attribut plutôt que dans
        // une fermeture, puisque c'est depuis le DOM qu'on le retrouvera.
        b.setAttribute("data-owd-rang", String(i));
        choix.push(b);
        piste.appendChild(b);""",
        u"le dé n'écoute plus lui-même")

    rem(u"""    var rejeux = [], somme = 0, haut = 0, choisis = [];""",
        u"""    var rejeux = [], somme = 0, haut = 0, choisis = [], choix = [];""",
        u"la liste des boutons de dé")

    # ------------------------------------------- 3. le pied : plus d'écouteurs
    rem(u"""    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    rej.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      for (var k = 0; k < rejeux.length; k++) rejeux[k]();
    });
    pied.appendChild(rej);""",
u"""    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    pied.appendChild(rej);""",
        u"« re-animer » n'écoute plus lui-même")

    rem(u"""    rel.setAttribute("title", "Choisis un ou plusieurs dés sur la carte, puis relance-les.");
    rel.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var k, bouts = [];
      for (k = 0; k < liste.length; k++) {
        if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
        else bouts.push("[[0d" + liste[k].taille + "+" + liste[k].valeur + "]]");
      }
      sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                 bouts.join("") + "}}");
    });
    pied.appendChild(rel);

    function majRelance() {
      var k, n = 0;
      for (k = 0; k < choisis.length; k++) if (choisis[k]) n++;
      rel.disabled = n === 0;
      rel.textContent = n ? ("relancer " + n) : "relancer";
    }

    carte.appendChild(pied);
    return { noeud: carte, detail: det };""",
u"""    rel.setAttribute("title", "Choisis un ou plusieurs dés sur la carte, puis relance-les.");
    pied.appendChild(rel);

    function majRelance() {
      var k, n = 0;
      for (k = 0; k < choisis.length; k++) if (choisis[k]) n++;
      rel.disabled = n === 0;
      rel.textContent = n ? ("relancer " + n) : "relancer";
    }

    // CE QUE LA CARTE SAIT FAIRE, accroché à elle. Le délégué remonte du bouton
    // cliqué jusqu'ici et appelle la bonne action ; aucune fermeture ne survit
    // ailleurs, et une carte retirée du tchat emporte tout ce qui la concerne.
    carte.__owd = {
      choisir: function (b) {
        var k = parseInt(b.getAttribute("data-owd-rang"), 10);
        if (isNaN(k) || k < 0 || k >= choisis.length) return;
        choisis[k] = !choisis[k];
        b.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
        majRelance();
      },
      reanimer: function () {
        for (var k = 0; k < rejeux.length; k++) rejeux[k]();
      },
      relancer: function () {
        if (rel.disabled) return;
        var k, bouts = [];
        for (k = 0; k < liste.length; k++) {
          if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
          else bouts.push("[[0d" + liste[k].taille + "+" + liste[k].valeur + "]]");
        }
        sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                   bouts.join("") + "}}");
      },
      detail: function () {}    /* posé par desRhabille, qui a le repli */
    };

    carte.appendChild(pied);
    return { noeud: carte, detail: det };""",
        u"la carte porte ses actions")

    # ------------------------------------------- 4. desRhabille : le détail
    rem(u"""      fait.detail.setAttribute("aria-controls", repli.id);
      fait.detail.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        repli.hidden = !repli.hidden;
        fait.detail.setAttribute("aria-expanded", repli.hidden ? "false" : "true");
      });""",
u"""      fait.detail.setAttribute("aria-controls", repli.id);
      fait.noeud.__owd.detail = function () {
        repli.hidden = !repli.hidden;
        fait.detail.setAttribute("aria-expanded", repli.hidden ? "false" : "true");
      };""",
        u"le détail rejoint les actions de la carte")

    # ------------------------------------------- 5. poser le délégué
    rem(u"""  function poseDes() {
    if (desObs) return;""",
u"""  function poseDes() {
    poseDesClics();
    if (desObs) return;""",
        u"le délégué est posé avec l'observateur")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : les clics passent en capture" % mode)
