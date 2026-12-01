'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const D=require('../docs/javascripts/owd-monde-data.js'),C=D.sync,root=path.resolve(__dirname,'..');
let attrs={[C.BASE]:{current:JSON.stringify({format:1,state:{v:1,temperature:17.5,dateDepart:{annee:412,mois:4,jour:1},horloge:{jours:1,heures:12,minutes:30,secondes:0}}}),max:''}},writes=[];
const harness=`<!doctype html><meta charset="utf-8"><script>
function model(data){return {attributes:{...data},get(k){return this.attributes[k]},set(d){Object.assign(this.attributes,d)},save(_,opts){window.backend({kind:'write',data:this.attributes}).then(()=>opts&&opts.success&&opts.success())}}}
const collection={models:[],create(data){const m=model(data);this.models.push(m);return m},fetch(opts){window.backend({kind:'read'}).then(attrs=>{this.models=Object.keys(attrs).map(name=>model({name,...attrs[name]}));opts&&opts.success&&opts.success()})}};
const ch={id:'shared',attribs:collection,get(k){return k==='name'?'Monde':k==='controlledby'?(location.search.includes('readonly')?'':'all'):''}};
window.Campaign={characters:{get(id){return id==='shared'?ch:null},models:[ch]},players:{models:[]}};
</script><script src="/docs/javascripts/owd-sync.js"></script><script data-owd-version="4.32.0" data-owd-mode="beta" data-owd-browser="firefox" src="/extension/firefox/beta/roll20-page.js"></script><iframe id="monde" style="width:360px;height:700px;border:0" src="/docs/roll20-monde.html"></iframe>`;
const panel=`<!doctype html><html lang="fr" class="night"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/docs/stylesheets/owd-monde.css"><body><div id="monde-panneau"></div><script src="/docs/javascripts/owd-sync.js"></script><script src="/docs/javascripts/owd-meteo.js"></script><script src="/docs/javascripts/owd-monde-data.js"></script><script src="/docs/javascripts/owd-monde.js"></script></body></html>`;
const effortSource=fs.readFileSync(path.join(root,'src/fiche/fiche/effort.js'),'utf8');
const receiver=effortSource.slice(effortSource.indexOf('  function recoitTemperatureMonde(ev) {'),effortSource.indexOf('  function demandeTemperatureMonde()'));
const sheet=`<!doctype html><meta charset="utf-8"><output id="temperature"></output><script src="/docs/javascripts/owd-sync.js"></script><script src="/docs/javascripts/owd-meteo.js"></script><script src="/docs/javascripts/owd-monde-data.js"></script><script>
var state={temperatureMonde:true},temperatureMondeValeur=null,temperatureMondeDisponible=false,temperatureMondeEtat='attente';
function refresh(){document.getElementById('temperature').textContent=String(temperatureMondeValeur);}
${receiver}
window.addEventListener('message',recoitTemperatureMonde);
function demande(){window.top.postMessage({ns:'owd',type:'monde-temperature'},'*');}demande();setInterval(demande,1200);
</script>`;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');let body,mime='text/html';if(u.pathname==='/harness')body=harness;else if(u.pathname==='/panel')body=panel;else if(u.pathname==='/sheet')body=sheet;else{const p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return;}body=fs.readFileSync(p);mime=p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':p.endsWith('.json')?'application/json':'application/octet-stream';}res.writeHead(200,{'content-type':mime});res.end(body);});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:450,height:900}}),errors=[];
  await ctx.exposeBinding('backend',async(_,m)=>{if(m.kind==='read')return C.copy(attrs);if(m.kind==='write'){attrs[m.data.name]={current:String(m.data.current||''),max:String(m.data.max||'')};writes.push(m.data.name);}});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url+'/harness');const f=page.frameLocator('#monde');
  async function assertTemperature(base){
   const text=await f.locator('.om-thermal-summary').textContent();
   if(text.includes('manuelle'))return assert.equal(await temp.inputValue(),String(base));
   const m=/Base (-?\d+) °C · Météo ([+-]?\d+) °C · Ressenti (-?\d+) °C/.exec(text);
   assert.ok(m,text);assert.equal(Number(m[1]),base);assert.equal(Number(m[3]),base+Number(m[2]));assert.equal(await temp.inputValue(),m[3]);
  }
  const temp=f.getByRole('spinbutton',{name:'Température en °C',exact:true});await f.locator('input[aria-label="Température en °C"]:enabled').waitFor();await f.locator('.om-temp-settings>summary').click();await f.getByLabel('Gestion',{exact:true}).locator('option[value="auto"]:enabled').waitFor({state:'attached'});
  assert.equal(await f.locator('body').evaluate(()=>typeof window.OwdMeteo?.createEngine),'function');
  assert.equal(await f.locator('body').evaluate(()=>window.OwdMeteo.calendar.yearLength),336);
  await assertTemperature(18);await f.getByLabel('Gestion',{exact:true}).selectOption('auto');await f.getByLabel('Journée',{exact:true}).selectOption('progressif');
  assert.equal(await temp.isDisabled(),true);await assertTemperature(32);
  assert.match(await f.locator('.om-sun-times').getAttribute('aria-label'),/Lever : 7 h · Au plus haut : 14 h · Coucher : 21 h/);
  await f.locator('.om-hourly summary').click();assert.equal(await f.locator('tbody tr').count(),24);assert.equal(await f.locator('tbody tr').nth(16).locator('td').nth(1).textContent(),D.temperatureMonde({...D.read(attrs),temperatureAuto:true,temperatureMode:'progressif',horloge:{...D.read(attrs).horloge,heures:16}})+' °C');
  assert.match(await f.locator('tbody tr').nth(0).textContent(),/00h00 - 00h59/);
  assert.equal(await f.locator('tbody tr').nth(7).locator('.om-phase').textContent(),'Jour');
  assert.equal(await f.locator('tbody tr').nth(21).locator('.om-phase').textContent(),'Nuit');
  assert.match(await f.locator('tbody tr').nth(21).textContent(),/21h00 - 21h59/);
  assert.equal(await f.locator('thead th').allTextContents().then(x=>x.join('|')),'Jour / nuit|Créneau|Température|Précipitations|Humidité|Nuages|Vent|Phénomènes');
  assert.equal(await f.locator('tbody tr').nth(7).locator('td,th').count(),8);
  assert.doesNotMatch(await f.locator('tbody').textContent(),/Lever du soleil|Soleil montant|Soleil au plus haut|Soleil descendant|Coucher du soleil/);
  assert.equal(await f.locator('.om-weather-stat').count(),4);
  const currentWeather=await f.locator('.om-weather-stat strong').allTextContents();
  assert.deepEqual(await f.locator('tbody tr').nth(12).locator('td').allTextContents().then(v=>v.slice(2,6)),currentWeather);
  await f.locator('.om-weather-settings summary').click();await f.getByLabel('Graine météo',{exact:true}).fill('audit navigateur');await f.getByLabel('Graine météo',{exact:true}).blur();
  assert.notDeepEqual(await f.locator('.om-weather-stat strong').allTextContents(),currentWeather);
  await page.waitForTimeout(1600);assert.equal(D.read(attrs).meteoSeed,'audit navigateur');
  const matin=f.getByRole('group',{name:'Nuit du Matin',exact:true}),soir=f.getByRole('group',{name:'Nuit du Soir',exact:true});
  assert.equal(await matin.locator('.om-moon-name').textContent(),'Zhen');assert.equal(await matin.locator('.om-moon-phase').textContent(),'Dernier croissant');
  assert.equal(await soir.locator('.om-moon-name').textContent(),'Jiao');assert.equal(await soir.locator('.om-moon-phase').textContent(),'Nouvelle lune');
  assert.deepEqual(await f.locator('.om-moon h3').allTextContents(),['Nuit du Matin','Nuit du Soir']);
  assert.equal(await f.locator('.om-moon-caption,.om-moon-date,.om-moon-group,.om-moon-note,.om-moon-icon').count(),0);
  assert.doesNotMatch(await f.locator('.om-moon').textContent(),/Dragon|Tortue|Tigre|Oiseau|Chaque nuit|précédente|à venir|412/);
  async function eclairage(card){
   return card.locator('img').evaluate(async img=>{
    await img.decode();const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,96,96);
    return [ctx.getImageData(24,48,1,1).data[0],ctx.getImageData(72,48,1,1).data[0]];
   });
  }
  const sombre=await eclairage(soir);assert.ok(sombre.every(v=>v<60),'Nouvelle lune sombre');
  const croissant=await eclairage(matin);assert.ok(croissant.every(v=>v<60),'Dernier croissant fin');
  const heures=f.getByRole('spinbutton',{name:'Heures',exact:true}),minutes=f.getByRole('spinbutton',{name:'Minutes',exact:true});await f.getByRole('button',{name:'Unité de temps : Minute',exact:true}).click();
  await f.getByRole('textbox',{name:'Minutes à appliquer',exact:true}).fill('2');
  await f.getByRole('button',{name:'Appliquer les minutes',exact:true}).click();assert.equal(await minutes.inputValue(),'32');
  assert.equal(await f.locator('.om-command:visible').count(),1);
  await heures.fill('16');await minutes.fill('0');await minutes.blur();await assertTemperature(34);
  await f.getByLabel('Région',{exact:true}).selectOption('enmerkar');await assertTemperature(34);
  await f.locator('.om-date-depart summary').click();const mois=f.getByRole('spinbutton',{name:'Mois de début de campagne',exact:true});await mois.fill('10');await mois.blur();await assertTemperature(2);
  assert.match(await f.locator('.om-sun-times').getAttribute('aria-label'),/Lever : 9 h · Au plus haut : 14 h · Coucher : 19 h/);
  assert.match(await f.locator('.om-climate-info').textContent(),/Minimum : −?(-8|8) °C à 8 h/);
  await heures.fill('8');await heures.blur();await assertTemperature(-8);assert.equal(await f.locator('.om-sun-phase').textContent(),'Nuit');
  await f.getByLabel('Journée',{exact:true}).selectOption('brut');await assertTemperature(-6);await heures.fill('9');await heures.blur();await assertTemperature(0);assert.equal(await f.locator('.om-sun-phase').textContent(),'Jour');
  await f.getByLabel('Gestion',{exact:true}).selectOption('manuel');await assertTemperature(18);assert.equal(await temp.isEnabled(),true);
  await f.getByLabel('Gestion',{exact:true}).selectOption('auto');await f.getByLabel('Journée',{exact:true}).selectOption('progressif');
  await assertTemperature(-6);
  await f.getByLabel('Saisons',{exact:true}).selectOption('progressif');
  await mois.fill('4');await mois.blur();
  const jours=f.getByRole('spinbutton',{name:'Jour de campagne',exact:true});await jours.fill('42');await jours.blur();
  await heures.fill('16');await heures.blur();await assertTemperature(38);
  await heures.fill('17');await heures.blur();await assertTemperature(37);
  await minutes.fill('59');await minutes.blur();await assertTemperature(37);
  await heures.fill('6');await heures.blur();await assertTemperature(20);
  await heures.fill('7');await heures.blur();await assertTemperature(23);
  await heures.fill('16');await heures.blur();await assertTemperature(38);
  assert.equal(await matin.locator('.om-moon-name').textContent(),'Yingshi');assert.equal(await soir.locator('.om-moon-name').textContent(),'Dongbi');
  await jours.fill('43');await jours.blur();
  assert.equal(await matin.locator('.om-moon-phase').textContent(),'Gibbeuse croissante');assert.equal(await soir.locator('.om-moon-phase').textContent(),'Pleine lune');
  assert.equal(await soir.locator('.om-moon-name').textContent(),'Kui');
  await heures.fill('0');await heures.blur();assert.equal(await soir.locator('.om-moon-phase').textContent(),'Pleine lune');
  const pleine=await eclairage(soir);assert.ok(pleine.every(v=>v>130),'Pleine lune entièrement éclairée');
  await jours.fill('36');await jours.blur();
  const premier=await eclairage(soir);assert.ok(premier[0]<60&&premier[1]>130,'Premier quartier éclairé à droite');
  await jours.fill('50');await jours.blur();
  const dernier=await eclairage(soir);assert.ok(dernier[0]>130&&dernier[1]<60,'Dernier quartier éclairé à gauche');
  await jours.fill('42');await jours.blur();await heures.fill('16');await heures.blur();
  await new Promise(r=>setTimeout(r,1800));assert.equal(D.read(attrs).temperature,17.5);assert.equal(D.read(attrs).temperatureRegion,'enmerkar');
  await page.reload();await f.locator('.om-temp-settings>summary').click();await f.getByLabel('Gestion',{exact:true}).waitFor();await f.locator('.om-sun-phase').filter({hasText:'Jour'}).waitFor();assert.equal(await f.getByLabel('Gestion',{exact:true}).inputValue(),'auto');assert.equal(await f.getByLabel('Journée',{exact:true}).inputValue(),'progressif');assert.equal(await f.getByLabel('Saisons',{exact:true}).inputValue(),'progressif');await assertTemperature(38);
  const bridgeTemperature=await f.locator('body').evaluate(()=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Température du pont absente')),5000);function recu(e){if(e.data&&e.data.type==='monde-temperature-result'){clearTimeout(timer);window.removeEventListener('message',recu);resolve(e.data);}}window.addEventListener('message',recu);window.top.postMessage({ns:'owd',type:'monde-temperature'},'*');}));
  assert.equal(bridgeTemperature.temperature,null);assert.equal(bridgeTemperature.mondeData,1);assert.equal(D.temperatureBase(D.read(bridgeTemperature.attrs)),38);assert.equal(await page.evaluate(()=>typeof window.OwdMondeData),'undefined');
  const ro=await ctx.newPage();ro.on('pageerror',e=>errors.push(e.message));await ro.goto(url+'/harness?readonly=1');const rf=ro.frameLocator('#monde');await rf.locator('.om-notice').filter({hasText:'Lecture seule'}).waitFor();assert.equal(await rf.locator('input:enabled,select:enabled,button:enabled').count(),0);
  await f.locator('.om-hourly summary').click();await f.locator('body').evaluate(()=>document.documentElement.style.width='');
  assert.equal(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=360),true);
  for(const width of [280,360,620]){
   await page.locator('#monde').evaluate((n,w)=>n.style.width=w+'px',width);
   assert.ok(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
   assert.ok(await f.locator('.om-table-wrap').evaluate(n=>n.scrollWidth>n.clientWidth));
  }
  await page.locator('#monde').evaluate(n=>n.style.width='360px');
  await f.locator('body').evaluate(()=>document.documentElement.classList.remove('night'));
  assert.equal(await f.locator('body').evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
  await f.locator('body').evaluate(()=>document.documentElement.classList.add('night'));
  assert.equal(await f.locator('body').evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(13, 13, 13)');
  assert.equal(await rf.getByRole('group',{name:'Nuit du Soir',exact:true}).locator('.om-moon-name').textContent(),'Dongbi');
  await f.locator('.om-temp-settings>summary').click();
  assert.equal(await f.getByLabel('Gestion',{exact:true}).isVisible(),false);
  await f.locator('body').evaluate(()=>window.scrollTo(0,0));
  await page.evaluate(()=>window.scrollTo(0,0));
  if(process.env.OWD_SCREENSHOT_PATH){
   await page.locator('#monde').screenshot({path:process.env.OWD_SCREENSHOT_PATH});
   await f.locator('.om-moon').screenshot({path:process.env.OWD_SCREENSHOT_PATH.replace(/\.png$/, '-lune.png')});
  }
  // Le MJ peut forcer chaque catégorie, cumuler sans doublons puis revenir à l'automatique.
  await f.locator('.om-weather-settings summary').click();
  for(const [name,value] of [['Ciel','covered'],['Vent','strong'],['Pluie','heavy'],['Neige','none'],['Grêle','none'],['Brouillard','present'],['Orage','present']])await f.getByLabel(name,{exact:true}).selectOption(value);
  assert.equal(await temp.inputValue(),'24'); // Base 38 -2 -5 -3 -4 +0.
  assert.equal(await f.locator('.om-phenomena svg').count(),5);
  assert.match(await f.locator('.om-phenomena').textContent(),/Grêle|Pluie forte/);
  await page.waitForTimeout(1700);
  assert.equal(D.read(attrs).meteoChoix.wind,'strong');
  assert.equal(D.temperatureMonde(D.read(attrs)),24);
  await page.reload();await f.locator('.om-thermal-summary').filter({hasText:'Ressenti 24 °C'}).waitFor();
  assert.equal(await f.getByLabel('Vent',{exact:true}).inputValue(),'strong');
  await f.locator('.om-weather-settings summary').click();
  await f.getByLabel('Pluie',{exact:true}).selectOption('none');await f.getByLabel('Grêle',{exact:true}).selectOption('heavy');assert.equal(await temp.inputValue(),'24');
  await f.getByLabel('Grêle',{exact:true}).selectOption('none');await f.getByLabel('Neige',{exact:true}).selectOption('light');assert.equal(await temp.inputValue(),'26');
  for(const name of ['Ciel','Vent','Pluie','Neige','Grêle','Brouillard','Orage'])await f.getByLabel(name,{exact:true}).selectOption('auto');
  await page.waitForTimeout(1700);
  await page.evaluate(()=>{const frame=document.createElement('iframe');frame.id='sheet';frame.src='/sheet';document.body.appendChild(frame);});
  const sf=page.frameLocator('#sheet');await sf.locator('#temperature').filter({hasText:String(D.temperatureMonde(D.read(attrs)))}).waitFor();
  await page.locator('#monde').evaluate(n=>n.remove());
  const actuel=D.read(attrs),acteur=new C.Session(attrs,actuel);acteur.capture({...actuel,horloge:{...actuel.horloge,heures:17}});Object.assign(attrs,acteur.outgoing());
  await page.evaluate(()=>new Promise(resolve=>collection.fetch({success:resolve})));
  await sf.locator('#temperature').filter({hasText:String(D.temperatureMonde(D.read(attrs)))}).waitFor();
  await sf.locator('body').evaluate(()=>{const calcul=window.OwdMondeData.temperatureMonde;window.OwdMondeData.temperatureMonde=s=>calcul(s)+1;demande();});
  await sf.locator('#temperature').filter({hasText:String(D.temperatureMonde(D.read(attrs))+1)}).waitFor();
  assert.deepEqual(errors,[]);assert.ok(writes.every(n=>n===C.BASE||n.startsWith(C.PREFIX)));
  console.log('OK navigateur : modules Monde, réglages repliables, commandes de temps segmentées, thèmes jour/nuit, largeurs 280/360/620 px, lunes matin/soir, prévisions Jour/Nuit, persistance et fiche côté site panneau fermé.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
