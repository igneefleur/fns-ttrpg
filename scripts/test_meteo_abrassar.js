'use strict';
const assert=require('node:assert/strict'),M=require('../docs/javascripts/owd-meteo.js'),D=require('../docs/javascripts/owd-monde-data.js'),P=M.phenomena;
const profile=M.profiles.abrassar,refs=[[34,12,.03,4,.18,.10,24],[42,18,.01,7,.12,.05,20],[36,14,.04,5,.20,.12,18],[26,10,.07,3,.27,.15,15]];
const state={v:1,temperature:0,temperatureAuto:true,temperatureRegion:'abrassar',dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0}};
for(let i=0;i<4;i++){
 const s={...state,horloge:{...state.horloge,jours:1+84*i}},c=D.climat(s),r=refs[i],p=profile.seasons[i];
 assert.deepEqual([c.jour,c.nuit,p.reference.wetDayFractionNormalRegime,p.reference.precipitationMeanMmPerWetDay,p.values['humidity.dry'],p.values['cloud.dry'],p.values['wind.speed']],r);
}
assert.deepEqual(P.sandstormChance,[.25,.20,.10,.05]);
// Trouver des tirages reproductibles en-dessous/au-dessus de chaque chance, sans dépendre de la météo aléatoire du profil.
for(let season=0;season<4;season++){
 const day=season*84+42,hour=12,slot=Math.floor((day*24+hour)/6),roll=seed=>M.core.rng.uniform(M.core.rng.drawKey(seed,'abrassar',slot,'owd-events/1/sandstorm'));
 let yes,no;for(let i=0;i<1000&&(!yes||!no);i++){const seed='sable-'+i;if(roll(seed)<P.sandstormChance[season])yes=seed;else no=seed;}
 assert.ok(yes&&no);
 const raw={regionId:'abrassar',dayOrdinal:day,hour,temperature:34,humidity:.15,cloudCover:.1,precipitation:{active:false,type:'none',amountMm:0,rateMmH:0},conditions:[],wind:{speedKph:30},provenance:{seed:yes}};
 for(const [speed,expected] of [[29.999,'none'],[30,'light'],[49.999,'light'],[50,'strong'],[69.999,'strong'],[70,'violent']]){
  const r={...raw,wind:{speedKph:speed}},before=JSON.stringify(r),a=P.describe(r,true);
  assert.equal(a.selection.sandstorm,expected);assert.equal(JSON.stringify(r),before);
  assert.equal(P.describe({...r,hour:17},true).selection.sandstorm,expected);
  if(expected!=='none'){assert.equal(a.selection.wind,'strong');assert.equal(a.components.find(c=>c.category==='sandstorm').modifier,0);assert.equal(a.components.find(c=>c.category==='sandstorm').icon,'sandstorm');assert.equal(a.modifier,-3);}
 }
 assert.equal(P.classify({...raw,provenance:{seed:no}}).sandstorm,'none');
 assert.equal(P.classify({...raw,humidity:.3}).sandstorm,'none');
 assert.equal(P.classify({...raw,precipitation:{active:true,type:'rain',rateMmH:1}}).sandstorm,'none');
 assert.equal(P.classify({...raw,regionId:'chersonese'},{sandstorm:'violent'}).sandstorm,'none');
 assert.equal(P.classify(raw,{sandstorm:'none'}).sandstorm,'none');assert.equal(P.classify(raw,{wind:'none'}).sandstorm,'none');
}
assert.match(P.icons.sandstorm,/^<svg/);assert.match(P.icons.sandstorm,/<path/);
for(const [type,cap,lo,hi] of [['light',1,30,50],['strong',.3,50,70],['violent',.05,70,Infinity]]){
 const s={...state,meteoChoix:{sandstorm:type,sky:'partly',wind:'none',rain:'heavy',thunder:'present'}},m=D.meteoMonde(s);
 assert.equal(m.temperature,29);assert.equal(m.phenomena.selection.wind,'strong');assert.equal(m.phenomena.selection.rain,'none');assert.equal(m.phenomena.selection.thunder,'none');assert.equal(m.precipitation.active,false);
 assert.ok(m.wind.speedKph>=lo&&m.wind.speedKph<hi);assert.ok(m.visibilityKm<=cap);assert.equal(m.phenomena.selection.sandstorm,type);
 assert.ok(D.previsions(s,'day',0).every(r=>r.report.phenomena.selection.sandstorm===type));
}
assert.equal(D.temperatureMonde({...state,temperatureLieu:'souterrain'}),24);
// Le commit mémorise le sable, le vent, la température finale et la visibilité ; changement régional non rétroactif.
const s={...state,horloge:{...state.horloge,heures:0},meteoChoix:{sandstorm:'violent',sky:'partly'}},first=D.commitTemps(s,'Désert','',24*3600),p=first.publications[0],frozen=JSON.stringify(p);
for(const r of D.lireConditions(p)){assert.equal(r.meteo.phenomenes.sandstorm,'violent');assert.ok(r.meteo.vent.speedKph>=70);assert.ok(r.meteo.visibilite<=.05);assert.equal(r.temperature,r.soleil.jour?29:7);}
const second=D.commitTemps({...first,temperatureRegion:'enmerkar'},'Sortie du désert','',3600);assert.equal(JSON.stringify(second.publications[0]),frozen);assert.equal(D.lireConditions(second.publications[1])[0].meteo.phenomenes.sandstorm,'none');
// Audit statistique des saisons et des trois intensités sur 12 ans.
const totals={light:0,strong:0,violent:0},months=[0,0,0,0],eligible=[0,0,0,0];let rainMm=0;
const engine=M.getRegionEngine('abrassar','audit-climat-v2');
for(let day=0;day<336*12;day++)for(let hour=0;hour<24;hour++){
 const m=engine.getHourly(138096+day,hour,24),i=Math.floor((day%336)/84),a=P.classify(m);
 rainMm+=m.precipitation.amountMm;if(m.humidity<.3&&!m.precipitation.active&&m.wind.speedKph>=30)eligible[i]++;
 if(a.sandstorm!=='none'){assert.ok(m.humidity<.30&&!m.precipitation.active&&m.wind.speedKph>=30);totals[a.sandstorm]++;months[i]++;}
}
assert.ok(Object.values(totals).every(v=>v>0));assert.ok(rainMm/12<100&&rainMm/12>10);assert.ok(months[0]>months[1]&&months[1]>months[2]&&months[2]>months[3]);for(let i=0;i<4;i++)assert.ok(Math.abs(months[i]/eligible[i]-P.sandstormChance[i])<.05);
console.log('OK Abrassar : températures et paramètres validés, seuils, taux saisonniers, trois intensités, forçage, visibilité, historique, icône ; audit 12 ans',totals,'mm/an',Math.round(rainMm/12));
