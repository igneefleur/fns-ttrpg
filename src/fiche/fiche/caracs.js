  // ---- 1. Caractéristiques ----
  function buildCaracs() {
    var b = block("Caractéristiques", null, "caracs");

    var tete = el("div", "pc-crow-top pc-caracs-tete head");
    tete.appendChild(el("span", null, "Nom"));
    var libelles = el("div", "pc-carac-legendes");
    function teteCase(jeu, edit) {
      var c = el("span");
      c.appendChild(el("span", "pc-jeu-only", jeu));
      c.appendChild(el("span", "pc-edit-only", edit));
      libelles.appendChild(c);
    }
    teteCase("VAL", "Création");
    teteCase("MOD", "XP");
    tete.appendChild(libelles);
    b.appendChild(tete);

    caracsOrdre().forEach(function (name) {
      var row = el("div", "pc-crow");
      var top = el("div", "pc-crow-top");
      var sigle = el("div", "pc-segs pc-carac-segs");
      var chip = el("span", "c pc-info pc-carac-abbr", abbrCarac(name));
      chip.title = libCarac(name);
      sigle.appendChild(chip);
      top.appendChild(sigle);

      var duo = el("div", "pc-segs pc-carac-segs");

      // CASE 1 : VALEUR en jeu, CRÉATION sous le rouage.
      var cVal = el("span", "c pc-info");
      var val = el("span", "pc-jeu-only pc-carac-val", "");
      val.title = "Valeur";
      var creationInput = el("input", "pc-edit-only pc-edit-field pc-carac-input");
      creationInput.type = "number";
      creationInput.step = "1";
      creationInput.title = "Création";
      creationInput.addEventListener("input", function () {
        var v = parseInt(creationInput.value, 10);
        if (!isFinite(v)) return;
        var avant = caracCreationAuto(name), cr = creation();
        v = Math.round(v);
        if (v === avant) return;
        if (cr) {
          v = clamp(v, num(cr.min, 0), num(cr.max, 9999));
          if (v > avant) {
            var libre = creationPoints() - creationDepense() + avant;
            if (v > libre) v = Math.max(avant, libre);
            if (v <= avant) { creationInput.value=avant;flash("Points de création épuisés."); return; }
          }
        }
        creationInput.value=v;state.caracs[name] = clamp(v, -9999, 9999);
        refresh();
      });
      cVal.appendChild(val);
      cVal.appendChild(creationInput);
      duo.appendChild(cVal);

      // CASE 2 : MOD en jeu, XP sous le rouage.
      var cMod = el("span", "c pc-info");
      var mod = el("span", "pc-jeu-only pc-carac-mod", "");
      mod.title = "Modificateur";
      var xpInput = el("input", "pc-edit-only pc-edit-field pc-carac-input");
      xpInput.type = "number";
      xpInput.step = "1";
      xpInput.min = "0";
      xpInput.title = "XP";
      xpInput.addEventListener("input", function () {
        var apres = parseInt(xpInput.value, 10);
        if (!isFinite(apres)) return;
        var avant = caracAchat(name);
        apres = Math.max(0, Math.round(apres));
        if (apres === avant) return;
        if (apres > avant) {
          if(prixPointCarac(caracVal(name,apres))===null){xpInput.value=avant;return;}
          if(caracVal(name,apres)>caracMaximum(name)){xpInput.value=avant;flash('Maximum de '+libCarac(name)+' atteint ('+fmtP(caracMaximum(name))+').');return;}
          var cout=caracXp(name,apres)-caracXp(name);
          if(xpRestant()<cout){xpInput.value=avant;flash('XP insuffisant.');return;}
        }
        if (!state.caracsXp) state.caracsXp = {};
        if (apres > 0) state.caracsXp[name] = apres;
        else delete state.caracsXp[name];
        refresh();
      });
      cMod.appendChild(mod);
      cMod.appendChild(xpInput);
      duo.appendChild(cMod);

      top.appendChild(duo);
      row.appendChild(top);

      hooks.push(function () {
        var regle = ["creation","valeur","total","max","avantage"].some(function(k){return levierRegleDe(lireCarac(k,name));});
        var total = caracTotal(name);
        var bonus = Math.floor(total / 5);
        val.textContent = String(total);
        mod.textContent = (bonus > 0 ? "+" : "") + String(bonus);
        val.classList.toggle("adj", regle);
        val.title='Création '+fmtP(caracBase(name))+' · Valeur '+fmtP(caracValeur(name))+' · Maximum '+(caracMaximum(name)===Infinity?'∞':fmtP(caracMaximum(name)))+' · Avantage '+sign(caracAvantage(name));
        mod.title = "Modificateur — floor(" + total + " / 5) = " + bonus;
        if (document.activeElement !== creationInput) creationInput.value = caracCreationAuto(name);
        if (document.activeElement !== xpInput) xpInput.value = caracAchat(name);
      });
      b.appendChild(row);
    });
    if (creation()) {
      var budget=el("div","pc-creation-budget pc-edit-only");
      var ligne=el("div","pc-vital-tete");
      ligne.appendChild(el("span","pc-vital-nom","Création"));
      var valeur=el("span","pc-vital-val");ligne.appendChild(valeur);budget.appendChild(ligne);
      var jauge=el("span","pc-vital-jauge"),plein=el("i");jauge.appendChild(plein);budget.appendChild(jauge);b.appendChild(budget);
      hooks.push(function(){
        var pris=creationDepense(),max=creationPoints();valeur.textContent=fmtP(pris)+" / "+fmtP(max);
        plein.style.width=clamp(max?pris/max*100:0,0,100)+"%";plein.classList.toggle("over",pris>max);
      });
    }
    return b;
  }
