'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../docs/javascripts/owd-sync.js'),M=require('../docs/javascripts/owd-attr-map.js');
function fixture(){const state=M.blank();state.comps=[{id:'a',nom:'Alpha',groupe:'Nature',rang:1},{id:'b',nom:'Beta',groupe:'Nature',rang:0},{id:'c',nom:'Gamma',groupe:'Combat',rang:2}];let uid=0;const ctx={state,window:{OwdInventoryData:require("../docs/javascripts/owd-inventaire-data.js")},uid:()=> 'div'+(++uid),save(){}};vm.createContext(ctx);for(const p of ['socle/060-etat-normalise','fiche/comps'])vm.runInContext(fs.readFileSync('src/fiche/'+p+'.js','utf8'),ctx);ctx.rangeDispositionComps(state);return {state,ctx};}
const ids=s=>Array.from(s.compsDisposition,x=>x.id),ranks=s=>Array.from(s.comps,c=>[c.id,c.rang]);
{
 const {state:s,ctx}=fixture();assert.deepEqual(ids(s),['div1','a','b','div2','c']);assert.deepEqual(ranks(s),[['a',1],['b',0],['c',2]]);
 s.compsLeviers={bonus:{force:{a:42}}};s.inv.objets=[{ref:'arme',arme:{comp:'a'}}];
 ctx.deplaceComp('a','c',true);assert.deepEqual(ids(s),['div1','b','div2','a','c']);assert.equal(s.comps.find(c=>c.id==='a').groupe,'Combat');assert.equal(s.comps.find(c=>c.id==='a').rang,1);assert.equal(s.compsLeviers.bonus.force.a,42);assert.equal(s.inv.objets[0].arme.comp,'a');
 ctx.deplaceComp('div1',null,false);assert.deepEqual(ids(s),['b','div2','a','c','div1']);assert.equal(s.comps[0].groupe,'');assert.equal(s.compsDisposition.at(-1).nom,'Nature');
 ctx.deplaceComp('c','div2',true);assert.deepEqual(ids(s),['b','c','div2','a','div1']);assert.equal(s.comps.find(c=>c.id==='c').groupe,'');
 const before=JSON.stringify(s);ctx.deplaceComp('a','a',false);assert.equal(JSON.stringify(s),before);
 s.compsDisposition=s.compsDisposition.filter(x=>x.id!=='div2');ctx.rangeDispositionComps(s);assert.equal(s.comps.length,3);assert.equal(s.comps.find(c=>c.id==='a').groupe,'');
 const saved=JSON.stringify(s);ctx.rangeDispositionComps(s);assert.equal(JSON.stringify(s),saved);
 const attrs=M.stateToAttrs(s,{});delete attrs.owd_state;const restored=M.attrsToState(attrs).state;assert.deepEqual(restored.compsDisposition,JSON.parse(JSON.stringify(s.compsDisposition)));
 assert.deepEqual(C.Compact.read(C.Compact.encode(s)).state.compsDisposition,JSON.parse(JSON.stringify(s.compsDisposition)));
 console.log('OK liste libre : reprise des groupes, déplacements mixtes, diviseur vide, suppression sans perte, rangs/liens/leviers conservés, attributs et stockage compact.');
}
{
 const {state:s,ctx}=fixture();s.compsDisposition=[{type:'comp',id:'a'},{type:'comp',id:'a'},{type:'comp',id:'absent'},{type:'divider',id:'a',nom:'Vide',replie:true},null];ctx.rangeDispositionComps(s);
 assert.equal(new Set(ids(s)).size,4);assert.equal(s.compsDisposition.filter(x=>x.type==='divider').length,1);assert.deepEqual(Array.from(s.comps,c=>c.id),['a','b','c']);assert.equal(s.compsDisposition[1].replie,true);
 s.comps.push({id:'nouvelle',nom:'Nouvelle',rang:0,groupe:''});ctx.rangeDispositionComps(s);assert.equal(s.compsDisposition.at(-1).id,'nouvelle');
 s.comps=s.comps.filter(c=>c.id!=='b');ctx.rangeDispositionComps(s);assert.ok(!ids(s).includes('b'));
 console.log('OK import : références absentes, doublons, identifiants de diviseurs, nouvelle compétence externe et suppression externe.');
}
