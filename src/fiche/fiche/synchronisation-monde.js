  // Résolution de temps : le moteur tourne dans un document séparé, jamais sur state vivant.
  var tempsSimulation = window.__owdSimulationOnly === true;
  var tempsSyncDraftOpen = false, tempsWorld = null, tempsWorldAt = 0, tempsWorldListeners = [], tempsReadWaiters = [];
  var tempsScript = document.currentScript && document.currentScript.src;
  var tempsPopup = null;
  function tempsCopie(v){return JSON.parse(JSON.stringify(v));}
  function tempsSecs(h){h=h||{};return (Number(h.jours)||0)*86400+(Number(h.heures)||0)*3600+(Number(h.minutes)||0)*60+(Number(h.secondes)||0);}
  function tempsDernier(w){var a=w.publications||[];return a.length?a[a.length-1].id:null;}
  function tempsCible(w){return window.OwdMondeData.secondesCampagne(w.horloge);}
  function tempsEtatStat(s){
    var r={};Object.keys(s.etat).forEach(function(k){var m;try{m=maxDe(k);}catch(e){m=null;}var v=s.etat[k];if(typeof v==='number'||v===null){r[k]={valeur:v===null?m:v,max:Number.isFinite(m)?m:null};}});return r;
  }
  function tempsSimule(initial,data,w,plans,force){
    if(!window.__owdSimulationOnly)throw new Error('La simulation exige un document isolé.');
    DATA=tempsCopie(data);state=normalize(tempsCopie(initial));journalTemps=[];effVu=null;effMaxVu={};recupExpireModule={};
    executeMods();
    var Dm=window.OwdMondeData,target=Dm.secondesCampagne(w.horloge),before=tempsEtatStat(state),steps=[],complete=true;
    var savedTemperature=state.temperature,savedLink=state.temperatureMonde;
    if(force){state=tempsCopie(initial);state.horloge=Dm.horlogePersonnage(target);}
    else{
      var position=tempsSecs(state.horloge);
      if(position>target)throw new Error('Le personnage est en avance : utilisez la synchronisation forcée.');
      if(state.syncMonde&&state.syncMonde.source&&w.chronologieId&&state.syncMonde.source!==w.chronologieId)throw new Error('Le personnage est lié à une autre chronologie : utilisez la synchronisation forcée.');
      state.inv.objets.forEach(function(it){it._owdSyncFoodRef=it.ref;});
      var publications=w.publications||[],random=Math.random,seed=2166136261;
      JSON.stringify([initial.inv,initial.horloge,w.chronologieId]).split('').forEach(function(c){seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;});
      Math.random=function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      try{
        for(var pi=0;pi<publications.length;pi++){
          var p=publications[pi];if(p.fin<=position)continue;
          if(position<p.debut)throw new Error('Une partie de l’historique manque.');
          var rows=Dm.lireConditions(p),rowIndex=0,actions=plans[p.id]||[],start=position;
          for(var ai=0;ai<actions.length;ai++){
            var a=actions[ai],statsBefore=tempsEtatStat(state);
            if(a.type==='consommer'){
              var left=Number(a.quantite);
              if(!Number.isFinite(left)||left<=0)throw new Error('Quantité à consommer invalide.');
              while(left>1e-8){
                var item=state.inv.objets.find(function(it){return (it.ref===a.ref||it._owdSyncFoodRef===a.ref)&&invEstIngerable(it)&&it.qte>0;});
                if(!item)throw new Error('Quantité indisponible pour cette consommation.');
                var dose=Math.min(left,Number(item.qte));
                if(!invConsommer(item,dose,''))throw new Error('Consommation impossible : vérifiez la dose et les effets.');
                left=Math.max(0,left-dose);
              }
            }else if(a.type==='temps'){
              if(!Number.isSafeInteger(a.secondes)||a.secondes<=0||position+a.secondes>p.fin)throw new Error('La durée dépasse le temps restant de « '+p.titre+' ».');
              if(!effortsListe().some(function(e){return e.cle===a.effort;}))throw new Error('Choisissez un effort.');
              state.effort=a.effort;if(a.qualite)state.qualiteSommeil=a.qualite;recupSynchroniseSuivi();
              var end=position+a.secondes;
              while(position<end){
                while(rowIndex+1<rows.length&&rows[rowIndex+1].t<=position)rowIndex++;
                var sample=rows[rowIndex],stop=Math.min(end,rowIndex+1<rows.length?rows[rowIndex+1].t:p.fin);
                if(sample.temperature===null)throw new Error('Température historique absente : choisissez la synchronisation forcée ou renseignez Monde avant de créer le commit.');
                temperatureMondeValeur=sample.temperature;temperatureMondeDisponible=true;state.temperatureMonde=true;
                var n=stop-position;if(avancerSecondesCalcul(n)!==n)throw new Error('Règles de temps indisponibles.');position=stop;
              }
            }else throw new Error('Étape inconnue');
            steps.push({publication:p.id,index:ai,avant:statsBefore,apres:tempsEtatStat(state),horloge:tempsCopie(state.horloge)});
          }
          if(position!==p.fin){complete=false;break;}
          if(position===start&&p.fin>start){complete=false;break;}
        }
        if(position!==target)complete=false;
      }finally{Math.random=random;}
      state.temperature=savedTemperature;state.temperatureMonde=savedLink;state.inv.objets.forEach(function(it){delete it._owdSyncFoodRef;});
    }
    if(complete)state.syncMonde={source:w.chronologieId||null,publication:tempsDernier(w),secondes:target,mode:force?'force':'resolu'};
    return {state:tempsCopie(state),avant:before,apres:tempsEtatStat(state),etapes:steps,complet:complete,cible:target};
  }
  function recoitChronologieMonde(d){
    if(!d||!d.ready||d.status!=='sur'||!d.attrs)return;
    try{var w=window.OwdMondeData.read(d.attrs);tempsWorld=w;tempsWorldAt=Date.now();
      tempsWorldListeners.slice().forEach(function(fn){fn(w);});
      tempsReadWaiters.splice(0).forEach(function(fn){fn(null,w);});
    }catch(e){tempsReadWaiters.splice(0).forEach(function(fn){fn(e);});}
  }
  function tempsLireFrais(){return new Promise(function(resolve,reject){
    var done=false;function received(e,w){if(done)return;done=true;clearTimeout(timer);if(e)reject(e);else resolve(w);}
    var timer=setTimeout(function(){var i=tempsReadWaiters.indexOf(received);if(i>=0)tempsReadWaiters.splice(i,1);received(new Error('Monde ne répond pas. Aucune modification appliquée.'));},8000);
    tempsReadWaiters.push(received);demandeTemperatureMonde();
  });}
  function tempsMoteurIsole(){
    var frame=el('iframe');frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.setAttribute('sandbox','allow-scripts allow-same-origin');
    var source=tempsScript||Array.from(document.scripts).map(function(s){return s.src;}).find(function(s){return /owd-fiche\.js/.test(s);});
    if(!source)throw new Error('Adresse du moteur de fiche indisponible.');
    var scripts=['owd-inventaire-data.js','owd-sync.js','owd-meteo.js','owd-monde-data.js','owd-fiche.js'].map(function(name){var u=new URL(name,source);u.search=new URL(source).search;return '<script src="'+u.href.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></script>';}).join('');
    var promise=new Promise(function(resolve,reject){var timer=setTimeout(function(){reject(new Error('Le moteur de simulation ne charge pas.'));},15000);frame.onload=function(){clearTimeout(timer);var api=frame.contentWindow.Owd;if(!api||!api.__simuleTemps)reject(new Error('Moteur de simulation indisponible.'));else resolve(api);};});
    frame.srcdoc='<!doctype html><meta charset="utf-8"><script>window.__owdSimulationOnly=true;window.__owdLocalStorage={getItem:function(){return null;},setItem:function(){},removeItem:function(){}};window.__owdChat=function(){};</script>'+scripts;document.body.appendChild(frame);
    return {frame:frame,ready:promise};
  }
  function tempsStatBarres(container,before,after){
    container.replaceChildren();Object.keys(before).forEach(function(k){if(!after[k])return;var a=before[k],b=after[k],row=el('div','pc-sync-bar');
      row.appendChild(el('strong','',k.toUpperCase()));row.appendChild(el('span','',fmtP(a.valeur)+' → '+fmtP(b.valeur)+(b.max!==null?' / '+fmtP(b.max):'')));
      var meter=el('div','pc-sync-meter'),old=el('span','pc-sync-before'),now=el('span','pc-sync-after'),max=Math.max(1,b.max||a.max||a.valeur||1);
      old.style.width=clamp(Number(a.valeur)/max*100,0,100)+'%';now.style.width=clamp(Number(b.valeur)/max*100,0,100)+'%';meter.appendChild(old);meter.appendChild(now);row.appendChild(meter);container.appendChild(row);
    });
  }
  function ouvreSynchronisationMonde(){
    if(!ficheModifiable()||tempsPopup)return;
    if(!tempsWorld||Date.now()-tempsWorldAt>10000){tempsLireFrais().then(ouvreSynchronisationMonde).catch(function(e){flash(e.message);});return;}
    var Dm=window.OwdMondeData,baseline=JSON.stringify(state),initial=tempsCopie(state),world=tempsCopie(tempsWorld),plans={},force=false,index=0,result=null,generation=0,busy=false,closed=false,historyInvalid=false;
    var engine;try{engine=tempsMoteurIsole();}catch(e){flash(e.message);return;}
    tempsSyncDraftOpen=true;
    var body=el('div','pc-modal-body pc-time-sync'),intro=el('p','pc-modal-note','Préparez vos activités et consommations. Rien ne sera appliqué avant la validation finale.'),status=el('p','pc-modal-note'),forceLabel=el('label','pc-sync-force'),forceInput=el('input');
    forceInput.type='checkbox';forceInput.setAttribute('aria-label','Forcer la synchronisation de l’horloge');forceLabel.appendChild(forceInput);forceLabel.appendChild(el('span','','Synchroniser uniquement l’horloge, sans appliquer les effets du temps.'));
    var nav=el('div','pc-sync-nav'),editor=el('div','pc-sync-editor'),preview=el('div','pc-sync-summary'),previewTitle=el('div','pc-block-title','Bilan de toute la synchronisation'),bars=el('div','pc-sync-bars');
    preview.appendChild(previewTitle);preview.appendChild(bars);body.appendChild(intro);body.appendChild(forceLabel);body.appendChild(status);body.appendChild(nav);body.appendChild(editor);body.appendChild(preview);
    var error=el('p','pc-modal-note');error.setAttribute('role','status');body.appendChild(error);
    function pending(){return (world.publications||[]).filter(function(p){return p.fin>tempsSecs(initial.horloge);});}
    function button(text,fn){var b=el('button','c pc-toggle',text);b.type='button';b.addEventListener('click',fn);return b;}
    function changed(){result=null;generation++;bars.replaceChildren();render();calculate();}
    function calculate(){
      var gen=++generation;error.textContent='Calcul de l’aperçu…';
      engine.ready.then(function(api){return new Promise(function(resolve){setTimeout(function(){resolve(api);},0);});}).then(function(api){
        if(closed||gen!==generation)return;
        var r=api.__simuleTemps(initial,D(),world,plans,force);if(closed||gen!==generation)return;result=r;tempsStatBarres(bars,r.avant,r.apres);error.textContent=r.complet?'Prêt à valider.':'Il reste du temps à répartir.';renderStepBars();
      }).catch(function(e){if(!closed&&gen===generation){result=null;error.textContent=e.message;}});
    }
    function renderStepBars(){if(!result)return;editor.querySelectorAll('[data-step]').forEach(function(node){var p=pending()[index],s=result.etapes.find(function(s){return s.publication===p.id&&s.index===Number(node.dataset.step);});if(s)tempsStatBarres(node,s.avant,s.apres);});}
    function render(){
      var list=pending();index=Math.max(0,Math.min(index,list.length-1));status.textContent='Personnage : '+Dm.dureeTexte(tempsSecs(initial.horloge))+' · Monde : '+Dm.dureeTexte(tempsCible(world))+' depuis le début de campagne.';
      nav.replaceChildren();editor.replaceChildren();nav.hidden=editor.hidden=force;
      if(force)return;
      if(!list.length){editor.appendChild(el('p','pc-modal-note',tempsSecs(initial.horloge)===tempsCible(world)?'Les horloges correspondent.':'Aucun commit ne couvre cet écart. Utilisez la synchronisation forcée.'));return;}
      var p=list[index],actions=plans[p.id]||(plans[p.id]=[]),required=p.fin-Math.max(p.debut,tempsSecs(initial.horloge)),used=actions.reduce(function(n,a){return n+(a.type==='temps'?a.secondes:0);},0);
      nav.appendChild(button('Précédent',function(){index=Math.max(0,index-1);render();renderStepBars();}));nav.appendChild(el('span','','Commit '+(index+1)+' / '+list.length));nav.appendChild(button('Suivant',function(){index=Math.min(list.length-1,index+1);render();renderStepBars();}));
      var displayed=Dm.libelleCommit(p);editor.appendChild(el('h3','pc-block-title',displayed.titre));var publicationDescription=el('div','pc-sync-description');notesRendu(publicationDescription,displayed.description,p.mode||'plain');editor.appendChild(publicationDescription);editor.appendChild(el('p','pc-modal-note','À répartir : '+Dm.dureeTexte(Math.max(0,required-used))+' / '+Dm.dureeTexte(required)));
      var samples=Dm.lireConditions(p),temps=samples.map(function(r){return r.temperature;}).filter(function(t){return t!==null;});
      editor.appendChild(el('p','pc-modal-note','Conditions enregistrées : '+(temps.length?Math.min.apply(null,temps)+' à '+Math.max.apply(null,temps)+' °C':'température absente')+' · '+(samples.some(function(s){return s.soleil.jour;})?'jour':'')+(samples.some(function(s){return !s.soleil.jour;})?' / nuit':'')));
      var conditions=el('details','pc-sync-conditions');conditions.appendChild(el('summary','','Conditions au fil du temps'));
      samples.forEach(function(s){conditions.appendChild(el('p','pc-modal-note',Dm.dureeTexte(s.t)+' · '+s.temperature+' °C · '+s.soleil.position+' · '+Object.keys(s.meteo.phenomenes).map(function(k){var id=s.meteo.phenomenes[k];return id!=='none'&&id!=='absent'?window.OwdMeteo.phenomena.choices[k][id]:'';}).filter(Boolean).join(' · ')));});editor.appendChild(conditions);
      actions.forEach(function(a,i){
        var row=el('div','pc-sync-action');row.dataset.action=i;
        if(a.type==='temps'){
          var amount=el('input','pc-field'),unit=el('select','pc-select'),effort=el('select','pc-select');amount.type='number';amount.min='1';amount.step='1';amount.setAttribute('aria-label','Durée de l’activité '+(i+1));
          var units=[{nom:'Seconde',secondes:1}].concat(Dm.unitesTemps),divisor=a.unite||1;units.forEach(function(u){var op=el('option','',u.nom);op.value=u.secondes;unit.appendChild(op);});unit.value=divisor;unit.setAttribute('aria-label','Unité de l’activité '+(i+1));amount.value=a.secondes/divisor;
          function duration(){a.unite=Number(unit.value);a.secondes=Number(amount.value)*a.unite;changed();}amount.addEventListener('change',duration);unit.addEventListener('change',duration);
          effortsListe().forEach(function(e){var op=el('option','',e.nom);op.value=e.cle;effort.appendChild(op);});effort.value=a.effort;effort.setAttribute('aria-label','Effort de l’activité '+(i+1));effort.addEventListener('change',function(){a.effort=effort.value;changed();});row.appendChild(effort);row.appendChild(amount);row.appendChild(unit);
          var qualities=(D().repos||{}).qualitesSommeil||[];
          // La qualité est aussi accessible quand les règles la décrivent sous temps.
          qualities=tempsDef()&&Array.isArray(tempsDef().qualitesSommeil)?tempsDef().qualitesSommeil:[];
          if(a.effort==='sommeil'&&qualities.length){var quality=el('select','pc-select');quality.setAttribute('aria-label','Qualité du sommeil '+(i+1));qualities.forEach(function(q){var op=el('option','',q.nom);op.value=q.cle;quality.appendChild(op);});quality.value=a.qualite||initial.qualiteSommeil;quality.addEventListener('change',function(){a.qualite=quality.value;changed();});row.appendChild(quality);}
        }else row.appendChild(el('p','',a.nom+' × '+a.quantite));
        row.appendChild(button('↑',function(){if(i){actions.splice(i-1,0,actions.splice(i,1)[0]);changed();}}));row.appendChild(button('↓',function(){if(i<actions.length-1){actions.splice(i+1,0,actions.splice(i,1)[0]);changed();}}));row.appendChild(button('Retirer',function(){actions.splice(i,1);changed();}));var stepBars=el('details','pc-sync-step');stepBars.appendChild(el('summary','','Barres avant / après cette étape'));var content=el('div','pc-sync-bars');content.dataset.step=i;stepBars.appendChild(content);row.appendChild(stepBars);editor.appendChild(row);
      });
      editor.appendChild(button('Ajouter une durée',function(){var remaining=Math.max(0,required-used);if(!remaining){error.textContent='Réduisez une durée existante pour la découper.';return;}actions.push({type:'temps',secondes:remaining,unite:remaining%3600===0?3600:remaining%60===0?60:1,effort:initial.effort,qualite:initial.qualiteSommeil});changed();}));
      var foodRow=el('div','pc-sync-consume'),foods=el('select','pc-select'),quantity=el('input','pc-field');foods.setAttribute('aria-label','Objet à manger ou boire');quantity.setAttribute('aria-label','Quantité à consommer');quantity.type='number';quantity.min='.01';quantity.step='.01';quantity.value='1';
      initial.inv.objets.filter(function(it){return invEstIngerable(it)&&it.qte>0;}).forEach(function(it){var op=el('option','',it.nom+' ('+window.OwdInventoryData.totalQuantity(initial.inv.objets,it)+')');op.value=it.ref;foods.appendChild(op);});foodRow.appendChild(foods);foodRow.appendChild(quantity);foodRow.appendChild(button('Manger / boire',function(){var it=initial.inv.objets.find(function(it){return it.ref===foods.value;});if(!it)return;actions.push({type:'consommer',ref:it.ref,nom:it.nom,quantite:Number(quantity.value)});changed();}));editor.appendChild(foodRow);
    }
    forceInput.addEventListener('change',function(){force=forceInput.checked;changed();});
    function updated(w){
      var old=world.publications||[],next=w.publications||[];
      if(old.some(function(p,i){return !next[i]||JSON.stringify(p)!==JSON.stringify(next[i]);})){historyInvalid=true;error.textContent='L’historique a changé. Fermez puis rouvrez la synchronisation.';result=null;generation++;return;}
      if(JSON.stringify(w)!==JSON.stringify(world)){world=tempsCopie(w);changed();}
    }
    tempsWorldListeners.push(updated);
    function finalise(){
      if(busy)return false;
      if(historyInvalid){error.textContent='L’historique a changé : fermez puis rouvrez la synchronisation.';return false;}
      if(!result||!result.complet){error.textContent='Répartissez toutes les durées, ou choisissez la synchronisation forcée.';return false;}
      busy=true;error.textContent='Vérification de Monde…';var validated=result,signature=JSON.stringify(world),validatedGeneration=generation;
      tempsLireFrais().then(function(w){
        if(closed)return;if(JSON.stringify(w)!==signature){updated(w);error.textContent='Monde a avancé : terminez les nouveaux commits avant de valider.';return;}
        if(result!==validated||generation!==validatedGeneration)throw new Error('La préparation a changé : vérifiez puis validez à nouveau.');
        if(!ficheModifiable()||JSON.stringify(state)!==baseline)throw new Error('La fiche a été modifiée pendant la préparation. Fermez puis rouvrez la synchronisation.');
        if(!validated.complet||validated.cible!==tempsCible(w)||tempsSecs(validated.state.horloge)!==tempsCible(w))throw new Error('La synchronisation est incomplète.');
        if(window.__owdSyncMondeTransaction)window.__owdSyncMondeTransaction(initial);
        state=tempsCopie(validated.state);effVu=null;effMaxVu={};journalTemps=[];save();popup.fermer();remount();
      }).catch(function(e){if(!closed)error.textContent=e.message;}).finally(function(){busy=false;});return false;
    }
    var popup=dialogue('Synchronisation avec Monde',body,finalise,'Valider la synchronisation');tempsPopup=popup;
    var observer=new MutationObserver(function(){if(!body.isConnected)cleanup();});observer.observe(document.body,{childList:true,subtree:true});
    function cleanup(){if(closed)return;closed=true;generation++;tempsSyncDraftOpen=false;tempsPopup=null;observer.disconnect();engine.frame.remove();var i=tempsWorldListeners.indexOf(updated);if(i>=0)tempsWorldListeners.splice(i,1);demandeTemperatureMonde();}
    render();calculate();
  }
  function buildSynchronisationMonde(parent){
    var box=el('div','pc-world-sync'),label=el('p','pc-block-note'),button=el('button','c pc-toggle','Synchroniser');button.type='button';button.addEventListener('click',ouvreSynchronisationMonde);box.appendChild(label);box.appendChild(button);parent.appendChild(box);
    function update(){
      if(!tempsWorld){label.textContent='Lecture de l’horloge de Monde…';button.disabled=true;return;}
      var delta=tempsCible(tempsWorld)-tempsSecs(state.horloge),source=state.syncMonde&&state.syncMonde.source,other=source&&tempsWorld.chronologieId&&source!==tempsWorld.chronologieId;
      label.textContent=delta===0&&!other?'Votre personnage est synchronisé avec le monde.':'Votre personnage n’est pas synchronisé avec le monde.';
      button.disabled=!ficheModifiable();button.textContent=delta===0&&!other?'Synchronisé':'Synchroniser';box.dataset.synchronise=delta===0&&!other?'1':'0';
    }
    tempsWorldListeners.push(update);remontageNettoyage.push(function(){var i=tempsWorldListeners.indexOf(update);if(i>=0)tempsWorldListeners.splice(i,1);});hooks.push(update);update();demarreSondeTemperatureMonde();
  }
