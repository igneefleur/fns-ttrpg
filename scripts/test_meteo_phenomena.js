'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../docs/javascripts/owd-meteo.js'),P=M.phenomena,D=require('../docs/javascripts/owd-monde-data.js');
const neutral={sky:'partly',wind:'none',rain:'none',snow:'none',hail:'none',fog:'none',thunder:'none'};
// Valeurs attendues issues de la discussion, indépendantes du code de règles.
const expected={sky:{clear:[2,-2],partly:[0,0],covered:[-2,2]},wind:{none:[0,0],light:[-2,-2],strong:[-5,-5]},
 rain:{none:[0,0],light:[-1,-1],heavy:[-3,-3]},snow:{none:[0,0],light:[-1,-1],heavy:[-3,-3]},hail:{none:[0,0],light:[-1,-1],heavy:[-3,-3]},fog:{none:[0,0],present:[-4,-4]},thunder:{none:[0,0],present:[0,0]}};
let cases=0;
for(const [category,values] of Object.entries(expected))for(const [id,pair] of Object.entries(values))for(const [i,isDay] of [true,false].entries()){
 const selection={...neutral,[category]:id};
 assert.equal(P.evaluate(selection,isDay).reduce((s,c)=>s+c.modifier,0),pair[i]);
 for(const c of P.evaluate(selection,isDay)){
  const name=P.iconName(c.category,c.id,isDay);if(name)assert.match(P.icons[name],/^<svg/);
 }
 cases++;
}
const state={v:1,temperature:18,temperatureAuto:true,temperatureMode:'brut',dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0},meteoChoix:{sky:'covered',wind:'strong',rain:'heavy',snow:'none',hail:'none',fog:'present',thunder:'present'}};
const before=JSON.stringify(state),m=D.meteoMonde(state);
assert.equal(D.temperatureBase(state),16);assert.equal(m.phenomena.modifier,-14);assert.equal(m.temperature,2);assert.equal(D.temperatureMonde(state),2);
assert.equal(JSON.stringify(state),before);assert.ok(!('mouille' in state));
const night={...state,horloge:{...state.horloge,heures:0}};
assert.equal(D.temperatureMonde(night),-2); // 8 +2 -5 -3 -4, orage 0.
const manual={...state,temperatureAuto:false};assert.equal(D.temperatureMonde(manual),18);assert.equal(D.meteoMonde(manual).temperature,18);
assert.equal(D.meteoMonde({...manual,temperature:null}).temperature,null);
assert.equal(D.temperatureMonde({...state,horloge:{...state.horloge,minutes:59,secondes:59}}),2);
assert.throws(()=>D.validate({...state,meteoChoix:{wind:'tornado'}}));assert.throws(()=>P.validateChoices({other:'none'}));
// Les catégories fortes remplacent les légères ; le ciel et le vent ne sont
// jamais repris implicitement par les précipitations, le brouillard ou l'orage.
for(const sky of Object.keys(expected.sky))for(const wind of Object.keys(expected.wind))for(const rain of Object.keys(expected.rain))for(const snow of Object.keys(expected.snow))for(const hail of Object.keys(expected.hail))for(const fog of Object.keys(expected.fog))for(const thunder of Object.keys(expected.thunder)){
 const s={sky,wind,rain,snow,hail,fog,thunder};
 for(const [i,day] of [true,false].entries())assert.equal(P.evaluate(s,day).reduce((n,c)=>n+c.modifier,0),Object.entries(s).reduce((n,[k,v])=>n+expected[k][v][i],0));
 cases++;
}
// Les événements auto peuvent inclure orage et grêle, sans toucher aux tirages
// de volume, température de référence, humidité ou vent du moteur régional.
let storms=0,hail=0;
const engine=M.getRegionEngine('chersonese','test-phenomenes');
for(let d=0;d<336*4;d++)for(let h=0;h<24;h++){
 const raw=engine.getHourly(138096+d,h,18),snapshot=JSON.stringify(raw),a=P.describe(raw,h>=8&&h<20),b=P.describe(raw,h>=8&&h<20);
 assert.deepEqual(a,b);assert.equal(JSON.stringify(raw),snapshot);
 if(a.selection.thunder==='present')storms++;
 if(a.selection.hail!=='none')hail++;
}
assert.ok(storms>0);assert.ok(hail>0);
// Round-trip collaboratif et modification simultanée de deux catégories.
const C=D.sync,attrs={[C.BASE]:{current:JSON.stringify({format:1,state}),max:''}},a=new C.Session(attrs,state),b=new C.Session(attrs,state);
a.capture({...state,meteoChoix:{...state.meteoChoix,wind:'light'}});b.capture({...state,meteoChoix:{...state.meteoChoix,snow:'heavy'}});
Object.assign(attrs,a.outgoing(),b.outgoing());
const restored=D.read(attrs);assert.equal(restored.meteoChoix.wind,'light');assert.equal(restored.meteoChoix.snow,'heavy');
// Navigateur et fiche fermée : même moteur final, sans dépendance au panneau.
const context={window:{},console};vm.createContext(context);
for(const file of ['owd-sync.js','owd-meteo.js','owd-monde-data.js'])vm.runInContext(fs.readFileSync('docs/javascripts/'+file,'utf8'),context);
assert.equal(context.window.OwdMondeData.temperatureMonde(state),2);
const manifest=JSON.parse(fs.readFileSync('docs/owd-manifeste.json'));
assert.ok(manifest.amorce.findIndex(f=>f.startsWith('javascripts/owd-meteo.js'))<manifest.amorce.findIndex(f=>f.startsWith('javascripts/owd-monde-data.js')));
console.log(`OK phénomènes : ${cases} cas, cumuls, jour/nuit, icônes locales, aucune mutation/Mouillé, manuel, persistance, concurrence, navigateur, ${storms} créneaux orageux et ${hail} de grêle.`);
