# -*- coding: utf-8 -*-
"""Fabrique extension/firefox/des3d.js a partir du moteur extrait de d6.html.

Le corps du moteur n'est PAS retranscrit : il est repris tel quel, ce qui garde
au fichier livre le benefice des trente-quatre controles de la page d'essai.
Deux coutures seulement sont defaites, et elles le sont ici, en clair.
"""
import io
import os
import subprocess
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
CIBLE = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\des3d.js"

subprocess.check_call([sys.executable, os.path.join(ICI, "extraire.py")])
moteur = io.open(os.path.join(ICI, "_moteur.js"), encoding="utf-8").read()


def coudre(a, b, nom):
    global moteur
    assert moteur.count(a) == 1, "ARRET -- %s : %d occurrence(s)" % (nom, moteur.count(a))
    moteur = moteur.replace(a, b)
    print("    - " + nom)


# ---- couture 1 : IL N'Y EN A PLUS QU'UNE ---------------------------------
# La couleur ne demande plus rien : depuis qu'elle est une PALETTE — un objet
# rendu par `construirePalette` et porte par chaque de — plus rien dans le moteur
# ne suppose une page, un plateau commun, ni une liste de des a repeindre. Le
# code sort donc tel quel de d6.html, sans une ligne a defaire.

# ---- couture 2 : la valeur vient de Roll20, elle ne se tire plus ------------
coudre(u"""function preparerLancer(sol, qDepart, roule, tourne, vRoule, vRotation, elan) {
  var valeur = valeurDemandee(sol);""",
u"""function preparerLancer(sol, valeur, qDepart, roule, tourne, vRoule, vRotation, elan) {
  /* LA VALEUR VIENT DE ROLL20, elle ne se tire pas ici. C'est le point qui
     décide de tout le reste : ce fichier ne lance aucun dé, il MET EN SCÈNE un
     jet déjà fait, déjà écrit au tchat, et vérifiable par toute la table dans le
     message d'origine que la carte replie sous elle. Un moteur qui tirerait sa
     propre valeur serait, dans un tchat de jeu, une accusation de triche en
     puissance — et il aurait raison. */""",
    u"la valeur du dé est imposée")

EN_TETE = u"""/* LES DÉS EN VOLUME — le moteur, partagé par les deux modes.
 *
 * D'OÙ VIENT CE FICHIER, ET POURQUOI IL NE SE RELIT PAS À LA MAIN.
 * Le corps ci-dessous est EXTRAIT d'une page d'essai autonome, `owd-d6/d6.html`
 * du dépôt, où il tourne sous trente-quatre auto-contrôles : les six solides et
 * leur relation d'Euler, la planéité de chaque face, les angles dièdres au
 * millionième de degré, la pose de lecture, l'exactitude de l'atterrissage sur
 * les soixante faces, le suivi de l'éclairage image par image, la stabilité de
 * l'encre, le contraste garanti. Il est repris TEL QUEL, par un script qui
 * découpe la page en blocs nommés — `owd-d6/banc/batir-des3d.py` — et non
 * recopié : une transcription à la main perdrait tout le bénéfice de ces
 * contrôles au premier caractère qui glisse.
 *
 * DEUX COUTURES SEULEMENT SONT DÉFAITES au passage, et le script les nomme :
 * la couleur ne repeint plus un plateau commun mais les scènes vivantes, et la
 * valeur n'est plus tirée mais IMPOSÉE — elle vient de Roll20.
 *
 * POUR MODIFIER LE MOTEUR, on modifie `d6.html`, on y relance les contrôles, et
 * on rejoue le script. Éditer ce fichier-ci directement marche une fois et se
 * perd à la régénération suivante.
 *
 * CE QU'IL FAIT. Six solides — tétraèdre, cube, octaèdre, trapézoèdre
 * pentagonal, dodécaèdre, icosaèdre — calculés et non tabulés : on donne les
 * sommets, l'enveloppe convexe rend les faces, et tout le reste en découle. Un
 * aplat par face, sous une lumière placée au niveau du lecteur, si bien que ce
 * qui trace une arête est l'écart entre deux aplats et lui seul. Une culbute par
 * impulsions dont chacune est plus petite que la précédente, qui ne s'oppose
 * jamais à la rotation en cours et ne l'accélère jamais, et qui se termine
 * EXACTEMENT sur la face demandée.
 *
 * IL N'EST PAS UNE COQUILLE, et c'est délibéré : il ne va rien chercher sur le
 * réseau, ne dépend d'aucune page distante et ne lit rien du DOM de Roll20. Il
 * ne sait faire qu'une chose, rendre un dé qui montre une valeur donnée.
 *
 * PARTAGÉ PAR stable/ ET beta/ : ce fichier existe en UN exemplaire et se charge
 * avant les deux copies de content-roll20.js. Rien en lui ne dépend du mode —
 * un dé est un dé — et le dupliquer aurait fait deux moteurs à corriger. */
(function () {
  "use strict";

"""

API = u"""

  /* ==================================================================
     L'API — tout ce que content-roll20.js voit de ce fichier
     ================================================================== */

  /* LES SOLIDES SE CONSTRUISENT AU PREMIER DÉ, JAMAIS AU CHARGEMENT.
     La construction n'est pas gratuite : six enveloppes convexes, et pour le d10
     une recherche ternaire qui en refait quarante à elle seule. La payer à
     l'ouverture de chaque page Roll20 serait la payer surtout pour les parties
     où personne ne lance de dés d'action. */
  var pretes = false;
  function assurerLesSolides() {
    if (pretes) return true;
    try {
      construireSolides();
      pretes = true;
    } catch (e) { pretes = false; }
    return pretes;
  }

  /* LES DÉS VIVANTS, ET LA BOUCLE QUI LES MÈNE — une seule pour tout le tchat :
     dix cartes à l'écran font dix dés à animer, et dix boucles feraient dix fois
     le travail de synchronisation pour la même image.

     ELLE DOIT ÊTRE INCREVABLE, et c'est la leçon d'un défaut signalé en partie :
     « au bout de plusieurs re-animate, plus aucune animation ne fonctionne,
     tout reste figé ». Une boucle d'animation qui se relance elle-même a un mode
     de panne à sens unique — il suffit qu'une seule image échoue pour que la
     chaîne s'arrête, et rien ne la rallume jamais. Le coût d'une image perdue est
     nul ; le coût d'une chaîne rompue est la page entière, pour la soirée.

     TROIS RÈGLES, ET ELLES SUFFISENT À RENDRE LA PANNE IMPOSSIBLE :

       1. LE DRAPEAU NE PEUT PAS MENTIR. On ne garde plus un booléen « ça
          tourne » posé à côté de la vérité : on garde l'IDENTIFIANT rendu par
          `requestAnimationFrame`, et on l'efface EN ENTRANT dans l'image, avant
          tout travail. Une image qui échoue laisse donc le champ libre : le
          prochain réveil replanifie. L'ancien code posait `bat = false` à la
          SORTIE — jamais atteinte si quoi que ce soit levait en chemin, et le
          drapeau restait vrai à jamais, si bien que `reveiller` rendait la main
          sans rien faire pour tous les dés à venir.
       2. UN DÉ QUI ÉCHOUE NE PREND PAS LES AUTRES. Chaque dé est mis à jour dans
          son propre `try` : celui qui lève est retiré de la liste, les autres
          continuent leur culbute dans la même image.
       3. LE PAS DE TEMPS EST TOUJOURS UN NOMBRE. Un `NaN` ou un pas négatif —
          horloge remise à zéro, onglet revenu au premier plan, horodatage plus
          ancien que le précédent — empoisonnerait l'horloge du dé pour de bon :
          `horloge` deviendrait `NaN`, la comparaison à `tFin` serait fausse, et
          la matrice sortirait en `matrix3d(NaN,…)` que le navigateur refuse
          SANS RIEN DIRE. Le dé paraîtrait figé, sans erreur nulle part. */
  var vivants = [];
  var imagePrevue = 0;      /* l'identifiant rAF en attente, 0 si aucune */
  var instant = 0;
  var incidents = 0;        /* combien de dés ont dû être lâchés, et pourquoi */
  var dernierMal = "";

  function maintenantMs() {
    return (window.performance && performance.now) ? performance.now() : 0;
  }

  function planifier() {
    if (imagePrevue) return;
    /* `|| -1` : un identifiant valant zéro passerait pour « rien en attente ». */
    imagePrevue = requestAnimationFrame(battre) || -1;
  }

  function battre(maintenant) {
    imagePrevue = 0;                       /* AVANT tout travail : voir la règle 1 */
    var dt = maintenant - instant;
    if (!(dt >= 0)) dt = 16.7;             /* NaN ou pas négatif : on repart au nominal */
    if (dt > 50) dt = 50;                  /* onglet revenu de loin : on ne saute pas le lancer */
    instant = maintenant;
    var i, d, reste = false;
    for (i = vivants.length - 1; i >= 0; i--) {
      d = vivants[i];
      try {
        /* UN DÉ DÉTACHÉ DU DOCUMENT NE S'ANIME PLUS. Le tchat de Roll20 est une
           liste qui se vide par le haut : sans ce test, une partie de six heures
           laisserait tourner des centaines de dés que personne ne voit. */
        if (!d.scene.isConnected) { vivants.splice(i, 1); continue; }
        d.horloge += dt;
        if (d.horloge < d.params.T.tFin) {
          rendre(d, evaluer(d.params, d.horloge));
          reste = true;
        } else {
          d.horloge = d.params.T.tFin;
          rendre(d, evaluer(d.params, d.horloge), true);
          vivants.splice(i, 1);
        }
      } catch (e) {
        /* RÈGLE 2 : il sort, les autres restent. Mais on ne l'avale pas en
           silence — un incident absorbé sans trace est un incident qu'on ne
           corrigera jamais. Le compte et le dernier message se lisent depuis la
           console : OwdDes3d.incidents(). */
        incidents++;
        dernierMal = (e && e.message) ? String(e.message) : String(e);
        vivants.splice(i, 1);
      }
    }
    if (reste) planifier();
  }

  function reveiller() {
    if (!imagePrevue) instant = maintenantMs();
    planifier();
  }

  /* UN LOT : LES DÉS D'UNE MÊME CARTE, QUI PARTENT DU MÊME GESTE.
     Cinq dés jetés ensemble reçoivent une seule poussée : le premier coup — son
     axe et sa vitesse — leur est commun, et tout le reste leur appartient,
     orientation de départ, durée de vol, rebonds. Ils partent donc de concert et
     divergent aussitôt, ce qui est ce qu'on voit d'une poignée de dés lancée sur
     une table.

     COMMENT ON SAIT QU'UN NOUVEAU GESTE COMMENCE, sans que l'appelant ait à le
     dire : un dé qui redemande l'élan alors qu'il a DÉJÀ consommé le courant ne
     peut être que reparti, donc c'est un nouveau lancer. Le clic sur
     « re-animer » rappelle les cinq dés de la carte l'un après l'autre dans la
     même tâche : le premier à repasser renouvelle le geste, les quatre suivants
     le reprennent. Aucun appel supplémentaire à placer, donc aucun oubli
     possible du côté de l'appelant. */
  function nouveauLot() { return { elan: null, servis: [] }; }

  function elanDuLot(lot, d) {
    if (!lot) return null;
    if (lot.servis.indexOf(d) >= 0) { lot.elan = null; lot.servis.length = 0; }
    lot.servis.push(d);
    return lot.elan;
  }

  /* Le réglage système « réduire les animations », interrogé à chaque dé plutôt
     que retenu : il se change sans recharger la page, et un joueur pris de
     vertiges en pleine partie doit être soulagé au message suivant. */
  function moinsDeMouvement() {
    try {
      return !!(window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

  /* LA SCÈNE D'UN DÉ. Même construction que la page d'essai, aux noms de classes
     près : une boîte de deux rayons de large et de deux APOTHÈMES de haut, dont
     le bord bas est la ligne de sol ; les deux ombres derrière ; le dé au-dessus,
     et ses faces posées par une matrice 3D et découpées au clip-path. */
  function batirScene(sol, rayonPx, nuit) {
    var scene = document.createElement("div");
    scene.className = "owd-d3";
    scene.style.width = (2 * rayonPx) + "px";
    scene.style.height = (2 * sol.apotheme * rayonPx) + "px";
    scene.style.perspective = (2 * rayonPx * PERSPECTIVE) + "px";
    scene.style.setProperty("--diam", (2 * rayonPx) + "px");
    scene.style.setProperty("--arete", (2 * sol.apotheme * rayonPx) + "px");
    scene.style.fontSize = (rayonPx * sol.tailleChiffre) + "px";

    var large = document.createElement("div");
    large.className = "owd-d3-ombre owd-d3-ombre--large";
    var nette = document.createElement("div");
    nette.className = "owd-d3-ombre owd-d3-ombre--nette";
    var vol = document.createElement("div");
    vol.className = "owd-d3-vol";
    var de = document.createElement("div");
    de.className = "owd-d3-de";

    var i;
    for (i = 0; i < sol.n; i++) {
      var face = document.createElement("div");
      face.className = "owd-d3-f";
      face.style.transform = matriceFace(sol.faces[i], rayonPx);
      face.style.clipPath = decoupeFace(sol.faces[i]);
      var chiffre = document.createElement("span");
      chiffre.className = "owd-d3-n";
      chiffre.appendChild(document.createTextNode(String(i + 1)));
      face.appendChild(chiffre);
      de.appendChild(face);
    }

    vol.appendChild(de);
    scene.appendChild(large);
    scene.appendChild(nette);
    scene.appendChild(vol);

    var d = { solide: sol, scene: scene, faces: de.children, de: de, vol: vol,
              large: large, nette: nette, rayonPx: rayonPx, palette: null,
              dernierTon: [], params: null, horloge: 0,
              mDe: null, mVol: null, mLarge: null, mNette: null,
              oLarge: null, oNette: null };
    /* LA PALETTE DE SON TYPE, ET DU MODE OÙ LA CARTE S'AFFICHE. C'est elle qui
       porte la gamme de clarté, la table des tons et l'encre du chiffre — noire
       sur un dé clair, blanche sur un dé sombre, sans qu'aucune ligne ne le
       décide : cela tombe du contraste. */
    poserPalette(d, paletteDe(sol.nom, !!nuit));
    return d;
  }

  window.OwdDes3d = {
    /* Ce moteur sait-il dessiner ce dé-là ? Le tchat peut porter n'importe quoi
       — « [[2d6]] » rend une SOMME, « [[1d100]] » un dé qu'on ne modélise pas —
       et il vaut mieux rendre la main que faire passer un cube pour un d100. */
    connait: function (taille, valeur) {
      if (!assurerLesSolides()) return false;
      var sol = SOLIDES["d" + taille];
      return !!sol && valeur >= 1 && valeur <= sol.n && valeur === Math.floor(valeur);
    },

    /* OUVRE UN LOT — les dés d'une même carte, à passer à `creer`. Sans lot,
       chaque dé part de son propre geste, ce qui reste juste mais se voit. */
    lot: function () { return nouveauLot(); },

    /* CE QUI A MAL TOURNÉ, s'il y a lieu. Rien ne l'affiche : c'est une prise
       pour la console, le jour où l'ombrage se figerait de nouveau. Un incident
       ne casse plus rien — il coûte un dé, pas la page — mais il reste un
       symptôme, et un symptôme sans trace ne se soigne pas. */
    incidents: function () { return { compte: incidents, dernier: dernierMal }; },

    /* LA COULEUR NE SE RÈGLE PLUS, ELLE SE DÉDUIT. Chaque type de dé a la
       sienne, en deux versions — claire le jour, sombre la nuit — et c'est
       `creer` qui la pose, sur la foi du mode qu'on lui passe. Il n'y a donc
       plus rien à appeler avant, et plus rien à oublier d'appeler.
       Cette prise reste, pour lire la table depuis la console. */
    couleurs: function () { return COULEURS_DES; },

    /* UN DÉ QUI MONTRE `valeur`. Rend { noeud, rejoue }, ou null s'il ne sait
       pas — au menu appelant de retomber sur autre chose.
       `rang` ne sert qu'à décaler les départs : deux dés lancés à la même image
       et partis du même angle tomberaient à l'unisson, ce qui se voit. */
    creer: function (taille, valeur, rang, rayonPx, lot, nuit) {
      if (!this.connait(taille, valeur)) return null;
      var sol = SOLIDES["d" + taille];
      var d = batirScene(sol, rayonPx || 26, nuit);
      /* POSER LE DÉ, animé ou non. Le corps entier est gardé : un clic sur
         « re-animer » ne doit jamais pouvoir laisser le dé dans un état à
         moitié préparé — mieux vaut le dé tel qu'il était que rien du tout. */
      var poser = function (anime) {
        try {
          var depart = anime
            ? qNormalise(qAxe(axeAleatoire(), entre(0.6, 2.4) * Math.PI))
            : poseFinale(sol, valeur);
          var plan = preparerLancer(sol, valeur, depart, false, anime, 1, 1,
                                    elanDuLot(lot, d));
          if (lot && !lot.elan) lot.elan = plan.elan;
          /* On ne remplace l'état du dé qu'une fois le plan calculé : si la
             préparation lève, `d.params` garde le plan précédent, qui est valide. */
          d.params = plan;
          d.horloge = anime ? 0 : plan.T.tFin;
          d.dernierTon = [];
          rendre(d, evaluer(d.params, d.horloge), true);
          if (anime) {
            if (vivants.indexOf(d) < 0) vivants.push(d);
            reveiller();
          }
        } catch (e) {}
      };
      poser(!moinsDeMouvement());
      d.scene.setAttribute("role", "img");
      d.scene.setAttribute("aria-label",
        "dé " + (rang + 1) + " (d" + taille + ") : " + valeur);
      return {
        noeud: d.scene,
        rejoue: function () { poser(!moinsDeMouvement()); }
      };
    }
  };
})();
"""

io.open(CIBLE, "w", encoding="utf-8", newline="\n").write(EN_TETE + moteur + API)
n = (EN_TETE + moteur + API).count("\n")
print("  -> %s  (%d lignes)" % (CIBLE, n))
