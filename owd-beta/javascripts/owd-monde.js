/* Monde : calendrier, horloge et température. Session OwdSync identique à
 * celle de la fiche, écritures par registre, confirmation serveur et reprise. */
(function startMonde(){
  'use strict';
  var D=window.OwdMondeData,C=D&&D.sync,root=document.getElementById('monde-panneau')||document.getElementById('camp-panneau');
  if(!root)return;
  // Le repli gelé du panneau ne nomme que l'ancien script Monde.
  // Charger les nouvelles dépendances ici sans modifier cet amorceur.
  var sourceURL=document.currentScript&&document.currentScript.src||Array.from(document.scripts).map(function(s){return s.src;}).find(function(s){return /owd-monde\.js(?:\?|$)/.test(s);});
  if(sourceURL&&!document.querySelector('link[href*="owd-fiche.css"]')){
    var sharedCSS=document.createElement('link'),cssURL=new URL('../stylesheets/owd-fiche.css',sourceURL);
    cssURL.search=new URL(sourceURL).search;sharedCSS.rel='stylesheet';sharedCSS.href=cssURL.href;document.head.appendChild(sharedCSS);
  }
  if(!window.OwdMondeMeteo||!window.OwdTexte){
    var dependency=document.createElement('script'),moduleURL=new URL(!window.OwdTexte?'owd-texte.js':'owd-monde-meteo.js',sourceURL||document.baseURI);
    if(sourceURL)moduleURL.search=new URL(sourceURL).search;
    dependency.src=moduleURL.href;dependency.onload=startMonde;
    dependency.onerror=function(){root.textContent='Impossible de charger le module météo. Recharger Monde.';};document.head.appendChild(dependency);return;
  }
  var gm=false,worldIncomplete=false,currentAuthor={id:'',name:'',avatar:''};
  var charId=null,session=null,state=null,rights=false,capable=false,autoCapable=false,frozen=false,lastRead=0,timer=null,composing=false,tick=0;
  function post(m){m.ns='owd';if(charId)m.charId=charId;window.top.postMessage(m,'*');}
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  var imagesLune={};
  function imageLune(jour){
    if(imagesLune[jour])return imagesLune[jour];
    // Projection d'une sphère éclairée : terminateur elliptique, une image
    // distincte par nuit. Croissance à droite, décroissance à gauche.
    var angle=2*Math.PI*(jour-1)/28,cos=Math.cos(angle),r=42,lit='';
    if(jour===15)lit='<circle r="42"/>';
    else if(jour!==1){
      var droite=jour<15,sweep=droite?1:0,retour=droite?(cos>=0?0:1):(cos<=0?0:1);
      var fin=Math.abs(cos)<1e-10?'L 0 -42':'A '+(Math.abs(cos)*r).toFixed(6)+' 42 0 0 '+retour+' 0 -42';
      lit='<path d="M 0 -42 A 42 42 0 0 '+sweep+' 0 42 '+fin+' Z"/>';
    }
    var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">'+
      '<defs><radialGradient id="p" cx="35%" cy="28%" r="80%"><stop stop-color="#f3efe5"/><stop offset=".7" stop-color="#d6d0c3"/><stop offset="1" stop-color="#afa89a"/></radialGradient>'+
      '<clipPath id="l">'+lit+'</clipPath></defs><g transform="translate(48 48)">'+
      '<circle r="42" fill="#202124" stroke="#8f7b51" stroke-width=".8"/>'+
      '<g clip-path="url(#l)"><circle r="42" fill="url(#p)"/>'+
      '<g fill="#77776d" opacity=".16"><ellipse cx="-13" cy="-17" rx="12" ry="9"/><ellipse cx="8" cy="-10" rx="10" ry="14"/><ellipse cx="-16" cy="5" rx="14" ry="10"/><ellipse cx="-5" cy="22" rx="9" ry="7"/></g>'+
      '<g fill="none" stroke="#777369" opacity=".28" stroke-width=".8"><circle cx="17" cy="18" r="7"/><circle cx="-18" cy="-21" r="4"/><circle cx="24" cy="-11" r="3"/><circle cx="-9" cy="29" r="4"/><circle cx="-28" cy="8" r="3"/></g>'+
      '</g></g></svg>';
    return imagesLune[jour]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  var notice=el('p','om-notice'),clockFields={},dateFields={},controls=[],worldDate;
  notice.setAttribute('role','status');root.appendChild(notice);
  function message(t){notice.textContent=t||'';notice.hidden=!t;}
  function enabled(){return !!session&&rights&&capable&&!frozen&&!worldIncomplete;}
  function rendu(force){
    controls.forEach(function(n){n.disabled=!enabled();});
    if(!state)return;
    Object.keys(clockFields).forEach(function(k){var n=clockFields[k];if(force||document.activeElement!==n)n.value=state.horloge[k];});
    var depart=D.dateDepart(state.dateDepart),date=D.dateMonde(state.horloge,depart);
    Object.keys(dateFields).forEach(function(k){var n=dateFields[k];if(force||document.activeElement!==n)n.value=depart[k];});
    worldDate.replaceChildren(el('span','om-date-weekday',D.jourSemaine(date)),el('span','om-date-named',date.jour+' '+D.mois[date.mois-1]+' '+date.annee));
    worldDate.setAttribute('aria-label',D.dateTexte(date));
    worldClockText.replaceChildren(el('strong','',String(state.horloge.heures).padStart(2,'0')+':'+String(state.horloge.minutes).padStart(2,'0')+':'+String(state.horloge.secondes).padStart(2,'0')),el('span','','Jour de campagne '+state.horloge.jours));
    seasonBadge.textContent=date.saison;
    Object.keys(dateFields).forEach(function(k){dateFields[k].disabled=!enabled()||!!((state.publications&&state.publications.length)||(state.commitsEnAttente&&state.commitsEnAttente.length));});
    renderPublications();
    seasonDay.textContent='Jour '+(((date.mois-1)%3)*28+date.jour)+' / 84';
    var automatique=state.temperatureAuto===true,meteo=D.meteoMonde(state),t=meteo.temperature;
    source.value=automatique?'auto':'manuel';mode.value=state.temperatureMode||'brut';saisonMode.value=state.temperatureSaisonMode||'brut';
    autoOption.disabled=!autoCapable;autoFields.hidden=!automatique;modeInfo.hidden=true;
    weatherUI.render(state,meteo);
    syncTemperatureChoices();
    var soleil=D.soleil(state),climat=D.climat(state);
    tempBox.dataset.automatique=automatique?'1':'0';
    autoNotice.hidden=autoCapable;autoNotice.textContent='Mettre à jour l’extension et recharger Roll20 pour activer la température automatique.';
    tempControls.forEach(function(n){n.disabled=!enabled()||automatique;});
    if(force||automatique||document.activeElement!==temperature)temperature.value=t==null?'':D.arrondi(t);
    sunPhase.textContent=soleil.jour?'Jour':'Nuit';
    sunPhase.dataset.jour=soleil.jour?'1':'0';
    sunLever.textContent=soleil.lever+' h';sunPeak.textContent=soleil.pic+' h';sunSet.textContent=soleil.coucher+' h';
    sunTimes.setAttribute('aria-label','Lever : '+soleil.lever+' h · Au plus haut : '+soleil.pic+' h · Coucher : '+soleil.coucher+' h');
    var lunes=D.lunes(state);
    ['matin','soir'].forEach(function(k){
      var lune=lunes[k],r=moonFields[k];
      r.nom.textContent=lune.nom;r.phase.textContent=lune.phase;
      r.image.src=imageLune(lune.date.jour);
    });

  }
  function stop(err){frozen=true;message(err.message||String(err));rendu();}
  function transmit(){
    timer=null;if(!enabled())return;
    var lot=session.outgoing();if(Object.keys(lot).length)post({type:'save',attrs:lot});
  }
  function edit(fn){
    if(!enabled())return;
    try{fn();D.validate(state);session.capture(state);if(timer)clearTimeout(timer);timer=setTimeout(transmit,400);rendu();}
    catch(e){stop(e);}
  }
  function button(label,aria,fn){var b=el('button','om-button',label);b.type='button';b.setAttribute('aria-label',aria);b.addEventListener('click',fn);controls.push(b);return b;}
  var dateBox=el('section','om-date');dateBox.appendChild(el('h2','','Date du monde'));
  var dateHeader=el('div','om-date-header');worldDate=el('div','om-date-actuelle');dateHeader.appendChild(worldDate);var worldClockText=el('div','om-dashboard-hour');dateHeader.appendChild(worldClockText);dateBox.appendChild(dateHeader);
  var seasonInfo=el('div','om-season'),seasonBadge=el('span','om-badge'),seasonDay=el('span','om-season-day');seasonInfo.appendChild(seasonBadge);seasonInfo.appendChild(seasonDay);dateBox.appendChild(seasonInfo);
  var start=el('details','om-date-depart'),summary=el('summary','','Date de départ'),startRow=el('div','om-start-fields');start.appendChild(summary);
  [['jour','Jour',28],['mois','Mois',12],['annee','Année',1000000000]].forEach(function(a){
    var label=el('label','om-unit'),input=el(a[0]==='mois'?'select':'input',a[0]==='mois'?'om-select':'om-number');
    if(a[0]==='mois')D.mois.forEach(function(n,i){var option=el('option','',n);option.value=String(i+1);input.appendChild(option);});
    else{input.type='number';input.min='1';input.max=String(a[2]);input.step='1';}
    input.setAttribute('aria-label',a[1]+' de début de campagne');
    input.addEventListener('change',function(){var v=Number(input.value);if(!Number.isSafeInteger(v)||v<1||v>a[2]){rendu(true);return;}
      edit(function(){var depart=D.dateDepart(state.dateDepart);depart[a[0]]=v;state.dateDepart=depart;});});
    label.appendChild(input);label.appendChild(el('span','',a[1]));startRow.appendChild(label);dateFields[a[0]]=input;controls.push(input);
  });start.appendChild(startRow);dateBox.appendChild(start);root.appendChild(dateBox);
  var clockBox=el('section','om-clock');clockBox.appendChild(el('h2','','Horloge'));
  var row=el('div','om-clock-fields');
  [['jours','Jour de campagne'],['heures','Heures'],['minutes','Minutes'],['secondes','Secondes']].forEach(function(a){
    var label=el('label','om-unit'),input=el('input','om-number');input.type='number';input.min='0';input.step='1';input.readOnly=true;input.setAttribute('aria-label',a[1]);
    var baseSaisie=null;input.addEventListener('focus',function(){baseSaisie=state?C.copy(state.horloge):null;});
    input.addEventListener('input',function(){if(input.readOnly)return;var v=Number(input.value);if(input.value===''||!Number.isFinite(v)||v<0)return;
      edit(function(){var h=C.copy(baseSaisie||state.horloge);h[a[0]]=v;state.horloge=D.clock(h);});});
    input.addEventListener('blur',function(){baseSaisie=null;if(!composing)rendu();});
    label.appendChild(input);label.appendChild(el('span','',a[1]));row.appendChild(label);clockFields[a[0]]=input;controls.push(input);
  });clockBox.appendChild(row);
  root.appendChild(clockBox);
  var tempBox=el('section','om-temperature');tempBox.appendChild(el('h2','','Température'));
  var tempSummary=el('p','om-temp-summary');tempBox.appendChild(tempSummary);
  var tempSettings=el('details','om-temp-settings'),settingsTitle=el('summary','','Réglages');var settingsIcon=el('span','om-settings-icon','⚙');settingsIcon.setAttribute('aria-hidden','true');settingsTitle.insertBefore(settingsIcon,settingsTitle.firstChild);settingsTitle.setAttribute('aria-label','Réglages de température');tempSettings.appendChild(settingsTitle);
  var settingsBody=el('div','om-settings-body');tempSettings.appendChild(settingsBody);
  function choix(label,options){
    var l=el('label','om-choice'),s=el('select','om-select');s.setAttribute('aria-label',label);l.appendChild(el('span','',label));
    options.forEach(function(o){var option=el('option','',o[1]);option.value=o[0];s.appendChild(option);});l.appendChild(s);controls.push(s);return {label:l,input:s};
  }
  var sourceChoix=choix('Gestion',[['manuel','Manuelle'],['auto','Automatique']]),source=sourceChoix.input,autoOption=source.options[1];settingsBody.appendChild(sourceChoix.label);
  var autoFields=el('div','om-auto-fields');
  var modeChoix=choix('Journée',[['brut','Brut'],['progressif','Progressif']]),mode=modeChoix.input;
  var saisonChoix=choix('Saisons',[['brut','Brut'],['progressif','Progressif']]),saisonMode=saisonChoix.input;
  autoFields.appendChild(modeChoix.label);autoFields.appendChild(saisonChoix.label);settingsBody.appendChild(autoFields);
  var autoNotice=el('p','om-auto-notice');settingsBody.appendChild(autoNotice);
  var modeInfo=el('p','om-auto-notice om-climate-info');tempBox.appendChild(modeInfo);
  source.addEventListener('change',function(){edit(function(){state.temperatureAuto=source.value==='auto';});});
  mode.addEventListener('change',function(){edit(function(){state.temperatureMode=mode.value;});});
  saisonMode.addEventListener('change',function(){edit(function(){state.temperatureSaisonMode=saisonMode.value;});});
  var tempControls=[];
  var tempRow=el('div','om-temperature-row'),temperature=el('input','om-number');temperature.type='number';temperature.step='1';temperature.min='-999';temperature.max='999';temperature.placeholder='—';temperature.setAttribute('aria-label','Température en °C');controls.push(temperature);
  temperature.addEventListener('input',function(){var n=Number(temperature.value);if(temperature.value!==''&&(!Number.isFinite(n)||Math.abs(n)>999))return;
    if(!state||state.temperatureAuto===true)return;
    edit(function(){state.temperature=temperature.value===''?null:D.arrondi(n);});});
  temperature.addEventListener('blur',function(){rendu();});
  function addTemp(n){if(!state||state.temperatureAuto===true)return;edit(function(){state.temperature=Math.max(-999,Math.min(999,D.arrondi((state.temperature||0)+n)));});}
  var moins=button('−','Réduire la température de 1 °C',function(){addTemp(-1);}),plus=button('+','Augmenter la température de 1 °C',function(){addTemp(1);});tempControls.push(moins,temperature,plus);
  tempRow.appendChild(moins);tempRow.appendChild(temperature);tempRow.appendChild(el('span','om-temp-unit','°C'));tempRow.appendChild(plus);tempBox.insertBefore(tempRow,modeInfo);tempBox.appendChild(tempSettings);
  var weatherUI=window.OwdMondeMeteo.create({D:D,C:C,el:el,edit:edit,canEdit:enabled,getState:function(){return state;}});
  weatherUI.temperatureSettings.appendChild(tempBox);root.appendChild(weatherUI.element);
  tempSettings.open=true;settingsTitle.hidden=true;tempSummary.hidden=true;
  var temperatureChoiceButtons=[];
  [[sourceChoix,'thermometer','refresh'],[modeChoix,'degrees','thermometer'],[saisonChoix,'degrees','thermometer']].forEach(function(config){
    var choice=config[0],label=choice.label,select=choice.input,group=el('div','om-temperature-choice'),name=label.querySelector('span').textContent,row=el('div','pc-segs om-icon-choices');
    group.appendChild(el('div','pc-block-title',name));group.appendChild(row);label.parentNode.insertBefore(group,label);label.hidden=true;
    Array.from(select.options).forEach(function(option,i){
      var b=el('button','c pc-toggle'),icon=el('span','om-weather-icon');b.type='button';b.setAttribute('aria-label',name+' : '+option.textContent);icon.innerHTML=window.OwdMeteo.phenomena.icons[config[i+1]];b.appendChild(icon);b.appendChild(el('span','om-choice-label',option.textContent));
      b.addEventListener('click',function(){if(select.disabled||option.disabled)return;select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));});row.appendChild(b);temperatureChoiceButtons.push({button:b,select:select,option:option});
    });
  });
  function syncTemperatureChoices(){temperatureChoiceButtons.forEach(function(c){var on=c.select.value===c.option.value;c.button.disabled=c.select.disabled||c.option.disabled;c.button.classList.toggle('on',on);c.button.setAttribute('aria-pressed',String(on));});}
  var sunBox=el('section','om-sun');sunBox.appendChild(el('h2','','Soleil'));
  var sunStatus=el('div','om-sun-status'),sunPhase=el('span','om-badge om-sun-phase'),sunTimes=el('div','om-sun-times');sunStatus.appendChild(sunPhase);sunBox.appendChild(sunStatus);sunBox.appendChild(sunTimes);
  function sunStat(label){var box=el('div','om-sun-stat'),v=el('strong');box.appendChild(v);box.appendChild(el('span','',label));sunTimes.appendChild(box);return v;}
  var sunLever=sunStat('Lever'),sunPeak=sunStat('Au plus haut'),sunSet=sunStat('Coucher');
  var moonBox=el('section','om-moon');moonBox.appendChild(el('h2','','Lune blanche'));
  var moonGrid=el('div','om-moon-grid'),moonFields={};
  [['matin','Nuit du Matin'],['soir','Nuit du Soir']].forEach(function(a){
    var card=el('div','om-moon-night');card.dataset.nuit=a[0];card.setAttribute('role','group');card.setAttribute('aria-label',a[1]);
    card.appendChild(el('h3','',a[1]));
    var image=el('img','om-moon-image');image.width=80;image.height=80;image.alt='';card.appendChild(image);
    var name=el('strong','om-moon-name'),phase=el('p','om-moon-phase');
    card.appendChild(name);card.appendChild(phase);moonGrid.appendChild(card);
    moonFields[a[0]]={nom:name,phase:phase,image:image};
  });moonBox.appendChild(moonGrid);
  root.appendChild(sunBox);root.appendChild(moonBox);
  root.classList.add('perso-fiche','om-world-sheet');
  root.querySelectorAll(':scope > section').forEach(function(section){section.classList.add('pc-block');var heading=section.querySelector(':scope > h2');if(heading)heading.classList.add('pc-block-title');});
  // Deux volets : historique dépliable et formulaire, tableau météo courant.
  var currentPane=el('div','om-world-current'),leftPane=el('aside','om-world-sidebar');
  Array.from(root.children).forEach(function(n){if(n!==notice)currentPane.appendChild(n);});
  var historyBox=el('section','pc-block om-history');historyBox.appendChild(el('h2','pc-block-title','Historique'));
  var historyList=el('div','om-history-list');historyBox.appendChild(historyList);leftPane.appendChild(historyBox);
  var publishBox=el('section','pc-block om-publish'),composeHeader=el('div','om-commit-header'),authorAvatar=el('img','om-author-avatar');
  publishBox.setAttribute('aria-label','Prochain commit');
  var publishTitle=el('input','pc-edit-field om-commit-title'),publishDescription=el('textarea','pc-notes pc-tech-rank-desc-input'),preparedInfo=el('p','pc-block-note'),publishError=el('p','pc-block-note');
  publishTitle.type='text';publishTitle.placeholder='Titre';publishTitle.maxLength=160;publishTitle.setAttribute('aria-label','Titre du commit');
  authorAvatar.alt='Auteur du prochain commit';authorAvatar.width=28;authorAvatar.height=28;composeHeader.appendChild(authorAvatar);composeHeader.appendChild(publishTitle);publishBox.appendChild(composeHeader);
  publishDescription.placeholder='Description';publishDescription.maxLength=10000;publishDescription.rows=4;publishDescription.setAttribute('aria-label','Description du commit');publishBox.appendChild(publishDescription);
  var descriptionMode='plain',previewing=false,modeRow=el('div','pc-notes-controls om-description-controls'),modeButtons=[],previewButton=el('button','pc-mini','Aperçu'),descriptionPreview=el('div','pc-prose-read om-description-preview');
  var modes=el('div','pc-notes-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Format de la description');
  [['plain','Brut'],['markdown','Markdown']].forEach(function(pair){var b=el('button','pc-mini',pair[1]);b.type='button';b.addEventListener('click',function(){descriptionMode=pair[0];renderDescription();});modes.appendChild(b);modeButtons.push({button:b,id:pair[0]});});
  previewButton.type='button';previewButton.addEventListener('click',function(){previewing=!previewing;renderDescription();});modeRow.appendChild(modes);modeRow.appendChild(previewButton);publishBox.appendChild(modeRow);publishBox.appendChild(descriptionPreview);
  function renderDescription(){modeButtons.forEach(function(b){b.button.setAttribute('aria-pressed',String(b.id===descriptionMode));});previewButton.hidden=descriptionMode!=='markdown';descriptionPreview.hidden=!previewing||descriptionMode!=='markdown';publishDescription.hidden=!descriptionPreview.hidden;previewButton.textContent=descriptionPreview.hidden?'Aperçu':'Écrire';if(!descriptionPreview.hidden)window.OwdTexte.rendre(descriptionPreview,publishDescription.value,descriptionMode);}
  publishDescription.addEventListener('input',renderDescription);renderDescription();
  var durationFields={},durationsBox=el('div','om-commit-durations');durationsBox.setAttribute('role','group');durationsBox.setAttribute('aria-label','Durée du commit');
  D.unitesTemps.forEach(function(unit){var field=el('label','pc-f om-duration-field'),input=el('input','pc-edit-field');input.type='number';input.min='0';input.step='1';input.placeholder='0';input.value='';input.setAttribute('aria-label',unit.nom+' — durée du commit');field.appendChild(el('span','pc-tech-rank-label',unit.nom));field.appendChild(input);durationFields[unit.nom]=input;input.addEventListener('input',renderPublications);durationsBox.appendChild(field);controls.push(input);});publishBox.appendChild(durationsBox);publishBox.appendChild(preparedInfo);
  function duration(){var total=0;D.unitesTemps.forEach(function(unit){var value=Number(durationFields[unit.nom].value);if(!Number.isSafeInteger(value)||value<0)throw new Error('Les durées doivent être des nombres entiers positifs ou nuls.');total+=value*unit.secondes;});if(!Number.isSafeInteger(total))throw new Error('Durée trop grande.');return total;}
  var commitButton=button('Commit','Créer le commit',function(){
    if(!gm||!enabled()||Object.keys(session.pending).length)return;
    try{var counts={};Object.keys(durationFields).forEach(function(k){counts[k]=Number(durationFields[k].value)||0;});var next=D.creerCommitTemps(state,publishTitle.value,publishDescription.value,duration(),{mode:descriptionMode,auteur:currentAuthor,durees:counts});
      edit(function(){state=next;});publishTitle.value='';publishDescription.value='';Object.keys(durationFields).forEach(function(k){durationFields[k].value='';});previewing=false;renderDescription();publishError.textContent='';renderPublications();transmit();
    }catch(e){publishError.textContent=e.message;}
  });
  var pushButton=button('Push','Envoyer les commits',function(){if(!gm||!enabled()||Object.keys(session.pending).length)return;try{var next=D.pousserCommits(state);edit(function(){state=next;});publishError.textContent='';renderPublications();transmit();}catch(e){publishError.textContent=e.message;}});
  var commitActions=el('div','pc-segs om-commit-actions');commitActions.appendChild(commitButton);commitActions.appendChild(pushButton);publishBox.appendChild(commitActions);publishError.setAttribute('role','status');publishBox.appendChild(publishError);leftPane.appendChild(publishBox);
  root.appendChild(leftPane);root.appendChild(currentPane);root.classList.add('om-publications-layout');
  controls.push(publishTitle,publishDescription);publishTitle.addEventListener('input',renderPublications);
  var fallbackAvatar='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="#777"/><circle cx="16" cy="12" r="6" fill="#ddd"/><path d="M5 30c0-14 22-14 22 0" fill="#ddd"/></svg>');
  function avatar(img,author){var url=author&&author.avatar||'';try{var parsed=new URL(url,location.href);url=/^https?:$/.test(parsed.protocol)&&url?parsed.href:fallbackAvatar;}catch(e){url=fallbackAvatar;}if(img.getAttribute('src')!==url)img.src=url;img.alt=author&&author.name?'Avatar de '+author.name:'Avatar indisponible';img.title=author&&author.name||'Auteur inconnu';img.referrerPolicy='no-referrer';img.onerror=function(){if(img.src!==fallbackAvatar)img.src=fallbackAvatar;};}
  function renderPublications(){
    if(!state||!historyList)return;
    var pubs=state.publications||[],pending=state.commitsEnAttente||[],all=pubs.concat(pending),sig=JSON.stringify(all.map(function(p){return [p.id,p.titre,p.description,p.mode,p.auteur,pending.indexOf(p)>=0];}));
    if(historyList.dataset.signature!==sig){
      var expanded=new Set(Array.from(historyList.querySelectorAll('details[open]')).map(function(n){return n.dataset.commit;}));historyList.dataset.signature=sig;historyList.replaceChildren();
      if(!all.length)historyList.appendChild(el('p','pc-block-note','Aucun commit.'));
      all.slice().reverse().forEach(function(p){
        var entry=el('details','om-history-entry');entry.dataset.commit=p.id;entry.open=expanded.has(p.id);var head=el('summary','om-history-summary'),img=el('img','om-author-avatar'),title=el('span','om-history-title',p.titre);img.width=26;img.height=26;avatar(img,p.auteur);head.appendChild(img);head.appendChild(title);entry.appendChild(head);
        var description=el('div','pc-prose-read om-history-description');window.OwdTexte.rendre(description,p.description,p.mode||'plain');entry.appendChild(description);
        var status=el('div','om-history-status',D.dureeTexte(p.fin-p.debut)+' · '+(pending.indexOf(p)>=0?'En attente de push':'Envoyé'));entry.appendChild(status);historyList.appendChild(entry);
      });
    }
    avatar(authorAvatar,currentAuthor);var seconds=0;try{seconds=duration();preparedInfo.textContent='Durée : '+D.dureeTexte(seconds);}catch(e){preparedInfo.textContent=e.message;}
    commitButton.disabled=!enabled()||!gm||!seconds||!publishTitle.value.trim()||Object.keys(session.pending).length>0;
    pushButton.disabled=!enabled()||!gm||!pending.length||Object.keys(session.pending).length>0;pushButton.textContent='Push'+(pending.length?' ('+pending.length+')':'');
    publishTitle.disabled=publishDescription.disabled=!enabled()||!gm;Object.keys(durationFields).forEach(function(k){durationFields[k].disabled=!enabled()||!gm;});modeButtons.forEach(function(b){b.button.disabled=!enabled()||!gm;});previewButton.disabled=!enabled()||!gm;
    if(!gm)publishError.textContent='Seul le MJ peut créer et envoyer des commits.';
  }
  // Un seul tableau courant : date/heure, météo et prévisions, puis soleil/lune.
  currentPane.classList.add('om-weather-dashboard');dateBox.classList.add('om-dashboard-date');clockBox.hidden=true;weatherUI.temperatureSettings.appendChild(start);
  var skyDetails=el('div','om-dashboard-sky');skyDetails.appendChild(sunBox);skyDetails.appendChild(moonBox);currentPane.appendChild(skyDetails);
  document.addEventListener('compositionstart',function(){composing=true;});document.addEventListener('compositionend',function(){composing=false;rendu();});
  function load(){if(charId)post({type:'load',resync:true});}
  function discovery(){post({type:'need-bridge'});post({type:'monde-char'});}
  function juge(d){return d.gm===true||String(d.controlledby||'').split(',').some(function(s){return s==='all'||(d.moi&&s===d.moi);});}
  window.addEventListener('message',function(ev){
    if(ev.data&&ev.data.ns==='owd'&&ev.data.type==='panel-theme'&&(ev.source===window.parent||ev.source===window.top)){document.documentElement.classList.toggle('night',!!ev.data.nuit);return;}
    var d=ev.data;if(ev.source!==window.top||!d||d.ns!=='owd')return;
    if(d.type==='monde-char-result'){
      if(!d.charId){if(d.pret!==false)message('Créer un personnage Roll20 nommé « Monde » et le partager avec les joueurs.');rights=false;rendu();return;}
      // Une frame reste liée au premier personnage pour toute sa vie.
      if(charId&&charId!==d.charId){stop('Le personnage Monde a changé : rouvrir le panneau.');return;}
      gm=d.gm===true;charId=d.charId;rights=juge(d);capable=d.monde===1;autoCapable=d.mondeData===1;if(!capable){message('Mettre à jour l’extension et recharger Roll20.');rendu();return;}load();
    }else if(d.type==='hydrate'&&d.charId===charId){
      if(d.collaboration!==1||d.resync!==true){capable=false;message('Mettre à jour l’extension et recharger Roll20.');rendu();return;}
      if(d.fresh!==true||d.sur!==true||frozen)return;
      try{
        if(d.player){currentAuthor={id:String(d.player.id||''),name:String(d.player.name||''),avatar:String(d.player.avatar||'')};}
        if(!session){state=D.read(d.attrs||{});session=new C.Session(d.attrs||{},state);}
        else{var rec=session.receive(d.attrs||{});if(rec){state=D.validate(rec.state);if(rec.lost)message('Certaines modifications restent en attente de confirmation Roll20.');}}
        worldIncomplete=false;lastRead=Date.now();rendu();
        if(!rights)message('Lecture seule : partager le personnage Monde avec ce joueur.');
        else if(!Object.keys(session.pending).length)message('');
        transmit();
      }catch(e){if(/Historique de temps|L’horloge ne correspond|Conditions historiques/.test(e.message)){worldIncomplete=true;message('Réception des commits en cours…');rendu();}else stop(e);}
    }
  });
  message('Lecture de Monde…');rendu();post({type:'panneau',titre:'Monde',nuit:document.documentElement.classList.contains('night'),w:980,h:760});discovery();
  setInterval(function(){if(!charId||++tick%10===0)discovery();load();transmit();if(lastRead&&Date.now()-lastRead>12000)message('La synchronisation ne répond plus. Les modifications locales restent en attente.');},1200);
})();
