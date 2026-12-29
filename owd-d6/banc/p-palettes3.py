# -*- coding: utf-8 -*-
"""L'interrupteur jour/nuit dans la page, et les controles qui suivent."""
import io
import os

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "d6.html")
s = io.open(F, encoding="utf-8", newline="").read()


def rem(a, b, nom):
    global s
    assert s.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, s.count(a))
    s = s.replace(a, b)
    print("    - " + nom)


# ============================================================ 1. le HTML
rem(u"""         Ce que la page fait de la couleur reçue n'est PAS de la peindre telle
         quelle : elle en tire une teinte, une saturation et une clarté centrale,
         puis reconstruit tout l'étagement autour. Voir `poserCouleurDe`. -->
    <div class="groupe">
      <span class="groupe__titre">Dé</span>
      <div class="groupe__corps">
        <span class="reglage">
          <span class="reglage__mot">Couleur</span>
          <span class="reglage__corps">
            <input type="color" id="couleur-de" value="#dcd9cc"
                   aria-label="Couleur du dé">
            <button type="button" id="couleur-defaut">Rétablir</button>
          </span>
        </span>
      </div>
    </div>""",
u"""         Ce que la page fait de la couleur reçue n'est PAS de la peindre telle
         quelle : elle en tire une teinte, une saturation et une clarté centrale,
         puis reconstruit tout l'étagement autour. Voir `construirePalette`.

         DEPUIS QUE CHAQUE TYPE DE DÉ A SA COULEUR, ce sélecteur ne décide plus
         de rien dans le jeu : il IMPOSE une couleur aux six, pour éprouver le
         moteur de ses yeux sur une couleur quelconque, et « Rétablir » rend à
         chacun la sienne. Le contrôle L, lui, en balaie 432 en aveugle. -->
    <div class="groupe">
      <span class="groupe__titre">Dé</span>
      <div class="groupe__corps">
        <span class="reglage">
          <span class="reglage__mot">Mode</span>
          <span class="reglage__corps" id="mode-des">
            <button type="button" data-mode="jour" aria-pressed="true">Jour</button>
            <button type="button" data-mode="nuit" aria-pressed="false">Nuit</button>
          </span>
        </span>
        <span class="reglage">
          <span class="reglage__mot">Couleur</span>
          <span class="reglage__corps">
            <input type="color" id="couleur-de" value="#dcd9cc"
                   aria-label="Imposer une couleur aux six dés">
            <button type="button" id="couleur-defaut">Rétablir</button>
          </span>
        </span>
      </div>
    </div>""",
    u"l'interrupteur jour/nuit")

# ==================================================== 2. les contrôles de clarté
rem(u"""        if (n[2] > 0.05) visibles.push(clarteDe(scal(n, LUMIERE)));   /* tournée vers l'œil */""",
    u"""        if (n[2] > 0.05) visibles.push(clarteDe(palC, scal(n, LUMIERE)));   /* tournée vers l'œil */""",
    u"contrôle E : la clarté prend sa palette")

rem(u"""        pireContraste = Math.min(pireContraste, contraste(visibles[i], ENCRE_L));""",
    u"""        pireContraste = Math.min(pireContraste, contraste(visibles[i], palC.ENCRE_L));""",
    u"contrôle E : le contraste prend l'encre de la palette")

rem(u"""      L = clarteDe(nz);
      pireClarteRepos = Math.min(pireClarteRepos, L);
      pireRepos = Math.min(pireRepos, contraste(L, ENCRE_L));""",
    u"""      L = clarteDe(palR, nz);
      pireClarteRepos = Math.min(pireClarteRepos, L);
      pireRepos = Math.min(pireRepos, contraste(L, palR.ENCRE_L));""",
    u"contrôle du repos : palette du solide")

rem(u"""        L = clarteDe(scal(n, LUMIERE));""",
    u"""        L = clarteDe(palC, scal(n, LUMIERE));""",
    u"le plancher de clarté prend sa palette")

rem(u"""               ", soit " + contraste(plancher, ENCRE_L).toFixed(1) + ":1 avec l'encre");""",
    u"""               ", soit " + contraste(plancher, palC.ENCRE_L).toFixed(1) + ":1 avec l'encre");""",
    u"la mesure du plancher prend l'encre de la palette")

rem(u"""            TONS[tonIndex(clarteDe(nz))]) perimees++;""",
    u"""            pistes[d].palette.TONS[
              tonIndex(pistes[d].palette, clarteDe(pistes[d].palette, nz))]) perimees++;""",
    u"contrôle P : la teinte attendue vient de la palette du dé")

rem(u"""  var sauve = [L_MIN, L_MAX, TEINTE, CHROMA];
  var h, lmax, lmin, c, e, k, L, pireContr = 1e9, pireOmbre = 1e9;""",
    u"""  var h, lmax, lmin, c, e, k, L, pireContr = 1e9, pireOmbre = 1e9;""",
    u"contrôle L n'a plus de globales à sauver")

rem(u"""  L_MIN = sauve[0]; L_MAX = sauve[1]; TEINTE = sauve[2]; CHROMA = sauve[3];

""", u"", u"contrôle L n'a plus de globales à rendre")

io.open(F, "w", encoding="utf-8", newline="").write(s)
print("  d6.html : la page et les contrôles suivent")
