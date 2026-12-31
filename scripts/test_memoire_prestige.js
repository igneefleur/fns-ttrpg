'use strict';
// Les règles sont l'unique source des formules ; on teste le résultat du parseur
// dans le même moteur de calcul que la fiche, et les deux formats de sauvegarde.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const M=require('../docs/javascripts/owd-attr-map.js'),C=require('../docs/javascripts/owd-sync.js').Compact,Migr=require('../docs/javascripts/owd-migrations.js');
const data=JSON.parse(cp.execFileSync('python',['-c',`import json
from pathlib import Path
from hooks.owd_creation import _caracs,_creation,_progression,_maximum_caracs,_capacites
p=Path('docs/content/regles/base'); s=(p/'caracteristiques.md').read_text(encoding='utf8'); c=_caracs(s)
print(json.dumps(dict(creation=_creation(s),progressionCarac=_progression(s),maximumCarac=_maximum_caracs(s),capacites=_capacites((p/'capacites-physiques.md').read_text(encoding='utf8'),c))))`],{encoding:'utf8'}));
const state=M.blank(),ctx={state,window:{OwdInventoryData:require('../docs/javascripts/owd-inventaire-data.js')},D:()=>data,num:(n,d)=>n!==null&&n!==''&&Number.isFinite(Number(n))?Number(n):d,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),caracsOrdre:()=>Object.keys(state.caracs),pub:(_,v)=>v,aClef:(o,k)=>Object.hasOwn(o,k),capDef:k=>data.capacites.find(c=>c.cle===k)};ctx.effetBonus=k=>ctx.equipementsBonus().reduce((n,o)=>n+Number(o.stats&&o.stats[k]||0),0);ctx.pnum=x=>Math.max(0,Number(x)||0);ctx.invType=o=>o.typeObjet;ctx.MULT_BORNE=999;vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/fiche/socle/080-calculs-capacites.js','utf8'),ctx);
assert.equal(ctx.creationPoints(),0);state.age="20";assert.equal(ctx.creationPoints(),200);assert.equal(data.creation.max,50);
Object.keys(state.caracs).forEach(c=>state.caracsXp[c]=50);
for(const [k,v] of Object.entries({pv:100,pe:100,pi:100,pr:800,ps:1200,ph:400,expo:100,charge:50,pc:10,acces:10,memoire:10,contenance:40,pm:0}))assert.equal(ctx.capAuto(k),v,k);
state.inv.objets=[{ref:"enhanced",typeObjet:"vetement",ou:"vTorse",equipCases:["vTorse"],equipMode:"tous",qte:1,stats:{charge:5,pcMax:2,memoire:3}}];assert.equal(ctx.charge(),55);assert.equal(ctx.pcMax(),12);assert.equal(ctx.memoireMax(),13);state.inv.objets=[];
state.caracsXp.Intelligence=14;assert.equal(ctx.memoireMax(),2);
const ranks=[{id:'r1'},{id:'r2'},{id:'r3'},{id:'r4'}],tech={id:'tech',rang:3,rangs:ranks};state.techniques=[{id:'art',techniques:[tech,{type:'divider'}]},{type:'divider'}];
assert.equal(ctx.memoirePrise(),0);assert.equal(ctx.basculeMemoire(tech,ranks[3]),false);assert.equal(ctx.basculeMemoire(tech,ranks[0]),true);assert.equal(ctx.basculeMemoire(tech,ranks[1]),true);assert.equal(ctx.memoirePrise(),2);assert.equal(ctx.basculeMemoire(tech,ranks[2]),false);
state.caracsXp.Intelligence=5;assert.equal(ctx.memoireMax(),1);assert.equal(ctx.memoirePrise(),2);assert.equal(ctx.basculeMemoire(tech,ranks[0]),true);assert.equal(ctx.memoirePrise(),1);assert.equal(ctx.basculeMemoire(tech,ranks[2]),false);tech.rang=1;assert.equal(ctx.memoirePrise(),0);tech.rang=3;assert.equal(ctx.memoirePrise(),1);
const compact=C.read(C.encode(state)).state;assert.equal(compact.techniques[0].techniques[0].rangs[1].memoire,true);const attrs=M.stateToAttrs(state,{});assert.equal(M.attrsToState(attrs).state.techniques[0].techniques[0].rangs[1].memoire,true);
const down=Migr.appliquer(state,25,24);assert.ok(down.ok);assert.equal(down.state.techniques[0].techniques[0].rangs[1].memoire,undefined);const up=Migr.appliquer(down.state,24,25);assert.ok(up.ok);assert.equal(up.state.techniques[0].techniques[0].rangs[1].memoire,true);assert.deepEqual(up.state.caracs,state.caracs);assert.deepEqual(up.state.caracsXp,state.caracsXp);
const old=M.blank();old.v=24;old.caracs.Force=40;old.caracsXp.Force=20;old.techniques=[{id:'a',techniques:[{id:'t',rang:1,rangs:[{id:'r'}]}]}];const migrated=Migr.appliquer(old,24,25);assert.ok(migrated.ok);assert.equal(migrated.state.techniques[0].techniques[0].rangs[0].memoire,false);assert.deepEqual(migrated.state.caracs,old.caracs);assert.deepEqual(migrated.state.caracsXp,old.caracsXp);
// 100 de création + 500 points achetés : seuls les investissements comptent.
Object.keys(state.caracs).forEach(c=>{state.caracs[c]=0;state.caracsXp[c]=0;});state.caracs.Force=50;state.caracs.Dexterite=50;state.caracsXp.Force=50;state.caracsXp.Dexterite=50;
Object.keys(state.caracs).filter(c=>!['Force','Dexterite'].includes(c)).slice(0,4).forEach(c=>state.caracsXp[c]=100);
state.caracsLeviers={avantage:{a1:{Force:100}}};assert.equal(ctx.caracTotal('Force'),200);assert.equal(ctx.caracTotalInvesti(),600);assert.equal(ctx.caracTotalMaximum(),600);assert.equal(ctx.verifieInvestissementCarac('Force',51),'individuel');assert.equal(ctx.verifieInvestissementCarac('Chance',1),'total');assert.equal(ctx.verifieInvestissementCarac('Force',49),null);state.prestige=1;assert.equal(ctx.caracTotalMaximum(),1200);assert.equal(ctx.verifieInvestissementCarac('Chance',1),null);state.prestige=10;assert.equal(ctx.caracMaximum('Force'),Infinity);assert.equal(ctx.caracTotalMaximum(),6600);
// Le maximum individuel est ouvert au prestige 10, MAIS le total reste fini.
state.caracsXp.Force+=6000;assert.equal(ctx.caracTotalInvesti(),6600);assert.equal(ctx.verifieInvestissementCarac('Force',state.caracsXp.Force+1),'total');assert.equal(ctx.verifieInvestissementCarac('Force',state.caracsXp.Force-1),null);
state.prestige=11;assert.equal(ctx.caracTotalMaximum(),7200);assert.equal(ctx.verifieInvestissementCarac('Force',state.caracsXp.Force+1),null);state.prestige=100;assert.equal(ctx.caracTotalMaximum(),60600);
// Le nouveau choix se réinitialise à Homme sur une ancienne fiche, mais pas
// à chaque relecture ni lors d'une remontée après un changement de version.
assert.equal(M.blank().sexe,'Masculin');
for(const texte of ['', 'Femme', 'Ancien texte libre']){
 const o=M.blank();o.v=25;o.sexe=texte;o.genre='identité préservée';const m=Migr.appliquer(o,25,26);assert.ok(m.ok);assert.equal(m.state.sexe,'Homme');assert.equal(m.state.genre,o.genre);
 const d=Migr.appliquer(m.state,26,25);assert.ok(d.ok);assert.equal(d.state.sexe,texte);
 const r=Migr.appliquer(d.state,25,26);assert.ok(r.ok);assert.equal(r.state.sexe,'Homme');
 m.state.sexe='Hermaphrodite';const chosen=Migr.appliquer(m.state,26,25);assert.ok(chosen.ok);const again=Migr.appliquer(chosen.state,25,26);assert.ok(again.ok);assert.equal(again.state.sexe,'Hermaphrodite');assert.equal(C.read(C.encode(again.state)).state.sexe,'Hermaphrodite');
}
for(const [ancien,nouveau] of [['Homme','Masculin'],['Femme','Féminin'],['Hermaphrodite','Hermaphrodite'],['Autre','Autre']]){
  const old=M.blank();old.v=26;old.sexe=ancien;old.genre='test';const up=Migr.appliquer(old,26,27);assert.ok(up.ok);assert.equal(up.state.sexe,nouveau);assert.equal(up.state.genre,'test');const down=Migr.appliquer(up.state,27,26);assert.ok(down.ok);assert.equal(down.state.sexe,ancien);
}
const aucun=M.blank();aucun.sexe='Aucun';const retour26=Migr.appliquer(aucun,27,26);assert.ok(retour26.ok);assert.equal(retour26.state.sexe,'Autre');const reprise27=Migr.appliquer(retour26.state,26,27);assert.ok(reprise27.ok);assert.equal(reprise27.state.sexe,'Aucun');assert.equal(C.read(C.encode(reprise27.state)).state.sexe,'Aucun');
console.log('OK Mémoire, réserves, sauvegarde compacte, migration du sexe et plafond cumulé à tous les prestiges.');
