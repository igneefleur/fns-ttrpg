'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..')+'/',I=require('../docs/javascripts/owd-inventaire-data.js'),C=require('../docs/javascripts/owd-sync.js'),M=require('../docs/javascripts/owd-attr-map.js');
let n=0;function test(label,fn){fn();console.log('OK '+label);n++;}
const attack=fs.readFileSync(root+'src/fiche/fiche/attaque.js','utf8');
function part(name,next){return attack.slice(attack.indexOf('    function '+name+'('),attack.indexOf('    function '+next+'('));}
function attackContext(items){const chats=[],errors=[];const ctx={state:{inv:{objets:items},etat:{pe:100},combatOptions:{attaques:{utiliseMunition:true,utiliseRessources:true,lente:false}}},D:()=>({impregnations:JSON.parse(fs.readFileSync(root+'docs/data/owd-boutique.json')).impregnations||[]}),window:{OwdInventoryData:I},pnum:v=>Math.max(0,Number(v)||0),snum:v=>Number(v)||0,caracTotal:()=>20,fmtP:String,combatTypes:()=>['physique','feu','froid','eclair','decomposition','ethere','brut'],combatMod:(_k,_t,d=0)=>d,effetsSources:()=>[],effetBonus:()=>0,effetCout:(_,v)=>v,armesData:()=>[{cle:'test',types:['physique'],munition:{cle:'balle'}}],flash:m=>errors.push(m),sayChat:(titre,champs)=>chats.push({titre,champs}),refresh(){I.normalizeSlots(items);},courant:k=>ctx.state.etat[k]};vm.createContext(ctx);
const inv=fs.readFileSync(root+'src/fiche/equipement/inv-nouveaux.js','utf8');
vm.runInContext(inv.slice(inv.indexOf('  function nombreDegats('),inv.indexOf('  function enrichitObjet(')),ctx);
for(const [a,b] of [['impregnationSelectionnee','armesInventaire'],['typeArme','fmtMult'],['objetInventaire','coutEndurance'],['coutEndurance','categorieMunition'],['categorieMunition','munitionsCompatibles'],['munitionSelectionnee','retireUneMunition'],['retireUneMunition','prepareRessources']])vm.runInContext(part(a,b),ctx);
vm.runInContext(attack.slice(attack.indexOf('    function prepareRessources('),attack.indexOf('    // ---------- carte hexagonale')),ctx);
return {ctx,chats,errors};}
function weapon(){return {ref:'w',nom:'Test',qte:1,ou:'mainD',arme:{attaque:6,degats:10,type:'test',modsDegats:[]}};}
function ammo(qte=1){return {ref:'ammo',nom:'Projectile spécial',qte,ou:'poches',taille:'Minuscule',typeObjet:'munition',sousType:'balle',desc:'Description conservée',munitionStats:{degats:7,repartition:{feu:100}}};}
function def(){return {types:['physique'],munition:{cle:'balle'}};}
test('contenants empilés : un tir retire une seule munition totale',()=>{const a=ammo(10);a.dans='q';const items=[weapon(),{ref:'q',qte:2,ou:'poches',taille:'Très petite'},a],w=attackContext(items),before=I.totalQuantity(items,a);w.ctx.envoieAttaqueSimple({munition:'ammo'},items[0],def());const total=items.filter(o=>o.typeObjet==='munition').reduce((n,o)=>n+I.totalQuantity(items,o),0);assert.equal(before,20);assert.equal(total,19);assert.equal(a.qte,9);assert.equal(items.find(o=>o.ref==='q').qte,1);assert.equal(w.ctx.state.etat.pe,94);});
test('imbrication de contenants : tous les autres exemplaires restent pleins',()=>{const a=ammo(2);a.dans='inner';const items=[weapon(),{ref:'outer',qte:3,ou:'poches'},{ref:'inner',qte:2,dans:'outer',ou:'poches'},a],w=attackContext(items);w.ctx.envoieAttaqueSimple({munition:'ammo'},items[0],def());assert.equal(items.filter(o=>o.typeObjet==='munition').reduce((n,o)=>n+I.totalQuantity(items,o),0),11);});
test('dernière munition : quantité zéro, référence et propriétés conservées, bonus inclus dans le tir',()=>{const a=ammo(),it=weapon(),items=[it,a],w=attackContext(items),entry={munition:'ammo'},properties=C.copy(a);w.ctx.envoieAttaqueSimple(entry,it,def());assert.equal(a.qte,0);assert.equal(entry.munition,'ammo');assert.equal(items.find(o=>o.ref==='ammo'),a);properties.qte=0;assert.deepEqual(a,properties);assert.ok(w.chats[0].champs[0][1].includes('7 feu'));assert.equal(w.ctx.state.etat.pe,94);});
test('munition zéro : nouveau tir refusé sans coût ; réassort réutilisable sans recréer l’objet',()=>{const a=ammo(),it=weapon(),w=attackContext([it,a]),entry={munition:'ammo'};w.ctx.envoieAttaqueSimple(entry,it,def());w.ctx.envoieAttaqueSimple(entry,it,def());assert.equal(w.chats.length,1);assert.equal(w.ctx.state.etat.pe,94);assert.ok(w.errors.length);a.qte=2;w.ctx.envoieAttaqueSimple(entry,it,def());assert.equal(w.chats.length,2);assert.equal(a.qte,1);assert.equal(w.ctx.state.etat.pe,88);});
test('coup dessiné : dégâts de touche et passage préparés avant consommation',()=>{const a=ammo(),it=weapon(),w=attackContext([it,a]);w.ctx.envoieCoup({munition:'ammo'},it,{nom:'Coup',mult:1,types:['physique','physique']},def());assert.ok(w.chats[0].champs[0][1].includes('7 feu'));assert.ok(w.chats[0].champs[1][1].includes('3 feu'));assert.equal(a.qte,0);});
test('options : consommation désactivée préserve la quantité ; attaque lente ne dépense pas de PE',()=>{const a=ammo(),it=weapon(),w=attackContext([it,a]);w.ctx.state.combatOptions.attaques.utiliseMunition=false;w.ctx.envoieAttaqueSimple({munition:'ammo'},it,def());assert.equal(a.qte,1);w.ctx.state.combatOptions.attaques.utiliseMunition=true;w.ctx.state.combatOptions.attaques.lente=true;w.ctx.envoieAttaqueSimple({munition:'ammo'},it,def());assert.equal(w.ctx.state.etat.pe,94);assert.equal(a.qte,0);});
test('munition équipée épuisée : objet conservé, emplacement libéré',()=>{const a=ammo();a.ou='ceint';const it=weapon(),w=attackContext([it,a]);w.ctx.envoieAttaqueSimple({munition:'ammo'},it,def());assert.equal(a.qte,0);assert.equal(a.ou,'terre');});
function consumption(){const state=M.blank();state.etat.pv=50;state.inv.objets=[{ref:'sac',qte:2,ou:'poches'},{ref:'potion',nom:'Potion',qte:2,dans:'sac',ou:'poches',effets:['test'],restaurations:{pv:5}}];const ctx={state,window:{OwdInventoryData:I},pnum:v=>Math.max(0,Number(v)||0),snum:v=>Number(v)||0,num:(v,d)=>v!=null&&Number.isFinite(Number(v))?Number(v):d,effetDefinition:id=>({id,ops:id==='impr'?{impregnation:{}}:{}}),flash(){},defenseArme:()=>null,invEstIngerable:()=>false,maxDe:()=>100,appliqueEffet(){},bougeReserve:(k,v)=>state.etat[k]+=v,effetPerteInnocence:v=>v,contenancePrise:()=>0,fmtP:String,sayChat(){},refresh(){},invRender:null};Object.assign(ctx,{pub:(_,v)=>v,effetBonus:()=>0,effSpecifiques:()=>({mana:0})});
 vm.createContext(ctx);
 const caps=fs.readFileSync(root+'src/fiche/socle/080-calculs-capacites.js','utf8');
 vm.runInContext(caps.slice(caps.indexOf('  function reglageReserveVitale('),caps.indexOf('  function sacrificeTelluriqueMax(')),ctx);
 const effets=fs.readFileSync(root+'src/fiche/fiche/effets.js','utf8');
 vm.runInContext(effets.slice(effets.indexOf('  function reserveAvecTaux('),effets.indexOf('  function effetPerteInnocence(')),ctx);
 const src=fs.readFileSync(root+'src/fiche/equipement/inv-nouveaux.js','utf8'),a=src.indexOf('  function invConsommer('),b=src.indexOf('  function invConsommerDialogue(',a);vm.runInContext(src.slice(a,b),ctx);return ctx;}
test('consommation refusée : demi-dose, quantité zéro et cible absente ne changent aucun objet',()=>{for(const scenario of ['demi','zero','cible']){const c=consumption(),it=c.state.inv.objets[1];if(scenario==='cible')it.effets=['impr'];const before=I.stable(c.state);assert.equal(c.invConsommer(it,scenario==='demi'?.5:scenario==='zero'?0:1,''),false);assert.equal(I.stable(c.state),before);}});
test('consommation valide : un seul contenant isolé, dose consommée et restauration appliquée',()=>{const c=consumption(),it=c.state.inv.objets[1];assert.equal(c.invConsommer(it,1,''),true);assert.equal(c.state.etat.pv,55);assert.equal(c.state.inv.objets.filter(o=>o.nom==='Potion').reduce((n,o)=>n+I.totalQuantity(c.state.inv.objets,o),0),3);});
test('consommable : gain et perte immédiats suivent leurs taux respectifs',()=>{
 const c=consumption(),it=c.state.inv.objets[1];
 c.state.modData.reservesVitales={gain_pv:20,pv:-20};
 assert.equal(c.invConsommer(it,1,''),true);
 assert.equal(c.state.etat.pv,56);
 it.restaurations.pv=-5;
 assert.equal(c.invConsommer(it,1,''),true);
 assert.equal(c.state.etat.pv,52);
});
function techniques(initial){
 function el(tag,cls,text){
  const classes=new Set(String(cls||'').split(/\s+/).filter(Boolean));
  const node={tag,className:cls||'',textContent:text||'',dataset:{},children:[],listeners:{},style:{setProperty(k,v){this[k]=v;}},attributes:{},
   classList:{add(...ks){ks.forEach(k=>classes.add(k));},remove(...ks){ks.forEach(k=>classes.delete(k));},toggle(k,on){if(on===undefined)on=!classes.has(k);if(on)classes.add(k);else classes.delete(k);return on;},contains:k=>classes.has(k)},
   appendChild(c){c.parentNode=this;this.children.push(c);return c;},
   addEventListener(k,fn){(this.listeners[k]||(this.listeners[k]=[])).push(fn);},
   setAttribute(k,v){this.attributes[k]=String(v);},getAttribute(k){return this.attributes[k];},
   set innerHTML(v){this.children=[];this._html=v;},get innerHTML(){return this._html||'';},
   get isConnected(){return true;},get offsetParent(){return this;},
   getBoundingClientRect(){return {top:100,height:40};},contains(n){return this.children.includes(n);},
   click(){(this.listeners.click||[]).forEach(fn=>fn({preventDefault(){},stopPropagation(){}}));},
   querySelectorAll(selector){const cls=selector.charAt(0)==='.'?selector.slice(1):selector;const out=[];function walk(n){(n.children||[]).forEach(c=>{if(String(c.className||'').split(/\s+/).includes(cls))out.push(c);walk(c);});}walk(this);return out;},
   querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  };
  return node;
 }
 const state=M.blank();
 state.techniques=initial||[{id:'art-a-classer',nom:'À classer',techniques:[{id:'t',nom:'Test',rang:1,rangs:[{id:'r1',nom:'Rang I',xp:10,rupture:2,desc:'Description du rang',mode:'plain'}],legacyXp:3,legacyRupture:1,legacyDesc:'Ancienne description',offert:0}]}];
 let id=0;const chats=[],ctx={state,hooks:[],remontageNettoyage:[],document:{activeElement:null,querySelector(){return null;}},window:{innerHeight:900,addEventListener(){},removeEventListener(){}},
  el,block:(title,small,id,onToggle)=>{const b=el('div','pc-block');b.appendChild(el('div','pc-block-title',title));return b;},
  miniBtn:(text,title,fn,cls)=>{const b=el('button','pc-mini '+(cls||''),text);b.listeners.click=[fn];return b;},
  sayChat:(title,fields)=>chats.push({title,fields}),notesRendu:(target,text,mode)=>{target.textContent=text;target.mode=mode;},
  num:(v,d)=>Number.isFinite(Number(v))?Number(v):d,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),
  xpRestant:()=>999999,ruptureRestante:()=>999999,
  ficheModifiable:()=>true,applyEdit(){},refresh(){},save(){},confirmer:(_,__,___,fn)=>fn(),uid:()=>String(++id),flash(){}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(root+'src/fiche/art/techniques.js','utf8'),ctx);
 return {ctx,ui:ctx.buildTechniques(),chats,
  find(node,cls){if(String(node.className||'').split(/\s+/).includes(cls))return node;for(const c of node.children||[]){const found=this.find(c,cls);if(found)return found;}return null;},
  findAll(node,cls,out){out=out||[];if(String(node.className||'').split(/\s+/).includes(cls))out.push(node);for(const c of node.children||[])this.findAll(c,cls,out);return out;},
  findText(node,text){if(node.textContent===text)return node;for(const c of node.children||[]){const found=this.findText(c,text);if(found)return found;}return null;},
  gear(node){return this.find(node,'pc-tech-pane-gear');},
  enable(node){const g=this.gear(node);assert.ok(g,'rouage de colonne attendu');g.click();return g;},
  fire(node,type,extra){assert.ok(node,'élément attendu pour '+type);(node.listeners[type]||[]).forEach(fn=>fn(Object.assign({preventDefault(){},stopPropagation(){},relatedTarget:null},extra||{})));}
 };
}
test('Techniques : arts, techniques et rangs détaillés, envoi au tchat utilisable en lecture',()=>{
 const w=techniques(),{ctx,ui,chats}=w;
 const firstRank=w.find(ui,'pc-tech-rank');assert.ok(firstRank);assert.equal(firstRank.dataset.syncEntity,'r1');
 const send=(function seek(n){if(n.textContent==='Envoyer')return n;for(const c of n.children||[]){const r=seek(c);if(r)return r;}return null;})(firstRank);
 assert.ok(send);send.click();assert.equal(chats.length,1);assert.equal(chats[0].fields[0][1],'À classer');assert.equal(chats[0].fields[2][1],'Rang I');
 const display=w.find(ui,'pc-tech-display-modes');assert.ok(display);assert.equal(display.children[0].getAttribute('aria-pressed'),'true');
 const hooks=ctx.hooks.length;assert.equal(hooks,2);
 const artsPane=w.find(ui,'pc-tech-arts');w.enable(artsPane);
 const addArt=(function seek(n){if(n.textContent==='+ Art')return n;for(const c of n.children||[]){const r=seek(c);if(r)return r;}return null;})(ui);
 assert.ok(addArt);addArt.click();
 assert.equal(ctx.state.techniques.length,2);assert.equal(ctx.hooks.length,hooks);
});
test('Techniques : les trois rouages activent seulement leur colonne et suivent le contexte sélectionné',()=>{
 const data=[
  {id:'a1',nom:'Art 1',techniques:[{id:'t1',nom:'Tech 1',rang:0,rangs:[{id:'r1',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]},{id:'t2',nom:'Tech 2',rang:0,rangs:[{id:'r2',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]}]},
  {id:'a2',nom:'Art 2',techniques:[{id:'t3',nom:'Tech 3',rang:0,rangs:[{id:'r3',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]},{id:'t4',nom:'Tech 4',rang:0,rangs:[{id:'r4',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]}]}
 ];
 const w=techniques(data),arts=w.find(w.ui,'pc-tech-arts'),techs=w.find(w.ui,'pc-tech-list-pane'),ranks=w.find(w.ui,'pc-tech-ranks-pane');
 const techNameInput=w.find(techs,'pc-tech-item-name');assert.equal(techNameInput.disabled,true);
 w.enable(techs);assert.equal(techs.classList.contains('editing'),true);assert.equal(techNameInput.disabled,false);assert.equal(arts.classList.contains('editing'),false);assert.equal(ranks.classList.contains('editing'),false);
 const rankNameInput=w.find(ranks,'pc-tech-rank-editor');assert.equal(rankNameInput.disabled,true);
 w.enable(ranks);assert.equal(ranks.classList.contains('editing'),true);assert.equal(rankNameInput.disabled,false);
 const art2=w.findText(arts,'Art 2');art2.click();
 const techs2=w.find(w.ui,'pc-tech-list-pane'),ranks2=w.find(w.ui,'pc-tech-ranks-pane');
 assert.equal(techs2.classList.contains('editing'),false,'changer d’art ferme l’édition Techniques');
 assert.equal(ranks2.classList.contains('editing'),false,'changer d’art ferme l’édition Rangs');
 w.enable(techs2);w.enable(ranks2);
 const tech4=w.findText(techs2,'Tech 4');tech4.click();
 const ranks3=w.find(w.ui,'pc-tech-ranks-pane');
 assert.equal(ranks3.classList.contains('editing'),false,'changer de technique ferme l’édition Rangs');
 assert.equal(w.find(w.ui,'pc-tech-list-pane').classList.contains('editing'),true,'l’édition Techniques reste liée à l’art sélectionné');
 w.enable(w.find(w.ui,'pc-tech-arts'));
 assert.equal(w.find(w.ui,'pc-tech-arts').classList.contains('editing'),true,'l’édition de la liste globale Arts reste active');
});
test('Techniques : commandes d’édition, formats Notes, description et pied de rang respectent le placement demandé',()=>{
 const w=techniques(),ui=w.ui,rank=w.find(ui,'pc-tech-rank');assert.ok(rank);
 const head=w.find(rank,'pc-tech-rank-head');assert.ok(head);
 assert.equal(head.children[2].children[0].textContent,'×');assert.ok(String(head.children[2].children[0].className).includes('pc-edit-only'));
 assert.equal(head.children[3].children[1].type,'text');assert.equal(head.children[4].children[1].type,'text');
 const read=w.find(rank,'pc-tech-rank-read');assert.equal(read.textContent,'Description du rang');
 const footer=w.find(rank,'pc-tech-rank-footer');assert.ok(footer);
 assert.ok(rank.children.indexOf(read)<rank.children.indexOf(footer));
 const modes=w.find(footer,'pc-notes-modes');assert.ok(modes);
 assert.equal(modes.children[0].textContent,'Brut');assert.equal(modes.children[1].textContent,'Markdown');
 assert.equal(footer.children[1].children[0].textContent,'Mémoire');assert.equal(footer.children[1].children[1].textContent,'OFF');assert.equal(footer.children[1].children[1].getAttribute('role'),'switch');assert.equal(footer.children[2].textContent,'Envoyer');
 const arts=w.find(ui,'pc-tech-arts'),techs=w.find(ui,'pc-tech-list-pane'),ranks=w.find(ui,'pc-tech-ranks-pane');
 assert.ok(w.findText(arts,'Arts'));assert.ok(w.findText(techs,'Techniques'));assert.equal(arts.children[0].children.length,2);assert.equal(techs.children[0].children.length,2);assert.equal(ranks.children[0].children.length,2);
 assert.ok(w.gear(arts));assert.ok(w.gear(techs));assert.ok(w.gear(ranks));
 assert.equal(arts.classList.contains('editing'),false);assert.equal(techs.classList.contains('editing'),false);assert.equal(ranks.classList.contains('editing'),false);
 assert.equal(w.find(ui,'pc-tech-item').children[0].textContent,'⠿');
 assert.ok(w.find(ui,'pc-tech-item').children[0].className.includes('pc-comp-drag'));
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('.pc-editable:not(.editing) .pc-edit-only { display: none !important; }'));
 assert.ok(css.includes('.pc-editable.editing .pc-tech-rank-read { display: none; }'));
 assert.ok(css.includes('.pc-editable:not(.editing) .pc-tech-rank-editor { display: none; }'));
 assert.ok(css.includes('grid-template-columns: var(--tech-rank-action-width) minmax(0, 1fr) var(--tech-rank-action-width) 2.325rem 2.325rem;'));
 assert.ok(css.includes('--tech-rank-control-height: 1.75rem;'));
 assert.ok(css.includes('.pc-editable:not(.editing) .pc-tech-rank-number.is-zero { visibility: hidden; }'));
 assert.ok(css.includes('display: flex; align-items: center; justify-content: flex-end;'));
});
test('Techniques : sélecteur numérique et dégradé continu jusqu’à la teinte finale',()=>{
 const w=techniques([{id:'a',nom:'Art',techniques:[{id:'t',nom:'T',rang:4,rangs:Array.from({length:8},(_,i)=>({id:'r'+i,nom:'Rang '+(i+1),xp:i,rupture:i,desc:'',mode:'plain'}))}]}]);
 const bar=w.find(w.ui,'pc-tech-acquired-bar');assert.ok(bar);assert.deepEqual(bar.children.map(x=>x.textContent),['1','2','3','4','5','6','7','8']);
 assert.equal(bar.children[0].style['--tech-rang-debut'],'100%');assert.equal(bar.children[0].style['--tech-rang-fin'],'0%');
 assert.equal(bar.children[7].style['--tech-rang-debut'],'0%');assert.equal(bar.children[7].style['--tech-rang-fin'],'100%');
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('color-mix(in srgb, var(--tech-rang-couleur-debut) var(--tech-rang-debut), var(--tech-rang-couleur-fin) var(--tech-rang-fin))'));
 assert.ok(css.includes('--tech-rang-couleur-fin: var(--accent-deep);'));
 assert.ok(css.includes('--tech-rang-couleur-fin: #6b5a2e;'));
 assert.ok(css.includes('flex: 0 0 1.2rem; width: 1.2rem;'));assert.ok(css.includes('justify-content: flex-end;'));
 assert.ok(css.includes('margin-left: auto; overflow-x: auto;'));
 assert.ok(css.includes('--tech-rank-action-width: 1.1rem;'));
 assert.ok(css.includes('height: auto; min-height: calc(var(--tech-rank-control-height) + .18rem);\n  padding: 0; line-height: 1;'));
});
test('Techniques : au-delà de dix rangs, le sélecteur devient un champ numérique borné',()=>{
 const data=[{id:'a',nom:'Art',techniques:[{id:'t',nom:'T',rang:3,rangs:Array.from({length:12},(_,i)=>({id:'r'+i,nom:'Rang '+(i+1),xp:1,rupture:1,desc:'',mode:'plain'}))}]}];
 const w=techniques(data),bar=w.find(w.ui,'pc-tech-acquired-bar');assert.ok(bar);
 w.enable(w.find(w.ui,'pc-tech-ranks-pane'));
 const input=w.find(bar,'pc-tech-acquired-input');assert.ok(input);assert.equal(input.type,'text');assert.equal(input.inputMode,'numeric');assert.equal(input.value,'3');
 assert.equal(bar.children.length,2);assert.equal(bar.children[1].textContent,'/ 12');
 input.value='8';w.fire(input,'change');assert.equal(data[0].techniques[0].rang,8);assert.equal(input.value,'8');
 input.value='99';w.fire(input,'change');assert.equal(data[0].techniques[0].rang,12);assert.equal(input.value,'12');
 input.value='abc';w.fire(input,'change');assert.equal(data[0].techniques[0].rang,12);assert.equal(input.value,'12');
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');assert.ok(css.includes('.pc-tech-acquired-input[readonly] { cursor: default; }'));
});
test('Techniques : affichage Tout, Acquis et Meilleur filtre les rangs sans modifier leur ordre',()=>{
 const data=[{id:'a',nom:'Art',techniques:[{id:'t',nom:'T',rang:2,affichage:'tout',rangs:[
  {id:'r1',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'},
  {id:'r2',nom:'II',xp:2,rupture:2,desc:'',mode:'plain'},
  {id:'r3',nom:'III',xp:3,rupture:3,desc:'',mode:'plain'},
  {id:'r4',nom:'IV',xp:4,rupture:4,desc:'',mode:'plain'}]}]}];
 const w=techniques(data),cards=w.findAll(w.ui,'pc-tech-rank'),group=w.find(w.ui,'pc-tech-display-modes');
 assert.equal(cards.length,4);assert.ok(group);assert.deepEqual(group.children.map(x=>x.textContent),['Tout','Acquis','Meilleur']);
 assert.equal(group.children[0].getAttribute('aria-pressed'),'true');assert.ok(cards.every(x=>x.hidden!==true));
 group.children[1].click();assert.equal(data[0].techniques[0].affichage,'acquis');
 assert.deepEqual(cards.map(x=>x.hidden===true),[false,false,true,true]);
 assert.equal(group.children[1].getAttribute('aria-pressed'),'true');assert.equal(group.children[0].getAttribute('aria-pressed'),'false');
 group.children[2].click();assert.equal(data[0].techniques[0].affichage,'meilleur');
 assert.deepEqual(cards.map(x=>x.hidden===true),[true,false,true,true]);
 group.children[0].click();assert.deepEqual(cards.map(x=>x.hidden===true),[false,false,false,false]);
 data[0].techniques[0].rang=0;group.children[2].click();assert.deepEqual(cards.map(x=>x.hidden===true),[true,true,true,true]);
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('.pc-tech-ranks-list > [hidden] { display: none !important; }'));
 assert.ok(css.includes('.pc-tech-display-modes { margin: 0; flex: 0 0 auto; }'));
});
test('Techniques : rangs acquis sans barre latérale et rangs non acquis assombris',()=>{
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('.pc-tech-rank:not(.acquired) { background: var(--stripe); color: var(--ink-3); }'));
 assert.ok(css.includes('.pc-tech-rank:not(.acquired) .pc-tech-rank-read,'));
 assert.ok(!css.includes('.pc-tech-rank.acquired { border-left: 2px solid var(--accent); }'));
 assert.ok(css.includes('border-radius: 0; padding: .2rem .18rem; box-sizing: border-box;'));
 assert.ok(css.includes('border-radius: 0; box-sizing: border-box;'));
});
test('Techniques : diviseurs alignés sur la typographie et la hauteur des lignes Arts/Techniques',()=>{
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('padding: .12rem .18rem; border: 0; background: transparent;\n  color: var(--ink-2); font: inherit; font-size: .66rem; line-height: normal;'));
 assert.ok(css.includes('font-size: .66rem; line-height: normal; font-weight: 800;'));
 assert.ok(css.includes('padding: .1rem .15rem; border: 0; border-bottom: 1px solid var(--line-2);'));
 assert.ok(css.includes('.pc-tech-divider-del { flex: 0 0 auto; padding: .06rem .22rem; }'));
});
test('Techniques : valeurs XP et Rupture nulles identifiées sans supprimer leurs cases',()=>{ 
 const w=techniques([{id:'a',nom:'Art',techniques:[{id:'t',nom:'T',rang:0,rangs:[{id:'r',nom:'I',xp:0,rupture:0,desc:'',mode:'plain'}]}]}]);
 const rank=w.find(w.ui,'pc-tech-rank'),numbers=w.findAll(rank,'pc-tech-rank-number');assert.equal(numbers.length,2);
 assert.ok(numbers.every(n=>n.classList.contains('is-zero')));
 const css=fs.readFileSync(root+'docs/stylesheets/owd-fiche.css','utf8');
 assert.ok(css.includes('.pc-editable:not(.editing) .pc-tech-rank-number.is-zero { visibility: hidden; }'));
});
test('Techniques : une nouvelle technique et ses rangs se créent sans quotas artificiels',()=>{
 const w=techniques(),{ctx,ui}=w;
 const techPane=w.find(ui,'pc-tech-list-pane');w.enable(techPane);
 const addTech=(function seek(n){if(n.textContent==='+ Technique')return n;for(const c of n.children||[]){const r=seek(c);if(r)return r;}return null;})(ui);
 assert.ok(addTech);addTech.click();const art=ctx.state.techniques[0];assert.equal(art.techniques.length,2);assert.equal(art.techniques[1].affichage,'tout');
 w.enable(w.find(ui,'pc-tech-ranks-pane'));
 const addRank=(function seek(n){if(n.textContent==='+ Rang')return n;for(const c of n.children||[]){const r=seek(c);if(r)return r;}return null;})(ui);
 assert.ok(addRank);addRank.click();assert.equal(art.techniques[1].rangs.length,2);
 assert.equal(art.techniques[1].rangs[1].nom,'Rang 2');
});
test('Techniques : glisser vers un autre art conserve les rangs et leurs données, réordonner les arts',()=>{
 const w=techniques(),{ctx,ui}=w;
 w.enable(w.find(ui,'pc-tech-arts'));
 const addArt=w.findText(ui,'+ Art');assert.ok(addArt);addArt.click();
 const sourceArt=w.findText(ui,'À classer');assert.ok(sourceArt);sourceArt.click();
 w.enable(w.find(ui,'pc-tech-list-pane'));
 const techLabel=w.findText(ui,'Test');assert.ok(techLabel);const techRow=techLabel.parentNode,techGrip=techRow.children[0];
 const transfer={value:'',setData(type,value){this.value=value;},getData(){return this.value;}};
 w.fire(techGrip,'dragstart',{dataTransfer:transfer});
 const newArtLabel=w.findText(ui,'Nouvel art');assert.ok(newArtLabel);
 w.fire(newArtLabel.parentNode,'drop',{dataTransfer:transfer});
 assert.equal(ctx.state.techniques[1].techniques[0].id,'t');
 assert.equal(ctx.state.techniques[1].techniques[0].rangs[0].id,'r1');
 assert.equal(ctx.state.techniques[1].techniques[0].rangs[0].desc,'Description du rang');
 const movedArtLabel=w.findText(ui,'Nouvel art');const artGrip=movedArtLabel.parentNode.children[0];
 const firstArtLabel=w.findText(ui,'À classer');
 w.fire(artGrip,'dragstart',{dataTransfer:transfer});w.fire(firstArtLabel.parentNode,'drop',{dataTransfer:transfer});
 assert.equal(ctx.state.techniques[0].nom,'Nouvel art');
 assert.equal(ctx.state.techniques[0].techniques[0].id,'t');
});
test('Techniques : diviseurs nommés, repli des groupes et suppression sans toucher aux entrées',()=>{
 const data=[
  {id:'a1',nom:'Art premier',techniques:[
   {id:'t1',nom:'Technique première',rang:0,rangs:[{id:'r1',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]},
   {id:'dt',type:'divider',nom:'Techniques avancées',replie:false},
   {id:'t2',nom:'Technique masquée',rang:0,rangs:[{id:'r2',nom:'II',xp:2,rupture:2,desc:'',mode:'plain'}]}
  ]},
  {id:'da',type:'divider',nom:'Arts de combat',replie:false},
  {id:'a2',nom:'Art second',techniques:[]}
 ];
 const w=techniques(data),artsList=w.find(w.ui,'pc-tech-art-list'),techList=w.find(w.ui,'pc-technique-list');
 w.enable(w.find(w.ui,'pc-tech-arts'));w.enable(w.find(w.ui,'pc-tech-list-pane'));
 const dividerArt=w.find(artsList,'pc-tech-divider-art'),dividerTech=w.find(techList,'pc-tech-divider-technique');
 assert.ok(dividerArt);assert.ok(dividerTech);
 const nameArt=dividerArt.children[2];nameArt.value='Arts martiaux';w.fire(nameArt,'input');assert.equal(data[1].nom,'Arts martiaux');
 const artRows=w.findAll(artsList,'pc-tech-item');assert.equal(artRows.length,2);assert.equal(artRows[1].hidden,false);
 dividerArt.children[1].click();assert.equal(data[1].replie,true);assert.equal(artRows[1].hidden,true);
 dividerArt.children[1].click();assert.equal(artRows[1].hidden,false);
 const techRows=w.findAll(techList,'pc-tech-item');assert.equal(techRows.length,2);assert.equal(techRows[1].hidden,false);
 dividerTech.children[1].click();assert.equal(data[0].techniques[1].replie,true);assert.equal(techRows[1].hidden,true);
 dividerTech.children[1].click();assert.equal(techRows[1].hidden,false);
 assert.ok(w.findText(artsList,'+ Diviseur')===null); // les actions d'ajout restent dans le pied du panneau
 assert.ok(w.findText(w.ui,'+ Diviseur'));
});
test('Techniques : les diviseurs se réorganisent par glisser-déposer sans déplacer leur contenu',()=>{
 const data=[
  {id:'a1',nom:'Art premier',techniques:[
   {id:'t1',nom:'Technique première',rang:0,rangs:[{id:'r1',nom:'I',xp:1,rupture:1,desc:'',mode:'plain'}]},
   {id:'dt',type:'divider',nom:'Groupe',replie:false},
   {id:'t2',nom:'Technique seconde',rang:0,rangs:[{id:'r2',nom:'II',xp:2,rupture:2,desc:'',mode:'plain'}]}
  ]},
  {id:'da',type:'divider',nom:'Groupe d’arts',replie:false},
  {id:'a2',nom:'Art second',techniques:[]}
 ];
 const w=techniques(data),transfer={value:'',setData(type,value){this.value=value;},getData(){return this.value;}};
 w.enable(w.find(w.ui,'pc-tech-arts'));w.enable(w.find(w.ui,'pc-tech-list-pane'));
 let artDivider=w.find(w.ui,'pc-tech-divider-art'),artList=w.find(w.ui,'pc-tech-art-list'),artFirst=w.findAll(artList,'pc-tech-item')[0];
 w.fire(artDivider.children[0],'dragstart',{dataTransfer:transfer});w.fire(artFirst,'drop',{dataTransfer:transfer});
 assert.deepEqual(data.map(x=>x.id),['da','a1','a2']);
 let techDivider=w.find(w.ui,'pc-tech-divider-technique'),techList=w.find(w.ui,'pc-technique-list'),techFirst=w.findAll(techList,'pc-tech-item')[0];
 w.fire(techDivider.children[0],'dragstart',{dataTransfer:transfer});w.fire(techFirst,'drop',{dataTransfer:transfer});
 assert.deepEqual(data[1].techniques.map(x=>x.id),['dt','t1','t2']);
 assert.equal(data[1].techniques[0].nom,'Groupe');assert.equal(data[1].techniques[2].rangs[0].id,'r2');
});
test('persistance : la munition zéro et les nouveaux contenus restent identiques après synchronisation',()=>{const before=M.blank();before.inv.objets=[weapon(),ammo()];const attrs=C.Compact.encode(before),session=new C.Compact.Session(attrs,before),w=attackContext(before.inv.objets);w.ctx.envoieAttaqueSimple({munition:'ammo'},before.inv.objets[0],def());session.capture(before);attrs.owd_ops_test={current:JSON.stringify({epoch:session.epoch,ops:Object.values(session.outgoing())})};const saved=C.Compact.read(attrs).state;assert.equal(saved.inv.objets.find(o=>o.ref==='ammo').qte,0);assert.deepEqual(saved.inv.objets.find(o=>o.ref==='ammo').munitionStats,before.inv.objets[1].munitionStats);});
test('MODs répartis, imprégnation primaire et fixe secondaire, sans arrondi intermédiaire',()=>{
 const it=weapon(),w=attackContext([it]);
 it.arme.degatsParType={physique:80,feu:20};it.arme.modsDegats=['Force'];
 w.ctx.state.combatOptions.attaques.impregnation='fire-imbue';
 assert.equal(w.ctx.degatsTypes({mult:1.2},'physique',false,it),'99 physique + 40 feu');
 assert.equal(w.ctx.degatsTypes({mult:1.2},'physique',true,it),'49 physique + 20 feu');
});
test('le multiplicateur de type précède le secondaire, le taux du personnage vient après',()=>{
 const it=weapon(),w=attackContext([it]);
 it.arme.degatsParType={physique:80,feu:20};
 w.ctx.combatMod=(k,t,d=0)=>t!=='feu'?d:({attaquesPrimaires:5,attaques:5,attaquesMultiplicateurs:1.2,tauxDegats:120}[k]??d);
 w.ctx.effetBonus=(k,t)=>k==='degats'&&t==='feu'?10:0;
 assert.equal(w.ctx.degatsTypes({mult:1.4},'physique',false,it),'112 physique + 58 feu');
});
test('munition primaire, imprégnation ciblée avec fixe secondaire et taux personnage',()=>{
 const it=weapon(),a=ammo(),w=attackContext([it,a]);
 w.ctx.effetsSources=()=>[{d:{ops:{impregnation:{pct:10,flat:4,type:'feu'}}},e:{cible:'w'}}];
 w.ctx.effetBonus=(k,t)=>k==='degats'&&t==='feu'?20:0;
 assert.equal(w.ctx.degatsTypes({mult:2},'physique',false,it,{munition:'ammo'}),'20 physique + 24 feu');
});
test('conversion des anciens dégâts par type conserve les fractions et les mods au rang ×6',()=>{
 const it=weapon(),w=attackContext([it]);it.arme.degats=300;it.arme.repartition={physique:80,feu:20};
 it.arme.modsDegats=['Force','Force','Force'];w.ctx.caracTotal=()=>100;
 assert.equal(w.ctx.degatsTypes({mult:6},'physique',false,it),'1728 physique + 432 feu');
 it.arme.degatsParType={physique:7.00001,feu:0.123456};
 const base=w.ctx.baseDegatsArme(it.arme);
 assert.equal(base.feu,0.123456);assert.equal(base.physique,7.00001);
});
test('attaque personnalisée liée : base et MODs de l’arme, multiplicateurs, munitions et coûts distincts',()=>{
 const it=weapon(),a=ammo(),w=attackContext([it,a]);
 it.arme.degatsParType={physique:30,feu:10};it.arme.modsDegats=['Force'];
 const entree={nom:'Tir ardent',munition:'ammo',personnalisee:{
  sousType:'arme',attaque:8,coutPv:4,coutPe:3,coutPm:2,degatsParType:{froid:999},
  primaire:8,primaires:{feu:4},mult:1.5,multiplicateurs:{feu:2},secondaire:4,secondaires:{feu:5}
 }};
 w.ctx.state.etat.pv=20;w.ctx.state.etat.pm=10;w.ctx.state.combatOptions.attaques.utiliseRessources=true;
 w.ctx.combatMod=(k,t,d=0)=>k==='tauxDegats'&&t==='feu'?120:d;
 assert.equal(w.ctx.degatsTypes(null,'feu',false,it,entree),'61 physique + 79 feu');
 w.ctx.envoieAttaqueSimple(entree,it,def());
 assert.equal(w.chats[0].champs[0][1],'61 physique + 79 feu');
 assert.equal(w.ctx.state.etat.pv,16);assert.equal(w.ctx.state.etat.pe,97);assert.equal(w.ctx.state.etat.pm,8);assert.equal(a.qte,0);
});
test('attaque personnalisée sans arme : bonus sur un nouveau type et multiplicateur à zéro',()=>{
 const w=attackContext([]);
 const perso={sousType:'contact',attaque:8,coutPe:0,mult:2,multiplicateurs:{physique:0},
  degatsParType:{physique:10},primaires:{feu:6},secondaires:{physique:3}};
 w.ctx.envoieAttaqueSimple({nom:'Onde',personnalisee:perso},{nom:'Onde',arme:perso},{types:['physique']});
 assert.equal(w.chats[0].champs[0][1],'13 physique + 12 feu');
 assert.equal(w.ctx.state.etat.pe,100);
});
test('cumul additif : +0,4 général, puis +0,2 ou −0,2 feu',()=>{
 const it=weapon(),w=attackContext([it]);
 it.arme.degatsParType={physique:10};it.arme.modsDegats=['Force'];w.ctx.caracTotal=()=>200;
 const a={sousType:'arme',mult:1.4,primaires:{feu:20},multiplicateurs:{feu:1.2}};
 const entree={personnalisee:a};
 assert.equal(w.ctx.degatsTypes(null,'physique',false,it,entree),'70 physique + 32 feu');
 a.multiplicateurs.feu=0.8;
 assert.equal(w.ctx.degatsTypes(null,'physique',false,it,entree),'70 physique + 24 feu');
 a.multiplicateurs.feu=-1;
 a.secondaires={feu:7};
 assert.equal(w.ctx.degatsTypes(null,'physique',false,it,entree),'70 physique + 7 feu');
});
test('attaque lente personnalisée : les coûts PV, PE et PM suivent le bouton commun',()=>{
 const w=attackContext([]);
 const perso={sousType:'contact',coutPv:2,coutPe:6,coutPm:3};
 const entree={personnalisee:perso}, it={arme:perso}, def={types:['physique']};
 w.ctx.state.etat.pv=20;w.ctx.state.etat.pm=10;
 const opts=w.ctx.state.combatOptions.attaques;
 opts.lente=true;opts.utiliseRessources=false;
 w.ctx.envoieAttaqueSimple(entree,it,def);
 assert.deepEqual(w.ctx.state.etat,{pv:20,pe:100,pm:10});
 opts.utiliseRessources=true;
 w.ctx.envoieAttaqueSimple(entree,it,def);
 assert.deepEqual(w.ctx.state.etat,{pv:18,pe:94,pm:7});
});
test('une ancienne attaque personnalisée garde le même type sur touche et passage',()=>{
 const w=attackContext([]);
 const perso={sousType:'distance',degats:20,touche:'feu',passage:'froid'};
 w.ctx.envoieAttaqueSimple({personnalisee:perso},{arme:perso},{types:['physique','froid']});
 assert.equal(w.chats[0].champs[0][1],'20 feu');
 assert.equal(w.chats[0].champs[1][1],'10 feu');
});
test('portée personnalisée : origine sélectionnable à distance et discrète sur l’aperçu vide',()=>{
 const w=attackContext([]);
 vm.runInContext(attack.slice(attack.indexOf('    var HX_NS'),attack.indexOf('    // ---------- carré de garde')),w.ctx);
 const trajet='soi:frappe>1:passe>3:frappe';
 function svg() {
  return {attrs:{},children:[],setAttribute(k,v){this.attrs[k]=String(v);},appendChild(n){this.children.push(n);}};
 }
 w.ctx.document={createElementNS:svg};
 const centre = carte => carte.children.find(n=>n.attrs['data-q']==='0'&&n.attrs['data-r']==='0');
 assert.ok(centre(w.ctx.carteHex('',0,false,1,true,true)));
 assert.equal(centre(w.ctx.carteHex('',0,false,1,true)),undefined);
 assert.equal(centre(w.ctx.carteHex(trajet,0,false,3,true)).attrs.class,'hx-frappe');
 const entree={personnalisee:{sousType:'arme'}};
 assert.equal(w.ctx.attaqueADistance(entree,{categorie:'Armes à rechargement à une main'}),true);
 assert.equal(w.ctx.attaqueADistance(entree,{categorie:'Armes à 1 case'}),false);
});
test('les réglages par attaque transitent dans le bloc de synchronisation existant',()=>{
 const source=M.blank();
 source.combatOptions.attaques.utiliseRessources=true;
 source.attaques=[{id:'a',arme:'arc',personnalisee:{sousType:'arme',coutPv:2,coutPe:0,coutPm:4,
  primaire:-2,primaires:{feu:1.25},mult:0,multiplicateurs:{eclair:1.2},secondaire:3,secondaires:{froid:2}}}];
 const copie=C.Compact.read(C.Compact.encode(source)).state;
 assert.deepEqual(copie.attaques,source.attaques);assert.equal(copie.combatOptions.attaques.utiliseRessources,true);
});
test('imprégnation : synchronisée dans le bloc combat existant',()=>{const before=M.blank(),after=C.copy(before);after.combatOptions.attaques.impregnation='infuse-mana';const attrs=C.Compact.encode(after),saved=C.Compact.read(attrs).state;assert.equal(saved.combatOptions.attaques.impregnation,'infuse-mana');assert.equal(Object.keys(attrs).length,Object.keys(C.Compact.encode(before)).length);});
console.log(n+' scénarios Techniques, consommation et munitions validés.');
