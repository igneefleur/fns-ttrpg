'use strict';
const assert=require('node:assert/strict');
const M=require('../docs/javascripts/owd-meteo.js');
const D=require('../docs/javascripts/owd-monde-data.js');
const t0=performance.now();let slots=0,crossMidnight=0,changingRain=0;
for(const id of Object.keys(M.profiles)){
 const p=M.profiles[id],engine=M.getRegionEngine(id,'audit-OWD');
 assert.equal(p.seasons.length,4);assert.ok(Object.isFrozen(p));
 assert.ok(!JSON.stringify(p).includes('temperature.'));
 for(const s of p.seasons){
  for(const [key,v] of Object.entries(s.values)){assert.ok(Number.isFinite(v),key);if(/pww|pwd|humidity|cloud/.test(key))assert.ok(v>=0&&v<=1,key);}
 }
 let previous,dayWet=0,dayDry=0,base=138096;
 for(let d=0;d<336;d++){
  const state={v:1,temperature:17,temperatureAuto:true,temperatureRegion:id,temperatureMode:'progressif',temperatureSaisonMode:'progressif',dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:d+1,heures:0,minutes:0,secondes:0}};
  const row=[];
  for(let h=0;h<24;h++){
   state.horloge.heures=h;const sun=D.soleil(state),temp=D.temperatureBase(state),m=engine.getHourly(base+d,h,temp,sun);slots++;row.push(m);
   assert.equal(m.temperature,temp);assert.ok(Number.isInteger(temp));
   for(const k of ['humidity','cloudCover'])assert.ok(Number.isFinite(m[k])&&m[k]>=0&&m[k]<=1);
   assert.ok(m.wind.speedKph>=0&&Number.isFinite(m.wind.speedKph));assert.ok(m.wind.directionDeg>=0&&m.wind.directionDeg<360);
   assert.ok(m.precipitation.amountMm>=0&&Number.isFinite(m.precipitation.amountMm));
   if(m.precipitation.active){dayWet++;assert.ok(m.cloudCover>=.65);assert.equal(m.precipitation.type,temp<=0?'snow':temp<=2?'sleet':m.precipitation.amountMm<.2?'drizzle':'rain');}
   else{dayDry++;assert.equal(m.precipitation.type,'none');assert.equal(m.precipitation.amountMm,0);}
   if(h===0&&previous?.precipitation.active&&m.precipitation.active)crossMidnight++;
   previous=m;
  }
  if(row.some(m=>m.precipitation.active)&&row.some(m=>!m.precipitation.active))changingRain++;
  for(const getter of [m=>m.humidity,m=>m.cloudCover,m=>m.wind.speedKph,m=>m.wind.directionDeg])assert.ok(new Set(row.map(getter)).size>1,'Variation horaire');
  // L'ordre des demandes et les minutes n'affectent jamais un créneau.
  for(let h=23;h>=0;h--)assert.deepEqual(engine.getHourly(base+d,h,row[h].temperature,D.soleil({...state,horloge:{...state.horloge,heures:h}})),row[h]);
 }
 assert.ok(dayWet>(id==='abrassar'?0:100)&&dayDry>100);assert.ok(crossMidnight>0&&changingRain>0);
 const before=engine.getHourly(base,12,16);
 for(const d of [-1e6,0,1e6,2e6,3e6,4e6])engine.getHourly(d,12,16);
 assert.deepEqual(engine.getHourly(base,12,16),before);
 const cache=engine.cacheInfo();for(const k of ['blocks','packets','hours'])assert.ok(cache[k]<=cache['max'+k[0].toUpperCase()+k.slice(1)]);
 // Une même averse change de nature à partir de la température Monde.
 let wetDay,wetHour;
 outer:for(let d=base;d<base+(id==='abrassar'?336:100);d++)for(let h=0;h<24;h++)if(engine.getHourly(d,h,10).precipitation.active){wetDay=d;wetHour=h;break outer;}
 assert.ok(wetDay!==undefined);
 assert.equal(engine.getHourly(wetDay,wetHour,-1).precipitation.type,'snow');
 assert.equal(engine.getHourly(wetDay,wetHour,1).precipitation.type,'sleet');
 assert.ok(['rain','drizzle'].includes(engine.getHourly(wetDay,wetHour,10).precipitation.type));
 assert.equal(engine.getHourly(wetDay,wetHour,null).precipitation.type,'unknown');
 assert.notDeepEqual(M.getRegionEngine(id,'autre-graine').getHourly(base,12,16),before);
 assert.throws(()=>engine.getHourly(base,12.5,16));assert.throws(()=>engine.getHourly(base,12,NaN));
}
// Intégration des précipitations : toute la quantité journalière est répartie
// dans les créneaux, y compris la partie passée après minuit.
const id='chersonese',p=M.profiles[id],climate={precipitation:{freezingPoint:0},humidity:{sd:p.humiditySd},cloud:{sd:p.cloudSd},wind:{wetDayScale:p.windWetScale},temperature:{mean:0,diurnalRange:0,phase:0,wetDayOffset:0,persistence:0,sd:0,sdHigh:0,sdLow:0,wetDayRangeOffset:0}};
for(const key of Object.keys(p.seasons[0].values)){const [family,name]=key.split('.');climate[family][name]=p.seasons.map(s=>({at:s.at,value:s.values[key]}));}
const seed='volume',gen=new M.core.generator.Generator({seed,zoneId:id,climate,regimes:p.regimes,timeOf:M.calendar.timeOf}),engine=M.getRegionEngine(id,seed);
let expected=0,actual=0;
for(let d=-1;d<31;d++){
 const mm=gen.day(d).precipMm,start=d*24+24*M.core.rng.uniform(M.core.rng.drawKey(seed,id,d,'owd-hourly/1/start')),duration=2+12*M.core.report.intensityFromMm(mm);
 const integral=t=>{const u=Math.max(0,Math.min(1,(t-start)/duration));return mm*(u-Math.sin(2*Math.PI*u)/(2*Math.PI));};
 expected+=integral(31*24)-integral(0);
}
for(let d=0;d<31;d++)for(let h=0;h<24;h++)actual+=engine.getHourly(d,h,10).precipitation.amountMm;
assert.ok(Math.abs(actual-expected)<1e-7,`${actual} / ${expected}`);
const state={v:1,temperature:18,dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:12,minutes:0,secondes:0}};
const initial=D.meteoMonde(state);assert.equal(initial.temperature,18);
assert.deepEqual(initial,D.meteoMonde({...state,horloge:{...state.horloge,minutes:59,secondes:59}}));
assert.notDeepEqual(initial,D.meteoMonde({...state,meteoSeed:'autre'}));
assert.throws(()=>D.validate({...state,meteoSeed:''}));
// Contrôler les tendances produites, pas seulement les valeurs du profil.
// Douze années permettent d'observer les tirages et les régimes humides/secs.
const observed={};
for(const id of Object.keys(M.profiles)){
 const profile=M.profiles[id];
 for(const season of profile.seasons){
  const v=season.values,r=season.reference;
  assert.ok(Math.abs(v['precipitation.pwd']/(1-v['precipitation.pww']+v['precipitation.pwd'])-r.wetDayFractionNormalRegime)<1e-12);
  assert.ok(Math.abs(v['precipitation.shape']*v['precipitation.scale']-r.precipitationMeanMmPerWetDay)<1e-12);
 }
 const engine=M.getRegionEngine(id,'audit-climat-v2');
 const stats=profile.seasons.map(()=>({n:0,wind:0,humidity:0,cloud:0,mm:0}));
 for(let d=0;d<336*12;d++)for(let h=0;h<24;h++){
  const stat=stats[Math.floor((d%336)/84)],m=engine.getHourly(138096+d,h,10);
  stat.n++;stat.wind+=m.wind.speedKph;stat.humidity+=m.humidity;stat.cloud+=m.cloudCover;stat.mm+=m.precipitation.amountMm;
 }
 observed[id]=stats.map(s=>({wind:s.wind/s.n,humidity:s.humidity/s.n,cloud:s.cloud/s.n,mmDay:s.mm*24/s.n}));
 const a=observed[id];assert.ok(a[1].humidity<a[0].humidity&&a[1].humidity<a[2].humidity,'Été moins humide');
 assert.ok(a[1].cloud<a[3].cloud,'Été plus dégagé que l’hiver');
 if(id==='abrassar'){assert.ok(a.every(s=>s.mmDay<.35),'Désert aride en toute saison');assert.ok(a.reduce((n,s)=>n+s.mmDay*84,0)<100,'Total annuel désertique');}else assert.ok(a.every(s=>s.mmDay>.3),'Précipitations dans toutes les saisons');
}
for(let i=0;i<4;i++){
 assert.ok(observed['plateau-antique'][i].wind>observed.chersonese[i].wind,'Plateau plus exposé que la côte');
 assert.ok(observed.chersonese[i].wind>observed.enmerkar[i].wind,'Vent intérieur modérément réduit');
}
for(const id of ['chersonese','plateau-antique'])assert.ok(observed[id][2].mmDay>observed[id][1].mmDay,'Automne plus arrosé que l’été');
if(process.env.OWD_METEO_AUDIT_PATH)require('node:fs').writeFileSync(process.env.OWD_METEO_AUDIT_PATH,JSON.stringify(observed,null,2));
console.log(`OK météo régionale : ${slots} créneaux, variations des quatre composantes, passages à minuit, volumes conservés, neige selon Monde, graines, caches et tendances climatiques sur 12 ans (${Math.round(performance.now()-t0)} ms).`);
