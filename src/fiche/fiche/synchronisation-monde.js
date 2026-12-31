  // Résolution de temps : le moteur tourne dans un document séparé, jamais sur state vivant.
  var tempsSimulation = window.__owdSimulationOnly === true;
  var tempsSyncDraftOpen = false, tempsWorld = null, tempsWorldAt = 0, tempsWorldListeners = [], tempsReadWaiters = [];
  var tempsScript = document.currentScript && document.currentScript.src;
  var tempsPopup = null, tempsOpenPending=false, tempsReadSequence=0;
  var tempsWorldWire=null; // Le même client de révision que toutes les fiches.
  function tempsCopie(v){return JSON.parse(JSON.stringify(v));}
  function tempsSecs(h){h=h||{};return (Number(h.jours)||0)*86400+(Number(h.heures)||0)*3600+(Number(h.minutes)||0)*60+(Number(h.secondes)||0);}
  function tempsDernier(w){var a=w.publications||[];return a.length?a[a.length-1].id:null;}
  function tempsCible(w){return window.OwdMondeData.secondesCampagne(w.horloge);}
  function tempsEtatStat(s){
    var r={};Object.keys(s.etat).forEach(function(k){var m;try{m=maxDe(k);}catch(e){m=null;}var v=s.etat[k];if(typeof v==='number'||v===null){r[k]={valeur:v===null?m:v,max:Number.isFinite(m)?m:null};}});
    r.effondrement={valeur:effondrement(),max:effPlafond()};return r;
  }
  var tempsMemo=null;
  function tempsSimule(initial,data,w,plans,force){
    if(!window.__owdSimulationOnly)throw new Error('La simulation exige un document isolé.');
    DATA=tempsCopie(data);state=normalize(tempsCopie(initial));journalTemps=[];effVu=null;effMaxVu={};recupExpireModule={};
    if(state.dateNaissance&&!state.dateDebutCampagne)state.dateDebutCampagne=dateAgeMonde(w.dateDepart||window.OwdMondeData.dateDepart());
    executeMods();
    var memoKey=JSON.stringify([initial,w,force]),memoEnabled=!force&&!(state.mods||[]).length;
    if(!memoEnabled||!tempsMemo||tempsMemo.key!==memoKey||tempsMemo.data!==data)tempsMemo={key:memoKey,data:data,actions:[]};
    var memo=tempsMemo.actions,memoIndex=0,lastAcces=null;
    var Dm=window.OwdMondeData,target=Dm.secondesCampagne(w.horloge),before=tempsEtatStat(state),steps=[],complete=true,previewAt=before;
    var savedTemperature=state.temperature,savedLink=state.temperatureMonde;
    var incompatible=tempsSecs(state.horloge)>target||Dm.synchronisationInvalide(w,state.syncMonde);
    if(force&&incompatible){state=tempsCopie(initial);state.horloge=Dm.horlogePersonnage(target);}
    else{
      var position=tempsSecs(state.horloge);
      if(position>target)throw new Error('Le personnage est en avance. Activez « Ignorer Temps Manquant » pour recaler uniquement son horloge.');
      if(Dm.synchronisationInvalide(w,state.syncMonde))throw new Error('La chronologie déjà résolue a changé. Activez « Ignorer Temps Manquant » pour recaler uniquement l’horloge.');
      state.inv.objets.forEach(function(it){it._owdSyncFoodRef=it.ref;});
      var publications=w.publications||[],random=Math.random,seed=2166136261;
      JSON.stringify([initial.inv,initial.horloge,w.chronologieId]).split('').forEach(function(c){seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;});
      Math.random=function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      try{
        for(var pi=0;pi<publications.length;pi++){
          var p=publications[pi];if(p.fin<=position)continue;
          if(position<p.debut){if(!force)throw new Error('Une partie de l’historique manque.');position=p.debut;state.horloge=Dm.horlogePersonnage(position);}
          var rows=Dm.lireConditions(p),rowIndex=0,actions=plans[p.id]||[],start=position,accesLieu=Dm.lieuCommit(p).soleilPossible;
          for(var ai=0;ai<actions.length;ai++){
            var a=actions[ai],sig=JSON.stringify([p.id,ai,position,a]),cached=memoEnabled&&memo[memoIndex];
            if(cached&&cached.sig===sig){
              state=tempsCopie(cached.state);position=cached.position;effVu=cached.effVu;effMaxVu=tempsCopie(cached.effMaxVu);seed=cached.seed;
              temperatureMondeValeur=cached.temperature;temperatureMondeDisponible=cached.disponible;lastAcces=cached.lastAcces;steps.push(tempsCopie(cached.step));previewAt=cached.step.apres;memoIndex++;continue;
            }
            if(memoEnabled&&memo.length>memoIndex)memo.length=memoIndex;
            var statsBefore=tempsEtatStat(state);previewAt=statsBefore;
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
              if(!effortsListe().some(function(e){return e.cle===a.effort;})){if(force){position+=a.secondes;state.horloge=Dm.horlogePersonnage(position);continue;}throw new Error('Choisissez un effort pour chaque activité.');}
              recupSynchroniseSuivi();state.effort=a.effort;if(a.qualite)state.qualiteSommeil=a.qualite;lastAcces=accesLieu&&a.rayonsSoleil===true;
              var end=position+a.secondes;
              while(position<end){
                while(rowIndex+1<rows.length&&rows[rowIndex+1].t<=position)rowIndex++;
                var sample=rows[rowIndex],next=rowIndex+1;
                // Les relevés contigus ayant les mêmes conditions de règle constituent une période unique.
                while(next<rows.length&&rows[next].t<end&&rows[next].temperature===sample.temperature&&rows[next].soleil.jour===sample.soleil.jour)next++;
                var stop=Math.min(end,next<rows.length?rows[next].t:p.fin);
                state.rayonsSoleil=lastAcces&&sample.soleil.jour===true;
                if(sample.temperature===null)throw new Error('Température historique absente : retirez cette activité puis activez « Ignorer Temps Manquant ».');
                temperatureMondeValeur=sample.temperature;temperatureMondeDisponible=true;state.temperatureMonde=true;
                var n=stop-position;if(avancerSecondesCalcul(n)!==n)throw new Error('Règles de temps indisponibles.');position=stop;
              }
            }else throw new Error('Étape inconnue');
            steps.push({publication:p.id,index:ai,avant:statsBefore,apres:tempsEtatStat(state),horloge:tempsCopie(state.horloge)});previewAt=steps[steps.length-1].apres;
            if(memoEnabled&&memoIndex<128)memo[memoIndex]={sig:sig,state:tempsCopie(state),position:position,effVu:effVu,effMaxVu:tempsCopie(effMaxVu),seed:seed,temperature:temperatureMondeValeur,disponible:temperatureMondeDisponible,lastAcces:lastAcces,step:tempsCopie(steps[steps.length-1])};
            memoIndex++;
          }
          if(position!==p.fin){if(!force){complete=false;break;}position=p.fin;state.horloge=Dm.horlogePersonnage(position);}
          if(position===start&&p.fin>start){complete=false;break;}
        }
        if(position!==target){if(force)state.horloge=Dm.horlogePersonnage(target);else complete=false;}
      }catch(e){if(!e||typeof e!=='object')e=new Error(String(e));e.owdTempsPreview={avant:before,apres:previewAt,etapes:steps,complet:false,cible:target};throw e;}finally{Math.random=random;}
      if(complete&&lastAcces!==null)state.rayonsSoleil=lastAcces&&Dm.soleil(w).jour===true;
      state.temperature=savedTemperature;state.temperatureMonde=savedLink;state.inv.objets.forEach(function(it){delete it._owdSyncFoodRef;});
    }
    if(complete)state.syncMonde={source:w.chronologieId||null,publication:tempsDernier(w),secondes:target,mode:force?'force':'resolu'};
    return {state:tempsCopie(state),avant:before,apres:tempsEtatStat(state),etapes:steps,complet:complete,cible:target};
  }
  function clientLectureMonde(){return tempsWorldWire||(tempsWorldWire=new window.OwdSync.Transport.Client());}
  function confirmeLectureMonde(d,error,w){
    // Les lectures explicites attendent leur propre réponse, pas un ancien heartbeat.
    var pending=tempsReadWaiters.filter(function(r){return d.fresh===undefined||d.requestId===r.id;});
    tempsReadWaiters=tempsReadWaiters.filter(function(r){return pending.indexOf(r)<0;});
    pending.forEach(function(r){r.received(error,w);});
  }
  function recoitChronologieMonde(d){
    if(!d||!d.ready||d.status!=='sur')return null;
    try{
      var wire=clientLectureMonde(),r=wire.receive(d);
      if(!r){wire.reset();demandeTemperatureMonde(true,d.requestId);return null;}
      var changed=r.changed||!tempsWorld;
      if(changed)tempsWorld=window.OwdMondeData.read(r.attrs);
      tempsWorldAt=Date.now();
      if(state&&state.dateNaissance&&!state.dateDebutCampagne){state.dateDebutCampagne=dateAgeMonde(tempsWorld.dateDepart||window.OwdMondeData.dateDepart());refresh();}
      if(changed)tempsWorldListeners.slice().forEach(function(fn){fn(tempsWorld);});
      confirmeLectureMonde(d,null,tempsWorld);return {state:tempsWorld,changed:changed};
    }catch(e){if(tempsWorldWire)tempsWorldWire.reset();tempsWorldAt=0;confirmeLectureMonde(d,e);return null;}
  }
  function tempsLireFrais(){return new Promise(function(resolve,reject){
    var id='world-'+(++tempsReadSequence),done=false,entry={id:id,received:received};
    function received(e,w){if(done)return;done=true;clearTimeout(timer);if(e)reject(e);else resolve(w);}
    var timer=setTimeout(function(){var i=tempsReadWaiters.indexOf(entry);if(i>=0)tempsReadWaiters.splice(i,1);received(new Error('Monde ne répond pas. Aucune modification appliquée.'));},window.OwdSync.Transport.cadence.readTimeout);
    tempsReadWaiters.push(entry);demandeTemperatureMonde(true,id);
  });}
  function tempsMoteurIsole(){
    var source=tempsScript||Array.from(document.scripts).map(function(s){return s.src;}).find(function(s){return /owd-fiche\.js/.test(s);});
    if(!source)throw new Error('Adresse du moteur de fiche indisponible.');
    var url=new URL('owd-temps-worker.js',source);url.search=new URL(source).search;
    var worker=null,pending=null,initialized=false,closed=false,seq=0;
    function stop(reason){if(worker)worker.terminate();worker=null;initialized=false;if(pending){var p=pending;pending=null;p.reject(new Error(reason||'Calcul annulé.'));}}
    function ensure(){
      if(worker)return;
      worker=new Worker(url.href);
      worker.onmessage=function(ev){var m=ev.data;if(!pending||m.id!==pending.id)return;var p=pending;pending=null;
        if(m.error){var e=new Error(m.error);if(m.preview)e.owdTempsPreview=m.preview;p.reject(e);}else p.resolve(m.result);
      };
      worker.onerror=function(e){if(e.preventDefault)e.preventDefault();stop(e.message||'Le moteur de simulation ne charge pas.');};
      worker.onmessageerror=function(){stop('Réponse de simulation illisible.');};
    }
    return {
      run:function(initial,data,w,plans,ignore){
        if(closed)return Promise.reject(new Error('Simulation fermée.'));
        if(pending)stop();
        return new Promise(function(resolve,reject){
          try{ensure();var id=++seq;pending={id:id,resolve:resolve,reject:reject};
            worker.postMessage({id:id,initial:initial,data:initialized?null:data,world:w,plans:plans,ignore:ignore});initialized=true;
          }catch(e){stop(e.message);reject(e);}
        });
      },
      cancel:function(){if(pending)stop();},
      close:function(){closed=true;stop();}
    };
  }
  var tempsBarresOrdre=[['pv','PV'],['pe','PE'],['pm','PM'],['pc','PC'],['pr','Repos'],['ps','Satiété'],['ph','Hydratation'],['expo','Exposition'],['contenance','Contenance'],['pi','Innocence'],['effondrement','Effondrement']];
  // Une même échelle pour les deux valeurs, y compris si le maximum change.
  function tempsComparaisonJauge(cle,avant,apres){
    var a=Number.isFinite(avant.valeur)?avant.valeur:0,b=apres&&Number.isFinite(apres.valeur)?apres.valeur:null;
    var scale=Math.max(1,Math.abs(a),b===null?0:Math.abs(b),Number.isFinite(avant.max)?Math.abs(avant.max):0,apres&&Number.isFinite(apres.max)?Math.abs(apres.max):0);
    var signed=cle==='expo'||a<0||b!==null&&b<0,min=signed?-scale:0,max=scale;
    function position(n){return (n-min)/(max-min)*100;}
    var stops=[0,a];if(b!==null)stops.push(b);stops=stops.filter(function(n,i,all){return all.indexOf(n)===i;}).sort(function(x,y){return x-y;});
    var segments=[];for(var i=1;i<stops.length;i++){
      var left=stops[i-1],right=stops[i],mid=(left+right)/2,inBefore=mid>Math.min(0,a)&&mid<Math.max(0,a),inAfter=b!==null&&mid>Math.min(0,b)&&mid<Math.max(0,b);
      if(!inBefore&&!inAfter)continue;
      segments.push({left:position(left),width:position(right)-position(left),kind:b===null||inBefore&&inAfter?'base':b>a?'gain':'loss',side:mid<0?'froid':'chaud'});
    }
    return {segments:segments,zero:position(0),before:position(a),after:b===null?null:position(b),delta:b===null?null:b-a,signed:signed,min:min,max:max,
      beforeMax:Number.isFinite(avant.max)?position(avant.max):null,afterMax:apres&&Number.isFinite(apres.max)?position(apres.max):null};
  }
  // Réutilise la silhouette et le contour EXACTS du module Contenance.
  // Une même échelle verticale pour avant/après, étendue seulement en surcharge.
  function tempsEstomacComparaison(chart,values,a,b,description){
    var current=b||a,fig=el('div','pc-estomac pc-sync-estomac pc-sync-contenance'),svg=jaugeEstomac();
    var taux=current.max>0?Math.max(0,current.valeur/current.max):current.valeur>0?1.45:0;
    fig.style.setProperty('--owd-contenance-taux',String(clamp(taux,0,1.45)));
    fig.classList.toggle('over',current.valeur>current.max);fig.classList.toggle('pc-sync-estomac-noir',taux>=1.45);
    fig.setAttribute('role','img');fig.setAttribute('aria-label',description);fig.title=values.title;
    fig.dataset.scaleMin=chart.min;fig.dataset.scaleMax=chart.max;
    // Le remplissage s'étend du bas (224) jusqu'au haut utile (17) de l'estomac.
    var original=svg.querySelector('.pc-estomac-plein'),liquide=original.parentNode;original.remove();
    chart.segments.forEach(function(s){
      var rect=document.createElementNS(svg.namespaceURI,'rect'),y=224-(s.left+s.width)*2.07,h=s.width*2.07;
      rect.setAttribute('x','0');rect.setAttribute('y',String(y));rect.setAttribute('width','240');rect.setAttribute('height',String(h));
      rect.setAttribute('class','pc-sync-estomac-segment '+s.kind);rect.dataset.kind=s.kind;
      var tip=document.createElementNS(svg.namespaceURI,'title');tip.textContent=s.kind==='base'?(b?'Part conservée':'Valeur avant'):s.kind==='gain'?'Gain':'Perte';rect.appendChild(tip);
      liquide.appendChild(rect);
      if(s.kind!=='base'&&s.left>0){
        var line=document.createElementNS(svg.namespaceURI,'line');line.setAttribute('x1','0');line.setAttribute('x2','240');line.setAttribute('y1',String(224-s.left*2.07));line.setAttribute('y2',String(224-s.left*2.07));line.setAttribute('class','pc-sync-estomac-boundary');liquide.appendChild(line);
      }
    });
    values.className='pc-estomac-val';fig.appendChild(svg);fig.appendChild(values);return fig;
  }
  function tempsStatBarres(container,before,after){
    container.replaceChildren();
    var modules={};
    function number(n){return Number.isFinite(n)?reserveFmt(n):'—';}
    tempsBarresOrdre.forEach(function(info){var k=info[0],a=before[k],b=after&&after[k];if(!a)return;
      var chart=tempsComparaisonJauge(k,a,b),current=b||a,row=el('div','pc-sync-bar pc-vital-res t-'+k);row.dataset.reserve=k;
      var head=el('div','pc-vital-tete pc-vital-tete-reglable'),title=el('div','pc-block-title pc-vital-titre');title.appendChild(el('span','pc-vital-nom',info[1]));head.appendChild(title);
      var delta=el('span','pc-sync-delta'),visibleDelta=b?Math.floor(b.valeur)-Math.floor(a.valeur):null;
      if(visibleDelta){delta.textContent=(visibleDelta>0?'+':'')+number(visibleDelta);delta.dataset.variation=visibleDelta>0?'gain':'loss';}delta.hidden=!visibleDelta;head.appendChild(delta);
      var values=el('span','pc-vital-val'),value=el('strong','pc-vital-num pc-sync-value-after',b?number(b.valeur):'—');values.appendChild(value);
      if(Number.isFinite(current.max))values.appendChild(el('span','pc-vital-max','/ '+(k==='expo'?'±':'')+number(current.max)));
      values.title='Avant : '+number(a.valeur)+(Number.isFinite(a.max)?' / '+number(a.max):'')+(b?' · Après : '+number(b.valeur)+(Number.isFinite(b.max)?' / '+number(b.max):''):' · Aperçu indisponible');if(k!=='contenance')head.appendChild(values);row.appendChild(head);
      var description=info[1]+' : avant '+number(a.valeur)+(b?', après '+number(b.valeur)+', variation '+(visibleDelta>0?'+':'')+number(visibleDelta):', après indisponible')+(Number.isFinite(current.max)?', maximum '+number(current.max):'');
      if(k==='contenance')row.appendChild(tempsEstomacComparaison(chart,values,a,b,description));
      else{
      var meter=el('div','pc-vital-jauge pc-sync-jauge'+(k==='effondrement'?' pc-eff-global-jauge':''));meter.setAttribute('role','img');
      meter.setAttribute('aria-label',description);
      meter.dataset.scaleMin=chart.min;meter.dataset.scaleMax=chart.max;
      chart.segments.forEach(function(s){var part=el('i','pc-sync-segment '+s.kind+(k==='expo'?' '+s.side:''));part.style.left=s.left+'%';part.style.width=s.width+'%';part.dataset.kind=s.kind;part.title=s.kind==='base'?(b?'Part conservée':'Valeur avant'):s.kind==='gain'?'Gain':'Perte';part.setAttribute('aria-hidden','true');meter.appendChild(part);});
      if(chart.signed){var zero=el('span','pc-sync-zero');zero.style.left=chart.zero+'%';zero.setAttribute('aria-hidden','true');meter.appendChild(zero);}
      row.appendChild(meter);
      }
      // Même découpage que la fiche : une carte par réserve, sauf Survie.
      var groupe=/^(pr|ps|ph)$/.test(k)?"survie":k;
      if(!modules[groupe]){modules[groupe]=el("div","pc-block pc-vital pc-sync-reserve-card");modules[groupe].dataset.reserveGroup=groupe;container.appendChild(modules[groupe]);}
      modules[groupe].appendChild(row);
    });
  }
  function ouvreSynchronisationMonde(fresh){
    if(!ficheModifiable()||tempsPopup)return;
    if(fresh!==true){if(tempsOpenPending)return;tempsOpenPending=true;tempsLireFrais().then(function(){tempsOpenPending=false;ouvreSynchronisationMonde(true);}).catch(function(e){tempsOpenPending=false;flash(e.message);});return;}
    if(!tempsWorld)return;
    var Dm=window.OwdMondeData,baseline=JSON.stringify(state),initial=tempsCopie(state),world=tempsCopie(tempsWorld),plans={},ignore=false,index=0,result=null,generation=0,busy=false,closed=false,historyInvalid=false,stepView=null,beforeStats=null,previewTimer=null,foodDraft=null;
    var engine;try{engine=tempsMoteurIsole();}catch(e){flash(e.message);return;}
    tempsSyncDraftOpen=true;
    var body=el('div','pc-modal-body pc-time-sync'),status=el('div','pc-stat pc-sync-clocks'),columns=el('div','pc-sync-columns'),left=el('div','pc-sync-plan'),right=el('section','pc-sync-summary');
    var listBox=el('section','pc-block pc-sync-commits'),editor=el('section','pc-sync-editor'),inventory=el('section','pc-block pc-sync-inventory'),summaryHead=el('div','pc-sync-bilan-head'),summaryTitle=el('h3','pc-block-title pc-sync-bilan-title','Bilan'),bars=el('div','pc-sync-bars'),error=el('p','pc-sync-status');
    error.setAttribute('role','status');error.setAttribute('aria-live','polite');inventory.hidden=true;
    var summaryScope=el('span','pc-sync-bilan-scope');summaryScope.hidden=true;
    var backToTotal=button('Total',function(){stepView=null;drawBars();},'pc-toggle');backToTotal.setAttribute('aria-label','Bilan');var backGroup=group(backToTotal);backGroup.hidden=true;
    summaryHead.appendChild(summaryTitle);summaryHead.appendChild(summaryScope);summaryHead.appendChild(backGroup);right.appendChild(summaryHead);right.appendChild(bars);
    left.appendChild(listBox);left.appendChild(editor);left.appendChild(inventory);columns.appendChild(left);columns.appendChild(right);body.appendChild(status);body.appendChild(columns);body.appendChild(error);
    function pending(){return (world.publications||[]).filter(function(p){return p.fin>tempsSecs(initial.horloge);});}
    function button(text,fn,kind){var b=el('button','c '+(kind||'pc-action'),text);b.type='button';b.addEventListener('click',function(){if(!busy&&!closed&&ficheModifiable())fn();});return b;}
    function group(){var g=el('div','pc-segs');Array.prototype.forEach.call(arguments,function(b){g.appendChild(b);});return g;}
    function durationText(n){return Number.isSafeInteger(n)&&n>=0?Dm.dureeTexte(n):'Durée invalide';}
    function used(actions){return actions.reduce(function(n,a){return n+(a.type==='temps'?a.secondes:0);},0);}
    function required(p){return p.fin-Math.max(p.debut,tempsSecs(initial.horloge));}
    function canValidate(){return !busy&&!closed&&!historyInvalid&&!!result&&result.complet&&!foodDraft&&ficheModifiable();}
    function controls(){if(!popup)return;body.querySelectorAll('input,select').forEach(function(n){n.disabled=busy||!ficheModifiable();});popup.valider.disabled=!canValidate();ignoreButton.disabled=busy||historyInvalid||!ficheModifiable();ignoreButton.classList.toggle('on',ignore);ignoreButton.setAttribute('aria-pressed',String(ignore));right.setAttribute('aria-busy',String(!result));}
    function planStatus(p){
      var actions=plans[p.id]||[],n=used(actions),unset=actions.some(function(a){return a.type==='temps'&&!a.effort;});
      if(!Number.isSafeInteger(n)||n>required(p)||actions.some(function(a){return a.type==='temps'&&(!Number.isSafeInteger(a.secondes)||a.secondes<=0);}))return 'error';
      return unset||n<required(p)?(ignore?'ignored':'missing'):'ready';
    }
    function updateCommit(b,p){
      var plan=planStatus(p);b.dataset.planStatus=plan;b.title=plan==='missing'?'Activités incomplètes':plan==='error'?'Durée invalide':plan==='ignored'?'Temps manquant ignoré':'Durée répartie';b.querySelector('.pc-sync-commit-duration').textContent=durationText(required(p));
    }
    function setStatus(message,kind){error.textContent=message||'';error.dataset.kind=kind||'error';}
    function updatePlanSummary(){
      var list=pending(),p=list[index];listBox.querySelectorAll('[data-publication]').forEach(function(b){var pub=list.find(function(v){return v.id===b.dataset.publication;});if(pub)updateCommit(b,pub);});
      if(!p)return;var actions=plans[p.id]||[],remaining=required(p)-used(actions),progress=editor.querySelector('[data-sync-progress]');
      if(progress){progress.textContent=durationText(used(actions))+' / '+durationText(required(p));progress.dataset.planStatus=planStatus(p);progress.title='Durée répartie / durée à synchroniser';}
      var add=editor.querySelector('[data-sync-add]');if(add)add.disabled=remaining<=0;
      editor.querySelectorAll('[data-action]').forEach(function(row){var a=actions[Number(row.dataset.action)];if(!a||a.type!=='temps')return;row.dataset.effort=a.effort?'set':ignore?'ignored':'missing';var input=row.querySelector('.pc-sync-effort-field select');if(input)input.setAttribute('aria-invalid',String(!a.effort&&!ignore));});
    }
    function changed(rebuild){
      engine.cancel();result=null;if(rebuild!==false){
        var focus=document.activeElement,field=focus&&focus.getAttribute('aria-label'),row=focus&&focus.closest('[data-action]'),action=row&&row.dataset.action,scroll=left.scrollTop,weather=editor.querySelector('.pc-sync-conditions'),opened=weather&&weather.open;
        stepView=null;foodDraft=null;render();left.scrollTop=scroll;if(opened){var details=editor.querySelector('.pc-sync-conditions');if(details)details.open=true;}
        if(field&&row){var updatedRow=Array.from(editor.querySelectorAll('[data-action]')).find(function(n){return n.dataset.action===action;}),target=updatedRow&&Array.from(updatedRow.querySelectorAll('[aria-label]')).find(function(n){return n.getAttribute('aria-label')===field;});if(target&&!target.disabled)target.focus({preventScroll:true});}
      }else updatePlanSummary();
      if(!stepView){summaryScope.hidden=true;backGroup.hidden=true;}generation++;controls();
      if(previewTimer)clearTimeout(previewTimer);previewTimer=setTimeout(function(){previewTimer=null;calculate();},70);
    }
    function calculate(){
      var gen=++generation;setStatus('Calcul de l’aperçu.','pending');controls();
      var simPlans=plans,draftValid=foodDraft&&Number.isFinite(foodDraft.quantite)&&foodDraft.quantite>0&&foodDraft.quantite<=foodDraft.available;
      if(draftValid){simPlans=tempsCopie(plans);simPlans[foodDraft.publication]=simPlans[foodDraft.publication]||[];simPlans[foodDraft.publication].splice(foodDraft.at,0,{type:'consommer',ref:foodDraft.ref,nom:foodDraft.nom,quantite:foodDraft.quantite});}
      var problem='';
      engine.run(initial,D(),world,simPlans,ignore).catch(function(e){if(closed||gen!==generation||historyInvalid)throw e;if(e.owdTempsPreview){problem=e.message;return e.owdTempsPreview;}throw e;}).then(function(r){
        if(historyInvalid)return;
        if(closed||gen!==generation)return;beforeStats=r.avant;result=r;drawBars();
        if(foodDraft)setStatus(draftValid?'Aperçu de la consommation.':'Quantité indisponible.',draftValid?'draft':'error');
        else if(problem)setStatus(problem,problem==='Choisissez un effort pour chaque activité.'?'plan':'error');
        else setStatus(r.complet?(ignore?'Prêt à valider. Le temps non réparti sera ignoré.':'Prêt à valider.'):'Répartissez le temps restant, ou activez « Ignorer Temps Manquant ».',r.complet?'ready':'plan');
        controls();
      }).catch(function(e){if(!closed&&gen===generation&&!historyInvalid){result=null;setStatus(e.message,'error');controls();}});
    }
    function drawBars(){
      if(!result)return;var step=stepView&&result.etapes.find(function(s){return s.publication===stepView.publication&&s.index===stepView.index;});
      summaryScope.textContent=step?'Étape '+(step.index+1):'';summaryScope.hidden=!step;bars.setAttribute('aria-label',step?"Bilan de l'étape "+(step.index+1):'Bilan de toute la synchronisation');backGroup.hidden=!step;
      tempsStatBarres(bars,step?step.avant:result.avant,step?step.apres:result.apres);
      editor.querySelectorAll('[data-preview]').forEach(function(b){var p=pending()[index],active=!!(step&&step.index===Number(b.dataset.preview)&&p&&step.publication===p.id);b.disabled=!!foodDraft||!p||!result.etapes.some(function(s){return s.publication===p.id&&s.index===Number(b.dataset.preview);});b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));});
    }
    function statCell(label,value,cls){var cell=el('div','c '+(cls||''));cell.appendChild(el('span','k',label));cell.appendChild(el('strong','v',value));return cell;}
    function clockText(h){return [h.heures,h.minutes].concat(h.secondes?[h.secondes]:[]).map(function(n){return String(n).padStart(2,'0');}).join(':');}
    function dateText(d){return d.jour+' '+Dm.mois[d.mois-1]+' '+d.annee;}
    function periodCell(label,at){var cell=statCell(label,clockText(at.horloge),'pc-sync-instant');cell.appendChild(el('span','pc-sync-date',dateText(at.date)));return cell;}
    function weatherPanel(p,start,period){
      var samples=Dm.lireConditions(p),first=0;while(first+1<samples.length&&samples[first+1].t<=start)first++;
      samples=samples.slice(first);function sand(r){return r.meteo&&r.meteo.phenomenes&&r.meteo.phenomenes.sandstorm||'none';}var sable=samples.some(function(r){return sand(r)!=='none';});var lo=Infinity,hi=-Infinity;samples.forEach(function(r){if(Number.isFinite(r.temperature)){lo=Math.min(lo,r.temperature);hi=Math.max(hi,r.temperature);}});
      var details=el('details','pc-sync-conditions'),summary=el('summary','pc-sync-weather-summary');summary.appendChild(el('span','pc-sync-weather-label',sable?'Météo · Tempête de sable':'Météo'));summary.appendChild(el('strong','pc-sync-weather-temperature',lo===Infinity?'—':(lo===hi?fmtP(lo):fmtP(lo)+' – '+fmtP(hi))+' °C'));details.appendChild(summary);
      // Relevés alignés, chargés par lots au lieu de tous les afficher dès l'ouverture.
      var wrap=el('div','pc-sync-weather-scroll'),table=el('table','pc-sync-weather-table'),head=el('thead'),hr=el('tr');['Date','Heure','°C','Soleil'].concat(sable?['Sable']:[]).forEach(function(t){hr.appendChild(el('th','',t));});head.appendChild(hr);table.appendChild(head);var tbody=el('tbody');table.appendChild(tbody);wrap.appendChild(table);details.appendChild(wrap);
      var count=0,more=button('Afficher la suite',function(){appendRows();});var moreGroup=group(more);moreGroup.hidden=true;details.appendChild(moreGroup);
      function appendRows(){var end=Math.min(samples.length,count+48);for(;count<end;count++){var r=samples[count],t=Math.max(start,r.t),h=Dm.horlogePersonnage(t),d=t===start?period.debut.date:r.date,row=el('tr');[dateText(d),clockText(h),r.temperature===null?'—':fmtP(r.temperature),r.soleil.position].concat(sable?[({none:'—',light:'Légère',strong:'Forte',violent:'Violente'})[sand(r)]||'—']:[]).forEach(function(v){row.appendChild(el('td','',v));});tbody.appendChild(row);}moreGroup.hidden=count>=samples.length;}
      details.addEventListener('toggle',function(){if(details.open&&!count)appendRows();});return details;
    }
    function render(){
      var list=pending();list.forEach(function(p){if(!Object.prototype.hasOwnProperty.call(plans,p.id)){var n=required(p);plans[p.id]=[{type:'temps',secondes:n,unite:n%3600===0?3600:n%60===0?60:1,effort:'',qualite:initial.qualiteSommeil,rayonsSoleil:initial.rayonsSoleil===true}];}});index=Math.max(0,Math.min(index,list.length-1));
      var character=tempsSecs(initial.horloge),target=tempsCible(world),delta=target-character;
      status.replaceChildren(statCell('Personnage',durationText(character)),statCell('Monde',durationText(target)),statCell('Écart',(delta<0?'−':'')+durationText(Math.abs(delta)),delta<0?'pc-sync-clock-danger':delta>0?'pc-sync-clock-gap':''));
      listBox.replaceChildren(el('h3','pc-block-title','Chronologie'));editor.replaceChildren();inventory.hidden=true;
      if(character>target||Dm.synchronisationInvalide(world,initial.syncMonde)){editor.hidden=true;listBox.appendChild(el('p','pc-block-note','Chronologie modifiée. Recalage de l’horloge avec « Ignorer Temps Manquant ».'));return;}
      if(!list.length){listBox.appendChild(el('p','pc-block-note',character===target?'Horloges synchronisées.':'Recalage avec « Ignorer Temps Manquant ».'));editor.hidden=true;return;}editor.hidden=false;
      var commits=el('div','pc-sync-commit-list');listBox.appendChild(commits);
      list.forEach(function(p,i){var b=button('',function(){index=i;stepView=null;if(foodDraft)changed();else{render();drawBars();controls();}},'pc-toggle pc-sync-commit');b.classList.toggle('on',i===index);b.setAttribute('aria-pressed',String(i===index));b.setAttribute('aria-label','Commit '+(i+1)+' : '+Dm.libelleCommit(p).titre);b.dataset.publication=p.id;
        b.appendChild(el('strong','pc-sync-commit-name',Dm.libelleCommit(p).titre));b.appendChild(el('span','pc-sync-commit-duration'));updateCommit(b,p);commits.appendChild(b);
      });
      var p=list[index],actions=plans[p.id]||(plans[p.id]=[]),displayed=Dm.libelleCommit(p),remaining=required(p)-used(actions),start=Math.max(p.debut,character);
      var context=el('section','pc-block pc-sync-period');context.appendChild(el('h3','pc-block-title',displayed.titre));var place=Dm.lieuCommit(p);context.appendChild(el('div','pc-sync-location',place.region+' · '+place.lieu));var description=el('div','pc-sync-description');notesRendu(description,displayed.description,p.mode||'plain');description.hidden=!displayed.description;context.appendChild(description);
      var period=Dm.intervalleCommit(Object.assign({},p,{debut:start})),periodRow=el('div','pc-stat pc-sync-period-row');periodRow.appendChild(periodCell('Début',period.debut));periodRow.appendChild(statCell('Durée',durationText(required(p)),'pc-sync-period-duration'));periodRow.appendChild(periodCell('Fin',period.fin));context.appendChild(periodRow);context.appendChild(weatherPanel(p,start,period));editor.appendChild(context);
      var activityHead=el('div','pc-sync-activity-head'),activityTitle=el('h3','pc-block-title','Activités'),progress=el('span','pc-sync-progress');progress.dataset.syncProgress='1';activityHead.appendChild(activityTitle);activityHead.appendChild(progress);editor.appendChild(activityHead);
      function iconButton(glyph,label,fn,kind){var b=button(glyph,fn,kind);b.title=label;b.setAttribute('aria-label',label);return b;}
      actions.forEach(function(a,i){
        var row=el('div','pc-block pc-sync-action');row.dataset.action=i;var top=el('div','pc-sync-action-head'),title=el('h3','pc-block-title',a.type==='temps'?'Activité '+(i+1):'Manger / boire');top.appendChild(title);
        var preview=iconButton('','Voir les barres',function(){stepView={publication:p.id,index:i};drawBars();if(window.matchMedia("(max-width:640px)").matches)right.scrollIntoView({block:"start"});},'pc-toggle pc-sync-preview');var chart=el('span','pc-sync-chart-icon');chart.setAttribute('aria-hidden','true');for(var j=0;j<3;j++)chart.appendChild(el('i'));preview.appendChild(chart);preview.dataset.preview=i;preview.disabled=!result||!result.etapes.some(function(s){return s.publication===p.id&&s.index===i;});preview.setAttribute('aria-pressed','false');
        var up=iconButton('↑',"Monter l'étape "+(i+1),function(){actions.splice(i-1,0,actions.splice(i,1)[0]);changed();});up.disabled=i===0;var down=iconButton('↓',"Descendre l'étape "+(i+1),function(){actions.splice(i+1,0,actions.splice(i,1)[0]);changed();});down.disabled=i===actions.length-1;
        var remove=iconButton('×','Retirer',function(){actions.splice(i,1);changed();},'pc-action pc-sync-remove');var tools=group(preview,up,down,remove);tools.classList.add('pc-sync-action-tools');top.appendChild(tools);row.appendChild(top);
        if(a.type==='temps'){
          var fields=el('div','pc-sync-time-fields'),amount=el('input','pc-saisie'),unit=el('select','pc-saisie'),effort=el('select','pc-saisie');amount.type='number';amount.min='1';amount.step='1';amount.setAttribute('aria-label','Durée de l’activité '+(i+1));
          var units=[{nom:'Seconde',secondes:1}].concat(Dm.unitesTemps),divisor=a.unite||1;units.forEach(function(u){var op=el('option','',u.nom);op.value=u.secondes;unit.appendChild(op);});unit.value=divisor;unit.setAttribute('aria-label','Unité de l’activité '+(i+1));amount.value=a.secondes/divisor;
          function duration(){a.unite=Number(unit.value);a.secondes=Number(amount.value)*a.unite;changed(false);}amount.addEventListener('input',duration);unit.addEventListener('change',duration);
          var emptyEffort=el('option','','—');emptyEffort.value='';effort.appendChild(emptyEffort);effortsListe().forEach(function(e){var op=el('option','',e.nom);op.value=e.cle;effort.appendChild(op);});effort.value=a.effort||'';effort.setAttribute('aria-label','Effort de l’activité '+(i+1));effort.addEventListener('change',function(){a.effort=effort.value;changed();});fields.appendChild(fld('Effort',effort,'pc-sync-effort-field'));fields.appendChild(fld('Durée',amount));fields.appendChild(fld('Unité',unit));row.appendChild(fields);
          var solar=button('Rayons du soleil',function(){a.rayonsSoleil=!a.rayonsSoleil;changed();},'pc-toggle pc-sync-solar');solar.disabled=!place.soleilPossible;solar.classList.toggle('on',place.soleilPossible&&a.rayonsSoleil===true);solar.setAttribute('aria-pressed',String(place.soleilPossible&&a.rayonsSoleil===true));solar.title=place.soleilPossible?'Accès aux rayons du soleil pendant la journée':'Lieu protégé des rayons du soleil';row.appendChild(group(solar));
          var qualities=tempsDef()&&Array.isArray(tempsDef().qualitesSommeil)?tempsDef().qualitesSommeil:[];
          if(a.effort==='sommeil'&&qualities.length){var quality=el('select','pc-saisie');quality.setAttribute('aria-label','Qualité du sommeil '+(i+1));qualities.forEach(function(q){var op=el('option','',q.nom);op.value=q.cle;quality.appendChild(op);});quality.value=a.qualite||initial.qualiteSommeil;quality.addEventListener('change',function(){a.qualite=quality.value;changed();});row.appendChild(fld('Qualité du sommeil',quality));}
          var split=button('Diviser',function(){if(a.secondes<2)return;var first=Math.floor(a.secondes/2),next=tempsCopie(a);a.secondes=first;a.unite=first%3600===0?3600:first%60===0?60:1;next.secondes-=first;next.unite=next.secondes%3600===0?3600:next.secondes%60===0?60:1;actions.splice(i+1,0,next);changed();});split.disabled=a.secondes<2;split.setAttribute('aria-label','Diviser l’activité '+(i+1));row.appendChild(group(split,button('Manger / boire avant',function(){openFood(p,i);})));
        }else{var food=initial.inv.objets.find(function(it){return it.ref===a.ref;});var foodLine=el('div','pc-sync-food-line');if(food)foodLine.appendChild(invVignetteObjet(food));foodLine.appendChild(el('strong','',a.nom+' × '+fmtP(a.quantite)));row.appendChild(foodLine);}
        editor.appendChild(row);
      });
      var add=button('Ajouter une durée',function(){var n=required(p)-used(actions);if(n<=0)return;actions.push({type:'temps',secondes:n,unite:n%3600===0?3600:n%60===0?60:1,effort:initial.effort,qualite:initial.qualiteSommeil,rayonsSoleil:initial.rayonsSoleil===true});changed();});add.disabled=remaining<=0;add.dataset.syncAdd='1';
      var addGroup=group(add,button('Manger / boire',function(){openFood(p,actions.length);}));addGroup.classList.add('pc-sync-add-actions');editor.appendChild(addGroup);updatePlanSummary();controls();
    }
    function available(it){var n=Number(it.qte)||0;Object.keys(plans).forEach(function(id){plans[id].forEach(function(a){if(a.type==='consommer'&&a.ref===it.ref)n-=a.quantite;});});return Math.max(0,n);}
    function openFood(p,at){
      var previousDraft=foodDraft;foodDraft=null;inventory.hidden=false;inventory.replaceChildren(el('h3','pc-block-title','Inventaire · manger / boire'));
      var grid=el('div','pc-obj-tiles pc-sync-food-grid'),detail=el('div','pc-sync-food-detail'),search=el('input','pc-saisie');search.type='search';search.placeholder='Rechercher un aliment ou une boisson';search.setAttribute('aria-label','Rechercher dans l’inventaire');inventory.appendChild(fld('Rechercher',search));inventory.appendChild(grid);inventory.appendChild(detail);
      function draw(){grid.replaceChildren();var items=initial.inv.objets.filter(function(it){return invEstIngerable(it)&&available(it)>0&&(!search.value||(it.nom||'').toLocaleLowerCase().includes(search.value.toLocaleLowerCase()));});
        if(!items.length)grid.appendChild(el('p','pc-block-note','Aucun aliment ou boisson disponible.'));
        items.forEach(function(it){var tile=el('button','pc-obj-tile');tile.type='button';tile.setAttribute('aria-label',(it.nom||'Objet')+' · '+fmtP(available(it))+' disponible');tile.appendChild(invVignetteObjet(it));var foot=el('div','pc-obj-foot');foot.appendChild(el('span','nm',it.nom));foot.appendChild(el('span','qte','× '+fmtP(available(it))));tile.appendChild(foot);grid.appendChild(tile);
          tile.addEventListener('click',function(){grid.querySelectorAll('.sel').forEach(function(t){t.classList.remove('sel');});tile.classList.add('sel');detail.replaceChildren(el('div','pc-block-title',it.nom));detail.appendChild(el('p','pc-block-note',(INV_NOMS[it.ou]||'Inventaire')+' · '+fmtP(available(it))+' disponible'));
            var quantity=el('input','pc-saisie');quantity.type='number';quantity.min='.01';quantity.max=String(available(it));quantity.step='.01';quantity.value=String(Math.min(1,available(it)));quantity.setAttribute('aria-label','Quantité à consommer');detail.appendChild(fld('Quantité',quantity));
            var consume=button('Ajouter la consommation',function(){var q=Number(quantity.value);if(!Number.isFinite(q)||q<=0||q>available(it))return;foodDraft=null;(plans[p.id]||(plans[p.id]=[])).splice(at,0,{type:'consommer',ref:it.ref,nom:it.nom,quantite:q});changed();});
            function check(){var q=Number(quantity.value);consume.disabled=!Number.isFinite(q)||q<=0||q>available(it);foodDraft={publication:p.id,at:at,ref:it.ref,nom:it.nom,quantite:q,available:available(it)};stepView=null;changed(false);}quantity.addEventListener('input',check);detail.appendChild(group(consume));check();detail.scrollIntoView({block:'nearest'});
          });
        });
      }
      search.addEventListener('input',function(){foodDraft=null;detail.replaceChildren();draw();changed(false);});draw();inventory.appendChild(group(button('Fermer l’inventaire',function(){foodDraft=null;inventory.hidden=true;changed(false);},'pc-toggle')));inventory.scrollIntoView({block:'nearest'});if(previousDraft)changed(false);
    }
    function updated(w){
      var old=world.publications||[],next=w.publications||[];
      if(old.some(function(p,i){return !next[i]||JSON.stringify(p)!==JSON.stringify(next[i]);})){historyInvalid=true;engine.cancel();setStatus('L’historique a changé. Fermez puis rouvrez la synchronisation.','error');result=null;generation++;controls();return;}
      if(JSON.stringify(w)!==JSON.stringify(world)){world=tempsCopie(w);changed();}
    }
    tempsWorldListeners.push(updated);
    function finalise(){
      if(!canValidate())return false;
      busy=true;controls();setStatus('Vérification de Monde…','pending');var validated=result,signature=JSON.stringify(world),validatedGeneration=generation;
      tempsLireFrais().then(function(w){
        if(closed)return;if(JSON.stringify(w)!==signature){updated(w);if(!historyInvalid)setStatus('Monde a avancé : terminez les nouveaux commits avant de valider.','error');return;}
        if(result!==validated||generation!==validatedGeneration)throw new Error('La préparation a changé : vérifiez puis validez à nouveau.');
        if(!ficheModifiable()||JSON.stringify(state)!==baseline)throw new Error('La fiche a été modifiée pendant la préparation. Fermez puis rouvrez la synchronisation.');
        if(!validated.complet||validated.cible!==tempsCible(w)||tempsSecs(validated.state.horloge)!==tempsCible(w))throw new Error('La synchronisation est incomplète.');
        if(window.__owdSyncMondeTransaction)window.__owdSyncMondeTransaction(initial);
        state=tempsCopie(validated.state);effVu=null;effMaxVu={};journalTemps=[];save();popup.fermer();remount();
      }).catch(function(e){if(!closed){setStatus(e.message,'error');result=null;}}).finally(function(){busy=false;controls();});return false;
    }
    var popup=dialogue('Synchronisation avec Monde',body,finalise,'Valider et Synchroniser',{strict:true});tempsPopup=popup;popup.element.classList.add('pc-time-modal');
    var ignoreButton=button('Ignorer Temps Manquant',function(){ignore=!ignore;changed();},'pc-toggle');ignoreButton.setAttribute('aria-pressed','false');
    var footerLeft=group(ignoreButton),footerRight=group(popup.annuler,popup.valider);popup.annuler.className='c pc-toggle';popup.valider.className='c pc-action pc-sync-validate';popup.actions.replaceChildren(footerLeft,footerRight);popup.actions.classList.add('pc-sync-footer');popup.valider.disabled=true;
    var observer=new MutationObserver(function(){if(!body.isConnected)cleanup();});observer.observe(document.body,{childList:true,subtree:true});
    function cleanup(){if(closed)return;closed=true;generation++;if(previewTimer)clearTimeout(previewTimer);tempsSyncDraftOpen=false;tempsPopup=null;observer.disconnect();popup.deverrouiller();engine.close();var i=tempsWorldListeners.indexOf(updated);if(i>=0)tempsWorldListeners.splice(i,1);demandeTemperatureMonde();}
    render();calculate();
  }
  function buildSynchronisationMonde(parent){
    var box=el('div','pc-world-sync'),label=el('p','pc-block-note'),commands=el('div','pc-segs'),button=el('button','c pc-toggle','Synchroniser');button.type='button';button.addEventListener('click',ouvreSynchronisationMonde);box.appendChild(label);commands.appendChild(button);box.appendChild(commands);parent.appendChild(box);
    function update(){
      if(!tempsWorld){label.textContent='Lecture de l’horloge de Monde…';button.disabled=true;return;}
      var delta=tempsCible(tempsWorld)-tempsSecs(state.horloge),other=window.OwdMondeData.synchronisationInvalide(tempsWorld,state.syncMonde);
      label.textContent=delta===0&&!other?'Votre personnage est synchronisé avec le monde.':'Votre personnage n’est pas synchronisé avec le monde.';
      button.disabled=!ficheModifiable();button.textContent=delta===0&&!other?'Synchronisé':'Synchroniser';box.dataset.synchronise=delta===0&&!other?'1':'0';
    }
    tempsWorldListeners.push(update);remontageNettoyage.push(function(){var i=tempsWorldListeners.indexOf(update);if(i>=0)tempsWorldListeners.splice(i,1);});hooks.push(update);update();demarreSondeTemperatureMonde();
  }
