'use strict';
const assert=require('node:assert/strict');
const A=require('../docs/javascripts/owd-atelier.js'),cat=require('../docs/data/owd-nouvelle-boutique.json');
const catalogue=Object.fromEntries(cat.equipements.map(x=>[x.id,x])),craft={catalogue};
for(const x of cat.equipements){if(['Lingots','Plaques','Anneaux','Clous','Fibres'].includes(x.sousCategorieBoutique)||['ffxiv:textile:5324','ffxiv:textile:5325','ffxiv:textile:5327','ffxiv:textile:5328','ffxiv:textile:19987','ffxiv:fils:5333','ffxiv:fils:5334','ffxiv:fils:5336','ffxiv:fils:5337','ffxiv:fils:5338'].includes(x.id)){assert.equal(Object.values(x.affinites).reduce((a,b)=>a+b,0)+(x.affinitePierreIncrustee||0),2*x.rang,x.id);for(const n of Object.values(x.affinites))assert.ok(n>0,x.id);}}
for(const x of cat.equipements.filter(x=>['Plaques','Anneaux','Clous'].includes(x.sousCategorieBoutique))){const lingot=catalogue[x.fabrication.materiaux.find(m=>m.id.startsWith('owd:lingot:')).id],d={Plaques:[2,0],Anneaux:[0,2],Clous:[1,1]}[x.sousCategorieBoutique];assert.deepEqual(x.affinites,{...lingot.affinites,protection_physique:lingot.affinites.protection_physique+d[0],resistance_physique:lingot.affinites.resistance_physique+d[1]},x.id);}
catalogue.gem={id:'gem',sousCategorieBoutique:'Pierres précieuses',affinites:{gain_pm:9,puissance_feu:12}};catalogue.other={id:'other',sousCategorieBoutique:'Garnitures',affinites:{gain_pe:99}};
const z={technique:'coulage',materials:['owd:lingot:electrum','owd:lingot:fer'],qualities:[0,0],garnitures:['gem','other'],garnitureQualities:[10,0],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};
let b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,240);assert.equal(b.affinities.puissance_feu,240);assert.equal(b.affinities.gain_pe,990);
z.qualities[0]=2;b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,252);
z.garnitures=['other','gem'];b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,90);
z.garnitures=[];z.bonus={coulage:{values:{Structure:['owd:lingot:electrum']},qualities:{Structure:[0]}}};b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,undefined);assert.equal(b.affinities.protection_physique,64);
z.allocations={protection_physique:-100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.protection_physique.level,0);assert.equal(b.earned,0);assert.deepEqual(z.allocations,{});
z.allocations={protection_physique:-100,resistance_physique:100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,0);assert.equal(b.rows.resistance_physique.extra,0);assert.equal(b.remaining,0);assert.deepEqual(z.allocations,{});
const y={...z,technique:'rivetage',materials:['owd:plaques:fer'],qualities:[0],assembly:{Clous:['owd:clous:fer'],Fils:['ffxiv:fils:5334']},assemblyQualities:{Clous:[2],Fils:[0]},bonus:{rivetage:{values:{Anneaux:['ffxiv:oeillets:5082']},qualities:{Anneaux:[-1]}},couture:{values:{Structure:['ffxiv:textile:5325']},qualities:{Structure:[0]}}},garnitures:['gem'],garnitureQualities:[0],allocations:{}};
b=A.slotBudget(craft,y,1);assert.equal(b.affinities.protection_physique,40+36+18);assert.equal(b.affinities.resistance_physique,20+36+36);assert.equal(b.affinities.gain_pm,90);assert.equal(b.affinities.perte_pm,undefined);
// Progress is measured between marginal thresholds, not against the entire budget.
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:0,effective:40,affinity:20},1),{current:40,target:80,ratio:.5});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:1,effective:100,affinity:20},1),{current:20,target:180,ratio:20/180});
assert.deepEqual(A.propertyProgress({modifier:{factor:100},level:-1,effective:-70,affinity:20},1),{current:0,target:0,ratio:0});
assert.deepEqual(A.propertyProgress({modifier:{factor:0},level:0,effective:0,affinity:20},1),{current:0,target:0,ratio:0});
console.log('OK: 63 material budgets, three metal transformations, all active components and garnishes, gemstone copy, quality, signed allocations and per-level progress.');
