/* Panneau Monde dans un DOM : NODE_PATH=/chemin/node_modules node scripts/test_meteo_phenomena_dom.js (happy-dom). */
'use strict';
const {Window}=require('happy-dom'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../docs/javascripts/owd-monde-data.js'),C=D.sync;
async function open(attrs,readOnly=false){
 const w=new Window({url:'https://owd.test/',settings:{enableJavaScriptEvaluation:true}}),errors=[],writes=[];
 w.document.body.innerHTML='<div id="monde-panneau"></div>';
 w.addEventListener('error',e=>errors.push(e.message));
 w.postMessage=m=>{if(m.type==='save'){Object.assign(attrs,JSON.parse(JSON.stringify(m.attrs)));writes.push(m.attrs);}};
 for(const name of ['owd-sync','owd-meteo','owd-monde-data','owd-monde-meteo','owd-monde'])w.eval(fs.readFileSync('docs/javascripts/'+name+'.js','utf8'));
 function message(data){w.dispatchEvent(new w.MessageEvent('message',{data:{ns:'owd',...data},source:w.eval('window.top')}));}
 message({type:'monde-char-result',charId:'shared',gm:!readOnly,monde:1,mondeData:1});
 message({type:'hydrate',charId:'shared',attrs,collaboration:1,resync:true,fresh:true,sur:true});
 return {w,errors,writes,message};
}
async function waitFor(fn){for(let i=0;i<400;i++){if(fn())return;await new Promise(r=>setTimeout(r,10));}assert.fail('DOM non actualisé');}
(async()=>{
 const initial={v:1,temperature:18,temperatureAuto:true,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0}};
 const attrs={[C.BASE]:{current:JSON.stringify({format:1,state:initial}),max:''}};
 let page=await open(attrs);
 try{
  const {w}=page,doc=w.document,module=doc.querySelector('[data-module="meteo"]'),gear=module.querySelector('.pc-gear');
  function choose(category,id){const b=module.querySelector('[data-category="'+category+'"][data-choice="'+id+'"]');assert.ok(b);assert.equal(b.disabled,false);b.click();}
  const temp=()=>module.querySelector('.om-weather-temperature').textContent;
  assert.ok(doc.getElementById('monde-panneau').classList.contains('perso-fiche'));
  assert.ok(module.classList.contains('pc-block'));
  assert.equal(gear.getAttribute('aria-expanded'),'false');
  assert.equal(module.querySelectorAll('select').length,3); // Gestion/journée/saisons, tous masqués derrière leurs boutons iconiques.
  assert.ok([...module.querySelectorAll('select')].every(n=>n.closest('[hidden]')));
  assert.equal(module.querySelectorAll('.om-region-tile').length,6);
  assert.equal(module.querySelectorAll('.om-region-tile:disabled').length,3);
  assert.ok([...module.querySelectorAll('.om-region-tile img')].every(i=>i.src.includes('/assets/monde/regions/')));
  assert.equal(module.querySelector('.om-thermal-summary,.om-weather-stat'),null);
  assert.doesNotMatch(module.textContent,/Base avant météo|Base \d|Météo [-+]?\d/);
  const before=JSON.stringify(attrs);module.querySelector('[data-region="abrassar"]').click();assert.equal(JSON.stringify(attrs),before);
  gear.click();assert.equal(gear.getAttribute('aria-expanded'),'true');
  for(const [category,id] of [['sky','covered'],['wind','strong'],['rain','heavy'],['snow','none'],['hail','none'],['fog','present'],['thunder','present']])choose(category,id);
  assert.equal(temp(),'2°C');
  assert.equal(module.querySelectorAll('.om-icon-choices [data-category] svg').length,module.querySelectorAll('.om-icon-choices [data-category]').length);
  const hour=doc.querySelector('[aria-label="Heures"]');hour.value='0';hour.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(temp(),'−2°C');
  choose('rain','none');choose('hail','heavy');assert.equal(temp(),'−2°C');
  choose('hail','none');choose('snow','light');assert.equal(temp(),'0°C');
  const custom=[...module.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Personnalisée');custom.click();
  const seed=module.querySelector('[aria-label="Graine météo personnalisée"]');assert.equal(seed.value,'0');assert.equal(seed.hidden,false);
  seed.value='campagne';seed.dispatchEvent(new w.Event('change',{bubbles:true}));
  [...module.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Par défaut').click();assert.equal(seed.hidden,true);
  const forecast=module.querySelector('.om-weather-forecast');assert.equal(forecast.open,false);assert.equal(module.querySelectorAll('.om-forecast-card').length,0);
  forecast.open=true;forecast.dispatchEvent(new w.Event('toggle'));await waitFor(()=>module.querySelectorAll('.om-forecast-card').length===24);
  module.querySelector('[data-forecast="week"]').click();await waitFor(()=>module.querySelectorAll('.om-forecast-card').length===7);
  module.querySelector('[data-forecast="year"]').click();await waitFor(()=>module.querySelectorAll('.om-forecast-card').length===12);
  assert.match(module.querySelector('.om-forecast-nav').textContent,/412/);
  assert.equal(module.querySelectorAll('.om-forecast-chart svg').length,1);
  forecast.open=false;forecast.dispatchEvent(new w.Event('toggle'));gear.click();assert.equal(gear.getAttribute('aria-expanded'),'false');
  assert.ok([...module.querySelectorAll('[data-category]')].every(b=>b.disabled));
  await new Promise(r=>setTimeout(r,450));
  assert.ok(page.writes.length>0);assert.equal(D.read(attrs).meteoChoix.snow,'light');assert.equal(D.read(attrs).meteoSeedMode,'default');
  assert.equal(D.meteoMonde(D.read(attrs)).provenance.seed,'0');assert.deepEqual(page.errors,[]);
  await w.happyDOM.abort();page=await open(attrs);
  assert.equal(page.w.document.querySelector('.om-weather-temperature').textContent,'0°C');assert.equal(page.w.document.querySelector('.pc-gear').getAttribute('aria-expanded'),'false');
  assert.deepEqual(page.errors,[]);await page.w.happyDOM.abort();page=await open(attrs,true);
  assert.equal(page.w.document.querySelector('.pc-gear').disabled,true);
  assert.ok([...page.w.document.querySelectorAll('.om-region-tile')].every(b=>b.disabled));
  console.log('OK module météo DOM : style fiche, rouage local, 6 régions/3 désactivées, choix iconiques, détails masqués, seed 0/personnalisée, 24 h/7 jours/12 mois, sauvegarde, réouverture et lecture seule.');
 }finally{await page.w.happyDOM.abort();}
})().catch(e=>{console.error(e);process.exitCode=1;});
