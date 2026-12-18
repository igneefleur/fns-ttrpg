/* Vrai pont Roll20 simulé : quatre couches d’équipement et sauvegarde. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const M=require('../docs/javascripts/owd-attr-map.js'),C=require('../docs/javascripts/owd-sync.js').Compact;
const root=path.resolve(__dirname,'..');let attrs,block=false,latest='4.2.0',metadataFailure=false,filesFailure=false;
function reset(release){const s=M.blank();s.name='Personnage test';s.etat.pe=100;s.etat.pv=100;s.rel=release||M.release();s.comps=[{id:'c1',nom:'Lutte',rang:1,groupe:'Physique'}];attrs=C.encode(s);const meta=JSON.parse(attrs.owd_storage.current);meta.phase='ready';attrs.owd_storage.current=JSON.stringify(meta);attrs.owd_version={current:String(s.v),max:s.rel};block=false;latest='4.2.0';metadataFailure=false;filesFailure=false;}
function harness(player){return `<!doctype html><meta charset="utf-8"><style>iframe{width:1100px;height:850px}</style><script>
function model(data){return {attributes:{...data},get(k){return this.attributes[k]},set(d){Object.assign(this.attributes,d)},save(d,o){Object.assign(this.attributes,d||{});backend({kind:'write',data:this.attributes}).then(()=>o&&o.success&&o.success())}}}
const col={models:[],create(d){const m=model(d);this.models.push(m);return m},fetch(o){backend({kind:'read'}).then(a=>{this.models=Object.keys(a).map(name=>model({name,...a[name]}));o&&o.success&&o.success()})}};
const ch={id:'test',attribs:col,get:k=>k==='controlledby'?'all':k==='name'?'Personnage test':''};window.Campaign={id:'game',characters:{get:id=>id==='test'?ch:null,models:[ch]},players:{models:[]}};
window.currentPlayer={id:${JSON.stringify(player)},get:k=>k==='displayname'?${JSON.stringify(player)}:null};</script><script data-owd-version="4.2.0" data-owd-mode="beta" data-owd-browser="firefox" src="/bridge.js"></script><iframe id="sheet" src="/roll20-fiche.html#c=test&view=inventaire"></iframe>`;}
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://local');if(u.pathname==='/harness'){res.setHeader('Content-Type','text/html');return res.end(harness(u.searchParams.get('player')||'Alice'));}if(u.pathname==='/download/ext-signed.json'){res.setHeader('Content-Type','application/json');res.statusCode=metadataFailure?503:200;return res.end(JSON.stringify({version:latest}));}if(filesFailure&&(u.pathname==='/owd-creation.json'||u.pathname==='/owd-creation-runtime.json')){res.statusCode=503;return res.end();}let file=u.pathname==='/bridge.js'?path.join(root,'extension/firefox/beta/roll20-page.js'):path.join(root,'site',u.pathname);if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.statusCode=404;return res.end();}res.setHeader('Content-Type',({'.js':'application/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});

(async()=>{
 reset();const state=C.read(attrs).state;state.inv.objets=[
 {ref:'top',nom:'Tunique de test',vet:'haut',typeObjet:'vetement',ou:'vTorse',equipCases:['vTorse','vBrasD','vBrasG'],equipMode:'tous',qte:1,poches:5},
 {ref:'under',nom:'Tenue intérieure',typeObjet:'sousvetement',ou:'svTorse',equipCases:['svTorse','svBrasD','svBrasG','svTaille','svJambeD','svJambeG'],equipMode:'tous',qte:1,poches:4},
 {ref:'bag',nom:'Sac test',sac:true,typeObjet:'sac',sousType:'sac',ou:'dos',equipCases:['dos'],equipMode:'tous',qte:1,cap:50,ep:2},
 {ref:'front',nom:'Sac ventre',sac:true,typeObjet:'sac',ou:'ventre',equipCases:['dos','ventre'],equipMode:'un',qte:1,cap:50,ep:2},
 {ref:'left',nom:'Besace gauche',sac:true,typeObjet:'besace',ou:'flancG',equipCases:['flancD','flancG'],equipMode:'un',qte:1,cap:20,ep:2},
 {ref:'right',nom:'Besace droite',sac:true,typeObjet:'besace',ou:'flancD',equipCases:['flancD','flancG'],equipMode:'un',qte:1,cap:20,ep:2},
 {ref:'testmove',nom:'Petit objet test',typeObjet:'autre',ou:'terre',taille:'Minuscule',qte:1,encombre:1},
 {ref:'epfront',nom:'Accroche ventre',ou:'sacep',dans:'front',emp:0,qte:1,taille:'Minuscule'},
 {ref:'epback',nom:'Accroche dos',ou:'sacep',dans:'bag',emp:0,qte:1,taille:'Minuscule'},
 {ref:'robe',nom:'Robe test',typeObjet:'vetement',ou:'terre',equipCases:['vTorse','vTaille','vBrasD','vBrasG','vJambeD','vJambeG'],equipMode:'tous',qte:1,taille:'Petite'},
 {ref:'hat',nom:'Chapeau test',typeObjet:'vetement',sousType:'couvre_chef',ou:'vTete',equipCases:['vTete'],equipMode:'tous',qte:1,taille:'Petite'},
 {ref:'mask',nom:'Masque test',typeObjet:'vetement',sousType:'masque',ou:'vVisage',equipCases:['vVisage'],equipMode:'tous',qte:1,taille:'Petite'},
 {ref:'outerCape',nom:'Cape de test',typeObjet:'survetement',sousType:'cape',ou:'surHautDos',equipCases:['surHautDos'],equipMode:'tous',qte:1,ep:2,tailleAccroche:'Petite'},
 {ref:'belt',nom:'Ceinture de test',typeObjet:'survetement',sousType:'ceint',ceint:true,ou:'ceinture',equipCases:['ceinture'],equipMode:'tous',qte:1,ep:2,tailleAccroche:'Petite'},
 {ref:'ring',nom:'Bague test',typeObjet:'accessoire',ou:'terre',equipCases:['aMainD1','aMainD2','aMainG1','aMainG2'],equipMode:'un',qte:1,taille:'Minuscule'}];
 attrs=C.encode(state);const meta=JSON.parse(attrs.owd_storage.current);meta.phase='ready';attrs.owd_storage.current=JSON.stringify(meta);attrs.owd_version={current:String(state.v),max:state.rel};
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];try{const context=await browser.newContext({viewport:{width:1250,height:1000}});
 await context.exposeBinding('backend',async(_,m)=>{if(m.kind==='read')return JSON.parse(JSON.stringify(attrs));if(m.kind==='write')attrs[m.data.name]={current:String(m.data.current||''),max:String(m.data.max||'')};});
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));const url='http://127.0.0.1:'+server.address().port+'/harness?player=Alice';await p.goto(url);
 const f=p.frameLocator('#sheet'),inv=f.locator('[data-module="inv"]'),stage=inv.locator('.pc-equip-stage'),panel=inv.locator('.pc-obj-panel');
 const tab=async(name,count)=>{await inv.locator('.pc-equip-tabs').getByRole('tab',{name,exact:true}).click();assert.equal(await stage.locator('.pc-inv-case[data-ou]').count(),count);assert.equal(await stage.locator('.pc-equip-figure svg').count(),1);};
 const equip=async ref=>{const tile=inv.locator('.pc-obj-tile[data-object-ref="'+ref+'"]').first();for(let i=0;i<3;i++){await tile.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await tile.click({button:'right'});try{await f.getByRole('menuitem',{name:'Équiper',exact:true}).click({timeout:2000});return;}catch(e){if(i===2)throw e;}}};
 const refs=ref=>stage.locator('.pc-obj-tile[data-object-ref="'+ref+'"]');const wait=async fn=>{for(let i=0;i<150&&!(await fn());i++)await new Promise(r=>setTimeout(r,100));assert.ok(await fn());};
 await inv.waitFor();await f.locator('#owd-mode-switch').click();await f.locator('.owd-mode-label').filter({hasText:'Mode Edition'}).waitFor();
 await tab('Vêtement',13);assert.equal(await refs('hat').count(),1);assert.equal(await refs('mask').count(),1);assert.equal(await refs('top').count(),3);assert.equal(await stage.locator('.echo [data-object-ref="top"]').count(),2);await refs('top').first().click();assert.equal(await panel.locator('.nm').inputValue(),'Tunique de test');assert.equal(await panel.isVisible(),true);
 const card=await stage.locator('.pc-inv-case[data-ou="vTorse"]').boundingBox();assert.ok(card&&card.width>20&&card.height>20);
 const geometry=await stage.locator('.pc-equip-figure svg').evaluate(svg=>{const v=svg.viewBox.baseVal,r=svg.querySelector('rect').getBoundingClientRect(),b=svg.getBoundingClientRect();return {x:v.x,y:v.y,w:v.width,right:b.right-r.right,left:r.left-b.left,stage:svg.closest('.pc-equip-stage').getBoundingClientRect().width,svg:b.width};});assert.ok(geometry.x>80&&geometry.w<370&&geometry.left>0&&geometry.right>0&&geometry.svg<=geometry.stage+1,JSON.stringify(geometry));
 if(process.env.OWD_EQUIP_SCREENSHOT)await stage.screenshot({path:process.env.OWD_EQUIP_SCREENSHOT});
 const detail=await panel.boundingBox();assert.ok(detail.x>card.x&&detail.width>0,'panneau à droite');
 const clothesLayout=await stage.locator('.pc-inv-case[data-ou]').evaluateAll(ns=>ns.map(n=>[n.dataset.ou.slice(1),n.style.gridColumn,n.style.gridRow]));
 await tab('Sous-vêtement',13);assert.deepEqual(await stage.locator('.pc-inv-case[data-ou]').evaluateAll(ns=>ns.map(n=>[n.dataset.ou.slice(2),n.style.gridColumn,n.style.gridRow])),clothesLayout);assert.equal(await refs('under').count(),6);assert.equal(await panel.locator('.nm').inputValue(),'Tunique de test','sélection conservée à travers les onglets');
 await equip('robe');await wait(async()=>await refs('robe').count()===6);console.log('OK remplacement de la tunique par la robe sur six zones');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='robe').ou==='vTorse');assert.equal(await refs('top').count(),0);assert.notEqual(C.read(attrs).state.inv.objets.find(o=>o.ref==='top').ou,'vTorse');assert.equal(C.read(attrs).state.inv.objets.find(o=>o.ref==='under').ou,'svTorse');
 await tab('Survêtement',9);assert.equal(await refs('bag').count(),0);assert.equal(await inv.locator('.pc-equip-portage [data-ou="dos"] [data-object-ref="bag"]').count(),1);assert.equal(await inv.locator('.pc-equip-independent .pc-inv-twohand-target').count(),1);assert.equal(await inv.locator('.pc-equip-independent [data-ou]').count(),2);
 assert.equal(await inv.locator('.pc-equip-portage [data-ou]').count(),4);assert.equal(await inv.locator('[data-bag-ref]').count(),4);
 for(const [ref,ou] of [['front','ventre'],['left','flancG'],['right','flancD']])assert.equal(await inv.locator('.pc-equip-portage [data-ou="'+ou+'"] [data-object-ref="'+ref+'"]').count(),1);
 for(const [ref,name] of [['bag','Sac test (Dos)'],['front','Sac ventre (Ventre)'],['left','Besace gauche (Flanc gauche)'],['right','Besace droite (Flanc droit)']]){
  const tile=inv.locator('.pc-obj-tile[data-object-ref="testmove"]').first(),target=inv.locator('[data-bag-ref="'+ref+'"] .pc-obj-tiles').last();
  for(let retry=0;retry<3;retry++){await tile.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await tile.click({button:'right'});try{await f.getByRole('menuitem',{name:'Déplacer dans : '+name,exact:true}).click({timeout:2000});break;}catch(e){if(retry===2)throw e;}}
  await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='testmove').dans===ref);
  assert.equal(await target.locator('[data-object-ref="testmove"]').count(),1);
 }
 // Un vrai changement d'accroche entre deux porteurs.
 for(const [ref,name] of [['left','Besace gauche (Flanc gauche)'],['right','Besace droite (Flanc droit)']]){
  const tile=inv.locator('.pc-obj-tile[data-object-ref="testmove"]').first();
  for(let retry=0;retry<3;retry++){await tile.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await tile.click({button:'right'});try{await f.getByRole('menuitem',{name:'Accrocher : '+name,exact:true}).click({timeout:2000});break;}catch(e){if(retry===2)throw e;}}
  await wait(()=>{const o=C.read(attrs).state.inv.objets.find(o=>o.ref==='testmove');return o.ou==='sacep'&&o.dans===ref&&o.emp===0;});
  assert.equal(await inv.locator('[data-bag-ref="'+ref+'"] .pc-inv-ep [data-object-ref="testmove"]').count(),1);
 }
 assert.equal(await inv.locator('[data-bag-ref="front"] [data-object-ref="epfront"]').count(),1);
 assert.equal(await inv.locator('[data-bag-ref="bag"] [data-object-ref="epback"]').count(),1);
 console.log('OK portage: quatre sacs avec contenu et accroches distincts.');
 await tab('Accessoire',20);assert.equal(await refs('ring').count(),0);
 await equip('ring');await wait(async()=>await refs('ring').count()===1);await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='ring').ou==='aMainD1');
 await refs('ring').first().dragTo(stage.locator('[data-ou="aMainG2"]'),{timeout:5000});await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='ring').ou==='aMainG2');assert.equal(await stage.locator('[data-ou="aMainG2"] [data-object-ref="ring"]').count(),1);
 await refs('ring').first().click();assert.equal(await panel.locator('.nm').inputValue(),'Bague test');await panel.locator('.pc-item-gear').click();assert.equal(await panel.locator('.nm').isEditable(),true);
 await panel.locator('.nm').fill('Bague renommée');await panel.locator('.nm').press('Tab');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='ring').nom==='Bague renommée');
 await p.reload();await inv.waitFor();await tab('Accessoire',20);assert.equal(await refs('ring').count(),1);assert.equal(await inv.locator('[data-bag-ref="right"] .pc-inv-ep [data-object-ref="testmove"]').count(),1);await refs('ring').first().click();assert.equal(await panel.locator('.nm').inputValue(),'Bague renommée');assert.equal(C.read(attrs).state.inv.objets.filter(o=>o.ref==='ring').length,1);
 await tab('Vêtement',13);await refs('robe').first().click();await panel.locator('.pc-item-gear').click();
 const subtype=panel.locator('.pc-obj-subtype-row select');assert.equal(await subtype.locator('option').count(),26);assert.equal(await subtype.inputValue(),'robe');
 await subtype.selectOption('gant_montant');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='robe').sousType==='gant_montant');assert.deepEqual(C.read(attrs).state.inv.objets.find(o=>o.ref==='robe').equipCases,['vMainD','vBrasD','vMainG','vBrasG']);
 const side=panel.locator('.pc-obj-subtype-card select:has(option[value="DG"])');await side.selectOption('G');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='robe').equipCases.length===2);
 assert.deepEqual(C.read(attrs).state.inv.objets.find(o=>o.ref==='robe').equipCases,['vMainG','vBrasG']);assert.equal(await refs('robe').count(),2);
 await p.reload();await inv.waitFor();await tab('Vêtement',13);assert.equal(await refs('robe').count(),2);assert.equal(await refs('hat').count(),1);assert.equal(await refs('mask').count(),1);
 await tab('Sous-vêtement',13);await refs('under').first().click();await panel.locator('.pc-item-gear').click();
 const underType=panel.locator('.pc-obj-subtype-row select');assert.equal(await underType.locator('option').count(),24);assert.equal(await underType.inputValue(),'combinaison');
 await underType.selectOption('sous_masque');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='under').ou==='svVisage');
 assert.equal(await stage.locator('[data-ou="svVisage"] [data-object-ref="under"]').count(),1);
 await underType.selectOption('manchon_bras');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='under').sousType==='manchon_bras');
 assert.equal(C.read(attrs).state.inv.objets.find(o=>o.ref==='under').equipCases.length,1);
 assert.equal(await panel.locator('.pc-obj-subtype-card select option[value="DG"]').count(),0);
 await tab('Survêtement',9);assert.equal(await refs('outerCape').count(),1);assert.equal(await refs('belt').count(),1);
 await refs('outerCape').first().click();await panel.locator('.pc-item-gear').click();
 const outerType=panel.locator('.pc-obj-subtype-row select');assert.equal(await outerType.locator('option').count(),12);assert.equal(await outerType.inputValue(),'cape');
 await outerType.selectOption('pelerine');await wait(()=>C.read(attrs).state.inv.objets.find(o=>o.ref==='outerCape').sousType==='pelerine');
 assert.deepEqual(C.read(attrs).state.inv.objets.find(o=>o.ref==='outerCape').equipCases,['surCou','surHautDos']);assert.equal(await refs('outerCape').count(),2);assert.equal(await refs('belt').count(),1);
 assert.equal(await inv.locator('.pc-equip-portage [data-object-ref="bag"]').count(),1);
 if(process.env.OWD_EQUIP_SCREENSHOT)await stage.screenshot({path:process.env.OWD_EQUIP_SCREENSHOT});
 await p.reload();await inv.waitFor();await tab('Survêtement',9);assert.equal(await refs('outerCape').count(),2);assert.equal(await inv.locator('.pc-equip-portage [data-object-ref="bag"]').count(),1);
 assert.deepEqual(errors,[]);console.log('OK navigateur sur le site compilé : quatre onglets, 55 zones anatomiques et six indépendantes, échos des objets multi-zones, panneau à droite, équipement, glisser-déposer, édition, sauvegarde et rechargement.');await context.close();
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
