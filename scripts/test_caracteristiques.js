'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const M=require('../docs/javascripts/owd-attr-map.js'),C=require('../docs/javascripts/owd-sync.js').Compact;
const data=JSON.parse(cp.execFileSync('python',['-c',`import json
from pathlib import Path
from hooks.owd_creation import _creation,_progression,_maximum_caracs
s=Path('docs/content/regles/base/caracteristiques.md').read_text(encoding='utf8')
print(json.dumps(dict(creation=_creation(s),progressionCarac=_progression(s),maximumCarac=_maximum_caracs(s))))`],{encoding:'utf8'}));
function setup(){const state=M.blank(),ctx={state,window:{OwdInventoryData:require("../docs/javascripts/owd-inventaire-data.js")},D:()=>data,num:(n,d)=>n!==null&&n!==''&&Number.isFinite(Number(n))?Number(n):d,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),caracsOrdre:()=>Object.keys(state.caracs),pub:(_,v)=>v,aClef:(o,k)=>Object.hasOwn(o,k)};ctx.MULT_BORNE=999;vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/fiche/socle/080-calculs-capacites.js','utf8'),ctx);return {state,ctx};}
{
 const {state,ctx}=setup();assert.ok(Object.values(state.caracs).every(v=>v===0));assert.equal(state.prestige,0);assert.equal(ctx.creationPoints(),0);state.age="20";assert.equal(ctx.creationPoints(),200);assert.equal(ctx.creationDepense(),0);assert.equal(ctx.caracMaximum('Force'),100);assert.equal(ctx.caracTotal('Force'),0);
 for(const [v,cost] of [[1,5],[50,5],[51,6],[100,6],[101,7],[150,7],[151,8],[200,8],[201,9],[1000,24],[1001,25]])assert.equal(ctx.prixPointCarac(v),cost);
 state.caracs.Force=50;state.caracsXp.Force=1;assert.equal(ctx.caracXp('Force'),6);assert.equal(ctx.caracTotal('Force'),51);assert.equal(ctx.caracValeur('Force'),1);
 state.caracs.Force=49;state.caracsXp.Force=3;assert.equal(ctx.caracXp('Force'),17);
 state.caracs.Force=0;state.caracsXp.Force=1000;assert.equal(ctx.caracXp('Force'),14500);state.caracsXp.Force=1001;assert.equal(ctx.caracXp('Force'),14525);
 for(let p=0;p<=9;p++){state.prestige=p;assert.equal(ctx.caracMaximum('Force'),100*(p+1));assert.equal(ctx.caracTotal('Force'),100*(p+1));}
 for(const p of [10,11,100]){state.prestige=p;assert.equal(ctx.caracMaximum('Force'),Infinity);assert.equal(ctx.caracTotal('Force'),1001);}
 state.caracsXp.Force=200000;assert.equal(ctx.caracTotal('Force'),200000);assert.equal(ctx.caracXp('Force'),400900000);
 for(const base of [0,1,20,49,50])for(const points of [0,1,49,50,51,100,150,151,499,1001]){state.caracs.Force=base;state.caracsXp.Force=points;var attendu=0;for(let i=1;i<=points;i++)attendu+=ctx.prixPointCarac(base+i);assert.equal(ctx.caracXp('Force'),attendu);}
 console.log('OK caractéristiques : départ 0, budget 200, frontières tarifaires, création incluse et prestige 0 à 10+.');
}
{
 const {state,ctx}=setup();state.caracs.Force=20;state.caracsXp.Force=30;
 state.caracsLeviers={creation:{a1:{Force:5}},valeur:{a1:{Force:5},m1:{Force:2}},max:{force:{Force:80}},avantage:{a1:{Force:10},m1:{Force:2}}};
 assert.equal(ctx.caracBase('Force'),25);assert.equal(ctx.caracValeur('Force'),70);assert.equal(ctx.caracXp('Force'),395);assert.equal(ctx.caracTotal('Force'),100);assert.equal(ctx.caracAvantage('Force'),20);
 assert.equal(ctx.caracMaximum('Endurance'),100);assert.equal(ctx.caracAvantage('Endurance'),0);assert.equal(ctx.caracTotal('Endurance'),0);
 state.caracsLeviers.avantage.a1.Force=50;assert.equal(ctx.caracTotal('Force'),180);assert.equal(ctx.caracXp('Force'),395);assert.equal(ctx.creationDepense(),25);
 state.caracsLeviers.creation.force={Force:500};assert.equal(ctx.caracBase('Force'),50);state.caracsLeviers.creation.force.Force=-5;assert.equal(ctx.caracBase('Force'),0);
 const attrs=M.stateToAttrs(state,{});delete attrs.owd_state;const restored=M.attrsToState(attrs).state;assert.deepEqual(restored.caracsLeviers,state.caracsLeviers);assert.equal(restored.prestige,state.prestige);
 const compact=C.read(C.encode(state)).state;assert.deepEqual(compact.caracsLeviers,state.caracsLeviers);assert.equal(compact.prestige,state.prestige);
 console.log('OK cinq leviers : ordre des calculs, avantage après le plafond et hors coût, indépendance et sauvegardes.');
}
{
 const {state,ctx}=setup();vm.runInContext(fs.readFileSync('src/fiche/socle/060-etat-normalise.js','utf8'),ctx);
 const scenarios=[
  {total:{a1:{Force:5}},valeur:undefined,expected:65},
  {total:{m1:{Force:2}},valeur:undefined,expected:110},
  {total:{force:{Force:80}},valeur:undefined,expected:90},
  {total:{m1:{Force:2},a3:{Force:5}},valeur:{a1:{Force:5},m1:{Force:2}},expected:195},
  {total:{m3:{Force:0}},valeur:undefined,expected:30},
  {total:{m3:{Force:3}},valeur:undefined,expected:160}
 ];
 state.prestige=10;
 for(const row of scenarios){
  state.caracs.Force=20;state.caracsXp.Force=30;state.caracsLeviers={total:row.total,xp:{m1:{Force:.5}},avantage:{a1:{Force:10}}};
  if(row.valeur)state.caracsLeviers.valeur=row.valeur;
  ctx.reprendValeursCaracs(state);
  assert.equal(state.caracsLeviers.total,undefined);assert.equal(ctx.caracTotal('Force'),row.expected);
  const saved=JSON.stringify(state.caracsLeviers);ctx.reprendValeursCaracs(state);assert.equal(JSON.stringify(state.caracsLeviers),saved);
  assert.equal(state.caracs.Force,20);assert.equal(state.caracsXp.Force,30);
 }
 console.log('OK reprise dans Valeur : ajouts, multiplicateurs, forçages, coexistence et rechargement sans duplication.');
}
