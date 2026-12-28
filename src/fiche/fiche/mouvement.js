  // ---- Mouvement ----
  // Les pas par round que donne l'ALLURE, choisie ici avec les mêmes cases que
  // l'effort : on peut se déplacer moins vite que l'effort qu'on fournit, les
  // deux ne se confondent donc pas. Endormi, le personnage n'a pas d'allure,
  // donc aucun pas. L'allure lourde se prend par crans, chacun
  // avec son coût en dés d'action et en PE : c'est le seul choix de ce module.
  // Aucune règle n'est écrite ici : les allures, leurs pas et leurs coûts
  // viennent des données (clé « mouvement »).
  function mouvementListe() { var m = D().mouvement; return Array.isArray(m) ? m : []; }
  // l'allure de l'effort courant : « leger » est l'allure « legere », « lourd »
  // la « lourde » ; le sommeil n'en a aucune
  function allureCourante() {
    var e = String(state.allure || ""), out = null;
    if (!e) return null;
    mouvementListe().forEach(function (a) { if (!out && a.cle.indexOf(e) === 0) out = a; });
    return out;
  }
  // Les DÉS D'ACTION que l'allure prend ce round (le coût du cran, à l'allure
  // lourde). Ce coût est informatif : le joueur gère ses dés dans Actions.
  function desPerdusMouvement() {
    var a = allureCourante();
    if (!a || a.crans.length < 2) return 0;
    var c = a.crans[clamp(num(state.allureCran, 1), 1, a.crans.length) - 1];
    return Math.max(0, Math.floor(num0(c.des)));
  }
  function num0(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function mouvementPas(base, bonus, vitesse, effondrement) {
    return base ? Math.max(0, Math.floor(base + bonus) + Math.trunc(vitesse / 10) + effondrement) : 0;
  }
  // La marche donne trois pas par cran, l'escalade et la nage un seul.
  // Les conversions de distance restent celles des tables d'allures.
  function mouvementDistance(c, diviseur, bonus, vitesse, effondrement) {
    var pas = mouvementPas(c.pas / diviseur, bonus, vitesse, effondrement);
    return {
      pas: pas,
      minute: Math.round(c.pas ? num0(c.minute) * pas / c.pas : 0),
      heure: Math.round((c.pas ? num0(c.heure) * pas / c.pas : 0) * 10) / 10
    };
  }
  function buildMouvement() {
    var b = block("Mouvement");

    // L'ALLURE, en cases soudées sur deux lignes, comme les efforts du module
    // Effort et Temps : [sommeil | repos], puis [léger | inter | lourd].
    var boutons = [];
    var liste = effortsListe();
    [liste.slice(0, 2), liste.slice(2)].forEach(function (rang) {
      if (!rang.length) return;
      var bloc = el("div", "pc-segs");
      rang.forEach(function (e) {
        var bt = el("button", "c pc-toggle", EFFORT_COURT[e.cle] || e.nom);
        bt.title = e.nom;
        bt.type = "button";
        bt.setAttribute("aria-pressed", "false");
        bt.addEventListener("click", function () { state.allure = e.cle; refresh(); });
        bloc.appendChild(bt);
        boutons.push([bt, e.cle]);
      });
      b.appendChild(bloc);
    });

    // Un seul choix d'allure et de cran pour les trois types de mouvement.
    // Chacun reprend le bandeau des sous-sections Effort / Temps / Écoulement.
    function cases(parent, cls, defs) {
      var box = el("div", "pc-stat " + cls), out = {};
      defs.forEach(function (d) {
        var valeur = caseStat(box, d[1], d[2]);
        if (d[0] === "da") valeur.nextElementSibling.title = "Dés d'action";
        out[d[0]] = valeur;
      });
      parent.appendChild(box);
      return { box: box, v: out };
    }
    var crans = el("div", "pc-segs pc-crans");
    b.appendChild(crans);
    var cout = cases(b, "pc-mouv-cout", [["da", "DA"], ["pe", "PE"]]);
    var distances = [["Marche", 1, "pasMarche"], ["Escalade", 3, "pasEscalade"], ["Nage", 3, "pasNage"]].map(function (mode) {
      var groupe = el("div", "pc-effort-section pc-mouvement-section");
      groupe.appendChild(el("div", "pc-block-title", mode[0]));
      var dist = cases(groupe, "pc-mouv-dist", [["pas", "pas / rnd", "grand"], ["min", "m / min"], ["h", "km / hr"]]);
      b.appendChild(groupe);
      return { diviseur: mode[1], cle: mode[2], dist: dist };
    });

    hooks.push(function () {
      boutons.forEach(function (x) {
        var actif = x[1] === state.allure;
        x[0].classList.toggle("on", actif);
        x[0].setAttribute("aria-pressed", actif ? "true" : "false");
      });
      var a = allureCourante();
      crans.innerHTML = "";
      var lourd = !!a && a.crans.length > 1;
      crans.style.display = lourd ? "" : "none";
      cout.box.style.display = lourd ? "" : "none";
      var c = { pas: 0, minute: 0, heure: 0, des: 0, pe: 0 };
      if (a) {
        var k = clamp(num(state.allureCran, 1), 1, a.crans.length);
        c = a.crans[k - 1];
        if (lourd) {
          // Le cran est commun ; son coût en DA identifie le choix sans
          // présumer du mode de déplacement (les gains de pas diffèrent).
          a.crans.forEach(function (x, i) {
            var bt = el("button", "c pc-toggle" + (i + 1 === k ? " on" : ""), x.des + " DA");
            bt.title = x.des + " DA" + (x.pe ? " · " + x.pe + " PE" : "");
            bt.type = "button";
            bt.setAttribute("aria-pressed", i + 1 === k ? "true" : "false");
            bt.addEventListener("click", function () { state.allureCran = i + 1; refresh(); });
            crans.appendChild(bt);
          });
        }
      }
      // Les bonus d'équipement actuels sont encore communs au mouvement.
      // On conserve leurs seuils et les malus d'effondrement pour les trois.
      var bonus = effetBonus("pas"), vitesse = effetBonus("vitesse"), eff = effSpecifiques().pas;
      distances.forEach(function (mode) {
        var d = mouvementDistance(c, mode.diviseur, bonus + effetBonus(mode.cle), vitesse, eff);
        mode.dist.v.pas.textContent = String(d.pas);
        mode.dist.v.min.textContent = fmtP(d.minute);
        mode.dist.v.h.textContent = fmtP(d.heure);
      });
      cout.v.da.textContent = String(c.des || 0);
      cout.v.pe.textContent = String(effetCout("pe",c.pe || 0));
    });
    return b;
  }
