'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../docs/javascripts/owd-meteo.js');
const preset=require('./fixtures/wadjet/fjord-coast.json'),golden=require('./fixtures/wadjet/gen-0.0.4.json'),goldenRng=require('./fixtures/wadjet/rng-1.json');
const {Generator,gregorianTime}=M.core.generator,R=M.core.rng;
function close(a,b,label){assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),label+': '+a+' != '+b);}
// Résultats de référence copiés du projet amont, sans les régénérer avec OWD.
for(const item of goldenRng.hash){
 assert.equal(R.hash32(item.key,item.seed),item.h32);assert.equal(R.hash53(item.key),item.h53);assert.equal(R.uniform(item.key),item.u);
}
for(const item of goldenRng.streams){
 const u=new R.DrawStream(item.key),n=new R.DrawStream(item.key);
 for(const value of item.uniforms)assert.equal(u.next(),value);
 for(const value of item.normals)close(R.normal(n),value,'Bruit normal');
 for(const g of item.gammas){const s=new R.DrawStream(item.key);for(const value of g.values)close(R.gamma(s,g.shape,g.scale),value,'Quantité gamma');}
}
const cfg={seed:golden.seed,zoneId:preset.id,climate:preset.climate,regimes:preset.regimes,timeOf:gregorianTime};
const source=new Generator(cfg);
for(const expected of golden.records){
 const actual=source.day(expected.dayOrdinal);
 for(const key of Object.keys(expected)){
  if(typeof expected[key]==='number')close(actual[key],expected[key],'Référence amont '+expected.dayOrdinal+' '+key);
  else assert.deepEqual(actual[key],expected[key]);
 }
}
assert.equal(M.generatorVersion,golden.generatorVersion);assert.equal(M.rngVersion,golden.rngVersion);
// Calendrier OWD : 12 mois de 28 jours, 4 saisons de 84 jours, aucune dérive.
const start=M.calendar.dateToDay({annee:412,mois:1,jour:1});
for(let day=0;day<336;day++){
 const t=M.calendar.timeOf(start+day),date={annee:412,mois:Math.floor(day/28)+1,jour:day%28+1};
 assert.equal(M.calendar.dateToDay(date),start+day);assert.equal(t.year,412);assert.equal(t.dayOfYear,day);
 assert.equal(t.yearPhase,(day+0.5)/336);assert.equal(t.moons[0].phase,(day%28)/28);
 assert.equal(t.tags[0],'season:'+['Printemps','Été','Automne','Hiver'][Math.floor(day/84)]);
}
assert.equal(M.calendar.timeOf(start+336).year,413);assert.equal(M.calendar.timeOf(start+336).dayOfYear,0);
assert.equal(M.calendar.timeOf(-1).dayOfYear,335);
assert.throws(()=>M.calendar.dateToDay({annee:412,mois:1,jour:29}));
function options(seed='campagne',zoneId='chersonese'){return {seed,zoneId,climate:JSON.parse(JSON.stringify(preset.climate)),regimes:JSON.parse(JSON.stringify(preset.regimes))};}
const a=M.createEngine(options()),b=M.createEngine(options());
const first=a.getReport(start,16);
// Les sauts lointains n'imposent pas le calcul depuis l'origine.
for(const day of [start+336*1000000,start-600,start+700,start+1400,start+800,start+1600,start+2000]){
 a.getReport(day);assert.ok(a.cacheInfo().blocks<=4);
}
assert.deepEqual(a.getReport(start,16),first,'Identique après éviction du cache');
assert.deepEqual(b.getReport(start,16),first,'Identique dans une autre instance');
assert.notDeepEqual(M.createEngine(options('autre')).getReport(start,16),first,'Graine différente');
assert.notDeepEqual(M.createEngine(options('campagne','enmerkar')).getReport(start,16).precipitation,first.precipitation,'Région différente');
const annual=b.getRange(start,start+335);
for(let day=0;day<336;day++){
 const r=annual[day];assert.deepEqual(b.getReport(start+day),r);
 assert.ok(Number.isFinite(r.temperature.mean));assert.ok(r.temperature.low<=r.temperature.high);
 assert.ok(r.precipitation.amountMm>=0);assert.ok(r.humidity>=0&&r.humidity<=1);assert.ok(r.cloudCover>=0&&r.cloudCover<=1);
 assert.ok(r.wind.speedKph>=0&&r.wind.directionDeg>=0&&r.wind.directionDeg<360);
 assert.ok(M.core.glyphs.GLYPH_KEYS.includes(M.core.glyphs.glyphKey(r)));
}
assert.throws(()=>a.getReport(start,24));assert.throws(()=>a.getReport(NaN));assert.throws(()=>a.getRange(start,start+3660));
const isolated=options();const frozen=M.createEngine(isolated),unchanged=frozen.getReport(start);
isolated.climate.temperature.mean=999;assert.deepEqual(frozen.getReport(start),unchanged,'Profil copié, pas de mutation extérieure');
// Le navigateur reçoit le même moteur, sans toucher au monde ni appeler un timer.
const D=require('../docs/javascripts/owd-monde-data.js');
const state={v:1,temperature:17,temperatureAuto:true,temperatureMode:'progressif',horloge:{jours:1,heures:16,minutes:0,secondes:0}};
const before=JSON.stringify(state),temperature=D.temperatureMonde(state),date=D.dateMonde(state.horloge,state.dateDepart);
const window={OwdMondeData:D},ctx={window,Math,console};
vm.runInNewContext(fs.readFileSync('docs/javascripts/owd-meteo.js','utf8'),ctx);
assert.equal(window.OwdMondeData,D);assert.equal(window.OwdMeteo.version,M.version);
assert.equal(D.temperatureMonde(state),temperature);assert.equal(JSON.stringify(state),before);assert.deepEqual(D.dateMonde(state.horloge,state.dateDepart),date);
const remote=window.OwdMeteo.createEngine(options()).getReport(start,16);
assert.equal(JSON.stringify(remote),JSON.stringify(first));
const manifest=JSON.parse(fs.readFileSync('docs/owd-manifeste.json','utf8'));
for(const panel of ['monde','camp'])assert.ok(manifest[panel].js.some(p=>p.startsWith('javascripts/owd-meteo.js?')));
const lic=fs.readFileSync('src/meteo/vendor/wadjet/LICENSE','utf8').replace(/\r\n/g,'\n');
assert.ok(fs.readFileSync('docs/javascripts/owd-meteo.js','utf8').replace(/\r\n/g,'\n').includes(lic));
console.log('OK météo : résultats amont, calendrier 336 jours, reproductibilité, régions, dates lointaines, cache borné et températures Monde inchangées.');
