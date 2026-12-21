/* Module Météo de Monde : mêmes pc-block, pc-gear, pc-segs et tuiles que la fiche. */
(function(root){
  'use strict';
  // Images de https://outward.wiki.gg/wiki/Locations, mêmes fichiers que
  // leurs copies historiques static.wikia.nocookie.net/outward_gamepedia/.
  // Captures Outward — Nine Dots Studio ; noms originaux et versions ci-dessous.
  var REGIONS=[
    {id:'chersonese',name:'Chersonèse',file:'Cherso_Thumb.png',hash:'3c74ce',position:'50% 50%'},
    {id:'enmerkar',name:'Enmerkar',file:'Enmerkar_Forest_thumb.png',hash:'ebab3d',position:'50% 50%'},
    {id:'plateau-antique',name:'Plateau antique',file:'Antique_Plateau_Thumb.png',hash:'804e66',position:'50% 50%'},
    {id:'marais-sanctifies',name:'Marais sanctifiés',file:'Hallowed_Marsh_thumb.png',hash:'c7159b',position:'30% 50%',pending:true},
    {id:'abrassar',name:'Abrassar',file:'Abrassar_Thumb.png',hash:'79e425',position:'65% 50%'},
    {id:'caldera',name:'Caldera',file:'Caldera_Thumb.png',hash:'b96aa7',position:'100% 50%',pending:true}
  ];
  // Références géographiques du wiki, une par combinaison. Les captures déjà
  // intégrées de l'extérieur restent locales. Les autres sont choisies parmi
  // les images du véritable article ; pas de carte ou de portrait d'ennemi.
  var SOURCES_LIEUX={
    chersonese:{ville:'Cierzo',interieur:'Cierzo player house',souterrain:'Blister Burrow'},
    enmerkar:{ville:'Berg',interieur:'Berg player house',souterrain:'Forest Hives'},
    'plateau-antique':{ville:'Harmattan',interieur:'Harmattan player house',souterrain:'Troglodyte Warren'},
    abrassar:{ville:'Levant',interieur:'Levant player house',souterrain:'Sand Rose Cave'}
  };
  var wiki='https://outward.wiki.gg',photos=new Map();
  function wikiPhoto(region,key){
    var page=(SOURCES_LIEUX[region]||{})[key],cacheKey=region+'/'+key;if(!page||typeof root.fetch!=='function'||typeof root.DOMParser!=='function')return Promise.resolve(null);
    if(photos.has(cacheKey))return photos.get(cacheKey);
    // Lire seulement le contenu public de la page, jamais injecter son HTML.
    var url=wiki+'/api.php?action=parse&prop=text&format=json&formatversion=2&origin=*&page='+encodeURIComponent(page);
    var request=root.fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'}).then(function(r){if(!r.ok)throw Error('Wiki indisponible');return r.json();}).then(function(json){
      if(!json.parse||typeof json.parse.text!=='string')return null;
      var doc=new root.DOMParser().parseFromString(json.parse.text,'text/html'),candidates=[];
      doc.querySelectorAll('img').forEach(function(img){
        var src=img.getAttribute('data-src')||img.getAttribute('src');if(!src)return;
        var address;try{address=new URL(src,wiki);}catch(e){return;}
        if(address.protocol!=='https:'||!(address.hostname==='outward.wiki.gg'||address.hostname.endsWith('.wiki.gg')))return;
        var width=Number(img.getAttribute('width')||0),height=Number(img.getAttribute('height')||0);if(width<100||height<70)return;
        var container=img.closest('figure,.thumb,.gallerybox'),caption=container&&container.querySelector('figcaption,.thumbcaption,.gallerytext');
        var words=(address.pathname+' '+(img.getAttribute('alt')||'')+' '+(caption?caption.textContent:'')).toLowerCase().replace(/[_-]/g,' ');
        if(/map|banner|icon|logo|portrait|entrance|exterior|loot|chest/.test(words))return;
        var indoor=/interior|inside|bedroom|kitchen|living room|room|bed in/.test(words);
        var score=width*height+(indoor?1e7:0);
        // Ne pas faire passer une façade pour un intérieur. Pour les grottes,
        // une image du lieu reste admissible si elle n'est pas une carte/entrée.
        if((key==='interieur'||page==='Forest Hives')&&!indoor)return;
        if(key==='ville'&&indoor)return;
        candidates.push({url:address.href,score:score});
      });
      candidates.sort(function(a,b){return b.score-a.score;});return candidates.length?candidates[0].url:null;
    }).catch(function(){return null;});photos.set(cacheKey,request);return request;
  }
  function create(ctx){
    var D=ctx.D,P=root.OwdMeteo.phenomena,el=ctx.el,editing=false,state=null,current=null,view='day',offset=0,forecastKey='',forecastToken=0;
    var module=el('section','pc-block pc-editable om-weather');module.dataset.module='meteo';
    var title=el('div','pc-block-title','Météo actuelle'),gear=el('button','pc-gear','⚙︎');gear.type='button';gear.title='Modifier ce module';gear.setAttribute('aria-label','Modifier Météo');gear.setAttribute('aria-expanded','false');
    title.appendChild(gear);module.appendChild(title);
    function svg(name){var n=el('span','om-weather-icon');n.innerHTML=P.icons[name]||P.icons.na;n.setAttribute('aria-hidden','true');return n;}
    function mainIcon(m){var s=m.phenomena.selection;return s.sandstorm&&s.sandstorm!=='none'?P.iconName('sandstorm',s.sandstorm,D.soleil(state).jour):s.thunder==='present'?P.iconName('thunder','present',D.soleil(state).jour):s.hail!=='none'?P.iconName('hail',s.hail,D.soleil(state).jour):s.snow!=='none'?P.iconName('snow',s.snow,D.soleil(state).jour):s.rain!=='none'?P.iconName('rain',s.rain,D.soleil(state).jour):s.fog==='present'?P.iconName('fog','present',D.soleil(state).jour):P.iconName('sky',s.sky,D.soleil(state).jour);}
    function btn(label,icon,fn){var b=el('button','c pc-toggle');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.appendChild(svg(icon));b.appendChild(el('span','om-choice-label',label));b.addEventListener('click',fn);return b;}
    function degree(v){return v===null?'—':(Math.round(v*10)/10).toLocaleString('fr-FR').replace('-','−')+'°';}
    var regions=el('div','om-region-grid');regions.setAttribute('role','group');regions.setAttribute('aria-label','Région');
    var regionButtons=[];
    REGIONS.forEach(function(r){
      var b=el('button','pc-obj-tile om-region-tile'),img=el('img');b.type='button';b.dataset.region=r.id;b.setAttribute('aria-label',r.name+(r.pending?' — indisponible':''));b.title=r.name+(r.pending?' — profil météo à définir':'');
      // Les fichiers d'origine du wiki gardent toute leur hauteur. object-fit:
      // cover découpe uniquement la largeur pour obtenir des cases carrées.
      img.src='assets/monde/regions/'+r.id+'.webp';img.alt='';img.loading='lazy';img.style.objectPosition=r.position;img.referrerPolicy='no-referrer';
      b.appendChild(img);var foot=el('span','pc-obj-foot');foot.appendChild(el('span','nm',r.name));b.appendChild(foot);
      if(r.pending)b.classList.add('om-region-pending');
      b.addEventListener('click',function(){if(r.pending)return;ctx.edit(function(){ctx.getState().temperatureRegion=r.id;});});
      regionButtons.push({button:b,region:r});regions.appendChild(b);
    });
    var now=el('div','om-weather-now'),heroIcon=el('div','om-weather-hero-icon'),heroText=el('div','om-weather-hero-text'),temperature=el('div','om-weather-temperature'),conditions=el('div','om-weather-description'),phase=el('div','om-weather-time');
    temperature.setAttribute('aria-label','Température actuelle');temperature.setAttribute('aria-live','polite');
    heroText.appendChild(temperature);heroText.appendChild(conditions);heroText.appendChild(phase);now.appendChild(heroIcon);now.appendChild(heroText);module.appendChild(now);
    var active=el('div','om-weather-active');active.setAttribute('aria-label','Phénomènes actifs');module.appendChild(active);
    var location=el('div','om-weather-location'),locationName=el('strong'),changeRegion=el('button','pc-mini','Changer de lieu');changeRegion.type='button';changeRegion.addEventListener('click',function(){if(!editing)gear.click();regions.scrollIntoView({block:'nearest'});});location.appendChild(locationName);location.appendChild(changeRegion);module.insertBefore(location,now);
    var editor=el('div','pc-edit-only om-weather-editor');editor.id='om-meteo-edition';gear.setAttribute('aria-controls',editor.id);module.appendChild(editor);
    var regionSettings=el('fieldset','om-phenomenon-field');regionSettings.appendChild(el('legend','pc-block-title','Région'));regionSettings.appendChild(regions);editor.appendChild(regionSettings);
    var placeSettings=el('fieldset','om-phenomenon-field'),places=el('div','om-place-grid');placeSettings.appendChild(el('legend','pc-block-title','Lieu'));places.setAttribute('role','group');places.setAttribute('aria-label','Lieu');placeSettings.appendChild(places);editor.appendChild(placeSettings);
    var placeButtons=[],imageRegion='';
    Object.entries(D.lieux).forEach(function(pair){var id=pair[0],name=pair[1],b=el('button','pc-obj-tile om-place-tile'),img=el('img'),foot=el('span','pc-obj-foot');b.type='button';b.dataset.lieu=id;b.setAttribute('aria-label',name);img.alt='';img.hidden=true;img.referrerPolicy='no-referrer';foot.appendChild(el('span','nm',name));b.appendChild(img);b.appendChild(foot);places.appendChild(b);
      b.addEventListener('click',function(){ctx.edit(function(){ctx.getState().temperatureLieu=id;});});placeButtons.push({button:b,img:img,id:id,name:name});
    });
    function updatePlaces(){
      if(!state)return;var region=state.temperatureRegion||'chersonese';
      placeButtons.forEach(function(b){var on=D.lieu(state)===b.id;b.button.disabled=!ctx.canEdit();b.button.classList.toggle('sel',on);b.button.setAttribute('aria-pressed',String(on));});
      if(!editing||imageRegion===region)return;imageRegion=region;
      placeButtons.forEach(function(b){
        var page=(SOURCES_LIEUX[region]||{})[b.id];b.button.title=page?b.name+' — '+page:b.name+' — '+D.regions[region];b.button.dataset.region=region;b.img.hidden=true;b.img.removeAttribute('src');
        function show(url){if(imageRegion!==region||!url)return;b.img.onload=function(){if(imageRegion===region)b.img.hidden=false;};b.img.onerror=function(){b.img.hidden=true;};b.img.src=url;}
        if(b.id==='exterieur'){show('assets/monde/regions/'+region+'.webp');return;}
        // Les captures préparées localement priment sur la recherche du wiki.
        var local='assets/monde/lieux/'+region+'/'+b.id+'.webp';b.img.onload=function(){if(imageRegion===region)b.img.hidden=false;};b.img.onerror=function(){if(imageRegion===region)wikiPhoto(region,b.id).then(show);};b.img.src=local;
      });
    }
    var groups=[];
    Object.entries({sky:'Ciel',wind:'Vent',rain:'Pluie',snow:'Neige',hail:'Grêle',fog:'Brouillard',thunder:'Orage',sandstorm:'Tempête de sable'}).forEach(function(pair){
      var category=pair[0],fieldset=el('fieldset','om-phenomenon-field'),legend=el('legend','pc-block-title',pair[1]),row=el('div','pc-segs om-icon-choices');
      fieldset.dataset.phenomenon=category;if(category==='sandstorm')fieldset.hidden=true;fieldset.appendChild(legend);fieldset.appendChild(row);var buttons=[];
      [['auto','Automatique']].concat(Object.entries(P.choices[category])).forEach(function(choice){
        var id=choice[0],name=choice[1],icon=id==='auto'?'refresh':id==='none'?({wind:'wind-beaufort-0',rain:'raindrop',snow:'snowflake-cold',hail:'hail',fog:'fog',thunder:'lightning',sandstorm:'sandstorm'}[category]||'na'):P.iconName(category,id,true);
        var shortName=category==='sandstorm'?({light:'Légère',strong:'Forte',violent:'Violente'}[id]||name):name;var b=btn(shortName,icon,function(){ctx.edit(function(){var s=ctx.getState(),next=Object.assign({},s.meteoChoix||{});if(id==='auto')delete next[category];else next[category]=id;s.meteoChoix=next;});});
        if(category==='sandstorm'){b.setAttribute('aria-label',name);b.title=name;}if(id==='none'&&category!=='wind')b.classList.add('om-choice-none');b.dataset.category=category;b.dataset.choice=id;b.setAttribute('aria-pressed','false');row.appendChild(b);buttons.push({button:b,id:id,category:category});
      });groups.push(buttons);editor.appendChild(fieldset);
    });
    var seedBox=el('fieldset','om-phenomenon-field'),seedLegend=el('legend','pc-block-title','Graine météo'),seedRow=el('div','pc-segs om-seed-options');seedBox.appendChild(seedLegend);seedBox.appendChild(seedRow);
    var seedMode='default',customSeed='0';
    var defaultButton=btn('Par défaut','refresh',function(){ctx.edit(function(){ctx.getState().meteoSeedMode='default';});});
    var customButton=btn('Personnalisée','barometer',function(){ctx.edit(function(){var s=ctx.getState();s.meteoSeedMode='custom';if(!s.meteoSeed)s.meteoSeed='0';});});seedRow.appendChild(defaultButton);seedRow.appendChild(customButton);
    var seed=el('input','pc-field pc-saisie om-seed-input');seed.type='text';seed.maxLength=80;seed.setAttribute('aria-label','Graine météo personnalisée');seed.placeholder='0';
    seed.addEventListener('change',function(){var value=seed.value.trim();if(!value){seed.value=customSeed;return;}ctx.edit(function(){ctx.getState().meteoSeed=value;ctx.getState().meteoSeedMode='custom';});});var seedField=el('div','pc-f');seedField.appendChild(seed);seedBox.appendChild(seedField);editor.appendChild(seedBox);
    var details=el('div','om-weather-details');details.setAttribute('aria-label','Détails météo');editor.appendChild(details);var credit=el('a','om-weather-credit','Images : Outward Wiki');credit.href='https://outward.wiki.gg/wiki/Locations';credit.target='_blank';credit.rel='noopener noreferrer';editor.appendChild(credit);
    var temperatureSettings=el('div','om-weather-temperature-settings');editor.appendChild(temperatureSettings);
    var forecast=el('details','om-weather-forecast'),summary=el('summary','pc-block-title','Prévisions');forecast.open=true;forecast.appendChild(summary);module.appendChild(forecast);
    var tabs=el('div','pc-segs om-forecast-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Période des prévisions');forecast.appendChild(tabs);var viewButtons=[];
    [['day','Jour','day-sunny'],['week','Semaine','time-1'],['year','Année','cloud-refresh']].forEach(function(item){var b=btn(item[1],item[2],function(){view=item[0];offset=0;forecastKey='';renderForecast();});b.dataset.forecast=item[0];tabs.appendChild(b);viewButtons.push({button:b,id:item[0]});});
    var nav=el('div','om-forecast-nav'),previous=el('button','pc-mini om-forecast-arrow','‹'),next=el('button','pc-mini om-forecast-arrow','›'),forecastTitle=el('span');previous.type=next.type='button';previous.setAttribute('aria-label','Prévisions précédentes');next.setAttribute('aria-label','Prévisions suivantes');previous.addEventListener('click',function(){offset--;forecastKey='';renderForecast();});next.addEventListener('click',function(){offset++;forecastKey='';renderForecast();});nav.appendChild(previous);nav.appendChild(forecastTitle);nav.appendChild(next);forecast.appendChild(nav);
    var timeline=el('div','om-forecast-timeline'),track=el('div','om-forecast-track'),chart=el('div','om-forecast-chart'),cards=el('div','om-forecast-cards'),status=el('p','pc-block-note');status.setAttribute('role','status');track.appendChild(chart);track.appendChild(cards);timeline.appendChild(track);forecast.appendChild(timeline);forecast.appendChild(status);
    function chartFor(items){
      chart.replaceChildren();var values=items.map(function(i){return i.mean;}).filter(function(v){return v!==null;});if(!values.length)return;
      var low=Math.min.apply(null,values),high=Math.max.apply(null,values),range=Math.max(2,high-low),ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 640 116');s.setAttribute('preserveAspectRatio','none');s.setAttribute('role','img');s.setAttribute('aria-label',view==='day'?'Température heure par heure':'Évolution de la température moyenne');
      var points=items.map(function(item,i){return item.mean===null?null:((i+.5)/items.length*640)+','+(94-(item.mean-low)/range*76);}).filter(Boolean).join(' '),line=document.createElementNS(ns,'polyline');line.setAttribute('points',points);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','2');line.setAttribute('vector-effect','non-scaling-stroke');line.setAttribute('class','om-forecast-mean');s.appendChild(line);chart.appendChild(s);
    }
    function forecastIcon(item){var components=item.report.phenomena.components;return components.find(function(c){return c.category==='sandstorm'&&c.id!=='none';})||components.find(function(c){return c.category==='thunder'&&c.id==='present';})||components.find(function(c){return ['hail','snow','rain'].includes(c.category)&&c.id!=='none';})||components.find(function(c){return c.category==='fog'&&c.id==='present';})||components[0];}
    function renderForecast(){
      if(!forecast.open||!state)return;
      viewButtons.forEach(function(b){var on=b.id===view;b.button.classList.toggle('on',on);b.button.setAttribute('aria-pressed',String(on));});
      var normalized=Object.assign({},D.contexteTemps(state),{horloge:Object.assign({},state.horloge,{minutes:0,secondes:0})}),key=JSON.stringify([normalized,view,offset]);if(key===forecastKey)return;forecastKey=key;var token=++forecastToken;
      status.textContent='Chargement…';
      // Laisser le changement de vue s'afficher avant le calcul annuel.
      setTimeout(function(){
        if(token!==forecastToken||!forecast.open)return;
        try{
          var items=D.previsions(state,view,offset);cards.replaceChildren();cards.dataset.period=view;track.style.setProperty('--forecast-count',items.length);chartFor(items);
          var date=items[0].date;forecastTitle.textContent=view==='day'?D.dateTexte(date):view==='week'?'Du '+date.jour+' '+D.mois[date.mois-1]+' '+date.annee+' · 7 jours':String(date.annee);
          items.forEach(function(item){
            var card=el('div','om-forecast-card'),label=view==='day'?item.label:view==='year'?item.label:D.jourSemaine(item.date),c=forecastIcon(item);
            card.appendChild(el('span','om-forecast-label',label));
            if(view==='week')card.appendChild(el('span','om-forecast-date',item.date.jour+' '+D.mois[item.date.mois-1]));
            card.appendChild(svg(c.icon));card.appendChild(el('strong','om-forecast-temperature',degree(item.mean)));
            card.title=D.dateTexte(item.date)+' · '+c.label;card.setAttribute('aria-label',(view==='day'?label+' · ':'')+(view==='year'?label+' '+item.date.annee:D.dateTexte(item.date))+' · '+c.label+' · '+(view==='day'?'Température ':'Température moyenne ')+degree(item.mean));
            if(view==='day'&&offset===0&&item.hour===state.horloge.heures)card.setAttribute('aria-current','time');cards.appendChild(card);
          });status.textContent='';
        }catch(e){status.textContent='Prévisions indisponibles pour cette période.';forecastKey='';}
      },0);
    }
    forecast.addEventListener('toggle',function(){if(forecast.open)renderForecast();else{forecastToken++;forecastKey='';}});
    gear.addEventListener('click',function(){if(!ctx.canEdit())return;editing=!editing;module.classList.toggle('editing',editing);gear.setAttribute('aria-expanded',String(editing));gear.title=editing?'Terminer les modifications':'Modifier ce module';updateControls();});
    function updateControls(){
      var editable=ctx.canEdit();gear.disabled=!editable;
      if(!editable){editing=false;module.classList.remove('editing');gear.setAttribute('aria-expanded','false');}
      regionButtons.forEach(function(b){var chosen=(state&&state.temperatureRegion||'chersonese')===b.region.id;b.button.disabled=!editable||!!b.region.pending;b.button.classList.toggle('sel',chosen);b.button.setAttribute('aria-pressed',String(chosen));});
      updatePlaces();
      var desert=!!state&&state.temperatureRegion==='abrassar',stormSettings=editor.querySelector('[data-phenomenon="sandstorm"]');stormSettings.hidden=!desert;
      // Les choix pilotent le temps regional, y compris depuis la ville protegee.
      var shield=!!state&&D.levant(state);stormSettings.querySelector('legend').textContent=shield?'Tempête de sable (extérieur)':'Tempête de sable';
      editor.querySelector('[data-phenomenon="wind"] legend').textContent=shield?'Vent (extérieur)':'Vent';
      var forcedStorm=desert&&state.meteoChoix&&state.meteoChoix.sandstorm&&state.meteoChoix.sandstorm!=='none';
      groups.flat().forEach(function(b){var blocked=forcedStorm&&['wind','rain','snow','hail','fog','thunder'].includes(b.category);b.button.disabled=!editable||!editing||(b.category==='sandstorm'&&!desert)||!!blocked;var on=blocked?(b.category==='wind'?'strong':'none'):((state&&state.meteoChoix)||{})[b.category]||'auto';b.button.classList.toggle('on',on===b.id);b.button.setAttribute('aria-pressed',String(on===b.id));if(b.id!=='auto'&&b.id!=='none'&&state){var i=P.iconName(b.category,b.id,D.soleil(state).jour);b.button.querySelector('.om-weather-icon').innerHTML=P.icons[i]||P.icons.na;}});
      [defaultButton,customButton].forEach(function(b,i){b.disabled=!editable||!editing;var on=seedMode===(i?'custom':'default');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});seed.hidden=seedMode!=='custom';seedField.hidden=seed.hidden;seed.disabled=!editable||!editing||seedMode!=='custom';
    }
    function render(s,m){
      state=s;current=m;locationName.textContent=D.regions[s.temperatureRegion||'chersonese']+' · '+(D.levant(s)?'Ville (Levant)':D.lieux[D.lieu(s)]);changeRegion.disabled=!ctx.canEdit();seedMode=s.meteoSeedMode||(s.meteoSeed&&s.meteoSeed!=='0'?'custom':'default');customSeed=s.meteoSeed||'0';if(document.activeElement!==seed)seed.value=customSeed;
      temperature.textContent=m.temperature===null?'—':degree(m.temperature)+'C';heroIcon.replaceChildren(svg(mainIcon(m)));
      module.dataset.lieu=D.lieu(s);credit.href=wiki+'/wiki/'+encodeURIComponent((SOURCES_LIEUX[s.temperatureRegion||'chersonese']||{})[D.lieu(s)]||'Locations');
      var list=m.phenomena.components.filter(function(c){return c.category!=='wind'&&(c.category==='sky'||c.id!=='none');});conditions.textContent=(D.soleilPossible(s)?'':'Météo extérieure : ')+list.slice(0,3).map(function(c){return c.label;}).join(' · ');
      var storm=m.phenomena.selection.sandstorm,stormActive=storm&&storm!=='none';phase.textContent=(D.soleil(s).jour?'Jour':'Nuit')+' · '+String(s.horloge.heures).padStart(2,'0')+' h '+String(s.horloge.minutes).padStart(2,'0')+(stormActive?' · Visibilité '+(m.visibilityKm<1?Math.round(m.visibilityKm*1000)+' m':m.visibilityKm.toLocaleString('fr-FR',{maximumFractionDigits:2})+' km'):'');active.replaceChildren();
      list.filter(function(c){return c.category!=='sky';}).forEach(function(c){var tag=el('span','om-weather-active-item');tag.appendChild(svg(c.icon));tag.appendChild(el('span','',c.label));active.appendChild(tag);});
      details.replaceChildren();var forced=s.meteoChoix||{},selection=m.phenomena.selection,forcedRain=['rain','snow','hail'].some(function(k){return !!forced[k];});
      var precipitationText=(stormActive||D.levant(s)&&forced.sandstorm&&forced.sandstorm!=='none')?'Aucune':forcedRain?['rain','snow','hail'].filter(function(k){return selection[k]!=='none';}).map(function(k){return P.choices[k][selection[k]];}).join(' + ')||'Aucune':m.precipitation.amountMm.toFixed(1).replace('.',',')+' mm';
      var stats=[['Précipitations',precipitationText],['Humidité',forced.fog||forcedRain?'—':Math.round(m.humidity*100)+' %'],['Nuages',forced.sky?P.choices.sky[selection.sky]:Math.round(m.cloudCover*100)+' %'],['Vent',stormActive?Math.floor(m.wind.speedKph)+' km / hr':forced.wind?P.choices.wind[selection.wind]:Math.round(m.wind.speedKph)+' km / hr']];
      stats.forEach(function(pair){var d=el('span');d.appendChild(el('span','',pair[0]+' '));d.appendChild(el('strong','',pair[1]));details.appendChild(d);});
      updateControls();renderForecast();
    }
    updateControls();
    return {element:module,render:render,temperatureSettings:temperatureSettings};
  }
  root.OwdMondeMeteo={create:create,regions:REGIONS};
})(typeof window!=='undefined'?window:globalThis);
