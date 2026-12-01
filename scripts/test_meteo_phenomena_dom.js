/* Vérification du panneau complet dans un DOM : npm install happy-dom.
 * NODE_PATH=/chemin/node_modules node scripts/test_meteo_phenomena_dom.js */
'use strict';
const {Window}=require('happy-dom'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../docs/javascripts/owd-monde-data.js'),C=D.sync;
async function open(attrs){
 const w=new Window({url:'https://owd.test/',settings:{enableJavaScriptEvaluation:true}}),errors=[],writes=[];
 w.document.body.innerHTML='<div id="monde-panneau"></div>';
 w.addEventListener('error',e=>errors.push(e.message));
 w.postMessage=m=>{if(m.type==='save'){Object.assign(attrs,JSON.parse(JSON.stringify(m.attrs)));writes.push(m.attrs);}};
 for(const name of ['owd-sync','owd-meteo','owd-monde-data','owd-monde'])w.eval(fs.readFileSync('docs/javascripts/'+name+'.js','utf8'));
 function message(data){w.dispatchEvent(new w.MessageEvent('message',{data:{ns:'owd',...data},source:w.eval('window.top')}));}
 message({type:'monde-char-result',charId:'shared',gm:true,monde:1,mondeData:1});
 message({type:'hydrate',charId:'shared',attrs,collaboration:1,resync:true,fresh:true,sur:true});
 return {w,errors,writes,message};
}
(async()=>{
 const initial={v:1,temperature:18,temperatureAuto:true,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0}};
 const attrs={[C.BASE]:{current:JSON.stringify({format:1,state:initial}),max:''}};
 let page=await open(attrs);
 try{
  const {w}=page,doc=w.document;
  function choose(label,value){const n=doc.querySelector('select[aria-label="'+label+'"]');assert.ok(n);assert.equal(n.disabled,false);n.value=value;n.dispatchEvent(new w.Event('change',{bubbles:true}));}
  const temp=()=>doc.querySelector('[aria-label="Température en °C"]').value;
  assert.equal(doc.querySelectorAll('tbody tr').length,24);
  for(const [name,value] of [['Ciel','covered'],['Vent','strong'],['Pluie','heavy'],['Neige','none'],['Grêle','none'],['Brouillard','present'],['Orage','present']])choose(name,value);
  assert.equal(temp(),'2'); // Base 16 -2 -5 -3 -4 +0.
  assert.equal(doc.querySelectorAll('.om-phenomena svg').length,5);
  assert.match(doc.querySelector('.om-phenomena').textContent,/Orage 0 °C/);
  const hour=doc.querySelector('[aria-label="Heures"]');hour.value='0';hour.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(temp(),'-2'); // Base 8 +2 -5 -3 -4 +0.
  assert.ok([...doc.querySelectorAll('.om-weather-icon svg')].every(n=>n.getAttribute('viewBox')==='0 0 30 30'));
  choose('Pluie','none');choose('Grêle','heavy');assert.equal(temp(),'-2');assert.match(doc.querySelector('.om-phenomena').textContent,/Grêle forte/);
  choose('Grêle','none');choose('Neige','light');assert.equal(temp(),'0');
  await new Promise(r=>setTimeout(r,450));
  assert.ok(page.writes.length>0);assert.equal(D.read(attrs).meteoChoix.snow,'light');
  assert.equal(D.read(attrs).meteoChoix.wind,'strong');assert.equal(D.read(attrs).horloge.heures,0);
  assert.deepEqual(page.errors,[]);
  await w.happyDOM.abort();
  page=await open(attrs);
  assert.equal(page.w.document.querySelector('[aria-label="Température en °C"]').value,'0');
  assert.equal(page.w.document.querySelector('select[aria-label="Neige"]').value,'light');
  assert.deepEqual(page.errors,[]);
  console.log('OK panneau DOM : 24 prévisions, choix indépendants, 5 icônes SVG, cumuls, nuit, grêle/neige, sauvegarde et réouverture.');
 }finally{await page.w.happyDOM.abort();}
})().catch(e=>{console.error(e);process.exitCode=1;});
