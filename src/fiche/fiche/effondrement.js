  // ---- Effondrement : dix causes, lecture seule et modificateur direct ----
  function buildEffondrement() {
    var b = carteVitale();
    var bandeau = el("div", "pc-vital-res pc-eff-global");
    var tete = titreReserve(bandeau, "effondrement", "Effondrement", true);
    var lecture = el("span", "pc-vital-val");
    var valeurNiveau = el("span", "pc-vital-num pc-eff-global-valeur");
    var maximum = el("span", "pc-vital-max");
    lecture.appendChild(valeurNiveau);
    lecture.appendChild(maximum);
    tete.appendChild(lecture);
    bandeau.appendChild(tete);
    var jauge = el("span", "pc-vital-jauge pc-eff-global-jauge"), remplissage = el("i");
    jauge.appendChild(remplissage);
    var majPaliers = gradueJauge(jauge);
    bandeau.appendChild(jauge);
    ajouteBandeauTaux(bandeau, "Effondrement",
      [["PV", "eff_pv", function () { return tauxMaximumEffondrement("pv"); }],
       ["PE", "eff_pe", function () { return tauxMaximumEffondrement("pe"); }]]);
    b.appendChild(bandeau);

    var corps = el("div", "pc-eff-corps");
    var effetsActifs = el("div", "pc-eff-actifs");
    effetsActifs.setAttribute("aria-label", "Effets d’effondrement appliqués");

    var commandes = el("div", "pc-segs pc-eff-commandes");
    var desactive = el("button", "c pc-toggle", "Désactiver");
    desactive.type = "button";
    desactive.title = "Annule l’effondrement appliqué et ses pénalités ; les causes continuent de suivre le personnage.";
    desactive.addEventListener("click", function () { state.effDesactive = !state.effDesactive; refresh(); });
    var pause = el("button", "c pc-toggle", "Pauser");
    pause.type = "button";
    pause.title = "Fige les niveaux actuels. À la reprise, ils suivent de nouveau les réserves actuelles.";
    pause.addEventListener("click", function () { state.effPause = state.effPause ? null : figeEffondrement(); refresh(); });
    commandes.appendChild(desactive); commandes.appendChild(pause); corps.appendChild(commandes);
    corps.appendChild(effetsActifs);
    var grille = el("div", "pc-eff-grille"), vues = [];
    [["pr", "Repos"], ["charge", "Charge"], ["froid", "Froid"], ["chaud", "Chaud"],
     ["ps", "Satiété"], ["contenance", "Contenance"], ["ph", "Hydratation"], ["alcool", "Alcool"],
     ["pi", "Innocence"], ["age", "Vieillissement"], ["autre", "Autre"]].forEach(function (d) {
      var cle = d[0], nom = d[1];
      var normal = { pr: "PR", pi: "PI", ps: "PS", ph: "PH" }[cle] || nom;
      var compact = { charge: "CHG", contenance: "CTN", alcool: "ALC", froid: "FRD", chaud: "CHD", age:"VIE", autre: "AUT" }[cle] || normal;
      var carte = el("div", "pc-eff-partie t-" + cle); carte.dataset.effPartie = cle;
      var tete = el("div", "pc-eff-tete");
      var titre = el("span", "k"); titre.dataset.effNom = cle; titre.title = nom; titre.setAttribute("aria-label", nom);
      titre.appendChild(el("span", "pc-eff-nom-normal", normal));
      titre.appendChild(el("span", "pc-eff-nom-compact", compact)); tete.appendChild(titre);
      var valeur = el("div", "pc-eff-lecture");
      var total = el("span", "pc-eff-partie-total"); valeur.appendChild(total);
      valeur.appendChild(el("span", "pc-vital-max", "/ 10")); tete.appendChild(valeur); carte.appendChild(tete);
      var jauge = el("span", "pc-vital-jauge"), fill = el("i");
      jauge.appendChild(fill); carte.appendChild(jauge);
      var champs = el("div", "pc-segs pc-eff-champs");
      function lecture(label) {
        var champ = champNombreSigne(el("input", "c pc-eff-valeur"));
        champ.readOnly = true; champ.setAttribute("aria-label", nom + " — " + label);
        champs.appendChild(champ); return champ;
      }
      var base = lecture("Base"), effets = lecture("Effet");
      if (cle === "alcool") {
        base.readOnly = false; base.title = "Points d'alcool présents, résorbés par l'horloge dédiée.";
        base.addEventListener("input", function () {
          var n = litNombreSigne(base.value); if (!isFinite(n)) return;
          state.effAlcool = clamp(Math.round(n), 0, 999); refresh();
        });
      }
      base.title = cle === "alcool" ? base.title : "Base : niveau calculé depuis la réserve ou l’état du personnage.";
      effets.title = "Effet : bonus/malus des effets ; lecture seule.";
      var mod = champNombreSigne(el("input", "c pc-eff-delta"));
      mod.placeholder = "±"; mod.setAttribute("aria-label", nom + " — ±");
      mod.addEventListener("input", function () {
        if (state.effPause) return;
        var vide = mod.value.trim() === "", n = vide ? 0 : litNombreSigne(mod.value);
        if (!isFinite(n) || !Number.isInteger(n)) return;
        n = clamp(n, -999, 999);
        if (cle === "autre") state.effAutre = n;
        else {
          if (!state.effParties[cle]) state.effParties[cle] = { effet: 0, mod: 0 };
          state.effParties[cle].mod = n;
        }
        refresh();
      });
      mod.addEventListener("keydown", function (e) { if (e.key === "Enter") e.preventDefault(); });
      mod.addEventListener("blur", function () { refresh(); });
      champs.appendChild(mod); carte.appendChild(champs); grille.appendChild(carte);
      vues.push({cle: cle, carte: carte, tete: tete, titre: titre, lecture: valeur, total: total, base: base, effets: effets, mod: mod, fill: fill});
    });
    corps.appendChild(grille);
    b.appendChild(corps);
    function ajusteLibelles() {
      if (!b.isConnected) return;
      vues.forEach(function (v) {
        v.titre.classList.remove("compact");
        var style = getComputedStyle(v.tete);
        var requis = v.titre.getBoundingClientRect().width + v.lecture.getBoundingClientRect().width +
          parseFloat(style.columnGap || 0) + parseFloat(style.paddingLeft || 0) + parseFloat(style.paddingRight || 0);
        v.titre.classList.toggle("compact", requis > v.tete.clientWidth + 0.5);
      });
    }
    if (typeof ResizeObserver === "function") {
      var largeurObservee = -1;
      var observation = new ResizeObserver(function () {
        if (!b.isConnected) { observation.disconnect(); return; }
        var largeur = grille.clientWidth;
        if (largeur === largeurObservee) return;
        largeurObservee = largeur; ajusteLibelles();
      });
      observation.observe(grille);
    }
    hooks.push(function () {
      var sp = effSpecifiques(), lignes = [], total = effondrement();
      function ajoute(v, label, unite) { if (v) lignes.push(sign(v) + (unite || "") + " " + label); }
      ajoute(tauxMaximumEffondrement("pv").total - 100, "PV maximums", " %");
      ajoute(tauxMaximumEffondrement("pe").total - 100, "PE maximums", " %");
      ajoute(sp.pe, "niveau(x) de récupération naturelle des PE");
      ajoute(sp.pm, "niveau(x) de récupération naturelle des PM");
      ajoute(sp.ps, "niveau(x) de récupération naturelle des PS");
      ajoute(sp.ph, "niveau(x) de récupération naturelle des PH");
      ajoute(sp.froid, "de protection contre le froid"); ajoute(sp.chaud, "de protection contre la chaleur");
      ajoute(sp.pas, "pas au mouvement total"); ajoute(sp.mana, "au coût en mana", " %");
      ajoute(sp.difficulte, "à la difficulté de tous les jets (à appliquer manuellement)");
      effetsActifs.replaceChildren(); lignes.forEach(function (texte) { effetsActifs.appendChild(el("div", "pc-eff-actif", texte)); });
      effetsActifs.hidden = !lignes.length;

      vues.forEach(function (v) {
        var brut = effBasePartie(v.cle), niveau = effPartie(v.cle);
        var photo = effPhotoPartie(v.cle);
        var ecart = photo ? photo.effet : pub("effondrementPartie", brut + num(effReglage(v.cle).effet, 0), { cle: v.cle, base: brut }) - brut;
        var ajustement = photo ? photo.mod : v.cle === "autre" ? num(state.effAutre, 0) : num(effReglage(v.cle).mod, 0);
        v.mod.disabled = !!state.effPause;
        if (v.cle === "alcool") v.base.disabled = !!state.effPause;
        if (document.activeElement !== v.base) v.base.value = brut;
        v.effets.value = ecart ? sign(ecart).replace("−", "-") : "0";
        v.total.textContent = String(niveau);
        v.fill.style.width = clamp(niveau * 10, 0, 100) + "%";
        v.fill.style.marginLeft = "0";
        if (document.activeElement !== v.mod) v.mod.value = ajustement ? sign(ajustement).replace("−", "-") : "";
        v.mod.title = "Modificateur direct, appliqué pendant la saisie. Vide = 0.";
        v.carte.title = "Base " + brut + " ; effets " + sign(ecart) + " ; ajustement " + sign(ajustement);
      });
      desactive.classList.toggle("on", !!state.effDesactive); desactive.setAttribute("aria-pressed", String(!!state.effDesactive));
      pause.classList.toggle("on", !!state.effPause); pause.setAttribute("aria-pressed", String(!!state.effPause));
      ajusteLibelles();
      var plafond = effPlafond();
      valeurNiveau.textContent = fmtP(total);
      maximum.textContent = "/ " + fmtP(plafond);
      var pourcent = plafond ? clamp(total * 100 / plafond, 0, 100) : 0;
      remplissage.style.width = pourcent + "%";
      majPaliers(pourcent);
      lecture.title = capForce("effondrement")
        ? chaineTexteDe(lireCap("max", "effondrement"), "calculé", effondrementAuto())
        : "Somme après effets et ajustements : " + effPartie("total") + " ; plafond " + effPlafond();
    });
    return b;
  }
