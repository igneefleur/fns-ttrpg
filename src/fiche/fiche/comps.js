  // ---- Compétences : liste libre, avec les diviseurs des Arts / Recettes / Notes. ----
  function xpJusque(r) {
    var t = 0, tab = rangs(), i;
    for (i = 1; i <= r && i < tab.length; i++) t += num(tab[i].xp, 0);
    return t;
  }
  function ruptureJusque(r) {
    var t = 0, tab = rangs(), i;
    for (i = 1; i <= r && i < tab.length; i++) t += num(tab[i].rupture, 0);
    return t;
  }
  // La ligne d'une compétence. opts : { module, reg, onDrop } — le module dont
  // le rouage déverrouille la barre de rangs, le registre où la ligne
  // s'inscrit (celui du module qui la reconstruit, sinon ses hooks fuiraient),
  // et le rappel de reconstruction.
  function compRow(item, odd, opts) {
    opts = opts || {};
    var mod = opts.module || "comps";
    var reg = opts.reg || compHooks;
    var row = el("div", "pc-comp-row" + (odd ? " odd" : ""));
    row.dataset.id = item.id;

    var nameBox = el("span", "pc-comp-name");
    var label = el("span", "pc-comp-label", item.nom || "Sans nom");
    if (mod === "comps") nameBox.appendChild(poigneeComp("Déplacer la compétence", function () {
      return { type: "comp", id: item.id };
    }, row));
    nameBox.appendChild(label);
    if(mod === "comps") {
      var nom = el("input", "nmedit pc-edit-only pc-edit-field");
      nom.type="text";nom.value=item.nom||"";nom.setAttribute("aria-label","Nom de la compétence");
      nom.addEventListener("input",function(){
        if(!isEdit(mod))return;
        item.nom=nom.value;label.textContent=item.nom||"Sans nom";refresh();
      });
      nom.addEventListener("blur",function(){item.nom=capFirst(item.nom.trim());nom.value=item.nom;refresh();if(optCompsRebuild)optCompsRebuild();});
      nameBox.appendChild(nom);
    }
    var del = el("button", "pc-comp-del pc-edit-only", "✕");
    del.type = "button";
    del.title = "Retirer cette compétence";
    del.addEventListener("click", function () {
      // LISTER ce qui sera perdu : la ligne ne montre ni les modificateurs, ni
      // le point de rupture d'un Rang Max, ni les armes qui s'en servent.
      if (!isEdit(mod)) return;
      var perdu = [];
      if (compRang(item) > 0) perdu.push(fmtP(compXp(item)) + " XP investis");
      if (compRupture(item) > 0) perdu.push(fmtP(compRupture(item)) + " point de rupture");
      if (levierRegleDe(lireComp("bonus", item.id)) || levierRegleDe(lireComp("des", item.id)))
        perdu.push("ses leviers (Options)");
      var armes = state.inv.objets.filter(function (o) { return o.arme && o.arme.comp === item.id; });
      if (armes.length) perdu.push("le lien de " + armes.length + (armes.length > 1 ? " armes" : " arme"));
      function retire() {
        state.comps = state.comps.filter(function (c) { return c.id !== item.id; });
        if(Array.isArray(state.compsDisposition))state.compsDisposition=state.compsDisposition.filter(function(x){return x.id!==item.id;});
        // Les réglages actuels sont rangés par levier, boîte puis compétence.
        // Ne pas toucher aux réglages des autres compétences.
        Object.keys(state.compsLeviers || {}).forEach(function (nom) {
          var boites = state.compsLeviers[nom];
          Object.keys(boites).forEach(function (boite) {
            delete boites[boite][item.id];
            if (!Object.keys(boites[boite]).length) delete boites[boite];
          });
          if (!Object.keys(boites).length) delete state.compsLeviers[nom];
        });
        // Compatibilité avec un ancien import, sans exiger ces tables disparues.
        ["compsMod", "compsMod2", "compsForce", "compsDesForce"].forEach(function (k) {
          if (state[k]) delete state[k][item.id];
        });
        state.inv.objets.forEach(function (o) { if (o.arme && o.arme.comp === item.id) o.arme.comp = ""; });
        refresh();
        if (opts.onDrop) opts.onDrop();
        rebuildComps();
        if (optCompsRebuild) optCompsRebuild();
      }
      if (!perdu.length) { retire(); return; }
      confirmer("Retirer une compétence",
                "Supprimer « " + (item.nom || "sans nom") + " » effacera aussi " + perdu.join(", ") + ".",
                "Supprimer", retire);
    });
    row.appendChild(nameBox);
    var rangBox = el("span", "pc-comp-rangs");
    rangBox.appendChild(del);

    // LA BARRE DE RANGS : un cran par rang, du non-initié au Rang Max. Le
    // dégradé monte avec le rang ; l'infobulle porte le rang COMPLET (dés,
    // bonus, prix), qui est la seule forme sous laquelle un barème paraît.
    function applyRang(cible) {
      var c = compDe(item.id);
      if (!c || cible === compRang(c)) return;
      // Les rangs offerts ne coûtent pas d’XP.
      var off = compOffertsBrut(c);
      var deltaXp = xpJusque(Math.max(cible, off)) - xpJusque(Math.max(compRang(c), off));
      var deltaRup = ruptureJusque(cible) - ruptureJusque(compRang(c));
      if (deltaXp > 0 && xpRestant() < deltaXp) { flash("XP insuffisant."); return; }
      if (deltaRup > 0 && ruptureRestante() < deltaRup) { flash("Aucun point de rupture disponible."); return; }
      // REDESCENDRE REND l'XP et le point de rupture, et DESCENDRE AU RANG 0 NE
      // SUPPRIME PAS L'ENTRÉE : ici l'entrée EST la compétence que le joueur a
      // nommée, la perdre effacerait son travail.
      c.rang = cible;
      refresh();
    }
    var bar = el("span", "pc-stadebar");
    var segs = [];
    rangs().forEach(function (r, i) {
      var sg = el("button", "seg s" + i, rangInitiale(r));
      sg.type = "button";
      sg.title = rangTitre(r);
      sg.addEventListener("click", function () {
        if (!isEdit(mod)) return;   // construction : mode édition requis
        applyRang(i);
      });
      bar.appendChild(sg);
      segs.push(sg);
    });
    rangBox.appendChild(bar);
    row.appendChild(rangBox);

    // Le total est un BOUTON de jet : c'est le bonus de rang plus les
    // modificateurs, et le clic lance les dés d'action que le rang autorise.
    var total = el("button", "pc-comp-total pc-comp-roll pc-rollable", "");
    total.type = "button";
    total.addEventListener("click", function () {
      var c = compDe(item.id) || item;
      var n = compDes(c);
      doRoll(c.nom || "Compétence", compBonus(c), deDe(n), true, n);
    });
    row.appendChild(total);

    if (mod === "comps") cibleComp(row, function (e) {
      if (dragComp.id === item.id) return false;
      return e.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2 ? "avant" : "apres";
    }, function (e, position) {
      deplaceComp(dragComp.id, item.id, position === "avant");
    });

    reg.push(function () {
      var c = compDe(item.id) || item;
      var rang = compRang(c);
      var regle = levierRegleDe(lireComp("bonus", c.id));
      var desRegle = levierRegleDe(lireComp("des", c.id));
      segs.forEach(function (sg, i) {
        sg.classList.toggle("on", i <= rang);
        // « cur » MARQUE le rang courant et n'a AUCUNE règle de style : c'est
        // un REPÈRE lisible de l'extérieur, pas une décoration. Un audit l'a
        // retirée en JJK pour cette raison, et quatre sondes sont tombées. Une
        // marque sans peinture reste une marque.
        sg.classList.toggle("cur", i === rang);
      });
      var b = compBonus(c), n = compDes(c);
      total.textContent = sign(b);
      total.classList.toggle("zero", !rang && !regle);
      total.classList.toggle("adj", regle || desRegle);
      var info = rangInfo(rang);
      total.title = chaineTexteDe(lireComp("bonus", c.id),
                                  "rang " + rang + " (" + (info.nom || "?") + ")",
                                  sign(num(info.bonus, 0))) +
        (regle ? " = " + sign(b) : "") +
        (desRegle ? " · dés " + n : "") +
        " — clic : lancer " + deDe(n) + " " + sign(b);
      label.textContent=c.nom||"Sans nom";
      if(nom && document.activeElement!==nom)nom.value=c.nom||"";
      label.title = (c.nom || "Sans nom") + " · rang " + rang +
                    (info.nom ? " (" + info.nom + ")" : "") +
                    " · " + (compGroupe(c) || "sans groupe");
    });
    return row;
  }
  var dragComp = null;
  function finDragComp() {
    dragComp = null;
    if (!compBox) return;
    Array.prototype.forEach.call(compBox.querySelectorAll(".pris, .avant, .apres, .depot"), function (n) {
      ["pris", "avant", "apres", "depot"].forEach(function (c) { n.classList.remove(c); });
    });
  }
  function poigneeComp(titre, lire, source) {
    var h = el("button", "pc-comp-drag pc-edit-only", "⠿");
    h.type = "button"; h.title = titre; h.setAttribute("aria-label", titre);
    h.draggable = true;
    h.addEventListener("dragstart", function (e) {
      e.stopPropagation();
      if (!isEdit("comps")) { e.preventDefault(); return; }
      dragComp = lire(); source.classList.add("pris");
      e.dataTransfer.setData("text/plain", "owd-competences");
      e.dataTransfer.effectAllowed = "move";
    });
    h.addEventListener("dragend", function (e) { e.stopPropagation(); finDragComp(); });
    return h;
  }
  function cibleComp(n, position, action) {
    n.addEventListener("dragover", function (e) {
      if (!isEdit("comps") || !dragComp) return;
      var p = position(e); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      ["avant", "apres", "depot"].forEach(function (c) { n.classList.toggle(c, c === p); });
      e.dataTransfer.dropEffect = "move";
    });
    n.addEventListener("dragleave", function (e) {
      if (e.relatedTarget && n.contains(e.relatedTarget)) return;
      ["avant", "apres", "depot"].forEach(function (c) { n.classList.remove(c); });
    });
    n.addEventListener("drop", function (e) {
      if (!isEdit("comps") || !dragComp) return;
      var p = position(e); if (!p) return;
      e.preventDefault(); e.stopPropagation();
      action(e, p); finDragComp(); rebuildComps();
      if (optCompsRebuild) optCompsRebuild();
    });
  }
  // Déplacement d'une seule ligne : un diviseur ne déplace ni ne supprime
  // les compétences placées à sa suite, comme dans la colonne Arts.
  function deplaceComp(id,cibleId,avant) {
    var liste=rangeDispositionComps(state),from=liste.findIndex(function(x){return x.id===id;});
    if(from<0||id===cibleId)return;
    var ligne=liste.splice(from,1)[0],to=cibleId?liste.findIndex(function(x){return x.id===cibleId;}):-1;
    liste.splice(to<0?liste.length:to+(avant?0:1),0,ligne);
    rangeDispositionComps(state);save();
  }
  function diviseurComp(item) {
    var row=el("div","pc-tech-divider pc-comp-divider"),arrow,label;
    row.dataset.id=item.id;row.dataset.collapsed=String(item.replie);
    row.classList.toggle("collapsed",item.replie);
    row.appendChild(poigneeComp("Glisser pour réordonner ce diviseur",function(){return {type:"divider",id:item.id};},row));
    var toggle=el("button","pc-tech-divider-toggle");toggle.type="button";
    arrow=el("span","pc-tech-divider-arrow",item.replie?"▸":"▾");
    label=el("span","pc-tech-divider-label",item.nom||"Diviseur sans nom");
    toggle.appendChild(arrow);toggle.appendChild(label);toggle.setAttribute("aria-expanded",String(!item.replie));
    toggle.setAttribute("aria-label","Replier ou déplier "+(item.nom||"ce diviseur"));
    toggle.addEventListener("click",function(){item.replie=!item.replie;save();rebuildComps();});
    row.appendChild(toggle);
    var name=el("input","pc-edit-field pc-tech-divider-name");name.type="text";name.value=item.nom;
    name.placeholder="Nom du groupe";name.setAttribute("aria-label","Nom du diviseur");
    name.addEventListener("input",function(){
      if(!isEdit("comps"))return;
      item.nom=name.value;label.textContent=name.value||"Diviseur sans nom";
      var groupe="";state.compsDisposition.forEach(function(x){if(x.type==="divider")groupe=x.nom;else{var c=compDe(x.id);if(c)c.groupe=groupe;}});
      save();
    });
    row.appendChild(name);
    row.appendChild(miniBtn("×","Supprimer ce diviseur",function(){
      if(!isEdit("comps"))return;
      state.compsDisposition=state.compsDisposition.filter(function(x){return x.id!==item.id;});
      rangeDispositionComps(state);save();rebuildComps();if(optCompsRebuild)optCompsRebuild();
    },"danger pc-edit-only pc-tech-divider-del"));
    cibleComp(row,function(e){
      if(dragComp.id===item.id)return false;
      var r=row.getBoundingClientRect();return e.clientY<r.top+r.height/2?"avant":"apres";
    },function(e,p){deplaceComp(dragComp.id,item.id,p==="avant");});
    return row;
  }

  var compBox = null;
  var compSearch = null, compInvestiesChip = null;
  var compFilter = "";
  function compOnly() { return preferenceModule("comps", "investies") !== false; }
  // L'outil de recherche se coupe depuis l'onglet Options. Coupé, il DISPARAÎT
  // et cesse d'agir : un filtre invisible qui masque encore des lignes est un
  // piège. Réglage d'AFFICHAGE, donc dans le vrai localStorage du navigateur,
  // jamais dans le personnage.
  var FILTRES = { texte: "owd-filtre-texte" };
  function filtreTexteOn() { return lpref(FILTRES.texte, "1") !== "0"; }
  function champFiltre(get, set, placeholder, onChange) {
    if (!filtreTexteOn()) return null;
    var s = el("input", "pc-comp-search");
    s.type = "search";
    s.placeholder = placeholder || "Filtrer…";
    s.value = get();   // le filtre survit au remontage : le champ doit le montrer
    s.addEventListener("input", function () { set(s.value); onChange(); });
    return s;
  }
  function filtreDe(v) { return filtreTexteOn() ? pli(v) : ""; }

  function rebuildComps() {
    if (!compBox) return;
    if (compSearch) compSearch.value = compFilter;
    if (compInvestiesChip) {
      compInvestiesChip.classList.toggle("on", compOnly());
      compInvestiesChip.setAttribute("aria-pressed", String(compOnly()));
    }
    compHooks = [];   // les lignes vont être détruites : leurs hooks avec
    compBox.innerHTML = "";
    var head = el("div", "pc-comp-row head");
    head.appendChild(el("span", "pc-comp-nom-head", "Nom"));
    head.appendChild(el("span", "pc-comp-rang-head", "Rang"));
    head.appendChild(el("span", null, "Total"));
    compBox.appendChild(head);
    var flt=filtreDe(compFilter),ordre=rangeDispositionComps(state);
    var visibles={},nombre=0;
    state.comps.forEach(function(c){
      if(compOnly()&&!compInvestie(c))return;
      if(flt&&pli(c.nom).indexOf(flt)<0&&pli(c.groupe).indexOf(flt)<0)return;
      visibles[c.id]=true;nombre++;
    });
    var replie=false,index=0;
    ordre.forEach(function(item,pos){
      if(item.type==="divider"){
        var suivant=pos+1,visible=false;
        while(suivant<ordre.length&&ordre[suivant].type!=="divider"){
          if(visibles[ordre[suivant].id])visible=true;suivant++;
        }
        // En édition, un diviseur vide reste librement supprimable/déplaçable.
        if(isEdit("comps")||visible)compBox.appendChild(diviseurComp(item));
        replie=item.replie===true;
      }else if(visibles[item.id]){
        var row=compRow(compDe(item.id),index++%2===1,{module:"comps",reg:compHooks});
        // La recherche trouve aussi les compétences d'une section repliée.
        row.hidden=replie&&!flt;compBox.appendChild(row);
      }
    });
    if(!nombre)compBox.appendChild(el("div","pc-empty",!state.comps.length?
      "Aucune compétence. Le rouage en ajoute.":flt?"Aucune compétence ne correspond à la recherche.":
      "Aucune compétence investie : la puce « Investies » masque les autres."));
    var fin=el("div","pc-comp-fin pc-edit-only","Déposer ici en fin de liste");
    cibleComp(fin,function(){return "depot";},function(){deplaceComp(dragComp.id,null,false);});
    compBox.appendChild(fin);
    var ajouts=el("div","pc-comp-ajouts pc-edit-only");
    ajouts.appendChild(miniBtn("+ Compétence","Ajouter une compétence",function(){
      if(!isEdit("comps"))return;
      var n="Nouvelle compétence",i=2;
      while(state.comps.some(function(c){return pli(c.nom)===pli(n);}))n="Nouvelle compétence "+i++;
      var c={id:uid("c"),nom:n,groupe:"",rang:0};state.comps.push(c);
      state.compsDisposition.push({id:c.id,type:"comp"});
      // Une nouvelle ligne doit être visible, même après un repli ou un filtre.
      for(var j=state.compsDisposition.length-2;j>=0;j--){if(state.compsDisposition[j].type==="divider"){state.compsDisposition[j].replie=false;break;}}
      preferenceModule("comps","investies",false);compFilter="";
      save();rebuildComps();if(optCompsRebuild)optCompsRebuild();
      var champ=compBox.querySelector('[data-id="'+c.id+'"] input.nmedit');if(champ){champ.focus();champ.select();}
    },"pc-tech-add"));
    ajouts.appendChild(miniBtn("+ Diviseur","Ajouter un diviseur",function(){
      if(!isEdit("comps"))return;
      state.compsDisposition.push({id:uid("cd"),type:"divider",nom:"Nouveau groupe",replie:false});
      save();rebuildComps();
      var champs=compBox.querySelectorAll('.pc-tech-divider-name'),champ=champs[champs.length-1];if(champ){champ.focus();champ.select();}
    },"pc-tech-add"));
    compBox.appendChild(ajouts);
    refresh();
  }
  function buildComps() {
    var b = block("Compétences", null, "comps", function () { rebuildComps(); });
    var tools = el("div", "pc-comp-tools");
    var l1 = el("div", "row");
    var search = champFiltre(function () { return compFilter; },
                             function (v) { compFilter = v; }, "Filtrer les compétences…", rebuildComps);
    compSearch = search;
    if (search) l1.appendChild(search);
    // LE FILTRE ET LA PUCE SUR UNE MÊME LIGNE, à parts égales : la rangée est
    // une grille à colonnes 1fr, chacun y prend sa moitié
    var puce = el("span", "pc-chip", "Investies");
    puce.setAttribute("data-consultation","1");
    compInvestiesChip = puce;
    puce.title = "N'afficher que les compétences où un rang, un modificateur ou un forçage est posé.";
    puce.classList.toggle("on", compOnly());
    puce.addEventListener("click", function () {
      preferenceModule("comps", "investies", !compOnly());
      save();
      rebuildComps();
    });
    l1.appendChild(puce);
    tools.appendChild(l1);
    b.appendChild(tools);
    compBox = el("div","pc-comp-liste");
    b.appendChild(compBox);
    rebuildComps();
    return b;
  }

