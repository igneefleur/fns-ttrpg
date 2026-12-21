/* Panneau Monde réel, style de la fiche et météo par icônes. */
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const D=require('../docs/javascripts/owd-monde-data.js'),C=D.sync,root=path.resolve(__dirname,'..');
let state={v:1,temperature:18,temperatureAuto:true,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0}},attrs={[C.BASE]:{current:JSON.stringify({format:1,state}),max:''}};
const harness=`<!doctype html><meta charset="utf-8"><script>
function model(data){return {attributes:{...data},get(k){return this.attributes[k]},set(d){Object.assign(this.attributes,d)},save(_,opts){window.backend({kind:'write',data:this.attributes}).then(()=>opts&&opts.success&&opts.success())}}}
const collection={models:[],create(data){const m=model(data);this.models.push(m);return m},fetch(opts){window.backend({kind:'read'}).then(attrs=>{this.models=Object.keys(attrs).map(name=>model({name,...attrs[name]}));opts&&opts.success&&opts.success()})}};
window.is_gm=true;window.currentPlayer={id:'mj',get:k=>k==='displayname'?'MJ test':k==='avatar'?'/avatar.svg':null};const ch={id:'shared',attribs:collection,get(k){return k==='name'?'Monde':k==='controlledby'?'all':''}};window.Campaign={characters:{get:id=>id==='shared'?ch:null,models:[ch]},players:{models:[]}};
</script><script src="/docs/javascripts/owd-sync.js"></script><script data-owd-version="4.40.3" data-owd-mode="beta" data-owd-browser="firefox" src="/extension/firefox/beta/roll20-page.js"></script><iframe id="monde" style="width:360px;height:1100px;border:0" src="/docs/roll20-monde.html"></iframe>`;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://local');if(u.pathname==='/avatar.svg'){res.setHeader('content-type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="16" fill="gold"/></svg>');}if(u.pathname==='/harness'){res.setHeader('content-type','text/html');return res.end(harness);}let p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.woff2':'font/woff2'})[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const context=await browser.newContext({viewport:{width:470,height:1100}}),errors=[];
  await context.route('https://outward.wiki.gg/api.php?**',route=>route.fulfill({json:{parse:{text:''}},headers:{'access-control-allow-origin':'*'}}));
  await context.exposeBinding('backend',async(_,m)=>{if(m.kind==='read')return C.copy(attrs);if(m.kind==='write')attrs[m.data.name]={current:String(m.data.current||''),max:String(m.data.max||'')};});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url+'/harness');
  const f=page.frameLocator('#monde'),module=f.locator('[data-module="meteo"]'),gear=module.getByRole('button',{name:'Modifier Météo',exact:true});await gear.locator(':scope:enabled').waitFor();
  assert.equal(await f.locator('.om-date-actuelle').getAttribute('aria-label'),'Morndas 1 Clairciel 412');
  await gear.click();await f.locator('.om-date-depart>summary').click();
  const monthSelect=f.getByLabel('Mois de début de campagne',{exact:true});assert.deepEqual(await monthSelect.locator('option').allTextContents(),D.mois);
  await monthSelect.selectOption('12');assert.equal(await f.locator('.om-date-actuelle').getAttribute('aria-label'),'Morndas 1 Primétoile 412');
  await monthSelect.selectOption('1');await f.locator('.om-date-depart>summary').click();await gear.click();
  assert.equal(await f.getByRole('button',{name:/Appliquer/}).count(),0);
  for(const unit of [{nom:'Seconde',secondes:1}].concat(D.unitesTemps)){
   const field=f.getByLabel(unit.nom+' — durée du commit',{exact:true});await field.fill('2');
   assert.equal(await field.inputValue(),'2');
   assert.equal(await f.locator('.om-date-actuelle').getAttribute('aria-label'),'Morndas 1 Clairciel 412');await field.fill('');
  }
  async function checkForecastAlignment(){
   const geometry=await module.locator('.om-forecast-track').evaluate(track=>{
    const svg=track.querySelector('svg'),line=svg.querySelector('polyline'),matrix=svg.getScreenCTM(),cards=[...track.querySelectorAll('.om-forecast-card')];
    return {curveWidth:svg.getBoundingClientRect().width,datesWidth:track.querySelector('.om-forecast-cards').getBoundingClientRect().width,deltas:cards.map((card,i)=>{const p=svg.createSVGPoint(),point=line.points.getItem(i),r=card.querySelector('.om-forecast-label').getBoundingClientRect();p.x=point.x;p.y=point.y;return Math.abs(p.matrixTransform(matrix).x-(r.left+r.width/2));})};
   });assert.ok(Math.abs(geometry.curveWidth-geometry.datesWidth)<1);assert.ok(geometry.deltas.every(d=>d<1),'Chaque point est centré sur sa date');
  }
  assert.equal(await module.locator('.om-region-tile').count(),6);assert.equal(await module.locator('.om-region-pending').count(),2);
  assert.equal(await module.locator('.om-weather-editor').isVisible(),false);assert.equal(await module.locator('.om-weather-details').isVisible(),false);
  assert.equal(await module.locator('select:visible').count(),0);assert.doesNotMatch(await module.innerText(),/Base|Ressenti|Météo [-+]?\d/);
  for(const width of [280,360,620]){
   await page.locator('#monde').evaluate((n,v)=>n.style.width=v+'px',width);
   await gear.click();const tiles=await module.locator('.om-region-tile').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
   assert.ok(tiles.every(t=>Math.abs(t.w-t.h)<1));assert.ok(Math.abs(tiles[0].y-tiles[2].y)<1);assert.ok(Math.abs(tiles[3].y-tiles[5].y)<1);assert.ok(tiles[3].y>tiles[0].y);await gear.click();
   assert.ok(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  }
  await page.locator('#monde').evaluate(n=>n.style.width='360px');
  await gear.click();assert.equal(await module.locator('.om-weather-editor').isVisible(),true);assert.equal(await module.locator('.om-weather-details').isVisible(),true);assert.equal(await module.locator('select:visible').count(),0);
  // Milieux sous la région, sans altérer la température extérieure manuelle/auto.
  assert.deepEqual(await module.locator('.om-place-tile').evaluateAll(ns=>ns.map(n=>n.dataset.lieu)),['exterieur','ville','interieur','souterrain']);
  const outside=parseInt(await module.locator('.om-weather-temperature').textContent(),10);
  for(const [lieu,t] of [['ville',outside+1],['interieur',D.arrondi((outside+18)/2)],['souterrain',12],['exterieur',outside]]){
   await module.locator('.om-place-tile[data-lieu="'+lieu+'"]').click();assert.equal(await module.locator('.om-weather-temperature').textContent(),t+'°C');
   assert.equal(await module.locator('.om-place-tile[data-lieu="'+lieu+'"]').getAttribute('aria-pressed'),'true');
  }
  for(const region of ['enmerkar','plateau-antique','chersonese']){
   await module.locator('.om-region-tile[data-region="'+region+'"]').click();
   assert.equal(await module.locator('.om-place-tile[data-lieu="exterieur"] img').getAttribute('src'),'assets/monde/regions/'+region+'.webp');
   assert.ok(await module.locator('.om-place-tile').evaluateAll((ns,r)=>ns.every(n=>n.dataset.region===r),region));
  }
  // Désert et tempêtes de sable : choix réservés à Abrassar, force du vent et icône.
  await module.locator('.om-region-tile[data-region="abrassar"]').click();
  const sand=module.locator('[data-phenomenon="sandstorm"]');assert.equal(await sand.isVisible(),true);
  assert.equal(await sand.locator('svg').count(),5);
  await module.locator('[data-category="sky"][data-choice="partly"]').click();await sand.locator('[data-choice="violent"]').click();
  assert.equal(await module.locator('.om-weather-temperature').textContent(),'43°C');assert.match(await module.locator('.om-weather-time').textContent(),/Visibilité/);
  assert.equal(await module.locator('[data-category="wind"][data-choice="strong"]').getAttribute('aria-pressed'),'true');assert.equal(await module.locator('[data-category="wind"][data-choice="none"]').isDisabled(),true);
  await module.locator('.om-place-tile[data-lieu="ville"]').click();assert.equal(await module.locator('.om-weather-temperature').textContent(),'29°C');
  assert.match(await module.locator('.om-weather-location strong').textContent(),/Levant/);assert.doesNotMatch(await module.locator('.om-weather-time').textContent(),/Visibilité/);assert.doesNotMatch(await module.locator('.om-weather-description').textContent(),/Tempête/);assert.match(await sand.locator('legend').textContent(),/extérieur/);
  await module.locator('.om-place-tile[data-lieu="exterieur"]').click();assert.equal(await module.locator('.om-weather-temperature').textContent(),'43°C');assert.match(await module.locator('.om-weather-time').textContent(),/Visibilité/);
  await sand.locator('[data-choice="auto"]').click();await module.locator('.om-region-tile[data-region="chersonese"]').click();assert.equal(await sand.isVisible(),false);
  await module.locator('[data-category="sky"][data-choice="auto"]').click();
  assert.ok(await module.locator('.om-choice-label').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)),'Libellés des icônes dans leurs cases');
  for(const [category,id] of [['sky','covered'],['wind','strong'],['rain','heavy'],['snow','none'],['hail','none'],['fog','present'],['thunder','present']])await module.locator('[data-category="'+category+'"][data-choice="'+id+'"]').click();
  assert.equal(await module.locator('.om-weather-temperature').textContent(),'2°C');
  assert.equal(await module.locator('[data-category] svg').count(),await module.locator('[data-category]').count());
  await module.getByRole('button',{name:'Personnalisée',exact:true}).click();const seed=module.getByLabel('Graine météo personnalisée',{exact:true});assert.equal(await seed.inputValue(),'0');await seed.fill('test-visuel');await seed.blur();
  await module.getByRole('button',{name:'Par défaut',exact:true}).click();assert.equal(await seed.isVisible(),false);
  await module.locator('.om-forecast-card').nth(23).waitFor();
  for(const width of [280,360,620]){await page.locator('#monde').evaluate((n,v)=>n.style.width=v+'px',width);await checkForecastAlignment();await module.locator('.om-forecast-timeline').evaluate(n=>n.scrollLeft=n.scrollWidth);await checkForecastAlignment();assert.ok(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));}
  await page.locator('#monde').evaluate(n=>n.style.width='360px');
  await module.locator('[data-forecast="week"]').click();await page.waitForTimeout(100);assert.equal(await module.locator('.om-forecast-card').count(),7);
  assert.deepEqual(await module.locator('.om-forecast-label').allTextContents(),D.jours);
  await checkForecastAlignment();
  await module.locator('[data-forecast="year"]').click();await module.locator('.om-forecast-card').nth(11).waitFor();assert.equal(await module.locator('.om-forecast-card').count(),12);
  assert.deepEqual(await module.locator('.om-forecast-label').allTextContents(),D.mois);
  assert.match(await module.locator('.om-forecast-nav').textContent(),/412/);
  assert.equal(await module.locator('.om-forecast-chart polyline').count(),1);
  assert.equal(await module.locator('.om-forecast-low,.om-forecast-min,.om-forecast-max').count(),0);
  await checkForecastAlignment();
  assert.equal(await module.locator('.om-forecast-chart polyline').evaluate(n=>getComputedStyle(n).strokeDasharray),'none');
  await page.waitForTimeout(1500);assert.equal(D.read(attrs).meteoSeedMode,'default');assert.equal(D.temperatureMonde(D.read(attrs)),2);
  const liveState=D.read(attrs),monthly=D.previsions(liveState,'year',0);
  assert.deepEqual(await module.locator('.om-forecast-temperature').allTextContents(),monthly.map(i=>(Math.round(i.mean*10)/10).toLocaleString('fr-FR').replace('-','−')+'°'));
  if(process.env.OWD_SCREENSHOT_PATH){await page.locator('#monde').evaluate(n=>n.style.height='2600px');await module.screenshot({path:process.env.OWD_SCREENSHOT_PATH.replace(/\.png$/,'-edition.png')});await page.locator('#monde').evaluate(n=>n.style.height='1100px');}
  await gear.click();assert.equal(await module.locator('.om-weather-editor').isVisible(),false);
  await module.locator('[data-forecast="day"]').click();await module.locator('.om-forecast-card').nth(23).waitFor();
  if(process.env.OWD_SCREENSHOT_PATH)await module.screenshot({path:process.env.OWD_SCREENSHOT_PATH});
  const images=await module.locator('.om-region-tile img').evaluateAll(nodes=>nodes.map(n=>({src:n.src,loaded:n.complete&&n.naturalWidth>0})));
  assert.ok(images.every(i=>i.loaded),'Les six illustrations locales doivent être chargées');console.log('OK six illustrations du wiki chargées localement.');
  await page.reload();await f.locator('.om-weather-temperature').filter({hasText:'2°C'}).waitFor();assert.equal(await f.locator('.om-weather-editor').isVisible(),false);
  const geometry=await f.locator('.om-publish').evaluate(form=>{
   const selectors=['.om-commit-header','.om-commit-durations','textarea','.om-commit-footer'];
   return {blocks:selectors.map(s=>form.querySelector(s).getBoundingClientRect().top),fields:[...form.querySelectorAll('.om-commit-durations input')].map(n=>({label:n.getAttribute('aria-label'),x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y}))};
  });
  assert.ok(geometry.blocks.every((y,i,a)=>!i||y>a[i-1]));assert.deepEqual(geometry.fields.map(n=>n.label.split(' —')[0]),['Seconde','Round','Minute','Heure','Jour','Semaine','Mois','Année']);
  assert.ok(geometry.fields.slice(0,4).every(n=>Math.abs(n.y-geometry.fields[0].y)<1));assert.ok(geometry.fields.slice(4).every(n=>Math.abs(n.y-geometry.fields[4].y)<1));assert.ok(geometry.fields[4].y>geometry.fields[0].y);
  assert.equal(await f.getByRole('button',{name:/Push|Envoyer les commits|Aperçu/}).count(),0);
  const commit=f.getByRole('button',{name:'Créer le commit',exact:true});
  assert.equal(await commit.isDisabled(),true);
  await f.getByLabel('Titre du commit',{exact:true}).fill('Titre seul');assert.equal(await commit.isDisabled(),true);
  await f.getByLabel('Titre du commit',{exact:true}).fill('');await f.getByLabel('Seconde — durée du commit',{exact:true}).fill('1');assert.equal(await commit.isDisabled(),true);
  await f.getByLabel('Titre du commit',{exact:true}).fill('   ');assert.equal(await commit.isDisabled(),true);
  await f.getByLabel('Seconde — durée du commit',{exact:true}).fill('');await f.getByLabel('Titre du commit',{exact:true}).fill('');
  const sameStyle=await f.locator('.om-commit-footer').evaluate(footer=>{
   const ref=document.createElement('div');ref.className='pc-segs';ref.style.position='absolute';ref.style.left='-10000px';ref.innerHTML='<button class="c pc-action">Référence fiche</button>';document.getElementById('monde-panneau').appendChild(ref);
   ref.firstChild.disabled=footer.querySelector('.pc-action').disabled;
   const styles=n=>{const s=getComputedStyle(n);return ['color','backgroundColor','fontSize','fontWeight','height','borderRadius','boxShadow'].map(k=>s[k]);};const result=JSON.stringify(styles(footer.querySelector('.pc-action')))===JSON.stringify(styles(ref.firstChild));ref.remove();return result;
  });assert.ok(sameStyle,'Le bouton Commit utilise exactement les règles de la fiche');
  await f.getByLabel('Seconde — durée du commit',{exact:true}).fill('5');await f.getByLabel('Minute — durée du commit',{exact:true}).fill('20');
  await f.getByLabel('Titre du commit',{exact:true}).fill('Voyage vers Berg');await f.getByLabel('Description du commit',{exact:true}).fill('**Vingt minutes** de marche.');await f.getByRole('button',{name:'Markdown',exact:true}).click();
  assert.equal(await commit.isEnabled(),true);
  assert.equal(await f.locator('.om-format-short').isVisible(),true);assert.equal(await f.locator('.om-format-full').isVisible(),false);
  await f.getByRole('button',{name:'Créer le commit',exact:true}).click();await f.locator('.om-history-entry').nth(1).waitFor();
  let received=false;for(let i=0;i<200;i++){try{received=(D.read(attrs).publications||[]).length===2;}catch(e){}if(received)break;await page.waitForTimeout(100);}assert.ok(received,'Un clic Commit envoie directement la durée');
  const committed=D.read(attrs);assert.equal(committed.commitsEnAttente.length,0);assert.equal(committed.publications[0].titre,'5.0.0b');assert.equal(committed.publications[0].description,'Temps écoulé avant la 5.0.0b');assert.equal(committed.publications[1].auteur.name,'MJ test');assert.match(committed.publications[1].auteur.avatar,/avatar.svg/);assert.equal(committed.publications[1].mode,'markdown');
  assert.equal(await f.getByLabel('Minutes',{exact:true}).inputValue(),'20');assert.equal(await f.getByLabel('Secondes',{exact:true}).inputValue(),'5');
  await f.locator('.om-history-summary').first().click();assert.equal(await f.locator('.om-history-summary').first().getAttribute('aria-expanded'),'true');assert.equal(await f.locator('.om-history-entry').first().locator('.om-history-description strong').textContent(),'Vingt minutes');
  assert.equal(await f.locator('.om-history-entry.pc-attaque-card').count(),2);assert.equal(await f.locator('.om-history-entry .pc-combat-tete').count(),2);assert.equal(await f.locator('.om-history-entry .pc-attaque-detail').count(),2);
  assert.doesNotMatch(await f.locator('.om-history').innerText(),/À confirmer/);assert.equal(await commit.isDisabled(),true);
  assert.match(await f.locator('.om-history-entry').first().locator('.om-history-period').innerText(),/Morndas 1 Clairciel 412/);assert.match(await f.locator('.om-history-entry').first().locator('.om-history-period').innerText(),/12:20:05/);
  for(const night of [false,true]){
   const colors=await f.locator('#monde-panneau').evaluate((root,night)=>{
    document.documentElement.classList.toggle('night',night);
    const ref=document.createElement('div');ref.className='pc-editable editing';ref.dataset.module='attaque';ref.style.position='absolute';ref.style.left='-10000px';ref.innerHTML='<div class="pc-attaque-edit"><div class="pc-attaque-choix"><input class="pc-edit-field"></div></div><div class="pc-segs"><div class="c pc-info">Lecture</div></div>';root.appendChild(ref);
    const c=n=>{const s=getComputedStyle(n);return [s.backgroundColor,s.color];};const result={input:c(root.querySelector('.om-commit-title')),textarea:c(root.querySelector('.om-publish textarea')),duration:c(root.querySelector('.om-commit-durations input')),reference:c(ref.querySelector('input')),history:getComputedStyle(root.querySelector('.om-history-entry .pc-attaque-detail')).backgroundColor,info:getComputedStyle(ref.querySelector('.pc-info')).backgroundColor};ref.remove();return result;
   },night);
   assert.deepEqual(colors.input,colors.reference);assert.deepEqual(colors.textarea,colors.reference);assert.deepEqual(colors.duration,colors.reference);assert.equal(colors.history,colors.info);
  }
  assert.ok(await f.locator('.om-commit-header img').evaluate(img=>img.complete&&img.naturalWidth>0));assert.equal(await f.locator('.om-commit-title').evaluate(n=>getComputedStyle(n).textAlign),'left');
  await page.locator('#monde').evaluate(n=>{n.style.width='1040px';n.style.height='1000px';});
  const gaps=await f.locator('#monde-panneau').evaluate(root=>{
   const r=n=>n.getBoundingClientRect(),box=r(root),history=r(root.querySelector('.om-history')),form=r(root.querySelector('.om-publish')),date=r(root.querySelector('.om-dashboard-date')),weather=r(root.querySelector('.om-weather')),sun=r(root.querySelector('.om-sun')),moon=r(root.querySelector('.om-moon'));
   return [history.left-box.left,date.left-history.right,date.top-box.top,box.right-date.right,form.top-history.bottom,weather.top-date.bottom,sun.top-weather.bottom,moon.left-sun.right];
  });assert.ok(gaps.every(n=>Math.abs(n-gaps[0])<1),'Même espacement au bord, entre colonnes et entre tous les modules');
  if(process.env.OWD_WORLD_SCREENSHOT){await page.setViewportSize({width:1150,height:1800});await page.locator('#monde').evaluate(n=>{n.style.width='1040px';n.style.height='900px';});const sky=await f.locator('.om-dashboard-sky>section').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().y));assert.ok(Math.abs(sky[0]-sky[1])<1,'Soleil et lune sur une même ligne');await f.locator('#monde-panneau').screenshot({path:process.env.OWD_WORLD_SCREENSHOT});}
  const historyGear=f.getByRole('button',{name:'Modifier Historique',exact:true}),remove=f.getByRole('button',{name:'Supprimer le commit Voyage vers Berg',exact:true});
  assert.equal(await remove.isVisible(),false);await historyGear.click();await remove.locator(':scope:enabled').waitFor();await remove.click();
  await f.locator('.om-history-entry').filter({hasText:'Voyage vers Berg'}).waitFor({state:'detached'});
  for(let i=0;i<100;i++){try{if(D.secondesCampagne(D.read(attrs).horloge)===12*3600)break;}catch(e){}await page.waitForTimeout(100);}
  assert.equal(D.secondesCampagne(D.read(attrs).horloge),12*3600);assert.equal(D.read(attrs).publications.length,1);
  // Reprise automatique des commits de la version qui imposait un deuxième geste.
  const old=D.creerCommitTemps(D.read(attrs),'Ancien commit','Déjà confirmé par son auteur',90);
  attrs={[C.BASE]:{current:JSON.stringify({format:1,state:old}),max:''}};await page.reload();
  await f.locator('.om-history-entry').filter({hasText:'Ancien commit'}).waitFor();
  for(let i=0;i<100;i++){try{if(!(D.read(attrs).commitsEnAttente||[]).length)break;}catch(e){}await page.waitForTimeout(100);}
  assert.equal(D.read(attrs).commitsEnAttente.length,0);assert.equal(D.secondesCampagne(D.read(attrs).horloge),12*3600+90);
  assert.equal(await commit.isDisabled(),true);assert.doesNotMatch(await f.locator('.om-history').innerText(),/À confirmer/);
  assert.deepEqual(errors,[]);console.log('OK navigateur Monde : style fiche, rouage, 6 régions carrées 3×2 à 280/360/620 px, boutons SVG, paramètres masqués, seed 0, prévisions et sauvegarde.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
