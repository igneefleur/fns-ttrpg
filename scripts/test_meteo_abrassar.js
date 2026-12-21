'use strict';
const assert=require('node:assert/strict'),M=require('../docs/javascripts/owd-meteo.js'),D=require('../docs/javascripts/owd-monde-data.js'),P=M.phenomena;
const profile=M.profiles.abrassar,refs=[[48,12,.03,4,.18,.10,24],[64,24,.01,7,.12,.05,20],[48,12,.04,5,.20,.12,18],[32,0,.07,3,.27,.15,15]];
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
 assert.equal(m.temperature,43);assert.equal(m.phenomena.selection.wind,'strong');assert.equal(m.phenomena.selection.rain,'none');assert.equal(m.phenomena.selection.thunder,'none');assert.equal(m.precipitation.active,false);
 assert.ok(m.wind.speedKph>=lo&&m.wind.speedKph<hi);assert.ok(m.visibilityKm<=cap);assert.equal(m.phenomena.selection.sandstorm,type);
 assert.ok(D.previsions(s,'day',0).every(r=>r.report.phenomena.selection.sandstorm===type));
}
assert.equal(D.temperatureMonde({...state,temperatureLieu:'souterrain'}),24);
// Le commit mémorise le sable, le vent, la température finale et la visibilité ; changement régional non rétroactif.
const s={...state,horloge:{...state.horloge,heures:0},meteoChoix:{sandstorm:'violent',sky:'partly'}},first=D.commitTemps(s,'Désert','',24*3600),p=first.publications[0],frozen=JSON.stringify(p);
for(const r of D.lireConditions(p)){assert.equal(r.meteo.phenomenes.sandstorm,'violent');assert.ok(r.meteo.vent.speedKph>=70);assert.ok(r.meteo.visibilite<=.05);assert.equal(r.temperature,r.soleil.jour?43:7);}
const second=D.commitTemps({...first,temperatureRegion:'enmerkar'},'Sortie du désert','',3600);assert.equal(JSON.stringify(second.publications[0]),frozen);assert.equal(D.lireConditions(second.publications[1])[0].meteo.phenomenes.sandstorm,'none');
// Levant : protection locale, pas une modification du climat regional.
const neutral={sky:'partly',wind:'none',rain:'none',snow:'none',hail:'none',fog:'none',thunder:'none',sandstorm:'none'};
const lev=(s)=>({...s,temperatureLieu:'ville'}),norm=(t)=>D.arrondi(24+(t-24)/4);
for(let i=0;i<4;i++){
 const s={...state,meteoChoix:neutral,horloge:{...state.horloge,jours:1+84*i}},night={...s,horloge:{...s.horloge,heures:0}};
 const expected=[[30,21],[34,24],[30,21],[26,18]][i];
 assert.equal(D.temperatureMonde(lev(s)),expected[0]);assert.equal(D.temperatureMonde(lev(night)),expected[1]);
 assert.equal(D.meteoMonde(lev(s)).temperatureExterieure,refs[i][0]);assert.equal(D.meteoMonde(lev(night)).temperatureExterieure,refs[i][1]);
 assert.equal(D.soleilPossible(lev(s)),true);
}
for(const t of [-20,0,24,64,100,null]){
 const local=lev({...state,temperatureAuto:false,temperature:t,meteoChoix:{sandstorm:'violent'}});
 assert.equal(D.temperatureMonde(local),t===null?null:norm(t));assert.equal(D.meteoMonde(local).temperature,D.temperatureMonde(local));
}
for(const intensity of ['light','strong','violent']){
 const s={...state,meteoChoix:{...neutral,sandstorm:intensity}},before=JSON.stringify(s),outside=D.meteoMonde(s),local=D.meteoMonde(lev(s));
 assert.equal(outside.phenomena.selection.sandstorm,intensity);assert.equal(local.phenomena.selection.sandstorm,'none');
 assert.equal(local.phenomena.selection.wind,'light');assert.ok(local.wind.speedKph>=6&&local.wind.speedKph<30);
 assert.equal(local.temperatureExterieure,outside.temperature);assert.equal(local.temperature,norm(outside.temperature));
 assert.equal(local.visibilityKm,M.getRegionEngine('abrassar','0').getHourly(outside.dayOrdinal,outside.hour,outside.temperatureBase,D.soleil(s)).visibilityKm);
 assert.ok(local.visibilityKm>outside.visibilityKm);assert.equal(local.precipitation.active,false);
 assert.equal(local.phenomena.components.find(c=>c.category==='sandstorm').icon,null);
 assert.equal(JSON.stringify(s),before);assert.deepEqual(D.meteoMonde(s),outside);
 assert.ok(D.previsions(lev(s),'day',0).every(r=>r.report.phenomena.selection.sandstorm==='none'&&r.report.wind.speedKph<30));
}
const rain={...state,meteoChoix:{...neutral,sky:'covered',rain:'heavy',wind:'strong'}};
const rainyOutside=D.meteoMonde(rain),rainyCity=D.meteoMonde(lev(rain));
assert.equal(rainyCity.phenomena.selection.rain,'heavy');assert.equal(rainyCity.phenomena.selection.sky,'covered');assert.equal(rainyCity.phenomena.selection.wind,'light');
assert.equal(rainyCity.temperature,norm(rainyOutside.temperature));assert.deepEqual(rainyCity.precipitation,rainyOutside.precipitation);
// Une tempete naturelle est aussi filtree, et pas seulement un forcage du MJ.
let natural;
for(let day=1;day<=336&&!natural;day++)for(let hour=0;hour<24&&!natural;hour++){
 const s={...state,horloge:{...state.horloge,jours:day,heures:hour}};
 if(D.meteoMonde(s).phenomena.selection.sandstorm!=='none')natural=s;
}
assert.ok(natural);assert.equal(D.meteoMonde(lev(natural)).phenomena.selection.sandstorm,'none');assert.equal(D.meteoMonde(lev(natural)).phenomena.selection.wind,'light');
const travel={...state,horloge:{...state.horloge,heures:0},meteoChoix:{...neutral,sandstorm:'violent'}};
const city=D.commitTemps(lev(travel),'Levant','',86400),cityPub=city.publications[0],cityFrozen=JSON.stringify(cityPub);
for(const row of D.lireConditions(cityPub)){assert.equal(row.meteo.phenomenes.sandstorm,'none');assert.equal(row.meteo.phenomenes.wind,'light');assert.ok(row.meteo.vent.speedKph<30&&row.meteo.visibilite>.05);assert.equal(row.temperature,norm(row.soleil.jour?43:7));}
const leave=D.commitTemps({...city,temperatureLieu:'exterieur'},'Desert','',86400);
assert.equal(JSON.stringify(leave.publications[0]),cityFrozen);assert.ok(D.lireConditions(leave.publications[1]).every(row=>row.meteo.phenomenes.sandstorm==='violent'));
console.log('OK Levant : quatre saisons, formule, soleil, voile de sable, vent, pluie et nuages, manuel, previsions et commits immuables.');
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
