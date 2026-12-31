  // ---- 1. Caractéristiques ----
  function buildCaracs() {
    var b = block("Caractéristiques", null, "caracs");

    var tete = el("div", "pc-crow-top pc-caracs-tete head");
    tete.appendChild(el("span", null, "Nom"));
    var libelles = el("div", "pc-carac-legendes");
    var titreVal=el("span",null,"VAL"),titreMod=el("span",null,"MOD");
    libelles.appendChild(titreVal);libelles.appendChild(titreMod);
    function titres(){var edit=isEdit("caracs");titreVal.textContent=edit?"CROISSANCE":"VAL";titreMod.textContent=edit?"XP":"MOD";}
    hooks.push(titres);b.querySelector(".pc-gear").addEventListener("click",titres);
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

      // Les mêmes deux cases passent de VAL/MOD à CROISSANCE/XP, sans sous-ligne.
      var cVal = el("span", "c pc-info");
      var val = el("span", "pc-carac-val", "");
      val.title = "Valeur";
      val.classList.add("pc-carac-lecture");
      var creationInput = el("input", "pc-edit-only pc-edit-field pc-carac-input");
      creationInput.type = "number";
      creationInput.step = "1";
      creationInput.title = "Croissance";
      creationInput.addEventListener("input", function () {
        if(!isEdit("caracs"))return;
        var v = parseInt(creationInput.value, 10);
        if (!isFinite(v)) return;
        var avant = caracCreationAuto(name), cr = creation();
        v = Math.round(v);
        if (v === avant) return;
        if (cr) {
          v = clamp(v, num(cr.min, 0), num(cr.max, 9999));
          if (v > avant) {
            var baseAvant=caracBase(name),totalAvant=creationDepense();
            // Si des leviers modifient la croissance effective, contrôler cette valeur,
            // plutôt que le nombre brut saisi. Une réduction reste toujours possible.
            if(caracBase(name,v)>baseAvant&&totalAvant-baseAvant+caracBase(name,v)>creationPoints()){
              creationInput.value=avant;flash("Points de croissance épuisés.");return;
            }
          }
        }
        var limite=verifieInvestissementCarac(name,undefined,v);
        if(limite){creationInput.value=avant;flash(limite==="total"?"Maximum total de caractéristiques atteint ("+fmtP(caracTotalMaximum())+").":"Maximum de "+libCarac(name)+" atteint.");return;}
        creationInput.value=v;state.caracs[name] = Math.max(0,v);
        refresh();
      });
      cVal.appendChild(val);cVal.appendChild(creationInput);
      duo.appendChild(cVal);

      // Le modificateur utilise le total, avantages compris.
      var cMod = el("span", "c pc-info");
      var mod = el("span", "pc-carac-mod", "");
      mod.title = "Modificateur";
      mod.classList.add("pc-carac-lecture");
      var xpInput = el("input", "pc-edit-only pc-edit-field pc-carac-input");
      xpInput.type = "number";
      xpInput.step = "1";
      xpInput.min = "0";
      xpInput.title = "XP";
      xpInput.addEventListener("input", function () {
        if(!isEdit("caracs"))return;
        var apres = parseInt(xpInput.value, 10);
        if (!isFinite(apres)) return;
        var avant = caracAchat(name);
        apres = Math.max(0, Math.round(apres));
        if (apres === avant) return;
        if (apres > avant) {
          if(prixPointCarac(caracVal(name,apres))===null){xpInput.value=avant;return;}
          var limite=verifieInvestissementCarac(name,apres);
          if(limite){xpInput.value=avant;flash(limite==="total"?"Maximum total de caractéristiques atteint ("+fmtP(caracTotalMaximum())+").":"Maximum de "+libCarac(name)+" atteint ("+fmtP(caracMaximum(name))+").");return;}
          var cout=caracXp(name,apres)-caracXp(name);
          if(xpRestant()<cout){xpInput.value=avant;flash('XP insuffisant.');return;}
        }
        if (!state.caracsXp) state.caracsXp = {};
        if (apres > 0) state.caracsXp[name] = apres;
        else delete state.caracsXp[name];
        refresh();
      });
      cMod.appendChild(mod);cMod.appendChild(xpInput);
      duo.appendChild(cMod);

      top.appendChild(duo);
      row.appendChild(top);

      hooks.push(function () {
        var regle = ["creation","valeur","max","avantage"].some(function(k){return levierRegleDe(lireCarac(k,name));});
        var total = caracTotal(name);
        var bonus = Math.floor(total / 5);
        val.textContent = String(total);
        mod.textContent = (bonus > 0 ? "+" : "") + String(bonus);
        val.classList.toggle("adj", regle);
        val.title='Croissance '+fmtP(caracBase(name))+' · Valeur '+fmtP(caracValeur(name))+' · Maximum '+(caracMaximum(name)===Infinity?'∞':fmtP(caracMaximum(name)))+' · Avantage '+sign(caracAvantage(name));
        mod.title = "Modificateur — floor(" + total + " / 5) = " + bonus;
        if (document.activeElement !== creationInput) creationInput.value = caracCreationAuto(name);
        if (document.activeElement !== xpInput) xpInput.value = caracAchat(name);
      });
      b.appendChild(row);
    });
    if (creation()) {
      var budget=el("div","pc-creation-budget pc-edit-only");
      var ligne=el("div","pc-vital-tete");
      ligne.appendChild(el("span","pc-vital-nom","Croissance"));
      var valeur=el("span","pc-vital-val");ligne.appendChild(valeur);budget.appendChild(ligne);
      var jauge=el("span","pc-vital-jauge"),plein=el("i");jauge.appendChild(plein);budget.appendChild(jauge);b.appendChild(budget);
      hooks.push(function(){
        var pris=creationDepense(),max=creationPoints();valeur.textContent=fmtP(pris)+" / "+fmtP(max);
        plein.style.width=clamp(max?pris/max*100:0,0,100)+"%";plein.classList.toggle("over",pris>max);
      });
    }
    var budgetTotal=el("div","pc-creation-budget pc-edit-only pc-carac-total-budget");
    var totalLigne=el("div","pc-vital-tete");totalLigne.appendChild(el("span","pc-vital-nom","Total"));
    var totalValeur=el("span","pc-vital-val");totalLigne.appendChild(totalValeur);budgetTotal.appendChild(totalLigne);
    var totalJauge=el("span","pc-vital-jauge"),totalPlein=el("i");totalJauge.appendChild(totalPlein);budgetTotal.appendChild(totalJauge);b.appendChild(budgetTotal);
    hooks.push(function(){
      var pris=caracTotalInvesti(),max=caracTotalMaximum(),limite=isFinite(max);
      totalValeur.textContent=fmtP(pris)+" / "+(limite?fmtP(max):"∞");
      totalPlein.style.width=(limite?clamp(max?pris/max*100:0,0,100):0)+"%";
      totalPlein.classList.toggle("over",pris>max);
    });
    return b;
  }
