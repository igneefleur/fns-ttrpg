"use strict";
// Local browser smoke test on the generated MkDocs site; never sends an issue.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),cp=require("node:child_process"),assert=require("node:assert/strict"),os=require("node:os");
const root=path.resolve(__dirname,".."),site=path.join(root,"site");
const A=require("../docs/javascripts/owd-atelier.js"),I=require("../docs/javascripts/owd-inventaire-data.js"),P=require("../docs/javascripts/owd-propositions-data.js"),B=require("./import_propositions.js");
const cat=require("../docs/data/owd-nouvelle-boutique.json"),craft=P.makeCraft(P.markdownTables(fs.readFileSync(path.join(root,"docs/atelier/bareme.md"),"utf8")),cat);
const slots=A.slotsFor(I,"couvre_chef","D","vetement"),fabrication=A.normalizeCraft(craft,slots,null,"couvre_chef",false,"vetement"),z=fabrication.structure.bySlot.Tete;
Object.assign(z,{materials:["ffxiv:textile:5325"],qualities:[5],jet:25,jetMateriau:25,allocations:{resistance_physique:500},allocationUnit:"points"});z.assembly.Fils=["ffxiv:fils:5334"];
const raw=JSON.parse(JSON.stringify({format:"owd-atelier-v6",nom:"Bonnet de test",type:"couvre_chef",cote:"D",categorie:"vetement",emplacements:slots,fabrication,fabricationComplete:true}));
const meta={nom:"Bonnet de test",auteur:"Auteur test",source:"https://example.com/image"};
const item=P.makeItem({format:"owd-proposition-v1",type:"equipement",metadata:meta,atelier:raw},craft,"owd:test:proposal",cat.equipements[0].img);
const simulated={...cat,equipements:[...cat.equipements,item]};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost");if(u.pathname==="/data/owd-nouvelle-boutique.json"){res.setHeader("Content-Type","application/json");return res.end(JSON.stringify(simulated));}
  let f=path.join(site,decodeURIComponent(u.pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,"index.html");
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end();}
  res.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2"})[path.extname(f)]||"application/octet-stream");res.end(fs.readFileSync(f));
});
const pause=ms=>new Promise(r=>setTimeout(r,ms));let child,ws;
(async()=>{
  assert.ok(fs.existsSync(path.join(site,"propositions/index.html")),"Build first.");
  await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port;
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),"owd-propositions-browser-"));
  const chrome=process.env.OWD_CHROME||"C:/Program Files/Google/Chrome/Application/chrome.exe";
  child=cp.spawn(chrome,["--headless=new","--no-sandbox","--disable-gpu","--remote-debugging-port=0","--user-data-dir="+profile,"--window-size=1280,1000","about:blank"],{windowsHide:true,stdio:"ignore"});
  for(let i=0;i<100&&!fs.existsSync(path.join(profile,"DevToolsActivePort"));i++)await pause(100);
  const port=fs.readFileSync(path.join(profile,"DevToolsActivePort"),"utf8").split(/\r?\n/)[0],pages=await fetch("http://127.0.0.1:"+port+"/json").then(r=>r.json());
  ws=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
  let next=0;const pending=new Map(),errors=[],missing=[];
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pending.has(d.id)){const [ok,fail]=pending.get(d.id);pending.delete(d.id);d.error?fail(Error(JSON.stringify(d.error))):ok(d.result);}else if(d.method==="Runtime.exceptionThrown")errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);else if(d.method==="Network.responseReceived"&&d.params.response.status>=400)missing.push(d.params.response.url);};
  const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++next,[resolve,reject]);ws.send(JSON.stringify({id:next,method,params}));});
  const ev=async expression=>{const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const wait=async expression=>{for(let i=0;i<100;i++){if(await ev(expression))return;await pause(100);}throw Error("Timeout: "+expression);};
  await call("Runtime.enable");await call("Network.enable");await call("Page.enable");await call("Page.navigate",{url:url+"/propositions/"});await wait("!!document.querySelector('#owd-propositions form')");
  const tabs=await ev("[...document.querySelectorAll('.md-tabs__link')].map(e=>e.textContent.trim())");assert.equal(tabs[tabs.indexOf("Nouvelle Boutique")+1],"Propositions");assert.equal(tabs[tabs.indexOf("Propositions")+1],"Extension");
  await ev(`window.field=t=>[...document.querySelectorAll('#owd-propositions label')].find(l=>l.firstElementChild.textContent===t).lastElementChild;window.set=(t,v)=>{const n=field(t);n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));};set('Nom','Proposition test');set("Auteur de l'illustration",'Auteur');set('Lien de la source','https://example.com/image');set('Poids (kg)','0.1');set('Rang','0');(async()=>{const c=document.createElement('canvas');c.width=2;c.height=2;c.getContext('2d').fillRect(0,0,2,2);const blob=await new Promise(r=>c.toBlob(r));const dt=new DataTransfer();dt.items.add(new File([blob],'test.png',{type:'image/png'}));field('Image').files=dt.files;field('Image').dispatchEvent(new Event('change'));return true;})()`);
  await wait("!document.querySelector('.op-image').hidden");
  await ev("document.querySelector('#owd-propositions form').requestSubmit()");
  await wait("!!document.querySelector('#owd-propositions a[download]')");
  const first=await ev("fetch(document.querySelector('#owd-propositions a[download]').href).then(r=>r.json())");
  assert.equal(first.type,"materiau");assert.equal(first.metadata.nom,"Proposition test");B.sanitizeImage(first.imagePng);
  await ev("set('Type de proposition','equipement');set('Ou coller le JSON intégral',"+JSON.stringify(JSON.stringify(raw))+");document.querySelector('#owd-propositions form').requestSubmit()");
  await wait("!!document.querySelector('#owd-propositions a[download]')");
  const second=await ev("fetch(document.querySelector('#owd-propositions a[download]').href).then(r=>r.json())");
  assert.equal(second.type,"equipement");assert.deepEqual(second.atelier,raw);
  const target=await ev("document.querySelector('#owd-propositions a[href^=\"https://github.com\"]').href");assert.ok(target.includes("issues/new"));
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});await pause(300);
  assert.ok(await ev("document.querySelector('#owd-propositions').scrollWidth<=document.querySelector('#owd-propositions').clientWidth+1"));
  await call("Page.navigate",{url:url+"/nouvelle-boutique/"});await wait("!!document.querySelector('[data-id=\"owd:test:proposal\"] button')");
  await ev("document.querySelector('[data-id=\"owd:test:proposal\"] button').click()");
  assert.ok(await ev("document.querySelector('.nb-detail').textContent.includes('Résistance physique')"));
  assert.ok(await ev("document.querySelector('.nb-detail').textContent.includes('Télécharger le JSON original')"));
  assert.deepEqual(errors,[],"Browser errors; missing URLs: "+missing.join(", "));
  console.log("OK navigateur : onglet, formulaire matériau, import équipement, image PNG, export intégral, URL GitHub, mobile, boutique et calcul.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(ws)ws.close();if(child)child.kill();server.close();});
