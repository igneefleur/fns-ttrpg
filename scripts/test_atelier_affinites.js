'use strict';
const assert=require('node:assert/strict');
const A=require('../docs/javascripts/owd-atelier.js'),cat=require('../docs/data/owd-nouvelle-boutique.json');
const catalogue=Object.fromEntries(cat.equipements.map(x=>[x.id,x])),craft={catalogue};
for(const x of cat.equipements){if(['Lingots','Plaques','Anneaux','Clous','Fibres'].includes(x.sousCategorieBoutique)||['ffxiv:textile:5324','ffxiv:textile:5325','ffxiv:textile:5327','ffxiv:textile:5328','ffxiv:textile:19987','ffxiv:fils:5333','ffxiv:fils:5334','ffxiv:fils:5336','ffxiv:fils:5337','ffxiv:fils:5338'].includes(x.id)){assert.equal(Object.values(x.affinites).reduce((a,b)=>a+b,0)+(x.affinitePierreIncrustee||0),(A.usesMetalAdjacency(x)?1:2)*x.rang,x.id);for(const n of Object.values(x.affinites))assert.ok(n>0,x.id);}}
for(const x of cat.equipements.filter(x=>x.sousCategorieBoutique==='Plaques'&&A.usesMetalAdjacency(x))){const lingot=catalogue[x.fabrication.materiaux.find(m=>m.id.startsWith('owd:lingot:')).id];assert.deepEqual(x.affinites,{...lingot.affinites,protection_physique:1},x.id);assert.equal(x.affinitePierreIncrustee,lingot.affinitePierreIncrustee);}
catalogue.gem={id:'gem',sousCategorieBoutique:'Pierres précieuses',affinites:{gain_pm:9,puissance_feu:12}};catalogue.other={id:'other',sousCategorieBoutique:'Garnitures',affinites:{gain_pe:99}};
const z={technique:'coulage',materials:['owd:lingot:electrum','owd:lingot:fer'],qualities:[0,0],garnitures:['gem','other'],garnitureQualities:[10,0],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};
let b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,230);assert.equal(b.affinities.puissance_feu,240);assert.equal(b.affinities.gain_pe,990);
assert.equal(b.affinities.protection_physique,40);assert.equal(b.affinities.protection_feu,10);assert.equal(b.affinities.protection_froid,10);assert.equal(b.affinities.protection_ethere,20);
z.qualities[0]=2;b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,240);
z.garnitures=['other','gem'];b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,90);
z.garnitures=[];z.bonus={coulage:{values:{Structure:['owd:lingot:electrum']},qualities:{Structure:[0]}}};b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,undefined);assert.equal(b.affinities.protection_physique,44);assert.equal(b.adjacentPairs,1);
z.allocations={protection_physique:-100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.protection_physique.level,0);assert.equal(b.earned,0);assert.deepEqual(z.allocations,{});
z.allocations={protection_physique:-100,resistance_physique:100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.resistance_physique.extra,0);assert.equal(b.remaining,0);assert.deepEqual(z.allocations,{});
const y={...z,technique:'rivetage',materials:['owd:plaques:fer'],qualities:[0],assembly:{Clous:['owd:clous:fer'],Fils:['ffxiv:fils:5334']},assemblyQualities:{Clous:[2],Fils:[0]},bonus:{rivetage:{values:{Anneaux:['ffxiv:oeillets:5082']},qualities:{Anneaux:[-1]}},couture:{values:{Structure:['ffxiv:textile:5325']},qualities:{Structure:[0]}}},garnitures:['gem'],garnitureQualities:[0],allocations:{}};
b=A.slotBudget(craft,y,1);assert.equal(b.affinities.protection_physique,10+36+18);assert.equal(b.affinities.resistance_physique,20+36+36);assert.equal(b.affinities.gain_pm,90);assert.equal(b.affinities.perte_pm,undefined);assert.equal(b.adjacentPairs,0);
const iron='owd:lingot:fer',steel='owd:plaques:acier';
function zone(materials,qualities=materials.map(()=>0)){return {technique:'forgeage',materials,qualities,garnitures:[],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};}
// All 16 occupancy patterns of the fixed 2x2 grid, no diagonals.
for(let mask=0;mask<16;mask++){
 const materials=Array.from({length:4},(_,i)=>mask&(1<<i)?steel:null),pairs=[[0,1],[0,2],[1,3],[2,3]].filter(([i,j])=>materials[i]&&materials[j]),participants=new Set(pairs.flat()),z=zone(materials),b=A.slotBudget(craft,z,4);
 assert.equal(b.adjacentPairs,pairs.length);assert.equal(b.affinities.protection_physique||0,materials.filter(Boolean).length*10+participants.size*30);
 for(const p of ['vitesse_marche','vitesse_nage','vitesse_escalade','perte_pe','perte_pm','gain_pr']){assert.equal(b.rows[p].level,0);assert.equal(b.rows[p].netLevel,-pairs.length||0);}
 assert.equal(b.free,0);assert.equal(b.earned,0);
}
for(const [n,pairs] of [[1,0],[2,1],[3,2],[4,4]]){const z=zone(Array(n).fill(iron));const b=A.slotBudget(craft,z,n);assert.equal(b.adjacentPairs,pairs);assert.equal(b.affinities.protection_physique||0,n===1?0:n*20);}
// Opposite corners, mixed materials, bonuses and garnishes are not additional edges.
const diagonal=zone([steel,null,null,steel]);assert.equal(A.slotBudget(craft,diagonal,4).adjacentPairs,0);
const mixed=zone([steel,iron,null,steel],[5,-2,0,0]);b=A.slotBudget(craft,mixed,4);assert.equal(b.adjacentPairs,2);assert.equal(b.affinities.protection_physique,15+10+45+16+30);
const extra=zone([steel,null]);extra.bonus={forgeage:{values:{Structure:[steel,steel]},qualities:{Structure:[0,0]}}};assert.equal(A.slotBudget(craft,extra,2).adjacentPairs,0);
const noBudget=zone([steel,steel,steel,steel]);const totals=A.totalsProperties({...craft,quantities:{Torse:4}},['Torse'],{structure:{bySlot:{Torse:noBudget}}});
assert.deepEqual(totals.effectValues,{perte_pe:4,perte_pm:4,gain_pr:-4,vitesse_marche:-4,vitesse_escalade:-4,vitesse_nage:-4});
const invested=zone([steel,steel,steel,steel]);invested.jet=2000;invested.allocations={vitesse_marche:5000,perte_pe:5000};b=A.slotBudget(craft,invested,4);
assert.equal(b.rows.vitesse_marche.netLevel,b.rows.vitesse_marche.level-4);assert.equal(b.rows.perte_pe.netLevel,b.rows.perte_pe.level-4);assert.equal(b.earned,0);
// Gemstone resistance copied onto protection only when the electrum itself participates.
catalogue.resGem={id:'resGem',pierrePrecieuse:true,affinites:{resistance_feu:3}};
const gemZone=zone(['owd:plaques:electrum',steel]);gemZone.garnitures=['resGem'];gemZone.garnitureQualities=[0];b=A.slotBudget(craft,gemZone,2);
assert.equal(b.affinities.resistance_feu,90);assert.equal(b.affinities.protection_feu,60);
// Progress still reflects bought levels, not automatic penalties.
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:0,effective:40,affinity:20},1),{current:40,target:80,ratio:.5});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:1,effective:100,affinity:20},1),{current:20,target:180,ratio:20/180});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:-1,effective:-70,affinity:20},1),{current:0,target:0,ratio:0});
assert.deepEqual(A.propertyProgress({modifier:{factor:0},level:0,effective:0,affinity:20},1),{current:0,target:0,ratio:0});
console.log('OK: material budgets, plates, all 16 adjacency layouts, gems, qualities, optional components, automatic penalties, positive allocations and progress.');
