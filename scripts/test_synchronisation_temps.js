'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),M=require('../docs/javascripts/owd-attr-map.js'),D=require('../docs/javascripts/owd-monde-data.js');
function moteur(folder=root){
 const ctx={console,document:{currentScript:null,readyState:'complete',addEventListener(){},documentElement:{},querySelector(){return null},getElementById(){return null}},__owdSimulationOnly:true,__owdLocalStorage:{getItem(){return null},setItem(){},removeItem(){}},__owdChat(){},setTimeout,clearTimeout,URL,TextEncoder,TextDecoder,crypto:global.crypto,performance,location:{href:'http://local/javascripts/owd-fiche.js'}};ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
 for(const n of ['owd-inventaire-data.js','owd-sync.js','owd-meteo.js','owd-monde-data.js','owd-fiche.js'])vm.runInContext(fs.readFileSync(path.join(folder,'docs/javascripts',n),'utf8'),ctx,{filename:n});
 return ctx.Owd.__simuleTemps;
}
const data=JSON.parse(fs.readFileSync(path.join(root,'site/owd-creation.json'),'utf8'));
const initial=M.blank();Object.keys(initial.caracs).forEach(k=>initial.caracs[k]=20);initial.caracs.Chance=100;initial.etat.pc=0;
function monde(n,temp=20){return D.publierTemps({v:1,temperature:temp,temperatureAuto:false,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:0,minutes:0,secondes:0}},'Voyage','',n);}
function plan(w,...a){return {[w.publications[0].id]:a.map(([secondes,effort,rayonsSoleil])=>({type:'temps',secondes,effort,rayonsSoleil}))};}
const plain=x=>JSON.parse(JSON.stringify(x));
const sim=moteur(),w=monde(86400),p=plan(w,[86400,'repos',true]);
let rows=D.lireConditions(w.publications[0]),day=rows.reduce((n,r,i)=>n+(r.soleil.jour?(i+1<rows.length?rows[i+1].t:w.publications[0].fin)-r.t:0),0);
let t=performance.now(),a=sim(initial,data,w,p,false);console.log('24 h, PC',a.apres.pc.valeur,'soleil',day/3600,'hr; ms',Math.round(performance.now()-t));assert.equal(a.complet,true);assert.ok(Math.abs(a.apres.pc.valeur-5*day/28800)<1e-5);assert.equal(a.state.rayonsSoleil,false);
let b=sim(initial,data,w,plan(w,[86400,'repos',false]),false);assert.equal(b.apres.pc.valeur,0);
let split=plan(w,[12*3600,'repos',true],[12*3600,'repos',false]);sim(initial,data,w,split,false);
split=plan(w,[12*3600,'repos',true],[12*3600,'sommeil',false]);const cached=plain(sim(initial,data,w,split,false)),fresh=plain(moteur()(initial,data,w,split,false));assert.deepEqual(cached,fresh);console.log('OK préfixe mémorisé strictement identique au recalcul complet');
const long=monde(28*86400,10),lp=plan(long,[28*86400,'repos',true]);t=performance.now();let r=sim(initial,data,long,lp,false);assert.equal(r.complet,true);assert.equal(r.cible,28*86400);assert.equal(r.apres.pc.valeur,r.apres.pc.max);console.log('28 jours, ms',Math.round(performance.now()-t));
if(process.env.OWD_OLD){
 const old=moteur(process.env.OWD_OLD),w6=monde(6*3600,12),p6=plan(w6,[21600,'repos',false]);t=performance.now();const previous=old(initial,data,w6,p6,false);console.log('ancien 6h ms',Math.round(performance.now()-t));t=performance.now();const current=sim(initial,data,w6,p6,false);console.log('nouveau 6h ms',Math.round(performance.now()-t));
 for(const k of Object.keys(previous.apres)){assert.ok(Math.abs(previous.apres[k].valeur-current.apres[k].valeur)<0.001,k+' valeur');assert.equal(previous.apres[k].max,current.apres[k].max);}
 console.log('OK comparaison, valeurs et maxima');
}

// Une exposition activée par le joueur ne traverse pas un lieu protégé.
for(const lieu of ['interieur','souterrain','ville','exterieur']){
 const place=D.publierTemps({v:1,temperature:20,temperatureAuto:false,temperatureLieu:lieu,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:0,minutes:0,secondes:0}},'Lieu','',86400);
 const result=sim(initial,data,place,plan(place,[86400,'repos',true]),false);
 assert.equal(result.complet,true);assert.ok(Math.abs(result.apres.pc.valeur-(['interieur','souterrain'].includes(lieu)?0:5*day/28800))<1e-5,lieu);
}
console.log('OK chance : soleil naturel dehors/ville et aucun rayon intérieur/souterrain.');
