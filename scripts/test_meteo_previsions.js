'use strict';
const assert=require('node:assert/strict'),D=require('../docs/javascripts/owd-monde-data.js'),fs=require('node:fs');
const neutral={sky:'partly',wind:'none',rain:'none',snow:'none',hail:'none',fog:'none',thunder:'none'};
const state={v:1,temperature:18,temperatureAuto:true,dateDepart:{annee:412,mois:2,jour:3},horloge:{jours:1,heures:12,minutes:0,secondes:0},meteoChoix:neutral};
const original=JSON.stringify(state);
const day=D.previsions(state,'day',0);assert.equal(day.length,24);
assert.deepEqual(day.map(i=>i.hour),Array.from({length:24},(_,i)=>i));
for(const item of day){assert.equal(item.report.temperature,D.temperatureMonde({...state,horloge:{...state.horloge,heures:item.hour}}));assert.equal(item.date.mois,2);assert.equal(item.date.jour,3);}
const week=D.previsions(state,'week',0);assert.equal(week.length,7);assert.deepEqual(week.map(i=>i.date.jour),[3,4,5,6,7,8,9]);
assert.ok(week.every(i=>i.min===8&&i.max===16));
const year=D.previsions(state,'year',0);assert.equal(year.length,12);assert.deepEqual(year.map(i=>i.date.mois),Array.from({length:12},(_,i)=>i+1));
assert.ok(year.every(i=>i.date.jour===1&&i.date.annee===412));
assert.deepEqual(year.map(i=>[i.min,i.max]),[[8,16],[8,16],[8,16],[18,32],[18,32],[18,32],[8,16],[8,16],[8,16],[-6,0],[-6,0],[-6,0]]);
const lastYear=D.previsions(state,'year',-1);assert.ok(lastYear.every(i=>i.date.annee===411));
const newYear={...state,dateDepart:{annee:412,mois:12,jour:28}};
const nextDay=D.previsions(newYear,'day',1);assert.equal(nextDay[0].date.annee,413);assert.equal(nextDay[0].date.mois,1);assert.equal(nextDay[0].date.jour,1);
const before=D.previsions(state,'day',-7);assert.equal(before[0].date.mois,1);assert.equal(before[0].date.jour,24);
const modified={...state,meteoChoix:{...neutral,wind:'strong',rain:'heavy'}};
assert.equal(D.previsions(modified,'day',0)[12].max,8);
const manual={...modified,temperatureAuto:false,temperature:27};assert.ok(D.previsions(manual,'week',0).every(i=>i.min===27&&i.max===27));
assert.ok(D.previsions({...manual,temperature:null},'day',0).every(i=>i.min===null&&i.max===null));
day[0].max=999;day[0].report.phenomena.selection.wind='strong';assert.notEqual(D.previsions(state,'day',0)[0].max,999);
assert.equal(D.meteoMonde(state).provenance.seed,'0');
assert.equal(D.meteoMonde({...state,meteoSeed:'ancienne',meteoSeedMode:'default'}).provenance.seed,'0');
assert.equal(D.meteoMonde({...state,meteoSeed:'ancienne',meteoSeedMode:'custom'}).provenance.seed,'ancienne');
assert.equal(D.meteoMonde({...state,meteoSeed:'ancienne'}).provenance.seed,'ancienne');
assert.throws(()=>D.previsions(state,'bad',0));assert.throws(()=>D.previsions(state,'day',.5));assert.throws(()=>D.validate({...state,meteoSeedMode:'bad'}));assert.equal(JSON.stringify(state),original);
const manifest=JSON.parse(fs.readFileSync('docs/owd-manifeste.json'));
for(const id of ['monde','camp']){
 assert.ok(manifest[id].css.some(p=>p.startsWith('stylesheets/owd-fiche.css?')));
 const list=manifest[id].js;assert.ok(list.findIndex(p=>p.startsWith('javascripts/owd-monde-meteo.js?'))<list.findIndex(p=>p.startsWith('javascripts/owd-monde.js?')));
}
console.log('OK prévisions : 24 heures, 7 jours, 12 mois de 28 jours, origine au milieu de l’année, année précédente/suivante, bornes réelles, modes manuel/auto, forçages, seed 0/personnalisée, cache isolé et style partagé.');
