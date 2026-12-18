"use strict";
const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),D=require("../docs/javascripts/owd-inventaire-data.js"),M=require("../docs/javascripts/owd-attr-map.js"),Migr=require("../docs/javascripts/owd-migrations.js");
const cat=require("../docs/data/owd-boutique.json").equipements;
assert.deepEqual(Object.values(D.equipGroups).map(x=>x.length),[13,13,9,20]);assert.equal(new Set(D.equipSlots).size,58);
assert.equal(Object.keys(D.clothingTypes).length,23);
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
assert.deepEqual(D.independentSlots,['mainD','mainG','dos']);
assert.equal(D.equipGroups.survetement.includes('dos'),false);
for(const [key,t] of Object.entries(D.clothingTypes)){
 for(const side of t.side?(t.single?["D","G"]:["D","G","DG"]):["DG"]){
  const o={typeObjet:"sousvetement"};D.applyClothingType(o,key,side);
  assert.deepEqual(o.equipCases,D.clothingCases(key,side).map(k=>'s'+k));
  assert.equal(D.inferClothingType(o),key);
 }
}
assert.equal(Object.keys(D.outerwearTypes).length,11);
for(const [key,t] of Object.entries(D.outerwearTypes)){
 for(const side of t.side?['D','G','DG']:['DG']){
  const o={typeObjet:'survetement'};D.applyClothingType(o,key,side);
  assert.ok(o.equipCases.every(k=>D.equipGroups.survetement.includes(k)),key);
  assert.equal(D.inferClothingType(o),key);
 }
}
assert.deepEqual(D.presetCases('survetement','pelerine'),['surCou','surHautDos']);
assert.deepEqual(D.presetCases('survetement','harnais_integral'),['surTorse','ceinture','surJambeD','surJambeG']);
assert.deepEqual(D.presetCases('survetement','cuissard','G'),['surJambeG']);
assert.equal(cat.filter(o=>o.typeObjet==='sac').length,18);
assert.equal(cat.filter(o=>o.sousType==='baudrier'&&o.typeObjet==='survetement').length,4);
assert.ok(cat.filter(o=>o.typeObjet==='sousvetement').every(o=>o.sousType==='robe'));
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
assert.equal(n23[0].sousType,'robe');assert.equal(n23[1].typeObjet,'sac');assert.equal(n23[1].ou,'dos');assert.equal(n23[2].sousType,'baudrier');assert.equal(n23[2].ou,'surTorse');assert.equal(n23[3].ou,'attache:baldric');assert.equal(n23[3].emp,2);assert.equal(n23[4].ou,'surHautDos');assert.equal(n23[5].ou,'terre');assert.equal(n23[6].ou,'mainD');
const mask23={ref:'mask23',qte:1,typeObjet:'sousvetement',sousType:'masque',equipCases:['svVisage'],equipMode:'tous',ou:'svVisage'};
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
assert.equal(c.casesDe(ring).length,1);assert.equal(c.casePermise(ring,"aMainG2"),true);
const wrist={ref:"strap",typeObjet:"survetement",equipCases:["surBrasD"],equipMode:"tous",ou:"surBrasD",qte:1,ep:2,tailleAccroche:"Petite"};
const attached={ref:"tool",ou:"attache:strap",qte:1,emp:0};
state.inv.objets.push(wrist,attached);assert.equal(c.nbEp("attache:strap"),2);assert.equal(c.objetEp("attache:strap",0),attached);assert.equal(c.equipementsBonus().includes(attached),false);
const decoded=M.attrsToState(M.stateToAttrs(state));assert.deepEqual(decoded.inv.objets,state.inv.objets);
wrist.ou="terre";c.rangeEmplacements(state.inv.objets);assert.equal(attached.ou,"sac");
console.log("OK 55 zones anatomiques et 3 indépendantes, 83 hauts, 69 sous-vêtements, migration des objets portés, sauvegarde, effets uniques et accroches supplémentaires.");
