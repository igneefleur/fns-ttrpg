# -*- coding: utf-8 -*-
"""Retour au motif qui fonctionnait : un ecouteur par bouton.

Le delegue en capture sur window corrigeait un probleme qui n'existait pas — les
boutons de la carte etaient cliquables, c'est etabli. Il part, et les ecouteurs
directs reviennent, y compris pour la selection des des, qui prend exactement la
meme forme que ce qui marche.

CE QUI RESTE : le contrat etroit, l'ecriture 0dX+V, et le journal de diagnostic.
Aucun des trois n'a jamais ete mis en cause.
"""
import io

RACINE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox"

for mode in ("stable", "beta"):
    F = RACINE + "\\" + mode + "\\content-roll20.js"
    s = io.open(F, encoding="utf-8", newline="").read()

    def rem(a, b, nom):
        global s
        assert s.count(a) == 1, "ARRET -- %s (%s) : %d" % (nom, mode, s.count(a))
        s = s.replace(a, b)

    # -------------------------------------------------- 1. le délégué s'en va
    i = s.index(u"  // ==================================================================\n"
                u"  // LES CLICS DE LA CARTE PASSENT EN PHASE DE CAPTURE, SUR window")
    j = s.index(u"  // Le gabarit porte-t-il NOS dés d'action ?")
    s = s[:i] + u"""  // LES BOUTONS DE LA CARTE ÉCOUTENT CHACUN LE SIEN, et c'est ce qui marche.
  //
  // IL Y A EU UN DÉLÉGUÉ, posé sur `window` en phase de capture, sur l'idée que
  // Roll20 interceptait les clics de son tchat avant qu'ils n'atteignent leur
  // cible. C'ÉTAIT FAUX : les boutons du pied — « re-animer », « détail Roll20 »
  // — ont toujours répondu avec un simple `addEventListener` sur eux-mêmes. Le
  // délégué corrigeait donc un problème qui n'existait pas, et il a été retiré.
  //
  // LA LEÇON EST DANS LA MÉTHODE, PAS DANS LE CODE. Un dé qui ne se cochait pas
  // a été expliqué par une théorie — « le tchat avale les clics » — au lieu
  // d'être observé. La théorie était cohérente, elle rendait compte du symptôme,
  // et elle était fausse ; le remède a coûté plus cher que le mal. Quand quelque
  // chose ne répond pas dans une page qu'on ne peut pas ouvrir, on instrumente
  // AVANT de réparer.

""" + s[j:]
    print("    - le délégué en capture, retiré")

    # -------------------------------------------------- 2. le dé écoute à nouveau
    rem(u"""        // AUCUN ÉCOUTEUR ICI : c'est le délégué de `poseDesClics` qui reçoit le
        // clic, en capture. Le rang du dé voyage dans un attribut plutôt que dans
        // une fermeture, puisque c'est depuis le DOM qu'on le retrouvera.
        b.setAttribute("data-owd-rang", String(i));
        choix.push(b);
        piste.appendChild(b);""",
u"""        // LE MÊME MOTIF QUE LES BOUTONS DU PIED : un écouteur sur le bouton.
        // La fermeture garde le rang du dé ; c'est la forme la plus simple, et
        // c'est celle dont on sait qu'elle répond dans le tchat de Roll20.
        (function (b2, k) {
          b2.addEventListener("click", function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            choisis[k] = !choisis[k];
            b2.setAttribute("aria-pressed", choisis[k] ? "true" : "false");
            majRelance();
          });
        })(b, choisis.length - 1);
        choix.push(b);
        piste.appendChild(b);""",
        u"le dé écoute son propre clic")

    # -------------------------------------------------- 3. le pied réécoute
    rem(u"""    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    pied.appendChild(rej);""",
u"""    rej.setAttribute("title", "Rejoue l'animation. Les valeurs ne changent pas : elles viennent de Roll20.");
    rej.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      for (var k = 0; k < rejeux.length; k++) rejeux[k]();
    });
    pied.appendChild(rej);""",
        u"« re-animer » réécoute")

    rem(u"""    rel.setAttribute("title", "Choisis un ou plusieurs dés sur la carte, puis relance-les.");
    pied.appendChild(rel);""",
u"""    rel.setAttribute("title", "Choisis un ou plusieurs dés sur la carte, puis relance-les.");
    rel.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (rel.disabled) return;
      var k, bouts = [];
      for (k = 0; k < liste.length; k++) {
        if (choisis[k]) bouts.push("[[1d" + liste[k].taille + "]]");
        else bouts.push("[[0d" + liste[k].taille + "+" + liste[k].valeur + "]]");
      }
      desDit("relance : " + bouts.join(""));
      sendToChat(document, "&{template:default}{{name=OWD Action Dice}}{{rolls=" +
                 bouts.join("") + "}}");
    });
    pied.appendChild(rel);""",
        u"« relancer » réécoute")

    # -------------------------------------------------- 4. plus d'état sur la carte
    i = s.index(u"    // CE QUE LA CARTE SAIT FAIRE, accroché à elle.")
    j = s.index(u"    carte.appendChild(pied);\n    return { noeud: carte, detail: det };")
    s = s[:i] + s[j:]
    print("    - l'état accroché à la carte, retiré")

    # -------------------------------------------------- 5. le détail réécoute
    rem(u"""      fait.detail.setAttribute("aria-controls", repli.id);
      fait.noeud.__owd.detail = function () {
        repli.hidden = !repli.hidden;
        fait.detail.setAttribute("aria-expanded", repli.hidden ? "false" : "true");
      };""",
u"""      fait.detail.setAttribute("aria-controls", repli.id);
      fait.detail.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        repli.hidden = !repli.hidden;
        fait.detail.setAttribute("aria-expanded", repli.hidden ? "false" : "true");
      });""",
        u"« détail Roll20 » réécoute")

    # -------------------------------------------------- 6. plus de pose de délégué
    rem(u"""  function poseDes() {
    poseDesClics();
    if (desObs) return;""",
u"""  function poseDes() {
    if (desObs) return;""",
        u"poseDes ne pose plus de délégué")

    io.open(F, "w", encoding="utf-8", newline="").write(s)
    print("  %s : retour aux écouteurs directs" % mode)
