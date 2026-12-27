  // Les définitions et les propriétés des objets sont celles de la Boutique.
  function effetsDefinitions() { return D().effets || []; }
  // Durées et facteurs alimentaires peuvent être fractionnaires. `num`
  // est réservé aux entiers et tronquerait ces valeurs à chaque relecture.
  function effetDecimal(v, defaut) { var n = Number(v); return v == null || v === "" || !Number.isFinite(n) ? defaut : n; }
  var effetsCacheListe=null,effetsCache={};
  function effetDefinition(id) { var liste=effetsDefinitions();if(liste!==effetsCacheListe){effetsCacheListe=liste;effetsCache=Object.create(null);liste.forEach(function(d){effetsCache[d.id]=d;});}return effetsCache[id] || null; }
  function effetNutrition(it, reserve, total) {
    if(!total)return null;
    var source=/^liquide/.test(it.sousType||'') || it.typeObjet==='liquide' || it.contenu==='liquide' ? 'Eau' : 'Nourriture';
    var defs=effetsDefinitions().filter(function(d){var n=d.nutrition;return n && n.source===source && n.reserve===reserve && Math.sign(n.apport)===Math.sign(total);});
    // Une ancienne portion garde ses données ; son apport utilise le palier le plus proche.
    defs.sort(function(a,b){return Math.abs(a.nutrition.apport-total)-Math.abs(b.nutrition.apport-total)||Math.abs(a.nutrition.apport)-Math.abs(b.nutrition.apport);});
    return defs[0]||null;
  }
  function effetsNormalise(s) {
    var ids = {};
    s.effetsActifs = (Array.isArray(s.effetsActifs) ? s.effetsActifs : []).filter(function (e) { return e && typeof e === "object" && e.effet; }).map(function (e) {
      var id = String(e.id || uid("eff")); if (ids[id]) id = uid("eff"); ids[id] = true;
      return { categorie: e.categorie === "digestive" ? "digestive" : "speciale", id: id, effet: String(e.effet), source: String(e.source || ""), cible: String(e.cible || ""),
        actif: e.actif !== false, reste: e.reste == null ? null : Math.max(0, effetDecimal(e.reste, 0)),
        duree: e.duree == null ? null : Math.max(0, effetDecimal(e.duree, 0)), suivi: Math.max(0, effetDecimal(e.suivi, 0)),
        niveau: clamp(Math.floor(num(e.niveau, 1)), 1, 4), facteur: Math.max(0, effetDecimal(e.facteur, 1)) };
    }).filter(function (e) { return e.reste === null || e.reste > 0; });
    var alcool = 0, progression = 0;
    s.effetsActifs = s.effetsActifs.filter(function (e) {
      var d = effetDefinition(e.effet); if (!d || !d.ops.alcool || !e.actif) return true;
      alcool += Math.max(0, num(d.ops.alcool, 0));
      progression = Math.max(progression, Math.max(0, effetDecimal(e.duree, 7200) - effetDecimal(e.reste, 7200)));
      return false;
    });
    if (alcool) {
      s.effAlcool = num(s.effAlcool, 0) + alcool;
      if (!horlogeVersSecondes(s.horlogeAlcool)) {
        progression %= alcoolCadenceSecondes();
        s.horlogeAlcool = {jours:0, heures:Math.floor(progression / 3600), minutes:Math.floor(progression % 3600 / 60), secondes:progression % 60};
      }
    }
    // Les anciennes récupérations alimentaires et de potion viennent du catalogue.
    s.effetsActifs.forEach(function (e) {
      if ((D().equipements || []).concat(D().consommables || []).some(function (o) { return o.nom === e.source && (o.effets || []).indexOf(e.effet) >= 0 && invEstIngerable(o); })) e.categorie = "digestive";
    });
    if (!s.effetsPermanents || typeof s.effetsPermanents !== "object" || Array.isArray(s.effetsPermanents)) s.effetsPermanents = {};
  }
  function effetsSources() {
    var out = [];
    (state.effetsActifs || []).forEach(function (e) {
      var d = effetDefinition(e.effet);
      if (d && e.actif && (e.reste === null || e.reste > 0)) out.push({ e: e, d: d });
    });
    // Les bonus d'équipement sont dérivés : aucune copie temporaire à sauvegarder.
    (state.inv && state.inv.objets || []).forEach(function (o) {
      // Les effets des consommables sont activés par leur consommation, jamais par leur port.
      if (invType(o) === "consommable") return;
      if (o.dans || pnum(o.qte)!==1 || !(o.ou === "mainG" || o.ou === "mainD" || casePermise(o,o.ou) && casesDe(o).length)) return;
      (o.effets || []).forEach(function (id) { var d = effetDefinition(id); if (d) out.push({e:{niveau:1,cible:o.arme ? o.ref : "",equipement:o.ref,source:o.nom}, d:d}); });
    });
    // Même famille portée plusieurs fois : le rang le plus élevé gagne.
    var families = {};
    return out.filter(function (x) {
      if (x.d.ops.alerte || x.d.ops.alcool || x.d.nutrition) return true;
      var key = x.d.famille + "|" + (x.e.cible || "");
      var best = out.filter(function (y) { return y.d.famille + "|" + (y.e.cible || "") === key; }).sort(function (a,b) { return num(b.d.rang,0)-num(a.d.rang,0); })[0];
      if (families[key] || best !== x) return false; families[key] = true; return true;
    });
  }
  function effetBonus(cle, type, cible, detail) {
    var n = 0, soulagement = 0;
    equipementsBonus().forEach(function(o){var v=o.stats&&o.stats[cle];if(type!==undefined)v=v&&v[type];n+=num(v,0);});
    if (detail) detail.eqp = n;
    effetsSources().forEach(function (x) {
      if (x.e.cible && x.e.cible !== cible) return;
      var v = x.d.ops[cle]; if (type !== undefined) v = v && v[type];
      if(cle==='effondrement' && type!=='total'){
        if(x.d.ops.soulagementTotal && ['pr','ps','ph','chaud','froid','charge','contenance','alcool','pi'].indexOf(type)>=0)v=-x.d.ops.soulagementTotal;
        if(num(v,0)<0){soulagement=Math.min(soulagement,num(v,0));return;}
      }
      n += num(v,0);
      if (detail && x.e.equipement) detail.eqp += num(v,0);
    });
    return n+soulagement;
  }
  function effetAlerte() {
    return (state.effetsActifs || []).reduce(function (n,e) { var d=effetDefinition(e.effet); return d && d.ops.alerte && e.actif && (e.reste===null || e.reste>0) ? Math.max(n,e.niveau) : n; },0);
  }
  function reserveAvecTaux(res) { return /^(pv|pe|pm|pr|ps|ph|pi|expo)$/.test(res); }
  function tauxReserve(res, sens) {
    var perte = sens === "perte", innocence = perte && res === "pi";
    var detail = { eqp: 0 };
    var total = effetBonus(innocence ? "innocence" : perte ? "couts" : "gains",
      innocence ? undefined : res, undefined, detail);
    var signe = innocence ? -1 : 1;
    var art = num(pub("variationReserveArt", 0, { reserve: res, sens: sens }), 0);
    var eqp = signe * detail.eqp;
    var eft = signe * total - eqp + (perte && res === "pm" ? effSpecifiques().mana : 0);
    var atr = reglageReserveVitale(perte ? res : "gain_" + res);
    return { art: art, eqp: eqp, eft: eft, atr: atr, total: Math.max(0, 100 + art + eqp + eft + atr) };
  }
  function effetConsommation(res) { return tauxReserve(res, "perte").total; }
  function effetCout(res, valeur) { return Math.max(0, Math.floor(Math.max(0, Number(valeur) || 0) * effetConsommation(res) / 100 + 1e-9)); }
  function effetGain(res) { return tauxReserve(res, "gain").total; }
  function effetVariationImmediate(res, delta) {
    if (!reserveAvecTaux(res)) return delta;
    if (delta >= 0) return delta * (effetGain(res) / 100);
    if (res === "pi") return effetPerteInnocence(delta);
    if (res === "pv" || res === "pe" || res === "pm") return -effetCout(res, -delta);
    return delta * (effetConsommation(res) / 100);
  }
  function effetPerteInnocence(delta) { return delta < 0 ? -Math.ceil(-delta * (effetConsommation("pi") / 100) - 1e-9) : delta; }
  function retireEffet(id) { state.effetsActifs = state.effetsActifs.filter(function (e) { return e.id !== id; }); }
  function effetCoupRecu() {
    state.effetsActifs = state.effetsActifs.filter(function (e) {
      var d=effetDefinition(e.effet); if (!d || !d.ops.alerte || !e.actif) return true;
      e.niveau--; return e.niveau > 0;
    });
  }
  function recuperationActionFinTour() {
    return Math.trunc(effetBonus("recuperationAction") / 10) + Math.floor(effetBonus("recuperationActionDA")) + (effetBonus("finTour") > 0 ? 1 : 0);
  }
  // Le cumul est une quantité de points, pas un taux. L'appelant transmet le bonus de la source au destinataire, ou lui transmet directement le cumul émis.
  function cumulAlterationEmis(points){return Math.max(0,Math.floor(num(points,0)+effetBonus("amplificationAlterations")));}
  function cumulAlterationRecu(points,amplification){return Math.max(0,Math.floor(num(points,0)+num(amplification,0)-effetBonus("alterations")));}
  function effetFinTour() {
    var n = recuperationActionFinTour();
    for (var i=0;i<desAction() && n;i++) {
      if (n > 0 && state.desUtilises[i]) { delete state.desUtilises[i]; n--; }
      else if (n < 0 && !state.desUtilises[i]) { state.desUtilises[i] = true; n++; }
    }
  }
  function appliqueEffet(id, source, cible, duree, categorie, facteur) {
    var d=effetDefinition(id); if (!d) return false;
    var op=d.ops || {}, actifs=state.effetsActifs;
    if (op.alcool) { state.effAlcool = Math.max(0, num(state.effAlcool, 0)) + Math.max(0, num(op.alcool, 0)); return true; }
    if (op.permanent) {
      if (!state.effetsPermanents[id]) {
        Object.keys(op.permanent).forEach(function(k){ if(state.etat[k]==null)state.etat[k]=maxDe(k); });
        state.effetsPermanents[id]=true;
      }
      return true;
    }
    if (op.supprime || op.panacee) {
      state.effetsActifs = actifs.filter(function(e){
        var def=effetDefinition(e.effet);
        return !(def && (op.panacee ? def.negatif && def.dissipable : op.supprime.indexOf(def.famille)>=0 || op.supprime.indexOf(def.id)>=0));
      }); return true;
    }
    if (op.impregnation && !(cible && defenseArme(cible))) return false;
    var meme=d.nutrition ? null : actifs.filter(function(e){var def=effetDefinition(e.effet);return def && def.famille===d.famille && (e.cible||"")===(cible||"");})[0];
    var seconds=duree === undefined ? d.duree : duree;
    if (op.alerte) {
      if (!meme) { meme={id:uid("eff"),effet:id,cible:"",niveau:0};actifs.push(meme); }
      meme.niveau=clamp(num(meme.niveau,0)+op.alerte,1,4);seconds=60;
    } else if (meme && !op.alcool) {
      var previous=effetDefinition(meme.effet);if(previous && num(previous.rang,0)>num(d.rang,0))return true;
    } else { meme={id:uid("eff"),niveau:1};actifs.push(meme); }
    meme.categorie=categorie === "digestive" ? "digestive" : "speciale";meme.effet=id;meme.source=String(source||"");meme.cible=String(cible||"");meme.actif=true;
    meme.reste=seconds;meme.duree=seconds;meme.suivi=0;meme.facteur=d.nutrition?Math.max(0,effetDecimal(facteur,1)):1;return true;
  }
  function effetsAvance(secondes, debitsDejaAppliques) {
    var efficaces=Object.create(null),deltas={};effetsSources().forEach(function(x){if(x.e.id)efficaces[x.e.id]=true;});
    (state.effetsActifs || []).forEach(function(e){
      if(!e.actif)return;
      var d=effetDefinition(e.effet),r=d && efficaces[e.id] && d.ops.regen,sec=e.reste===null?secondes:Math.min(secondes,e.reste);
      if(r && sec>0 && !debitsDejaAppliques)deltas[r.reserve]=num(deltas[r.reserve],0)+sec/r.cadence*r.points*num(e.facteur,1);
      e.suivi=0;
      if(e.reste!==null)e.reste=Math.max(0,e.reste-secondes);
    });
    Object.keys(deltas).forEach(function(k){bougeReserve(k,deltas[k]);});
    state.effetsActifs=state.effetsActifs.filter(function(e){return e.reste===null || e.reste>1e-8;});
  }
  function effetTemps(secondes) {
    if(secondes===null)return "—";
    secondes=Math.max(0,Math.ceil(secondes));var j=Math.floor(secondes/86400),h=Math.floor(secondes%86400/3600),m=Math.floor(secondes%3600/60),s=secondes%60;
    return [j?j+" j":"",h?h+" hr":"",m?m+" min":"",s?s+" s":""].filter(Boolean).join(" ") || "0 s";
  }
  function selectEffet(value, change) {
    var s=el("select","pc-select pc-edit-field"),empty=el("option",null,"Aucun");empty.value="";s.appendChild(empty);
    effetsDefinitions().forEach(function(d){var o=el("option",null,d.nom);o.value=d.id;o.selected=d.id===value;s.appendChild(o);});
    if(value && !effetDefinition(value)){var o=el("option",null,value+" (inconnu)");o.value=value;o.selected=true;s.appendChild(o);}
    s.addEventListener("change",function(){change(s.value);});return s;
  }
  function buildEffets() {
    var b=block("Effets",null,"effets"),box=el("div","pc-effets-liste");b.appendChild(box);
    var add=miniBtn("+ Ajouter un effet",null,function(){
      var body=el("div","pc-modal-body"),id="",temps=el("input","pc-edit-field"),armes=el("select","pc-select");
      temps.type="text";temps.inputMode="decimal";temps.placeholder="Durée par défaut";
      var select=selectEffet("",function(v){id=v;var d=effetDefinition(id);temps.placeholder=d?d.dureeTexte:"Durée par défaut";});
      body.appendChild(fld("Effet",select));body.appendChild(fld("Durée en minutes (facultatif)",temps));
      var none=el("option",null,"Personnage");none.value="";armes.appendChild(none);
      state.inv.objets.filter(function(o){return o.arme;}).forEach(function(o){var p=el("option",null,o.nom||"Arme");p.value=o.ref;armes.appendChild(p);});
      body.appendChild(fld("Cible",armes));
      dialogue("Ajouter un effet",body,function(){
        if(!id)return false;
        var n=temps.value.trim()?litNombreSigne(temps.value):null;if(n!==null && (!isFinite(n)||n<=0))return false;
        if(!appliqueEffet(id,"Manuel",armes.value,n===null?undefined:n*60)){flash("Choisissez l’arme à imprégner.");return false;}refresh();
      },"Appliquer");
    });b.appendChild(add);
    var cost=el("div","pc-obj-pair"),n=el("input","pc-num");champNombreSigne(n);n.placeholder="Coût de base";n.setAttribute("aria-label","Coût en ressource avant effets");cost.appendChild(n);
    var cs=el("div","pc-segs");["pm","pe"].forEach(function(k){cs.appendChild(miniBtn("Consommer "+k.toUpperCase(),null,function(){var v=litNombreSigne(n.value);if(!isFinite(v)||v<0)return;bougeReserve(k,-effetCout(k,v));n.value="";refresh();}));});cost.appendChild(cs);b.appendChild(cost);
    var sig="";
    hooks.push(function(){
      var passifs=effetsSources().filter(function(x){return x.e.equipement;});
      var now=JSON.stringify([state.effetsActifs,state.effetsPermanents,effetAlerte(),passifs]);if(now===sig)return;sig=now;box.innerHTML="";
      (state.effetsActifs||[]).forEach(function(e){
        var d=effetDefinition(e.effet),row=el("div","pc-effet-row");row.dataset.syncEntity=e.id;
        var head=el("div","pc-effet-head"),name=el("span","pc-effet-nom",d&&d.ops.alerte?"Alerte — "+e.niveau:(d?d.nom:e.effet));head.appendChild(name);
        head.appendChild(el("span","pc-effet-temps",effetTemps(e.reste)));row.appendChild(head);
        var texte=d?d.description:"Effet inconnu : gestion manuelle.";
        if(d&&d.ops.alerte)texte="−"+e.niveau+" difficulté d’Esquive ; −"+(5*e.niveau)+" % de résistance aux dégâts. Un coup reçu retire un niveau.";
        if(d && d.nutrition && num(e.facteur,1)!==1)name.textContent+=" × "+fmtP(e.facteur);
        var desc=el("div","pc-effet-desc",texte);row.appendChild(desc);

        var actions=el("div","pc-segs");actions.appendChild(miniBtn(e.actif?"Pauser":"Reprendre",null,function(){e.actif=!e.actif;if(d && d.ops.alcool && e.actif)effetsNormalise(state);refresh();}));
        if(d&&d.ops.alerte)actions.appendChild(miniBtn("Coup reçu", "Retirer un niveau d’Alerte",function(){effetCoupRecu();refresh();}));
        actions.appendChild(miniBtn("Retirer",null,function(){retireEffet(e.id);refresh();}));row.appendChild(actions);box.appendChild(row);
      });
      passifs.forEach(function(x){var row=el("div","pc-effet-row"),head=el("div","pc-effet-head");head.appendChild(el("span","pc-effet-nom",x.d.nom));head.appendChild(el("span","pc-effet-temps","Équipé"));row.appendChild(head);row.appendChild(el("div","pc-effet-desc",x.d.description));row.title=x.e.source;box.appendChild(row);});
      Object.keys(state.effetsPermanents||{}).forEach(function(id){if(state.effetsPermanents[id])box.appendChild(el("div","pc-effet-row",id+" — Permanent"));});
      if(!box.childNodes.length)box.appendChild(el("div","pc-empty","Aucun effet actif."));
    });return b;
  }
