'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../docs/javascripts/owd-attr-map.js'),root=path.resolve(__dirname,'..');
const seed=M.blank();seed.xpTotal=10000;seed.comps=[{id:'a',nom:'Alpha',groupe:'Nature',rang:2},{id:'b',nom:'Beta',groupe:'Nature',rang:0},{id:'c',nom:'Gamma',groupe:'Combat',rang:1},{id:'d',nom:'Delta',groupe:'Combat',rang:0}];seed.compsLeviers={bonus:{force:{a:17}}};
function fixture(){const m=JSON.parse(fs.readFileSync('docs/owd-manifeste.json'));return `<!doctype html><html class="night"><meta charset="utf-8"><link rel="stylesheet" href="/stylesheets/fonts.css"><link rel="stylesheet" href="/stylesheets/owd-fiche.css"><link rel="stylesheet" href="/stylesheets/owd-roll20.css"><div id="perso-fiche"></div><script>window.__owdCompact=true;if(!localStorage.getItem('owd-perso'))localStorage.setItem('owd-perso',JSON.stringify(${JSON.stringify(seed)}));</script>${['javascripts/owd-sync.js','javascripts/owd-attr-map.js','javascripts/owd-inventaire-data.js','javascripts/owd-mods.js'].concat(m.bundle.js).map(s=>'<script src="/'+s+'"></script>').join('')}`;}
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://local');if(u.pathname==='/fixture'){res.setHeader('content-type','text/html');return res.end(fixture());}let f=path.join(root,'docs',u.pathname);if(!fs.existsSync(f))f=path.join(root,'site',u.pathname);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.css':'text/css','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:1280,height:1100}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/fixture');await page.waitForFunction(()=>window.Owd&&Owd.__pret);
 const module=page.locator('[data-module="comps"]'),read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('owd-perso')));
 const row=id=>module.locator('[data-id="'+id+'"]'),ids=async()=> (await read()).compsDisposition.map(x=>x.id);
 assert.equal(await module.locator('.pc-comp-divider').count(),2);assert.equal(await row('a').locator('.pc-comp-total').innerText(),'+17');
 assert.ok(!await module.getByTitle('Ajouter une compétence',{exact:true}).isVisible());
 await module.locator('.pc-chip').click();assert.equal(await module.locator('.pc-comp-row:not(.head)').count(),4);
 const before=(await read()).comps.map(c=>[c.id,c.rang]);
 await module.locator('.pc-gear').click();await module.getByTitle('Ajouter un diviseur',{exact:true}).click();
 const divider=module.locator('.pc-comp-divider').last();const divId=await divider.getAttribute('data-id');await divider.getByLabel('Nom du diviseur').fill('Voyage');
 await module.getByTitle('Ajouter une compétence',{exact:true}).click();const s=await read(),newId=s.comps.at(-1).id;
 await row(newId).getByLabel('Nom de la compétence').fill('Navigation');await row(newId).getByLabel('Nom de la compétence').blur();
 assert.equal((await read()).comps.find(c=>c.id===newId).nom,'Navigation');
 assert.equal((await read()).comps.find(c=>c.id===newId).groupe,'Voyage');
 // Vrais gestes HTML5 : compétences et diviseurs avant/après une autre ligne.
 async function drag(from,to,after=false){const target=row(to),box=await target.boundingBox();await row(from).locator('.pc-comp-drag').dragTo(target,{targetPosition:{x:box.width/2,y:after?box.height-2:2}});}
 await drag('a','c');let ordered=await ids();assert.ok(ordered.indexOf('a')>ordered.indexOf('b'));assert.equal((await read()).comps.find(c=>c.id==='a').groupe,'Combat');
 await drag(divId,'b');ordered=await ids();assert.ok(ordered.indexOf(divId)<ordered.indexOf('b'));assert.equal((await read()).comps.find(c=>c.id==='b').groupe,'Voyage');
 assert.equal((await read()).compsLeviers.bonus.force.a,17);assert.equal((await read()).comps.find(c=>c.id==='a').rang,2);
 await drag('b','d',true);ordered=await ids();assert.ok(ordered.indexOf('b')>ordered.indexOf('d'));
 await row('b').locator('.pc-comp-drag').dragTo(module.locator('.pc-comp-fin'));assert.equal((await ids()).at(-1),'b');
 // Repli, recherche à travers un repli et suppression du seul diviseur.
 const natureId=(await read()).compsDisposition.find(x=>x.type==='divider'&&x.nom==='Nature').id;
 const combatId=(await read()).compsDisposition.find(x=>x.type==='divider'&&x.nom==='Combat').id;
 await row(combatId).locator('.pc-tech-divider-toggle').click();assert.ok(!await row('a').isVisible());
 await module.locator('.pc-comp-search').fill('Alpha');assert.ok(await row('a').isVisible());await module.locator('.pc-comp-search').fill('');assert.ok(!await row('a').isVisible());
 await row(combatId).locator('.pc-tech-divider-toggle').click();await row(divId).getByTitle('Supprimer ce diviseur',{exact:true}).click();assert.equal((await read()).comps.length,5);assert.ok(!(await ids()).includes(divId));
 // Une compétence vide se retire directement ; une compétence investie garde son avertissement.
 await row(newId).getByTitle('Retirer cette compétence',{exact:true}).click();assert.equal((await read()).comps.length,4);
 await row('a').getByTitle('Retirer cette compétence',{exact:true}).click();assert.ok(await page.getByText('Retirer une compétence',{exact:true}).isVisible());await page.getByRole('button',{name:'Annuler',exact:true}).click();assert.equal((await read()).comps.length,4);
 assert.deepEqual((await read()).comps.map(c=>[c.id,c.rang]).sort(),before.sort());
 const finalOrder=await ids();await page.reload();await page.waitForFunction(()=>window.Owd&&Owd.__pret);assert.deepEqual(await ids(),finalOrder);assert.equal((await read()).compsLeviers.bonus.force.a,17);
 // Reçu distant : déplacement et repli arrivent dans le module déjà monté.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('owd-perso'));s.compsDisposition.push(s.compsDisposition.shift());Owd.__recoitEtat(s);});
 if(!await module.evaluate(n=>n.classList.contains('editing')))await module.locator('.pc-gear').click();
 assert.deepEqual(await module.locator('.pc-comp-liste>[data-id]').evaluateAll(ns=>ns.map(n=>n.dataset.id)),await ids());
 await page.setViewportSize({width:500,height:900});assert.equal(await module.evaluate(n=>n.scrollWidth>n.clientWidth+1),false);
 if(process.env.OWD_COMPS_SCREENSHOT)await module.screenshot({path:process.env.OWD_COMPS_SCREENSHOT});
 assert.deepEqual(errors,[]);console.log('OK navigateur compétences : ajouts, noms, déplacements réels mixtes, fin de liste, repli/recherche, suppression, annulation, rangs et leviers conservés, rechargement, réception distante et petit écran.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
