'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const M=require('../docs/javascripts/owd-attr-map.js'),C=require('../docs/javascripts/owd-sync.js').Compact;
const catalogue=require('../docs/data/owd-boutique.json');
const rules=JSON.parse(cp.execFileSync(process.env.PYTHON||'python3',['-c',`import json
from pathlib import Path
from hooks.owd_creation import _temps,_effondrement
s=Path('docs/content/regles/base/capacites-physiques.md').read_text(encoding='utf8')
print(json.dumps(dict(temps=_temps(s),effondrement=_effondrement(s,[{'cle':k,'libelle':v} for k,v in [('pr','points de repos'),('ps','points de satiété'),('ph','points d’hydratation')]]))))`],{encoding:'utf8'}));
let count=0;const near=(a,b,tol=1.1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
function test(n,f){f();count++;console.log('OK '+n);}
function setup(native=false){
 const state=M.blank(),maxima={pv:100,pe:100,pm:100,pr:100,ps:100,ph:100,pi:100};let id=0,segments=0;
 state.etat={pv:40,pe:40,pm:40,pr:100,ps:100,ph:100,pi:100,expo:0,contenance:0};state.effort='repos';state.temperature=30;
 const temps=structuredClone(rules.temps);if(!native)temps.recuperations=[];
 const ctx={capFirst:s=>s,state,D:()=>({...catalogue,temps}),aClef:(o,k)=>Object.hasOwn(o,k),num:(x,d=0)=>x==null||!Number.isFinite(Number(x))?d:Number(x),snum:x=>Number(x)||0,pnum:x=>Math.max(0,Number(x)||0),clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),pub:(k,n)=>n,uid:()=>String(++id),effDef:()=>rules.effondrement,capDef:k=>({signe:k==='expo'}),equipementsPortes:()=>[],casePermise:()=>false,casesDe:()=>[],invType:()=>'',window:{},hooks:[],effondrementActif:null};
 vm.createContext(ctx);
 for(const f of ['socle/080-calculs-capacites.js','socle/100-calculs-climat.js','fiche/effets.js'])vm.runInContext(fs.readFileSync('src/fiche/'+f,'utf8'),ctx);
 let recup=fs.readFileSync('src/fiche/fiche/recuperation.js','utf8');vm.runInContext(recup,ctx);
 const refresh=fs.readFileSync('src/fiche/socle/150-refresh.js','utf8');vm.runInContext(refresh.slice(refresh.indexOf('  var effVu ='),refresh.indexOf('  var refreshEmpreintes')),ctx);
 Object.assign(ctx,{maxDe:k=>k==='pv'||k==='pe'?Math.floor(maxima[k]*(1-(k==='pv'?0.05:0.1)*ctx.effondrement())):maxima[k],expoMax:()=>100,confort:()=>({bas:28,haut:32}),poidsPorte:()=>0,charge:()=>100,contenancePrise:()=>state.etat.contenance,contenance:()=>40,lireCap:()=>({}),chaine:(l,v)=>v,effetBonusOriginal:ctx.effetBonus});
 const orig=ctx.prochainStopTemps;ctx.prochainStopTemps=(...a)=>{segments++;assert.ok(segments<100000,'Boucle du solveur');return orig(...a);};
 function add(level,reserve='pv',duration=1e9){const r={id:'custom'+(++id),nom:'Test',perso:true,reserve,niveau:level,actif:true,type:'2h',temps:duration/7200,resteSecondes:duration};ctx.recupCoffre(true).ajouts=(ctx.recupCoffre(false).ajouts||[]).concat(r);return r;}
 function effect(name,duration){return ctx.appliqueEffet(catalogue.effets.find(d=>d.nom===name).id,'Test','',duration);}
 return {ctx,state,maxima,add,effect,segments:()=>segments,advance:s=>ctx.avancerSecondes(s),value:k=>ctx.courant(k)};
}
test('5 / 8 h : round, heure et 9 621 rounds, six décimales',()=>{
 for(const [s,gain] of [[3,0.000521],[3600,0.625],[28863,5.010938]]){const w=setup();w.add(1);w.advance(s);near(w.value('pv'),40+gain);assert.equal(w.segments(),1,'Pas de simulation par round');}
});
test('les taux immédiats ne modifient pas les récupérations',()=>{
 const a=setup(true),b=setup(true);
 b.state.modData.reservesVitales={pv:-100,pe:-100,pm:-100,gain_pv:100,gain_pe:100,gain_pm:100};
 for(const w of [a,b]){w.add(-5,'pv');w.effect('Récupération (Eau) PE I',1800);w.advance(3600);}
 for(const k of ['pv','pe','pm'])near(a.value(k),b.value(k));
});
test('20 / 8 h : 5 en deux heures sans changer le niveau 4',()=>{const w=setup();w.add(4,'pv',7200);w.advance(14400);assert.equal(w.value('pv'),45);assert.equal(w.ctx.recupAjoutsModule(false).length,0);});
test('fin d’effet à la seconde 1 801 : segment fractionnaire acquis puis arrêt',()=>{const w=setup();w.effect('Récupération (Eau) PE I',1801);w.advance(3600);near(w.value('pe'),40+1801/60);assert.equal(w.state.effetsActifs.length,0);assert.equal(w.segments(),2);});
test('gains et pertes simultanés au maximum : bilan appliqué avant plafonnement',()=>{const w=setup();w.state.etat.pv=null;w.add(5);w.add(-6);w.advance(3600);assert.equal(w.value('pv'),95);});
test('aucun crédit caché au maximum ou sous zéro, perte stoppée à zéro',()=>{
 const w=setup();w.state.etat.pv=99;w.add(5,'pv',7200);w.advance(7200);assert.equal(w.value('pv'),100);w.state.etat.pv=90;w.advance(3600);assert.equal(w.value('pv'),90);
 const v=setup();v.state.etat.pv=1;v.add(-5);v.advance(7200);assert.equal(v.value('pv'),0);
});
test('sauvegarde compacte, rechargement et dépense conservent la fraction',()=>{const w=setup();w.add(1);w.advance(3600);const attrs=C.encode(w.state),s=C.read(attrs).state;assert.equal(s.etat.pv,40.625);const z=setup();Object.assign(z.state,s);z.ctx.bougeReserve('pv',-3);z.advance(3600);assert.equal(z.value('pv'),38.25);});
test('fin de deux effets au même instant : pas de double application',()=>{const w=setup();w.add(5,'pv',1800);w.add(6,'pv',1800);w.advance(3600);assert.equal(w.value('pv'),47.5);assert.equal(w.segments(),2);});
test('franchissement PR : nouvelle récupération PM et nouveau maximum PE immédiatement',()=>{
 const w=setup();w.state.etat.pr=91;w.add(-6,'pr');w.ctx.recupCoffre(true).niveaux={};
 // PM naturel (bonus de repos) sans les autres consommations natives.
 w.ctx.recupListeTemps=()=>w.ctx.recupAjoutsNormalisesModule().concat([{id:'pm:repos',reserve:'pm',niveau:0,categorie:'naturelle',condition:'toujours'}]);
 w.advance(3600);near(w.value('pr'),81);near(w.value('pm'),40+0.9*5/28800*3600);assert.equal(w.ctx.effPartie('pr'),1);assert.equal(w.ctx.maxDe('pe'),90);
});
test('PR en hausse : quitter exactement un seuil reprend le bon niveau naturel',()=>{
 const w=setup();w.state.etat.pr=80;w.add(6,'pr');w.ctx.recupListeTemps=()=>w.ctx.recupAjoutsNormalisesModule().concat([{id:'pm:repos',reserve:'pm',niveau:0,categorie:'naturelle',condition:'toujours'}]);
 w.advance(3600);assert.equal(w.value('pr'),90);near(w.value('pm'),40.625);assert.equal(w.ctx.effPartie('pr'),1);
});
test('événement à temps fractionnaire : une avance égale plusieurs segments sans arrondi intermédiaire',()=>{
 const a=setup(),b=setup();for(const w of [a,b]){w.state.etat.pr=90.123456;w.add(-7,'pr');w.add(5,'pv');}
 a.advance(3600);for(let i=0;i<4;i++)b.advance(900);
 for(const k of ['pv','pr'])near(a.value(k),b.value(k),2e-6);near(a.ctx.horlogeVersSecondes(),3600);assert.ok(a.segments()<10);
});
test('exposition, digestion, alcool et effets simultanés : mêmes résultats en long et court',()=>{
 const a=setup(true),b=setup(true);for(const w of [a,b]){w.state.etat.expo=30;w.state.etat.contenance=43;w.state.effAlcool=2;w.effect('Récupération (Nourriture) PV I',1800);}
 a.advance(7200);for(let i=0;i<24;i++)b.advance(300);
 for(const k of ['pv','pe','pm','pr','ps','ph','expo','contenance'])near(a.value(k)||a.state.etat[k],b.value(k)||b.state.etat[k],2e-5);
 assert.equal(a.state.effAlcool,b.state.effAlcool);assert.ok(a.segments()<100);
});
test('protection thermique expirant sur une échéance : ancien climat jusqu’à cet instant',()=>{
 const w=setup();w.state.temperature=42;w.ctx.paliersClimat=()=>w.state.effetsActifs.length?0:4;w.effect('Protection contre la chaleur (Eau)',600);w.advance(600);assert.equal(w.state.etat.expo,0);w.advance(600);assert.equal(w.state.etat.expo,4);
});
test('recul exact restaure fractions, effets et horloges',()=>{const w=setup(true);w.effect('Récupération (Nourriture) PV I');const before=JSON.stringify(w.ctx.photoTemps());w.advance(28863);w.ctx.reculerSecondes(28863);assert.equal(JSON.stringify(w.ctx.photoTemps()),before);});
test('migration des anciens compteurs sans perte ni double gain',()=>{
 const w=setup();const r=w.add(1);const e=w.ctx.recupEtatTemps(r);w.ctx.recupCoffre(true).suivi={[r.id]:{secondes:3600,signature:w.ctx.recupSignatureTemps(r,e)}};w.ctx.recupSynchroniseSuivi();assert.equal(w.value('pv'),40.625);w.ctx.recupSynchroniseSuivi();assert.equal(w.value('pv'),40.625);
 w.effect('Récupération (Eau) PE I');w.state.effetsActifs[0].suivi=30;w.ctx.recupSynchroniseSuivi();assert.equal(w.value('pe'),40.5);w.ctx.recupSynchroniseSuivi();assert.equal(w.value('pe'),40.5);
});
test('accélérer un gain manuel applique sa fraction et expire uniquement sa source',()=>{
 const w=setup(), cible=w.add(4,'pv',3600), autre=w.add(4,'pv',7200);
 const effet=w.effect('Récupération (Eau) PE I',900);
 const etatAvant=JSON.stringify(w.state.horloge);
 assert.equal(w.ctx.recupAccelereModule(cible),true);
 near(w.value('pv'),42.5);
 assert.equal(autre.resteSecondes,7200);
 assert.equal(w.state.effetsActifs[0].reste,900);
 assert.ok(effet);
 assert.equal(JSON.stringify(w.state.horloge),etatAvant);
 assert.equal(w.ctx.recupAccelereModule(cible),false);
});
test('accélérer une perte s’arrête à zéro, sans déplacer l’horloge',()=>{
 const w=setup();w.state.etat.pv=1;
 assert.equal(w.ctx.recupAccelereModule(w.add(-5,'pv',7200)),true);
 assert.equal(w.value('pv'),0);
 assert.equal(w.ctx.horlogeVersSecondes(),0);
});
test('accélérer un effet digestif utilise son débit réel et laisse les autres durées',()=>{
 const w=setup(), autre=w.add(4,'pe',7200);
 w.effect('Récupération (Eau) PE I',1801);
 w.state.effetsActifs[0].categorie='digestive';
 w.state.effetsActifs[0].facteur=.5;
 const cible=w.ctx.recupListeModule().find(r=>r.effetActif);
 assert.equal(cible.categorie,'digestive');
 assert.equal(w.ctx.recupAccelereModule(cible),true);
 near(w.value('pe'),40+1801/120);
 assert.equal(w.state.effetsActifs.length,0);
 assert.equal(autre.resteSecondes,7200);
 assert.equal(w.ctx.horlogeVersSecondes(),0);
});
test('une récupération suspendue garde sa durée et une permanente ne s’épuise pas',()=>{
 const w=setup(), pause=w.add(4,'pv',3600), permanente=w.add(4,'pe',3600);
 pause.actif=false;permanente.permanente=true;
 assert.equal(w.ctx.recupAccelereModule(pause),false);
 assert.equal(w.ctx.recupAccelereModule(permanente),false);
 w.advance(7200);
 assert.equal(pause.resteSecondes,3600);
 assert.equal(w.value('pv'),40);
 assert.equal(w.value('pe'),45);
 assert.ok(w.ctx.recupAjoutsModule(false).includes(permanente));
 pause.actif=true;
 assert.equal(w.ctx.recupAccelereModule(pause),true);
 near(w.value('pv'),42.5);
});
test('l’ordre d’une réserve inclut les sources masquées et survit à la sauvegarde',()=>{
 const w=setup(true);
 const [naturelle]=w.ctx.recupListeModule().filter(r=>r.reserve==='pv');
 const a=w.add(4,'pv',3600), b=w.add(5,'pv',7200);
 assert.equal(w.ctx.recupDeplaceModule(b,naturelle,true),true);
 assert.equal(w.ctx.recupDeplaceModule(a,{id:'autre',reserve:'pe'},true),false);
 const restored=C.read(C.encode(w.state)).state;
 const z=setup(true);
 Object.assign(z.state,restored);
 const groupe=z.ctx.recupListeModule().filter(r=>r.reserve==='pv');
 const ordre=z.ctx.recupOrdreGroupeModule('pv',groupe);
 assert.equal(ordre[0].id,b.id);
 assert.equal(ordre[1].id,naturelle.id);
});
test('anciens sélecteurs de durée convertis sans déplacer leur échéance',()=>{
 const {ctx}=setup();
 for(const [old,type,multiplier,scale] of [['10m','minute',10,60],['1h','heure',1,3600],['2h','heure',2,3600],['8h','heure',8,3600]]){
   const legacy=ctx.recupNormaliseAjoutModule({type:old,temps:2});
   assert.equal(legacy.type,type);
   assert.equal(legacy.temps,2*multiplier);
   assert.equal(legacy.resteSecondes,2*multiplier*scale);
   const ongoing=ctx.recupNormaliseAjoutModule({type:old,temps:2,resteSecondes:127});
   ctx.recupNormaliseAjoutModule(ongoing);
   assert.equal(ongoing.temps,2*multiplier);
   assert.equal(ongoing.resteSecondes,127);
 }
});
test('durées simples et retour au niveau de base des récupérations naturelles',()=>{
 const {ctx}=setup(true);
 const units=ctx.RECUP_DUREES.map(d=>d.cle).join(',');
 assert.equal(units,'round,minute,heure,jour,semaine,mois,annee');
 for(const [type,temps,seconds] of [['minute',30,1800],['semaine',1,7*86400],['mois',1,28*86400],['annee',1,336*86400]]){
   const r={type,temps};
   ctx.recupResetDureeModule(r);
   assert.equal(r.resteSecondes,seconds);
 }
 const r=ctx.recupsListe()[0], base=ctx.recupNiveauRegle(r);
 const autre=ctx.recupsListe()[1];
 ctx.ecritRecupNiveau(autre,9);
 ctx.ecritRecupNiveau(r,base===5?6:5);
 assert.notEqual(ctx.recupNiveauBase(r),base);
 ctx.ecritRecupNiveau(r,base);
 assert.equal(ctx.recupNiveauBase(r),base);
 assert.equal(ctx.recupNiveauBase(autre),9);
});
test('la digestion accélérée libère la contenance et applique seulement les récupérations digestives actives',()=>{
 const w=setup();
 vm.runInContext(fs.readFileSync('src/fiche/fiche/contenance.js','utf8'),w.ctx);
 w.ctx.refresh=()=>{};
 w.state.etat.contenance=4;w.state.horlogeDigestion.minutes=1;
 w.effect('Récupération (Eau) PE I',900);
 w.state.effetsActifs[0].categorie='digestive';
 const r=w.add(4,'pv',3600);r.categorie='digestive';
 const pause=w.add(4,'pm',3600);pause.categorie='digestive';pause.actif=false;
 const autre=w.add(4,'pm',3600);
 assert.equal(w.ctx.accelereDigestion(),true);
 assert.equal(w.state.etat.contenance,0);
 assert.equal(w.ctx.secondesHorlogeProcessus('horlogeDigestion'),0);
 near(w.value('pv'),42.5);near(w.value('pe'),55);near(w.value('pm'),40);
 assert.equal(w.state.effetsActifs.length,0);
 assert.equal(pause.resteSecondes,3600);assert.equal(autre.resteSecondes,3600);
 assert.equal(w.ctx.horlogeVersSecondes(),0);
 assert.equal(w.ctx.accelereDigestion(),false);
});


// La vraie relecture de la fiche doit garder les valeurs journalisées, sans
// tronquer les réserves ni les fractions de seconde atteintes par le solveur.
test('Ctrl-Z/Ctrl-Y du temps après normalisation, puis publication',()=>{
 const w=setup(true);w.state.etat.pc=null;w.state.etat.rupture=null;
 w.ctx.recupSynchroniseSuivi();w.ctx.suitEffondrement();
 const initial=C.copy(w.state),attrs=C.encode(initial),session=new C.Session(attrs,initial,Date.now,{id:'temps',actor:{id:'p1'}});
 w.advance(3);const after=C.copy(w.state);session.capture(after);
 const normalization=fs.readFileSync('src/fiche/socle/060-etat-normalise.js','utf8');
 const h=normalization.slice(normalization.indexOf('    function normaliseHorloge('),normalization.indexOf('    s.argent ='));
 const r=normalization.slice(normalization.indexOf('    ["pv", "pe", "pm", "pi", "pr", "ps", "ph", "pc", "rupture"].forEach'),normalization.indexOf('    // expo et contenance'));
 const reloaded=C.copy(after);vm.runInNewContext(h+r,{s:reloaded,clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});
 assert.deepEqual(C.copy(reloaded),after);
 const fraction=C.copy(after);fraction.horloge.secondes=3.125;fraction.horlogeExposition.secondes=0.75;
 vm.runInNewContext(h,{s:fraction});assert.equal(fraction.horloge.secondes,3.125);assert.equal(fraction.horlogeExposition.secondes,0.75);
 function publish(){attrs[C.PREFIX+'temps']={current:JSON.stringify({epoch:session.epoch,ops:C.read(attrs).ops.concat(Object.values(session.outgoing()))})};const result=C.read(attrs);session.receive(attrs);return result;}
 let result=publish(),plan=C.historyPlan(reloaded,result.ops,'p1',false,result.conflicts);
 assert.deepEqual(plan.state,initial);
 const intent=p=>({history:p.history,absolute:Object.fromEntries(Object.keys(C.flatten(p.state)).map(k=>[k,true]))});
 session.capture(plan.state,intent(plan));result=publish();assert.deepEqual(result.conflicts,[]);
 plan=C.historyPlan(result.state,result.ops,'p1',true,result.conflicts);session.capture(plan.state,intent(plan));result=publish();assert.deepEqual(result.state,after);
});
test('la relecture des effets et récupérations garde durées et facteurs fractionnaires',()=>{
 const w=setup();w.ctx.num=(v,d)=>{const n=parseInt(v,10);return Number.isNaN(n)?d:n;};
 w.effect('Récupération (Eau) PE I',0.5);const e=w.state.effetsActifs[0];e.facteur=0.25;
 const before=C.copy(e);w.ctx.effetsNormalise(w.state);
 assert.equal(w.state.effetsActifs[0].reste,0.5);assert.equal(w.state.effetsActifs[0].facteur,0.25);
 assert.equal(before.facteur,0.25);
 const custom=w.add(4);custom.type='heure';custom.temps=0.125;
 w.ctx.recupNormaliseAjoutModule(custom);assert.equal(custom.temps,0.125);
});

test('PC : niveau 1, interruption des rayons et reprise sans perte',()=>{
 const w=setup(true);w.maxima.pc=100;w.state.etat.pc=0;w.state.rayonsSoleil=false;
 w.advance(8*3600);near(w.value('pc'),0);
 w.state.rayonsSoleil=true;w.advance(4*3600);near(w.value('pc'),2.5);
 w.state.rayonsSoleil=false;w.advance(4*3600);near(w.value('pc'),2.5);
 w.state.rayonsSoleil=true;w.advance(4*3600);near(w.value('pc'),5);
});
test('plafond d’exposition : pas de ticks inutiles, reprise des variations dans les deux sens',()=>{
 const w=setup();w.state.temperature=100;w.state.etat.expo=100;
 w.advance(28*86400);near(w.state.etat.expo,100);assert.ok(w.segments()<10);
 w.state.temperature=30;w.advance(600);near(w.state.etat.expo,99);
 w.state.temperature=100;w.advance(600);near(w.state.etat.expo,100);
 w.state.temperature=-100;w.advance(600);assert.ok(w.state.etat.expo<100);
});
test('digestion groupée : même état et mêmes seuils que les ticks successifs',()=>{
 const a=setup(),b=setup();a.state.etat.contenance=b.state.etat.contenance=60;
 a.advance(60*600);for(let i=0;i<60;i++)b.advance(600);
 assert.deepEqual(a.state.etat,b.state.etat);assert.deepEqual(a.state.horlogeDigestion,b.state.horlogeDigestion);assert.ok(a.segments()<b.segments());
});
console.log(count+' scénarios de récupération progressive validés.');
