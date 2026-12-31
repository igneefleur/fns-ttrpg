  // ---------- Bio et Notes ----------
  // Les deux seules zones de PROSE LIBRE de la fiche. `state.background` et
  // `state.notes` existaient déjà — normalisés avec les champs d'identité,
  // initialisés par owd-attr-map.js et mappés vers les attributs Roll20
  // `owd_background` / `owd_notes` — mais AUCUN module ne les lisait ni ne les
  // écrivait : le joueur n'avait nulle part où écrire son personnage, et deux
  // champs morts faisaient l'aller-retour à vide dans les Attributes, dans
  // l'export et dans la migration. C'est le modèle de JJK
  // (buildBackground / buildNotes), repris tel quel, et le dernier trou de
  // parité avec elle.
  //
  // ILS VIVENT EN BAS DE L'ONGLET FICHE, sous les Techniques : Outward n'a que
  // trois onglets, il n'existe donc aucun onglet Bio où les ranger, et l'onglet
  // Options ne porte que des réglages — jamais du personnage. La colonne
  // « bas » leur donne la pleine largeur, seule mesure où de la prose se lit.
  // Ce sont DEUX modules et non un seul : chacun se déplace, se replie et se
  // masque de son côté, et une table qui ne veut pas d'histoire écrite peut
  // retirer la Bio sans perdre son carnet.
  function buildBio() {
    // Rouage : l'histoire s'écrit à la création et se relit ensuite. Le champ
    // se verrouille donc comme les autres champs de conception, contre la
    // frappe distraite au milieu d'une partie.
    // L'identifiant d'édition est « bg », celui du module, et non « bio » :
    // block() en fait le data-module du bloc, et monteModules ne le repose que
    // s'il manque (« if (!e.dataset.module) »). Deux mots différents, et le
    // bloc serait attribué à un module qui n'existe pas — les sondes, le
    // museau d'un module en panne et le plan chercheraient tous « bg » sans
    // jamais le trouver.
    var b = block("Bio", null, "bg");
    var bg = el("textarea", "pc-notes pc-edit-field");
    bg.rows = 7;
    bg.placeholder = "D'où il vient, ce qu'il fuit, ce qu'il doit.";
    bg.value = state.background || "";
    bg.addEventListener("input", function () { state.background = bg.value; save(); });
    // Le champ ne se réécrit JAMAIS pendant la frappe : c'est le motif de tous
    // les champs du fichier. Sans cette garde, une hydratation ou un import
    // arrivé en cours de phrase remettrait la valeur enregistrée et renverrait
    // le curseur au début.
    hooks.push(function () { if (document.activeElement !== bg) bg.value = state.background || ""; });
    b.appendChild(bg);
    // le rouage peut être déjà ouvert au remontage : sans cet appel le champ
    // resterait grisé jusqu'au premier refresh()
    applyEdit(b, "bg");
    return b;
  }

  function buildAge() {
    var b=block("Âge",null,"age");
    var dates=el("div","pc-age-dates");
    function dateField(label,key) {
      var field=el("input");field.type="text";field.placeholder="JJ/MM/AAAA";field.setAttribute("aria-label",label);field.title="Calendrier du Monde : 28 jours par mois, 12 mois par an";
      field.addEventListener("change",function(){
        var value=field.value.trim(),j=dateAgeJours(value);
        if(value&&j===null){field.setCustomValidity("Date invalide : jour 1–28, mois 1–12, année positive.");field.reportValidity();return;}
        field.setCustomValidity("");state[key]=dateAgeTexte(j);
        if(key==="dateNaissance"&&state.dateNaissance&&!state.dateDebutCampagne&&typeof tempsWorld!=="undefined"&&tempsWorld)
          state.dateDebutCampagne=dateAgeMonde(tempsWorld.dateDepart||window.OwdMondeData.dateDepart());
        field.value=state[key];refresh();
      });
      field.addEventListener("input",function(){field.setCustomValidity("");});
      hooks.push(function(){if(document.activeElement!==field)field.value=state[key]||"";});
      dates.appendChild(fld(label,field));
    }
    dateField("Date de naissance","dateNaissance");dateField("Début de campagne","dateDebutCampagne");
    b.appendChild(dates);
    var info=el("div","pc-age-current"),age=el("strong","pc-age-value"),date=el("span","pc-block-note");
    info.appendChild(age);info.appendChild(date);b.appendChild(info);
    var line=el("div","pc-vital-tete"),val=el("span","pc-vital-val");
    line.appendChild(el("span","pc-vital-nom","Longévité"));line.appendChild(val);b.appendChild(line);
    var bar=el("span","pc-vital-jauge pc-eff-global-jauge"),fill=el("i");bar.appendChild(fill);b.appendChild(bar);
    hooks.push(function(){
      var a=ageRevolu(),max=longeviteMax(),reste=longeviteRestante(),cur=dateAgeCourante();
      age.textContent=a===null?"Âge non renseigné":a+" ans";
      date.textContent=cur===null?"":dateAgeTexte(cur);
      val.textContent=(reste===null?"—":fmtP(reste))+" / "+fmtP(max);
      fill.style.width=(reste===null?0:clamp(reste/max*100,0,100))+"%";
      bar.title="Longévité restante / maximale";
    });
    return b;
  }
  function buildXpAge() {
    var b=block("XP",null,"xp"),grid=el("div","pc-age-dates");
    var base=el("input");base.type="text";base.readOnly=true;base.setAttribute("aria-label","XP de base");
    var bonus=el("input");bonus.type="number";bonus.min="0";bonus.step="1";bonus.setAttribute("aria-label","XP supplémentaires");
    bonus.addEventListener("input",function(){if(bonus.value!==""&&Number.isFinite(Number(bonus.value))){state.xpTotal=Math.max(0,Math.floor(Number(bonus.value)));refresh();}});
    bonus.addEventListener("blur",function(){bonus.value=state.xpTotal;});
    grid.appendChild(fld("Base (50 XP/an)",base));grid.appendChild(fld("XP supplémentaires",bonus));b.appendChild(grid);
    var line=el("div","pc-vital-tete"),val=el("span","pc-vital-val");
    line.appendChild(el("span","pc-vital-nom","XP dépensée"));line.appendChild(val);b.appendChild(line);
    var bar=el("span","pc-vital-jauge"),fill=el("i");bar.appendChild(fill);b.appendChild(bar);
    hooks.push(function(){
      var total=xpTotalEffectif(),spent=xpDepense();base.value=fmtP(xpAnnuelBase());if(document.activeElement!==bonus)bonus.value=state.xpTotal;
      val.textContent=fmtP(spent)+" / "+fmtP(total);fill.style.width=clamp(total?spent/total*100:spent?100:0,0,100)+"%";fill.classList.toggle("over",spent>total);
    });
    return b;
  }
