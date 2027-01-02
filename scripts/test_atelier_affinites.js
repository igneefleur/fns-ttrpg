'use strict';
const assert=require('node:assert/strict');
const A=require('../docs/javascripts/owd-atelier.js'),cat=require('../docs/data/owd-nouvelle-boutique.json');
const catalogue=Object.fromEntries(cat.equipements.map(x=>[x.id,x])),craft={catalogue};
for(const x of cat.equipements){if(['Lingots','Plaques','Anneaux','Clous','Fibres'].includes(x.sousCategorieBoutique)||['hemp_cloth','cotton_cloth','linen_cloth','wool_cloth','silk_cloth','hemp_thread','cotton_thread','linen_thread','wool_thread','silk_thread'].includes(x.id)){assert.equal(Object.values(x.affinites).reduce((a,b)=>a+b,0)+(x.affinitePierreIncrustee||0),2*x.rang,x.id);for(const n of Object.values(x.affinites))assert.ok(n>0,x.id);}}
for(const x of cat.equipements.filter(x=>['Plaques','Anneaux','Clous'].includes(x.sousCategorieBoutique))){const lingot=catalogue[x.fabrication.materiaux.find(m=>m.id.endsWith('_ingot')).id];assert.deepEqual(x.affinites,{...lingot.affinites,protection_physique:lingot.affinites.protection_physique+1,resistance_physique:lingot.affinites.resistance_physique+1},x.id);assert.equal(x.affinitePierreIncrustee,lingot.affinitePierreIncrustee);}
catalogue.gem={id:'gem',sousCategorieBoutique:'Pierres précieuses',affinites:{gain_pm:9,puissance_feu:12}};catalogue.other={id:'other',sousCategorieBoutique:'Garnitures',affinites:{gain_pe:99}};
const z={technique:'coulage',materials:['electrum_ingot','iron_ingot'],qualities:[0,0],garnitures:['gem','other'],garnitureQualities:[10,0],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};
let b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,240);assert.equal(b.affinities.puissance_feu,240);assert.equal(b.affinities.gain_pe,990);
assert.equal(b.affinities.protection_physique,30);assert.equal(b.affinities.protection_feu,20);assert.equal(b.affinities.protection_froid,20);assert.equal(b.affinities.protection_ethere,10);
z.qualities[0]=2;b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,252);
z.garnitures=['other','gem'];b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,90);
z.garnitures=[];z.bonus={coulage:{values:{Structure:['electrum_ingot']},qualities:{Structure:[0]}}};b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,undefined);assert.equal(b.affinities.protection_physique,42);assert.equal(b.adjacentPairs,1);
z.allocations={protection_physique:-100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.protection_physique.level,0);assert.equal(b.earned,0);assert.deepEqual(z.allocations,{});
z.allocations={protection_physique:-100,resistance_physique:100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.resistance_physique.extra,0);assert.equal(b.remaining,0);assert.deepEqual(z.allocations,{});
const y={...z,technique:'rivetage',materials:['iron_plate'],qualities:[0],assembly:{Clous:['iron_nail'],Fils:['cotton_thread']},assemblyQualities:{Clous:[2],Fils:[0]},bonus:{rivetage:{values:{Anneaux:['iron_ring']},qualities:{Anneaux:[-1]}},couture:{values:{Structure:['cotton_cloth']},qualities:{Structure:[0]}}},garnitures:['gem'],garnitureQualities:[0],allocations:{}};
b=A.slotBudget(craft,y,1);assert.equal(b.affinities.protection_physique,30+36+27);assert.equal(b.affinities.resistance_physique,30+36+27);assert.equal(b.affinities.gain_pm,90);assert.equal(b.affinities.perte_pm,undefined);assert.equal(b.adjacentPairs,0);
const iron='iron_ingot',steel='steel_plate';
function zone(materials,qualities=materials.map(()=>0)){return {technique:'forgeage',materials,qualities,garnitures:[],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};}
// All 16 occupancy patterns of the fixed 2x2 grid, no diagonals.
for(let mask=0;mask<16;mask++){
 const materials=Array.from({length:4},(_,i)=>mask&(1<<i)?steel:null),pairs=[[0,1],[0,2],[1,3],[2,3]].filter(([i,j])=>materials[i]&&materials[j]),participants=new Set(pairs.flat()),z=zone(materials),b=A.slotBudget(craft,z,4);
 assert.equal(b.adjacentPairs,pairs.length);assert.equal(b.affinities.protection_physique||0,materials.filter(Boolean).length*40);
 for(const p of ['vitesse_marche','vitesse_nage','vitesse_escalade','perte_pe','perte_pm','gain_pr']){assert.equal(b.rows[p].level,0);assert.equal(b.rows[p].netLevel,-pairs.length||0);}
 assert.equal(b.free,0);assert.equal(b.earned,0);
}
for(const [n,pairs] of [[1,0],[2,1],[3,2],[4,4]]){const z=zone(Array(n).fill(iron));const b=A.slotBudget(craft,z,n);assert.equal(b.adjacentPairs,pairs);assert.equal(b.affinities.protection_physique||0,n*20);}
// Opposite corners, mixed materials, bonuses and garnishes are not additional edges.
const diagonal=zone([steel,null,null,steel]);assert.equal(A.slotBudget(craft,diagonal,4).adjacentPairs,0);
const mixed=zone([steel,iron,null,steel],[5,-2,0,0]);b=A.slotBudget(craft,mixed,4);assert.equal(b.adjacentPairs,2);assert.equal(b.affinities.protection_physique,60+16+40);
const extra=zone([steel,null]);extra.bonus={forgeage:{values:{Structure:[steel,steel]},qualities:{Structure:[0,0]}}};assert.equal(A.slotBudget(craft,extra,2).adjacentPairs,0);
const noBudget=zone([steel,steel,steel,steel]);const totals=A.totalsProperties({...craft,quantities:{Torse:4}},['Torse'],{structure:{bySlot:{Torse:noBudget}}});
assert.deepEqual(totals.effectValues,{perte_pe:4,perte_pm:4,gain_pr:-4,vitesse_marche:-4,vitesse_escalade:-4,vitesse_nage:-4});
const invested=zone([steel,steel,steel,steel]);invested.jet=2000;invested.allocations={vitesse_marche:5000,perte_pe:5000};b=A.slotBudget(craft,invested,4);
assert.equal(b.rows.vitesse_marche.netLevel,b.rows.vitesse_marche.level-4);assert.equal(b.rows.perte_pe.netLevel,b.rows.perte_pe.level-4);assert.equal(b.earned,0);
// Gemstone resistance copies only its own type, never duplicated by adjacency.
catalogue.resGem={id:'resGem',pierrePrecieuse:true,affinites:{resistance_feu:3}};
const gemZone=zone(['electrum_plate',steel]);gemZone.garnitures=['resGem'];gemZone.garnitureQualities=[0];b=A.slotBudget(craft,gemZone,2);
assert.equal(b.affinities.resistance_feu,110);assert.equal(b.affinities.protection_feu,20);
// Progress still reflects bought levels, not automatic penalties.
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:0,effective:40,affinity:20},1),{current:40,target:80,ratio:.5});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:1,effective:100,affinity:20},1),{current:20,target:180,ratio:20/180});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:-1,effective:-70,affinity:20},1),{current:0,target:0,ratio:0});
assert.deepEqual(A.propertyProgress({modifier:{factor:0},level:0,effective:0,affinity:20},1),{current:0,target:0,ratio:0});
console.log('OK: material budgets, plates, all 16 adjacency layouts, gems, qualities, optional components, automatic penalties, positive allocations and progress.');


const fs=require('node:fs'),path=require('node:path');
const metalId={"fer": "iron", "aluminium": "aluminium", "acier": "steel", "zinc": "zinc", "cuivre": "copper", "plomb": "lead", "laiton": "brass", "etain": "tin", "tungstene": "tungsten", "bronze": "bronze", "acier-tungstene": "tungsten_steel", "argent": "silver", "or": "gold", "palladium": "palladium", "platine": "platinum", "rhodium": "rhodium", "electrum": "electrum"};
const metals={
 fer:[2,1],aluminium:[2,.3],acier:[3,1],zinc:[4,.9],cuivre:[4,1.1],plomb:[5,1.4],laiton:[5,1.1],etain:[7,.9],tungstene:[7,2.4],bronze:[8,1.1],'acier-tungstene':[8,1.1],argent:[9,1.3],or:[10,2.5],palladium:[10,1.5],platine:[10,2.7],rhodium:[10,1.6],electrum:[11,1.7]
};
const expected={
 fer:[2,0,0,0,0,0],aluminium:[1,0,0,0,0,0],acier:[3,0,0,0,0,0],zinc:[1,0,0,2,0,0],cuivre:[2,0,0,2,0,0],plomb:[1,0,0,2,0,1],laiton:[2,0,2,0,0,0],etain:[1,0,0,0,3,0],tungstene:[2,2,0,0,0,2],bronze:[2,0,0,0,4,0],'acier-tungstene':[5,2,0,0,0,0],argent:[2,4,0,0,0,0],or:[1,0,5,0,0,2],palladium:[2,0,0,0,5,1],platine:[1,0,0,0,0,3],rhodium:[2,1,1,1,1,1],electrum:[1,2,2,0,0,1]
};
const extraAff={fer:{},aluminium:{resistance_alterations:2},acier:{},zinc:{gain_pi:2},cuivre:{},plomb:{resistance_alterations:2},laiton:{resistance_alterations:2},etain:{perte_pi:4,pc_max:2},tungstene:{puissance_physique:1,amplification_physique:1},bronze:{puissance_eclair:2,amplification_eclair:2},'acier-tungstene':{puissance_physique:1,amplification_physique:1},argent:{resistance_alterations:2,puissance_froid:1,amplification_froid:1,unique_immunite_malefice:2},or:{resistance_alterations:2,unique_immunite_affaiblissement:2},palladium:{unique_bannissement_corruption:4},platine:{resistance_alterations:2,defense_chaud:2,defense_froid:2,unique_adaptation_environnementale:6},rhodium:{unique_reflexion_elementaire:6},electrum:{resistance_alterations:2,pc_max:2}};
const types=['physique','feu','froid','eclair','decomposition','ethere'];
assert.equal(cat.equipements.filter(x=>x.sousCategorieBoutique==='Lingots').length,17);
for(const [k,[rank,weight]] of Object.entries(metals)){
 const l=catalogue[metalId[k]+'_ingot'],d=catalogue[metalId[k]+'_scrap'],o=catalogue[metalId[k]+'_ore'],a={};
 types.forEach((type,i)=>{const v=expected[k][i];if(v){a['protection_'+type]=v;a['resistance_'+type]=v;}});
 assert.deepEqual(l.affinites,{...a,...extraAff[k]},k);assert.equal(l.rang,rank);assert.equal(l.rarete,rank-1);assert.equal(l.poids,weight);assert.equal(l.volume,.1);
 assert.equal(l.affinitePierreIncrustee||0,k==='electrum'?6:0);
 assert.equal(d.rang,rank-1);assert.equal(d.poids,weight);assert.equal(d.volume,.2);assert.equal(d.affinites,null);
 if(['acier','bronze','laiton','acier-tungstene'].includes(k))assert.equal(o,undefined);
 else {assert.equal(o.rang,rank-1);assert.equal(o.poids,Math.round(weight*20)/10);assert.equal(o.volume,.5);assert.equal(o.affinites,null);}
 const transformed=cat.equipements.filter(x=>['Plaques','Anneaux','Clous'].includes(x.sousCategorieBoutique)&&x.fabrication?.materiaux?.[0]?.id===l.id);assert.equal(transformed.length,3,k);
 for(const x of [l,d,...(o?[o]:[]),...transformed]){assert.ok(fs.existsSync(path.join(__dirname,'..','docs',x.img)),x.img);assert.equal(x.rarete,rank-1);}
 for(const x of transformed){if(x.sousCategorieBoutique==='Plaques')assert.equal(A.acceptsRecord('Structure:forgeage',x),true,x.id);assert.equal(x.rang,rank+1);assert.equal(x.poids,weight);assert.equal(x.volume,x.sousCategorieBoutique==='Plaques'?.1:.2);}
 assert.ok(l.fabrication.alternatives.some(x=>x.materiaux[0].id===d.id&&x.resultat.quantite===1));
}
for(const [k,amount,inputs] of [['acier',1,[['iron_ingot',1],['charcoal',1]]],['bronze',10,[['copper_ingot',9],['tin_ingot',1]]],['laiton',4,[['copper_ingot',3],['zinc_ingot',1]]],['acier-tungstene',10,[['steel_ingot',9],['tungsten_ingot',1]]],['electrum',2,[['silver_ingot',1],['gold_ingot',1]]]]){
 const f=catalogue[metalId[k]+'_ingot'].fabrication;assert.deepEqual(f.materiaux.map(x=>[x.id,x.quantite]),inputs);assert.equal(f.resultat.quantite,amount);
}
assert.ok(catalogue['electrum_ingot'].fabrication.alternatives.some(x=>x.materiaux[0].id==='electrum_ore'));
const uniqueCases=[['argent','unique_immunite_malefice',1],['or','unique_immunite_affaiblissement',1],['palladium','unique_bannissement_corruption',2],['platine','unique_adaptation_environnementale',3],['rhodium','unique_reflexion_elementaire',3]];
for(const [metal,id,power] of uniqueCases){
 const z=zone([metalId[metal]+'_ingot']);z.jet=1000;
 let b=A.slotBudget(craft,z,1);assert.equal(b.rows[id].level,0);assert.equal(b.rows[id].affinity,20*power);assert.equal(b.rows[id].modifier.cost,200*power);assert.equal(b.rows[id].modifier.factor,100);
 z.allocations={[id]:180*power-10};b=A.slotBudget(craft,z,1);assert.equal(b.rows[id].level,0);
 z.allocations={[id]:180*power};b=A.slotBudget(craft,z,1);assert.equal(b.rows[id].level,1);
 z.allocations={[id]:9990};b=A.normalizeAllocations(craft,z,1);assert.equal(b.rows[id].level,1);assert.equal(b.rows[id].extra,180*power);assert.equal(b.rows[id].next,Infinity);
 z.materials=[iron];b=A.normalizeAllocations(craft,z,1);assert.equal(b.rows[id].level,0);assert.equal(b.rows[id].extra,0);
 // At Q-10 there is no discount, but the original material qualifies for purchase.
 z.materials=[metalId[metal]+'_ingot'];z.qualities=[-10];z.allocations={[id]:200*power};b=A.slotBudget(craft,z,1);assert.equal(b.rows[id].affinity,0);assert.equal(b.rows[id].level,1);
 const a=zone([metalId[metal]+'_ingot']),c=zone([metalId[metal]+'_ingot']);a.jet=c.jet=1000;a.allocations=c.allocations={[id]:180*power};const t=A.totalsProperties({...craft,quantities:{Torse:1,Cou:1}},['Torse','Cou'],{structure:{bySlot:{Torse:a,Cou:c}}});assert.equal(t.effectValues[id],1);
}
console.log('OK: 17 métaux, recettes, poids, rangs, 5 propriétés uniques à palier unique, eligibility and non-stacking.');

// Canonical catalogue IDs, existing aliases, recipes and explicitly selected favorites.
const ids=new Set(cat.equipements.map(x=>x.id));assert.equal(ids.size,cat.equipements.length);
for(const x of cat.equipements){assert.match(x.id,/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/);function recipe(r){if(!r)return;for(const m of r.materiaux||[])assert.ok(ids.has(m.id),m.id);if(r.resultat)assert.ok(ids.has(r.resultat.id),r.resultat.id);for(const a of r.alternatives||[])recipe(a);}recipe(x.fabrication);}
for(const [old,id] of Object.entries(cat.aliasMateriaux))assert.ok(ids.has(id),old);
assert.equal(cat.aliasMateriaux["owd:lingot:fer"],"iron_ingot");assert.equal(cat.aliasMateriaux["ffxiv:fils:5334"],"cotton_thread");
const favorite={iron_ingot:["resistance_physique"],aluminium_ingot:["resistance_physique"],steel_ingot:["resistance_physique"],zinc_ingot:["resistance_eclair"],copper_ingot:["resistance_eclair"],lead_ingot:["resistance_eclair"],brass_ingot:["resistance_froid"],tin_ingot:["resistance_decomposition"],tungsten_ingot:["resistance_physique"],bronze_ingot:["resistance_decomposition"],tungsten_steel_ingot:["resistance_physique"],silver_ingot:["unique_immunite_malefice"],gold_ingot:["unique_immunite_affaiblissement"],palladium_ingot:["unique_bannissement_corruption"],platinum_ingot:["unique_adaptation_environnementale"],rhodium_ingot:["unique_reflexion_elementaire"],electrum_ingot:["resistance_feu","resistance_froid"]};
for(const x of cat.equipements.filter(x=>x.sousCategorieBoutique==="Lingots")){assert.deepEqual(x.affinitesFavorites,favorite[x.id]);assert.ok(x.affinitesFavorites.every(p=>x.affinites[p]>0));}
console.log("OK : 264 identifiants snake_case uniques, références, alias et favoris validés.");
