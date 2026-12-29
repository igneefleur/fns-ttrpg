'use strict';
const assert=require('node:assert/strict');
const A=require('../docs/javascripts/owd-atelier.js'),cat=require('../docs/data/owd-nouvelle-boutique.json');
const catalogue=Object.fromEntries(cat.equipements.map(x=>[x.id,x])),craft={catalogue};
for(const x of cat.equipements){if(['Lingots','Plaques','Anneaux','Clous'].includes(x.sousCategorieBoutique)||['ffxiv:textile:5324','ffxiv:textile:5325','ffxiv:textile:5327','ffxiv:textile:5328','ffxiv:textile:19987'].includes(x.id)){assert.equal(Object.values(x.affinites).reduce((a,b)=>a+b,0)+(x.affinitePierreIncrustee||0),2*x.rang,x.id);for(const n of Object.values(x.affinites))assert.ok(n>0,x.id);}}
catalogue.gem={id:'gem',sousCategorieBoutique:'Pierres précieuses',affinites:{gain_pm:9,puissance_feu:12}};catalogue.other={id:'other',sousCategorieBoutique:'Garnitures',affinites:{gain_pe:99}};
const z={technique:'coulage',materials:['owd:lingot:electrum','owd:lingot:fer'],qualities:[0,0],garnitures:['gem','other'],garnitureQualities:[10,0],jet:0,jetMateriau:0,allocationUnit:'points',allocations:{},modifierContext:{slot:'Torse',category:'vetement'}};
let b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,60);assert.equal(b.affinities.puissance_feu,undefined);assert.equal(b.affinities.gain_pe,undefined);
z.qualities[0]=2;b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,72);
z.garnitures=['other','gem'];b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,undefined);
z.garnitures=[];z.bonus={coulage:{values:{Structure:['owd:lingot:electrum']},qualities:{Structure:[0]}}};b=A.slotBudget(craft,z,2);assert.equal(b.affinities.gain_pm,undefined);assert.equal(b.affinities.protection_physique,64);
z.allocations={protection_physique:-100};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,-100);assert.ok(b.rows.protection_physique.level<0);assert.ok(b.earned>0);assert.equal(b.remaining,b.earned);
z.allocations={protection_physique:-100,resistance_physique:b.earned};b=A.normalizeAllocations(craft,z,2);assert.equal(b.rows.protection_physique.extra,-100);assert.equal(b.remaining,0);
console.log('OK: 53 material budgets; same-index gemstone, first affinity, quality, no copy from bonus structure; signed allocations and budget.');
