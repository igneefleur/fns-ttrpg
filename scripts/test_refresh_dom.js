#!/usr/bin/env node
'use strict';
// Exécute les vrais constructeurs et écouteurs avec un DOM minimal déterministe.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(process.argv[2] || '.');
class Node {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.style = {};
    this.attrs = {}; this.listeners = {}; this._text = ''; this.disabled = false;
    this.classList = {
      contains: c => this.className.split(/\s+/).includes(c),
      add: (...cs) => cs.forEach(c => {if (!this.classList.contains(c)) this.className += ' '+c;}),
      remove: c => {this.className=this.className.split(/\s+/).filter(x=>x!==c).join(' ');},
      toggle: (c,v) => {if(v===undefined)v=!this.classList.contains(c);this.classList[v?'add':'remove'](c);return v;}
    }; this.className='';
  }
  set textContent(s) {this._text=String(s);this.children=[];}
  get textContent() {return this._text+this.children.map(c=>c.textContent).join('');}
  set innerHTML(s) {assert.equal(s,'');this.children=[];this._text='';}
  appendChild(n) {this.children.push(n);n.parentNode=this;return n;}
  insertBefore(n,b) {const i=this.children.indexOf(b);this.children.splice(i<0?this.children.length:i,0,n);n.parentNode=this;}
  setAttribute(k,v) {this.attrs[k]=String(v);}
  getAttribute(k) {return this.attrs[k]??null;}
  hasAttribute(k) {return k in this.attrs;}
  removeAttribute(k) {delete this.attrs[k];}
  addEventListener(type,fn) {(this.listeners[type]??=[]).push(fn);}
  fire(type) {for(const fn of this.listeners[type]||[])fn({target:this,preventDefault(){},stopPropagation(){}});}
  click() {if(!this.disabled)this.fire('click');}
  matches(sel) {return sel.split(',').some(s=>{s=s.trim();if(s.startsWith('.'))return this.classList.contains(s.slice(1));return this.tagName===s.toUpperCase();});}
  querySelectorAll(sel) {const out=[];for(const c of this.children){if(c.matches(sel))out.push(c);out.push(...c.querySelectorAll(sel));}return out;}
  querySelector(sel) {return this.querySelectorAll(sel)[0]||null;}
  closest(sel) {return this.matches(sel)?this:this.parentNode?.closest(sel)||null;}
}
function run(compact, existing) {
  const dom=new Node('main');
  const document={documentElement:dom,activeElement:null,createElement:t=>new Node(t),addEventListener(){},querySelectorAll:s=>dom.querySelectorAll(s)};
  const ctx={document,Event:class Event{},window:{dispatchEvent(){}},COMPACT:compact,CHAMPS:['Body','Mind','Prestance'],
    enMontage:true,DATA:JSON.parse(fs.readFileSync(path.join(root,'docs/fiche/v4.6.0/jjk-creation.json'),'utf8')),
    lpref(k,d){return d;},save(){},modulesPersoActifs(){return false;},aFiltre(){return false;},actif(){return true;},flash(){},doRoll(){},
    filtreTexteOn(){return true;},filtreChampOn(){return true;},porteArt(c){return !!c?.art;}};
  vm.createContext(ctx);
  for(const p of ['socle/020-version','socle/030-outils','socle/040-etat-defaut',
    'socle/080-calculs-caracs','socle/090-calculs-corps','socle/100-calculs-jets','socle/110-calculs-comps',
    'socle/150-refresh','socle/160-briques','socle/170-edition','socle/240-ligne-comp','socle/250-filtres-vue',
    'fiche/comps','fiche/initiative','fiche/armescomp','fiche/langues','fiche/pv','options/commun-champs','options/optcomps']) {
    vm.runInContext(fs.readFileSync(path.join(root,'src/fiche/'+p+'.js'),'utf8'),ctx,{filename:p});
  }
  ctx.state=ctx.blank();
  if(existing){ctx.state.caracsBase.Body=40;ctx.state.langues=['Test'];ctx.state.langueBase='Test';ctx.state.comps['Mind/Test']={stade:3,techniques:[]};ctx.state.armesComps=['Test'];ctx.state.comps['Body/Test']={stade:1,techniques:[]};}
  // Choix de vue pour tester toutes les lignes ; aucun filtre produit n'est modifié.
  ctx.compOnly=false;ctx.armesOnly=false;ctx.languesOnly=false;ctx.optOnly=false;
  const builders={comps:'buildComps',initiative:'buildInitiative',armescomp:'buildArmesComps',langues:'buildLangues',pv:'buildPv',optcomps:'buildOptComps'};
  const blocks={};
  for(const [id,b] of Object.entries(builders)){ctx.hooks=ctx.regModule(id);blocks[id]=ctx[b]();blocks[id].dataset.module=id;dom.appendChild(blocks[id]);}
  ctx.hooks=ctx.regHors;ctx.enMontage=false;ctx.refresh();
  function totals(id){return blocks[id].querySelectorAll('.pc-comp-total').map(n=>n.textContent);}
  function populated(id){assert.ok(totals(id).every(x=>x!==''),id+': totaux vides');}
  for(const id of ['comps','initiative','armescomp','langues','optcomps'])populated(id);
  for(let n=0;n<6;n++)for(const id of ['comps','initiative','armescomp','langues']){
    const before=totals(id);blocks[id].querySelector('.pc-gear').click();populated(id);assert.deepEqual(totals(id),before,id+': valeurs après rouage');
  }
  const pv=()=>blocks.pv.querySelector('.pc-vital-max').textContent;
  assert.equal(pv(),existing?'/ 30':'/ 10');
  ctx.state.caracsBase.Body=60;ctx.refresh();assert.equal(pv(),'/ 40');
  assert.equal(blocks.pv.querySelector('.pc-vital-num').value,'40');
  // Une valeur courante explicite et un maximum forcé conservent leur sens.
  ctx.state.pv=12;ctx.state.pvMaxOverride=99;ctx.refresh();assert.equal(pv(),'/ 99');
  ctx.state.caracsBase.Body=40;ctx.refresh();assert.equal(pv(),'/ 99');
  assert.equal(blocks.pv.querySelector('.pc-vital-num').value,'12');
  ctx.state.pvMaxOverride=null;ctx.refresh();assert.equal(pv(),'/ 30');
  ctx.state.caracsPlafondForce.Body=20;ctx.refresh();assert.equal(pv(),'/ 20');
  delete ctx.state.caracsPlafondForce.Body;ctx.refresh();
  const compBefore=totals('comps');ctx.state.caracsMod.Body=10;ctx.refresh();
  assert.notDeepEqual(totals('comps'),compBefore,'totaux suivent Body');
  const weightBefore=totals('comps');ctx.state.armures.push({poids:20});ctx.refresh();
  assert.notDeepEqual(totals('comps'),weightBefore,'totaux suivent poids');
  for(const id of ['comps','initiative','armescomp','langues','optcomps'])populated(id);
  // Reconstructions Options sans aucune mutation de state.
  for(let n=0;n<3;n++){ctx.optCompsRebuild();populated('optcomps');}
  // Les nouveaux contrôles doivent rester utilisables pour modifier le stade.
  blocks.comps.querySelector('.pc-gear').click();
  const segs=blocks.comps.querySelectorAll('.seg');segs[1].click();
  assert.ok(Object.values(ctx.state.comps).some(c=>c.stade===1),'stade modifiable');
  // Une fiche en consultation garde son rouage inopérant.
  ctx.window.__jjkCanEdit=()=>false;
  const saved=JSON.stringify(ctx.state),edit=ctx.editMods.comps;
  blocks.comps.querySelector('.pc-gear').click();assert.equal(ctx.editMods.comps,edit);assert.equal(JSON.stringify(ctx.state),saved);
  for(const [id,e] of Object.entries(ctx.etatsModules))assert.equal(e.echecs,0,id+': '+e.erreur);
  console.log('OK '+(compact?'Roll20':'site')+' / '+(existing?'existante':'neuve')+' : rouages, totaux, PV, poids, Options et Consultation');
}
for(const compact of [false,true])for(const existing of [false,true])run(compact,existing);
