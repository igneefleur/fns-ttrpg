'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const D=require('../docs/javascripts/owd-monde-data.js');
const beta=fs.readFileSync('extension/firefox/beta/roll20-page.js','utf8');
assert.equal(beta,fs.readFileSync('extension/firefox/stable/roll20-page.js','utf8'));
assert.equal(fs.readFileSync('docs/javascripts/owd-sync.js','utf8'),fs.readFileSync('extension/firefox/sync-engine.js','utf8'));
const source=beta.replace(/\r\n/g,'\n');
const start=source.indexOf('  function donneesMondeDepuisAttrs(attrs) {'),end=source.indexOf('\n\n  // ---------- le camp ----------',start);
assert.ok(start>=0&&end>start);const transport=vm.runInNewContext('('+source.slice(start,end).trim()+')');
const state={v:1,temperature:17.5,temperatureAuto:true,temperatureMode:'progressif',temperatureSaisonMode:'progressif',dateDepart:{annee:412,mois:4,jour:1},horloge:{jours:42,heures:16,minutes:59,secondes:0}};
const attrs={owd_monde_base:{current:JSON.stringify({format:1,state}),max:''},owd_monde_p_temperature:{current:'registre opaque',max:''},owd_camp_h:{current:'1,60'},owd_camp_conf:{current:'{}'},secret:{current:'ne doit pas sortir'}};
const out=transport(attrs);assert.equal(out.owd_monde_base,attrs.owd_monde_base);assert.equal(out.owd_monde_p_temperature.current,'registre opaque');assert.equal(out.secret,undefined);assert.equal(Object.keys(out).length,4);
assert.ok(!beta.includes('temperatureMondeDepuisAttrs'));assert.ok(!beta.includes('window.OwdMondeData'));assert.ok(!beta.includes('climatVersion'));
for(const part of ['beta','stable']){
 const content=fs.readFileSync(`extension/firefox/${part}/content-roll20.js`,'utf8');assert.ok(!content.includes('getURL("monde-data.js")'));assert.ok(content.includes("titre:'Monde',page:'roll20-monde.html'"));
}
const effort=fs.readFileSync('src/fiche/fiche/effort.js','utf8'),a=effort.indexOf('  function recoitTemperatureMonde(ev) {'),b=effort.indexOf('  function demandeTemperatureMonde()',a);
const sync=require('../docs/javascripts/owd-sync.js'),top={},calls={reads:0,meteo:0,notify:0,refresh:0};
const model={...D,read(a){calls.reads++;return D.read(a);},temperatureMonde(s){calls.meteo++;return D.temperatureMonde(s);}};
const ctx={tempsSyncDraftOpen:false,tempsWorld:null,tempsWorldAt:0,tempsWorldWire:null,tempsReadWaiters:[],tempsWorldListeners:[()=>calls.notify++],window:{top,OwdMondeData:model,OwdSync:sync},state:{temperatureMonde:false},temperatureMondeValeur:null,temperatureMondeDisponible:false,temperatureMondeEtat:'attente',temperatureMondeDernierEtat:null,demandeTemperatureMonde(){},refresh(){calls.refresh++}};
vm.createContext(ctx);
const world=fs.readFileSync('src/fiche/fiche/synchronisation-monde.js','utf8');vm.runInContext(world.slice(world.indexOf('  function clientLectureMonde()'),world.indexOf('  function tempsLireFrais()')),ctx);
vm.runInContext(effort.slice(a,b),ctx);
const payload={ns:'owd',type:'monde-temperature-result',mondeData:1,found:true,ready:true,status:'sur',fresh:true,revision:'r1',attrs:transport({owd_monde_base:attrs.owd_monde_base})};
const send=data=>ctx.recoitTemperatureMonde({source:top,data});send(payload);assert.equal(ctx.temperatureMondeValeur,D.temperatureMonde(state));assert.equal(ctx.temperatureMondeDisponible,true);
const before={...calls};send({...payload,attrs:undefined,unchanged:true});send(payload);assert.deepEqual(calls,before,'Aucun recalcul sur révision identique, y compris ancien pont');
// Une nouvelle révision déclenche un seul décodage et un seul calcul météo.
ctx.window.OwdMondeData={...model,temperatureMonde:()=>39};const changed={...payload,revision:'r2',attrs:{owd_monde_base:{current:JSON.stringify({format:1,state:{...state,temperatureRegion:'enmerkar'}}),max:''}}};send(changed);assert.equal(ctx.temperatureMondeValeur,39);assert.equal(calls.reads,before.reads+1);assert.equal(calls.notify,before.notify+1);
ctx.window.OwdMondeData=model;send({...payload,revision:'bad',attrs:{owd_monde_base:{current:'cassé'}}});assert.equal(ctx.temperatureMondeEtat,'echec');assert.equal(ctx.temperatureMondeDisponible,false);
send({...payload,found:false,ready:false,status:'absent'});assert.equal(ctx.temperatureMondeEtat,'absent');
send({...payload,revision:'legacy',attrs:{owd_camp_h:{current:'1,60'},owd_camp_conf:{current:'{"v":1,"degres":14.5}'}}});assert.equal(ctx.temperatureMondeValeur,15);
ctx.tempsSyncDraftOpen=true;const previous=ctx.temperatureMondeValeur;ctx.window.OwdMondeData={...model,temperatureMonde:()=>99};send(payload);assert.equal(ctx.temperatureMondeValeur,previous,'Un brouillon ne change pas la température vivante');ctx.tempsSyncDraftOpen=false;send({...payload,attrs:undefined,unchanged:true});assert.equal(ctx.temperatureMondeValeur,99,'La température est actualisée après fermeture du brouillon');
const manifest=JSON.parse(fs.readFileSync('docs/owd-manifeste.json','utf8'));assert.ok(manifest.amorce.some(s=>s.startsWith('javascripts/owd-monde-data.js')));
console.log('OK transport Monde : attributs ciblés opaques, calcul uniquement côté site, évolution sans extension, erreurs, Camp historique et copies beta/stable.');
