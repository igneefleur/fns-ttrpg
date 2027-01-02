"use strict";
const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),D=require("../docs/javascripts/owd-inventaire-data.js"),M=require("../docs/javascripts/owd-attr-map.js"),Migr=require("../docs/javascripts/owd-migrations.js");
const cat=require("../docs/data/owd-boutique.json").equipements;
assert.deepEqual(Object.values(D.equipGroups).map(x=>x.length),[13,13,13,18]);assert.equal(new Set(D.equipSlots).size,63);
assert.equal(Object.keys(D.clothingTypes).length,25);
for(const [key,t] of Object.entries(D.clothingTypes)){
  for(const side of t.side?(t.single?["D","G"]:["D","G","DG"]):["DG"]){
    const o={typeObjet:"vetement"};D.applyClothingType(o,key,side);
    assert.ok(o.equipCases.every(k=>D.equipGroups.vetement.includes(k)),key);
    assert.equal(D.inferClothingType(o),key);
  }
}
assert.deepEqual(D.clothingCases("gant_montant","G"),["vMainG","vBrasG"]);
assert.deepEqual(D.clothingCases("casque"),["vTete","vVisage"]);
assert.deepEqual(D.clothingCases("cache_face"),["vTete","vVisage","vCou"]);
assert.deepEqual(D.clothingCases("culotte"),["vTaille"]);
assert.deepEqual(D.clothingCases("robe"),["vTorse","vTaille","vBrasD","vBrasG","vJambeD","vJambeG"]);
const previous=M.blank();previous.v=21;previous.inv.objets=[
 {ref:"mask",typeObjet:"vetement",nom:"Dancer Mask",vet:"tete",equipCases:["vTete"],equipMode:"tous",ou:"vTete",qte:1},
 {ref:"pants",typeObjet:"vetement",vet:"bas",equipCases:["vJambeD","vJambeG"],equipMode:"tous",ou:"vJambeD",qte:1},
 {ref:"custom",typeObjet:"vetement",vet:"haut",equipCases:["vTorse"],equipMode:"tous",ou:"terre",qte:1}];
const upgrade=Migr.appliquer(previous,21,22);assert.ok(upgrade.ok);assert.equal(upgrade.state.inv.objets[0].ou,"vVisage");assert.deepEqual(upgrade.state.inv.objets[1].equipCases,["vTaille","vJambeD","vJambeG"]);assert.equal(upgrade.state.inv.objets[2].sousType,"haut_sans_manches");
const down=Migr.appliquer(upgrade.state,22,21);assert.ok(down.ok);const again=Migr.appliquer(down.state,21,22);assert.ok(again.ok);assert.deepEqual(again.state.inv.objets,upgrade.state.inv.objets);
for(const o of cat.filter(o=>o.typeObjet==="vetement"))assert.equal(D.inferClothingType(o),o.sousType,o.nom);
assert.deepEqual(D.equipGroups.sousvetement.map(k=>k.slice(2)),D.equipGroups.vetement.map(k=>k.slice(1)));
assert.deepEqual(D.independentSlots,['mainD','mainG','dos','ventre','flancD','flancG']);
assert.equal(D.equipGroups.survetement.includes('dos'),false);
assert.equal(Object.keys(D.underwearTypes).length,23);
for(const [key,t] of Object.entries(D.underwearTypes)){
 for(const side of t.side?(t.single?["D","G"]:["D","G","DG"]):["DG"]){
  const o={typeObjet:"sousvetement"};D.applyClothingType(o,key,side);
  assert.deepEqual(o.equipCases,D.presetCases('sousvetement',key,side));
  assert.equal(D.inferClothingType(o),key);
 }
}
assert.equal(Object.keys(D.outerwearTypes).length,15);
for(const [key,t] of Object.entries(D.outerwearTypes)){
 for(const side of t.side?['D','G','DG']:['DG']){
  const o={typeObjet:'survetement'};D.applyClothingType(o,key,side);
  assert.ok(o.equipCases.every(k=>D.equipGroups.survetement.includes(k)),key);
  assert.equal(D.inferClothingType(o),key);
 }
}
assert.deepEqual(D.presetCases('survetement','pelerine'),['surCou','surTorse']);
assert.deepEqual(D.presetCases('survetement','harnais_integral'),['surTorse','ceinture','surJambeD','surJambeG']);
assert.deepEqual(D.presetCases('survetement','cuissard','G'),['surJambeG']);
assert.equal(cat.filter(o=>o.typeObjet==='sac').length,16);assert.equal(cat.filter(o=>o.typeObjet==='besace').length,2);
assert.equal(cat.filter(o=>o.sousType==='baudrier'&&o.typeObjet==='survetement').length,4);
assert.ok(cat.filter(o=>o.typeObjet==='sousvetement').every(o=>o.sousType==='combinaison'));
const v22=M.blank();v22.v=22;v22.inv.objets=[
 {ref:'under',typeObjet:'sousvetement',sousType:'sousvet',equipCases:['svTorse','svBrasD','svBrasG','svTaille','svJambeD','svJambeG'],equipMode:'tous',ou:'svTorse',qte:1},
 {ref:'bag',typeObjet:'survetement',sac:true,sousType:'sac',equipCases:['dos'],equipMode:'tous',ou:'dos',qte:1},
 {ref:'baldric',typeObjet:'survetement',ceint:true,nom:'Nomad Baldric',equipCases:['ceinture'],ou:'ceinture',equipMode:'tous',qte:1,ep:4},
 {ref:'hook',ou:'ceint',emp:2,qte:1},
 {ref:'cape',typeObjet:'survetement',equipCases:['surHautDos'],equipMode:'tous',ou:'surHautDos',qte:1},
 {ref:'shoulder',typeObjet:'survetement',equipCases:['surEpauleD'],ou:'surEpauleD',equipMode:'tous',qte:1},
 {ref:'held',typeObjet:'autre',equipCases:[],ou:'mainD',qte:1}];
const migrated23=Migr.appliquer(v22,22,23);assert.ok(migrated23.ok,migrated23.erreur?.message);
const n23=migrated23.state.inv.objets;
assert.equal(n23[0].sousType,'combinaison');assert.equal(n23[1].typeObjet,'sac');assert.equal(n23[1].ou,'dos');assert.equal(n23[2].sousType,'baudrier');assert.equal(n23[2].ou,'surTorse');assert.equal(n23[3].ou,'attache:baldric');assert.equal(n23[3].emp,2);assert.equal(n23[4].ou,'terre');assert.equal(n23[5].ou,'terre');assert.equal(n23[6].ou,'mainD');
const mask23={ref:'mask23',qte:1,typeObjet:'sousvetement',sousType:'sous_masque',equipCases:['svVisage'],equipMode:'tous',ou:'svVisage'};
migrated23.state.inv.objets.push(mask23);const d23=Migr.appliquer(migrated23.state,23,22);assert.ok(d23.ok);assert.equal(d23.state.inv.objets.find(o=>o.ref==='mask23').ou,'terre');const u23=Migr.appliquer(d23.state,22,23);assert.ok(u23.ok);assert.deepEqual(u23.state.inv.objets,migrated23.state.inv.objets);
const oldestBaldric=M.blank();oldestBaldric.v=20;oldestBaldric.inv.objets=[{ref:'b',nom:'Nomad Baldric',typeObjet:'rangement',ceint:true,ou:'ceinture',qte:1,ep:4},{ref:'a',ou:'ceint',emp:0,qte:1}];
const oldest23=Migr.appliquer(oldestBaldric,20,23);assert.ok(oldest23.ok);assert.equal(oldest23.state.inv.objets[1].ou,'attache:b');
const customUnder={typeObjet:'sousvetement',sousType:'personnalise',equipMode:'tous',equipCases:['svTorse','svBrasD','svBrasG','svJambeD','svJambeG']};D.migrateEquipment(customUnder);assert.equal(customUnder.equipCases.length,5);assert.equal(customUnder.sousType,'personnalise');
const tops=cat.filter(o=>o.vet==="haut");assert.equal(tops.length,83);for(let o of tops)assert.deepEqual(o.equipCases,["vTorse","vBrasD","vBrasG"]);
for(let o of cat.filter(o=>o.acc==="sousvet"))assert.deepEqual(o.equipCases,["svTorse","svBrasD","svBrasG","svTaille","svJambeD","svJambeG"]);
for(const o of cat){if(D.equipGroups[o.typeObjet]){assert.ok(o.equipCases.length,o.nom);assert.ok(o.equipCases.every(k=>D.equipGroups[o.typeObjet].includes(k)),o.nom);}}
const old=M.blank();old.v=20;old.inv.objets=[
 {ref:"top",vet:"haut",typeObjet:"vetement",ou:"haut",qte:1,poches:5,stats:{vitesse:10}},
 {ref:"under",acc:"sousvet",typeObjet:"accessoire",ou:"sousvet",qte:1,poches:4},
 {ref:"pants",vet:"bas",typeObjet:"vetement",ou:"bas",qte:1},
 {ref:"ring",acc:"bague",typeObjet:"accessoire",ou:"bagueG",qte:1},
 {ref:"belt",ceint:true,typeObjet:"rangement",ou:"ceinture",qte:1,ep:3},
 {ref:"bag",sac:true,typeObjet:"rangement",ou:"dos",qte:1,ep:3},
 {ref:"held",arme:{},mains:"2 obligatoires",ou:"mainD",qte:1}];
const migrated=Migr.appliquer(old,20,23);assert.ok(migrated.ok,migrated.erreur?.message);
const state=migrated.state;const [top,under,pants,ring,belt,bag,held]=state.inv.objets;
assert.equal(top.ou,"vTorse");assert.equal(under.ou,"svTorse");assert.equal(ring.ou,"aMainG1");assert.equal(belt.ou,"ceinture");assert.equal(bag.ou,"dos");
const c={state,window:{OwdInventoryData:D},pnum:x=>Math.max(0,+x||0),INV_CASES:D.equipSlots,invType:o=>o.typeObjet||"autre",INV_EP:["ceint","sacep"],invEstEp:o=>["ceint","sacep"].includes(o)||o.startsWith("attache:"),invTailleAccepte:()=>true,invCoutAcc:()=>1};
vm.createContext(c);const cap=fs.readFileSync("src/fiche/socle/080-calculs-capacites.js","utf8");
vm.runInContext(cap.slice(cap.indexOf("  function casesDe("),cap.indexOf("  function capSac(")),c);
assert.deepEqual(Array.from(c.casesDe(top)),["vTorse","vBrasD","vBrasG"]);
assert.equal(c.objetEn("vBrasG"),top);assert.equal(c.objetEn("vTorse"),top);assert.equal(c.objetEn("svTorse"),under);assert.equal(c.objetEn("mainG"),held);
assert.equal(c.equipementsBonus().filter(o=>o===top).length,1);assert.equal(c.capPoches(),9);
assert.equal(c.casePermise(top,"vBrasD"),true);assert.equal(c.casePermise(top,"svBrasD"),false);
assert.equal(c.casesDe(ring).length,1);assert.equal(c.casePermise(ring,"aMainG2"),false);
const wrist={ref:"strap",typeObjet:"survetement",equipCases:["surBrasD"],equipMode:"tous",ou:"surBrasD",qte:1,ep:2,tailleAccroche:"Petite"};
const attached={ref:"tool",ou:"attache:strap",qte:1,emp:0};
state.inv.objets.push(wrist,attached);assert.equal(c.nbEp("attache:strap"),2);assert.equal(c.objetEp("attache:strap",0),attached);assert.equal(c.equipementsBonus().includes(attached),false);
const decoded=M.attrsToState(M.stateToAttrs(state));assert.deepEqual(decoded.inv.objets,state.inv.objets);
wrist.ou="terre";c.rangeEmplacements(state.inv.objets);assert.equal(attached.ou,"sac");
// Les quatre portages indépendants et leurs contenus/accroches.
const allTypes=[D.clothingTypes,D.underwearTypes,D.outerwearTypes].flatMap(t=>Object.values(t).map(x=>x.label));
assert.equal(new Set(allTypes).size,allTypes.length);
for(const key of ['manchon_bras','manchon_jambe','sous_gant','sous_gant_montant','chaussette','chausse']){
 assert.equal(D.underwearTypes[key].single,true);
 const a={typeObjet:'sousvetement'};D.applyClothingType(a,key,'DG');assert.ok(a.equipCases.every(k=>k.endsWith('D')));
}
const legacy=M.blank();legacy.v=23;legacy.inv.objets=[
 {ref:'satchel',nom:'Primitive Satchel',sac:true,typeObjet:'sac',sousType:'sac',equipCases:['dos'],equipMode:'tous',ou:'dos',qte:1,cap:20,ep:2},
 {ref:'child',ou:'sac',dans:'satchel',qte:1,taille:'Minuscule'},
 {ref:'attached',ou:'sacep',dans:'satchel',emp:0,qte:1},
 {ref:'oldUnder',typeObjet:'sousvetement',sousType:'robe',equipMode:'tous',equipCases:['svTorse','svTaille','svBrasD','svBrasG','svJambeD','svJambeG'],ou:'svTorse',qte:1},
 {ref:'paired',typeObjet:'sousvetement',sousType:'jambiere',equipMode:'tous',equipCases:['svJambeD','svJambeG'],ou:'terre',qte:1}];
const migrated24=Migr.appliquer(legacy,23,24);assert.ok(migrated24.ok);
const port=migrated24.state.inv.objets;
assert.equal(port[0].typeObjet,'besace');assert.equal(port[0].ou,'flancD');assert.equal(port[1].dans,'satchel');assert.equal(port[2].dans,'satchel');assert.equal(port[2].emp,0);assert.equal(port[3].sousType,'combinaison');assert.equal(port[4].sousType,'personnalise');
for(const [ref,type,ou] of [['back','sac','dos'],['front','sac','ventre'],['left','besace','flancG']]){
 const bag={ref,typeObjet:type,sac:true,ou,qte:1,cap:50,ep:2};D.migrateEquipment(bag);port.push(bag);
 port.push({ref:'in-'+ref,ou:'sac:'+ref,qte:1,taille:'Minuscule',encombre:3});
 port.push({ref:'ep-'+ref,ou:'sacep:'+ref,emp:0,qte:1,taille:'Minuscule'});
}
D.bind(port);assert.equal(D.bags(port).length,4);
for(const ref of ['back','front','left']){assert.equal(port.find(o=>o.ref==='in-'+ref).dans,ref);assert.equal(port.find(o=>o.ref==='ep-'+ref).dans,ref);}
c.state=migrated24.state;c.invEstEp=o=>/^(ceint|sacep|attache:)/.test(o);
vm.runInContext(cap.slice(cap.indexOf('  function capSac('),cap.indexOf('  // Le poids porté')),c);
vm.runInContext(cap.slice(cap.indexOf('  function ebSac('),cap.indexOf('  // LES CASES')),c);
c.rangeEmplacements(port);assert.equal(c.capSac(),170);assert.equal(c.ebSac('front'),3);
for(const ref of ['back','front','left','satchel'])assert.equal(c.objetEp('sacep:'+ref,0).dans,ref);
const down24=Migr.appliquer(migrated24.state,24,23);assert.ok(down24.ok);
const again24=Migr.appliquer(down24.state,23,24);assert.ok(again24.ok);assert.deepEqual(again24.state.inv.objets,migrated24.state.inv.objets);
const front=port.find(o=>o.ref==='front');front.ou='terre';D.bind(port);c.rangeEmplacements(port);assert.equal(D.isCarried(port,port.find(o=>o.ref==='in-front')),false);assert.equal(port.find(o=>o.ref==='ep-front').dans,'front');assert.equal(port.find(o=>o.ref==='ep-front').emp,0);
console.log("OK portage: quatre sacs simultanés, volume, accroches, migration et retour.");
console.log("OK 57 zones anatomiques et 6 indépendantes, 83 hauts, 69 sous-vêtements, migration des objets portés, sauvegarde, effets uniques et accroches supplémentaires.");

const old28=M.blank();old28.v=28;old28.inv.objets=[
 {ref:'r2',typeObjet:'accessoire',equipCases:['aMainD1','aMainD2','aMainG1','aMainG2'],equipMode:'un',ou:'aMainD2',qte:1,stats:{pas:3}},
 {ref:'r1',typeObjet:'accessoire',equipCases:['aMainD1','aMainD2'],equipMode:'un',ou:'aMainD1',qte:1},
 {ref:'g2',typeObjet:'accessoire',equipCases:['aMainG2'],equipMode:'un',ou:'aMainG2',qte:1},
 {ref:'coat',typeObjet:'survetement',sousType:'manteau',equipCases:['surCorps'],equipMode:'tous',ou:'surCorps',qte:1,stats:{vitesse:20}},
 {ref:'cape',typeObjet:'survetement',sousType:'cape',equipCases:['surHautDos'],equipMode:'tous',ou:'surHautDos',qte:1}
];
const u29=Migr.appliquer(old28,28,29);assert.ok(u29.ok,u29.erreur?.message);
const items29=u29.state.inv.objets;
assert.equal(items29.length,5);assert.equal(items29[0].ou,'terre');assert.equal(items29[0].stats.pas,3);assert.equal(items29[1].ou,'aMainD1');assert.equal(items29[2].ou,'aMainG1');
assert.deepEqual(items29[3].equipCases,D.presetCases('survetement','manteau'));assert.equal(items29[3].ou,'surTorse');assert.equal(items29[3].stats.vitesse,20);assert.equal(items29[4].ou,'terre');assert.equal(items29[4].sousType,'cape');
const d29=Migr.appliquer(u29.state,29,28);assert.ok(d29.ok);assert.deepEqual(d29.state.inv.objets,old28.inv.objets);
const r29=Migr.appliquer(d29.state,28,29);assert.ok(r29.ok);assert.deepEqual(r29.state.inv.objets,items29);
console.log('OK migration 28 → 29 : manteau, cape, bagues secondaires et retour sans perte.');
const A=require('../docs/javascripts/owd-atelier.js');
assert.equal(A.properties.filter(p=>!p.unique).length,56);
assert.equal(A.properties.filter(p=>p.unique).length,5);
for(const [id,unit] of [['vitesse_marche','pas'],['vitesse_escalade','pas'],['vitesse_nage','pas'],['charge','kg'],['pc_max','pt'],['memoire','pt']]){
  const prop=A.properties.find(p=>p.id===id);assert.equal(prop.unit,unit);assert.equal(A.propertyAmount(prop,1),1);
}
assert.equal(A.rowsForCategory('survetement').flat().length,13);
const tables=Array.from(fs.readFileSync('docs/atelier/bareme.md','utf8').matchAll(/(?:^\|.*\|\r?\n)+/gm)).map(m=>m[0].trim().split(/\r?\n/).map(line=>line.slice(1,-1).split('|').map(v=>v.trim())).filter(row=>!row.every(cell=>/^:?-+:?$/.test(cell))));
const craft=A.parseCraftTables(tables);assert.equal(A.structureUnits(craft,D.equipGroups.survetement),20);
const coatSlots=A.slotsFor(D,'manteau','DG','survetement');assert.equal(A.structureUnits(craft,coatSlots),13);
// Le coût de chaque propriété évolue par paliers, sans modificateur global.
// Tester les seuils entiers de 10 points avec les deux modificateurs conservés.
const fabrication=A.normalizeCraft(craft,['PiedD','Tete'],null,'personnalise',false,'vetement');
const pied=fabrication.structure.bySlot.PiedD;
pied.jet=154;
pied.allocations={vitesse_marche:320,vitesse_escalade:250,vitesse_nage:250,charge:360,pc_max:360};
const budget=A.slotBudget(craft,pied,pied.materials.length);
assert.equal(budget.remaining,0);
for(const [id,cost,anatomical,category,total,effective] of [
  ['vitesse_marche',500,40,20,60,512],
  ['vitesse_escalade',400,40,20,60,400],
  ['vitesse_nage',400,40,20,60,400],
  ['charge',500,40,0,40,504],
  ['pc_max',500,40,0,40,504]
]){
  const row=budget.rows[id];
  assert.deepEqual(row.modifier,{cost,anatomical,category,total,factor:Math.max(0,100+total)},id);
  assert.equal(row.effective,effective,id);
  assert.equal(row.level,1,id);
  assert.equal(row.threshold,pied.allocations[id],id);
  assert.ok(Math.floor((row.threshold-10)*row.modifier.factor/100)<cost,id);
  assert.equal(A.propertyCost(1,pied.materials.length,0,cost),cost,id);
  assert.equal(A.propertyCost(2,pied.materials.length,0,cost),cost*3,id);
  assert.equal(A.propertyProgress(row,pied.materials.length).target,cost*2,id);
}
const tete=fabrication.structure.bySlot.Tete;
tete.jet=36;tete.allocations={memoire:360};
const teteBudget=A.slotBudget(craft,tete,tete.materials.length);
assert.equal(teteBudget.remaining,0);
assert.deepEqual(teteBudget.rows.memoire.modifier,{cost:500,anatomical:40,category:0,total:40,factor:140});
assert.equal(teteBudget.rows.memoire.effective,504);
assert.equal(teteBudget.rows.memoire.level,1);
const resultat=A.totalsProperties(craft,['PiedD','Tete'],fabrication);
for(const id of ['vitesse_marche','vitesse_escalade','vitesse_nage','charge','pc_max','memoire']){
  assert.equal(resultat.values[id],1,id);assert.equal(resultat.effectValues[id],1,id);
}
// La difficulté de mémoire n'annule plus les points : seul le malus de pied subsiste.
pied.jet=10;pied.allocations={memoire:100};
let nul=A.slotBudget(craft,pied,pied.materials.length);
assert.deepEqual(nul.rows.memoire.modifier,{cost:500,anatomical:-40,category:0,total:-40,factor:60});
assert.equal(nul.rows.memoire.effective,60);assert.equal(nul.rows.memoire.level,0);assert.equal(nul.remaining,0);
pied.jet=0;pied.allocations={memoire:-100,charge:100};
nul=A.slotBudget(craft,pied,pied.materials.length);
assert.equal(nul.rows.memoire.effective,0);assert.equal(nul.rows.memoire.level,0);assert.equal(nul.earned,0);assert.equal(nul.rows.charge.extra,0);assert.equal(nul.rows.memoire.previous,Infinity);
// Le facteur anatomique/de catégorie reste inchangé pour les investissements autorisés.
const torse=A.normalizeCraft(craft,['surTorse'],null,'personnalise',false,'survetement').structure.bySlot.surTorse;
torse.jet=32;torse.allocations={protection_physique:320};
let bonus=A.slotBudget(craft,torse,torse.materials.length);
assert.deepEqual(bonus.rows.protection_physique.modifier,{cost:500,anatomical:40,category:20,total:60,factor:160});
assert.equal(bonus.rows.protection_physique.effective,512);assert.equal(bonus.rows.protection_physique.level,1);
const expectedCosts={"defense_chaud":200,"defense_froid":200,"vitesse_marche":500,"vitesse_escalade":400,"vitesse_nage":400,"recuperation_d_action":1000,"poches":200,"acces_rapides":500,"accroches":200,"charge":500,"pc_max":500,"memoire":500,"resistance_alterations":800,"amplification_alterations":800,"protection_physique":500,"resistance_physique":300,"puissance_physique":1000,"amplification_physique":800,"protection_feu":600,"resistance_feu":400,"puissance_feu":1100,"amplification_feu":900,"protection_froid":600,"resistance_froid":400,"puissance_froid":1100,"amplification_froid":900,"protection_eclair":700,"resistance_eclair":500,"puissance_eclair":1200,"amplification_eclair":1000,"protection_decomposition":700,"resistance_decomposition":500,"puissance_decomposition":1200,"amplification_decomposition":1000,"protection_ethere":800,"resistance_ethere":600,"puissance_ethere":1300,"amplification_ethere":1100,"protection_brut":1200,"resistance_brut":1000,"puissance_brut":1700,"amplification_brut":1500,"perte_pv":800,"gain_pv":600,"perte_pe":300,"gain_pe":300,"perte_pm":300,"gain_pm":300,"perte_pi":600,"gain_pi":800,"perte_ps":500,"gain_ps":800,"perte_ph":400,"gain_ph":800,"perte_pr":800,"gain_pr":300};
for(const p of A.properties.filter(p=>p.group==='Protection')){
  assert.equal(bonus.rows[p.id].modifier.cost,expectedCosts[p.id],p.id);
  assert.equal(bonus.rows[p.id].threshold,p.id==='protection_physique'?320:0,p.id);
}
torse.jet=0;torse.allocations={protection_physique:-100};
bonus=A.slotBudget(craft,torse,torse.materials.length);
assert.equal(bonus.rows.protection_physique.effective,0);assert.equal(bonus.rows.protection_physique.level,0);assert.equal(bonus.earned,0);assert.equal(bonus.rows.protection_physique.previous,Infinity);
 const sanitized=A.normalizeAllocations(craft,torse,torse.materials.length);assert.deepEqual(torse.allocations,{});assert.equal(sanitized.free,0);
 torse.jet=10;torse.allocations={defense_froid:-100,charge:200};const clamped=A.normalizeAllocations(craft,torse,torse.materials.length);assert.equal(clamped.rows.defense_froid.level,0);assert.equal(clamped.rows.charge.extra,100);assert.equal(clamped.remaining,0);assert.equal(clamped.earned,0);assert.equal(clamped.rows.charge.previous,-10);assert.ok(Object.values(torse.allocations).every(v=>v>=0));
 torse.allocationUnit=undefined;torse.allocations={defense_froid:-2};A.normalizeAllocations(craft,torse,torse.materials.length);assert.deepEqual(torse.allocations,{});
// Barème complet et unités : les coûts affichés et ceux de l'atelier doivent coïncider.
const barème=expectedCosts;
const shared=require('../docs/javascripts/owd-fabrication-modificateurs.js');
assert.equal(shared.data.properties.length,56);
for(const p of shared.data.properties){assert.equal(p.cost,barème[p.id],p.id);assert.equal(shared.neutralProfile(p.id).cost,barème[p.id],p.id);}
assert.equal(A.propertyAmount(A.properties.find(p=>p.id==='poches'),1),1);
assert.equal(A.propertyAmount(A.properties.find(p=>p.id==='poches'),-1),0);
assert.equal(A.propertyAmount(A.properties.find(p=>p.id==='protection_physique'),1),5);
assert.equal(A.propertyAmount(A.properties.find(p=>p.id==='puissance_physique'),1),5);
const pocket=A.normalizeCraft(craft,['Torse'],null,'personnalise',false,'vetement');
const pocketZone=pocket.structure.bySlot.Torse;pocketZone.jet=100;pocketZone.allocations={poches:380};
const pocketBudget=A.slotBudget(craft,pocketZone,pocketZone.materials.length);
assert.equal(pocketBudget.rows.poches.modifier.cost,200);
assert.equal(pocketBudget.rows.poches.level,2);
assert.equal(A.totalsProperties(craft,['Torse'],pocket).effectValues.poches,2);
const rulesMd=fs.readFileSync('docs/nouvelles-regles/index.md','utf8');
const ruleTables=Object.fromEntries([...rulesMd.matchAll(/data-rules-table="(\w+)" markdown>\s*\n([\s\S]*?)<\/div>/g)].map(m=>[m[1],m[2].trim().split('\n').slice(2).filter(s=>s.startsWith('|')).map(s=>s.split('|').slice(1,-1).map(s=>s.trim()))]));
assert.deepEqual(ruleTables.elemental.map(row=>row.slice(1).map(Number)),[[500,300,1000,800],[600,400,1100,900],[600,400,1100,900],[700,500,1200,1000],[700,500,1200,1000],[800,600,1300,1100],[1200,1000,1700,1500]]);
assert.deepEqual(ruleTables.reserves.map(row=>row.slice(1).map(Number)),[[800,600],[300,300],[300,300],[600,800],[500,800],[400,800],[800,300]]);
assert.deepEqual(ruleTables.other.map(row=>Number(row[1])),[200,200,500,400,400,1000,200,500,200,500,500,500,800,800]);

// Vérifier les affinités et la progression avec le coût de protection de 500.
assert.equal(A.propertyCost(1,1,225,500),275);
assert.equal(A.propertyCost(2,1,225,500),1050);
assert.equal(A.propertyCost(3,1,1100,500),400);
assert.equal(A.propertyCost(-2,1,225,500),0);
console.log('OK atelier : coûts progressifs, modificateurs anatomiques et de catégorie, seuils, six effets, sommes multi-emplacements et blocage des allocations négatives.');
console.log('OK atelier : 56 propriétés, six nouveaux effets, 13 zones et 20 unités.');


// Travail/attente et deux jets indépendants, avec conservation du budget ancien.
const durationSpec={couture:[2,0],lacage:[2,0],tricotage:[6,0],feutrage:[4,24],tressage:[6,0],rivetage:[4,0],maillage:[6,0],sculpture:[12,0],forgeage:[12,0],coulage:[4,4],moulage:[4,24],collage:[2,24]};
for(const [id,[work,wait]] of Object.entries(durationSpec)){
  assert.equal(A.slotDuration(craft,'Torse',id),4*work,id);
  assert.equal(A.slotWaiting(craft,'Torse',id),wait,id);
  const d=A.craftDuration(craft,['Torse','BrasD','BrasG'],id);
  assert.equal(d.hours,8*work,id);assert.equal(d.waitingHours,wait,id);assert.equal(d.totalHours,8*work+wait,id);
}
craft.catalogue={t:{id:'t',sousCategorieBoutique:'Tissus'},t2:{id:'t2',sousCategorieBoutique:'Tissus'},c:{id:'c',sousCategorieBoutique:'Peaux'},m:{id:'m',sousCategorieBoutique:'Plaques'},b:{id:'b',sousCategorieBoutique:'Blocs',matiere:'Bois'}};
const draft=A.normalizeCraft(craft,['Torse'],null,'personnalise',false,'vetement');const zone=draft.structure.bySlot.Torse;
zone.materials=['t','t2','t','c'];zone.bonus.couture.values.Structure=['c'];
assert.deepEqual(A.resolveMaterialSkill(craft,zone,4),['Travail du tissu']);assert.equal(zone.competenceMateriau,'Travail du tissu');
zone.materials=['t','t2','c','c'];zone.competenceMateriau=null;
assert.deepEqual(A.resolveMaterialSkill(craft,zone,4).sort(),['Travail du cuir','Travail du tissu'].sort());assert.equal(zone.competenceMateriau,null);
zone.competenceMateriau='Travail du cuir';A.resolveMaterialSkill(craft,zone,4);assert.equal(zone.competenceMateriau,'Travail du cuir');
zone.materials=['t','t2','t','c'];A.resolveMaterialSkill(craft,zone,4);assert.equal(zone.competenceMateriau,'Travail du tissu');
assert.equal(A.materialSkill(craft.catalogue.m),'Travail du métal');assert.equal(A.materialSkill(craft.catalogue.b),'Travail du bois');
zone.jet=12;zone.jetMateriau=9;assert.equal(A.slotBudget(craft,zone,4).base,210);
const reloaded=A.normalizeCraft(craft,['Torse'],JSON.parse(JSON.stringify(draft)),'personnalise',false,'vetement').structure.bySlot.Torse;
assert.equal(reloaded.jet,12);assert.equal(reloaded.jetMateriau,9);assert.equal(reloaded.competenceMateriau,'Travail du tissu');assert.equal(A.slotBudget(craft,reloaded,4).base,210);
delete zone.jetMateriau;const oldReload=A.normalizeCraft(craft,['Torse'],JSON.parse(JSON.stringify(draft)),'personnalise',false,'vetement').structure.bySlot.Torse;
assert.equal(oldReload.jet,12);assert.equal(oldReload.jetMateriau,0);assert.equal(A.slotBudget(craft,oldReload,4).base,120);
console.log('OK atelier : 12 durées, attente fixe parallèle, dominance de matière, égalité au choix, deux jets et migration.');
