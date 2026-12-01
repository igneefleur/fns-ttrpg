/* Adaptateur OWD : moteur amont et profils régionaux horaires.
 * La référence est fournie par Monde ; les règles de ressenti sont séparées. */
'use strict';
const generator=require('./vendor/wadjet/core/generator');
const report=require('./vendor/wadjet/core/report');
const rng=require('./vendor/wadjet/core/rng');
const classification=require('./vendor/wadjet/core/classify');
const glyphs=require('./vendor/wadjet/core/glyphs');
const versions=require('./vendor/wadjet/core/version');
const regional=require('./regional');
const profiles=require('./profiles');
const phenomena=require('./phenomena');

const SAISONS=['Printemps','Été','Automne','Hiver'];
const CALENDRIER='owd-336-v1';
function ordinal(n){
  // La préparation interne du moteur peut précéder l'année 1.
  if(!Number.isSafeInteger(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER-512)throw new RangeError('Jour météo invalide');
  return n;
}
function dateToDay(date){
  if(!date||!Number.isInteger(date.annee)||date.annee<1||date.annee>1000000000||!Number.isInteger(date.mois)||date.mois<1||date.mois>12||!Number.isInteger(date.jour)||date.jour<1||date.jour>28)throw new RangeError('Date météo invalide');
  return ordinal((date.annee-1)*336+(date.mois-1)*28+date.jour-1);
}
function timeOf(day){
  ordinal(day);
  const annee=Math.floor(day/336)+1,j=((day%336)+336)%336;
  return {year:annee,yearPhase:(j+0.5)/336,dayOfYear:j,tags:['season:'+SAISONS[Math.floor(j/84)]],moons:[{name:'Lune blanche',phase:(j%28)/28}]};
}
function clone(x){return JSON.parse(JSON.stringify(x));}
function canonical(x){
  if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
  if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
function createEngine(options){
  if(!options||typeof options.seed!=='string'||!options.seed||typeof options.zoneId!=='string'||!options.zoneId)throw new TypeError('Graine et région météo requises');
  if(!options.climate||!Array.isArray(options.regimes))throw new TypeError('Profil météo requis');
  const cfg={seed:options.seed,zoneId:options.zoneId,climate:clone(options.climate),regimes:clone(options.regimes),timeOf};
  const engine=new generator.Generator(cfg),blocks=new Set();
  const provenance={profileHash:'owd:'+rng.hash53(canonical({climate:cfg.climate,regimes:cfg.regimes})),calendarHash:CALENDRIER};
  const builder={seed:cfg.seed,generatorVersion:versions.GENERATOR_VERSION,provenance};
  // Au plus quatre blocs en mémoire par instance ; aucun historique complet.
  function getReport(day,hour){
    ordinal(day);
    if(hour!==undefined&&(!Number.isFinite(hour)||hour<0||hour>=24))throw new RangeError('Heure météo invalide');
    const block=Math.floor(day/generator.BLOCK);
    if(!blocks.has(block)){
      if(blocks.size===4){engine.clearCache();blocks.clear();}
      blocks.add(block);
    }
    return report.buildReport(engine.day(day),cfg.zoneId,builder,hour);
  }
  function getRange(from,to){
    ordinal(from);ordinal(to);
    if(to<from||to-from>=3660)throw new RangeError('Plage météo invalide');
    const out=[];for(let day=from;day<=to;day++)out.push(getReport(day));return out;
  }
  return Object.freeze({getReport,getRange,clearCache(){engine.clearCache();blocks.clear();},cacheInfo(){return {blocks:blocks.size,maxBlocks:4};}});
}
function deepFreeze(x){Object.values(x).forEach(v=>{if(v&&typeof v==='object')deepFreeze(v);});return Object.freeze(x);}
deepFreeze(profiles);
deepFreeze(phenomena);
const regionalCache=new Map();
function getRegionEngine(regionId,seed='OWD-1'){
  if(!Object.prototype.hasOwnProperty.call(profiles,regionId))throw new RangeError('Région météo inconnue');
  const key=JSON.stringify([regionId,seed]);
  if(!regionalCache.has(key)){
    if(regionalCache.size>=6)regionalCache.delete(regionalCache.keys().next().value);
    regionalCache.set(key,regional.createRegionalEngine({regionId,seed,timeOf}));
  }
  return regionalCache.get(key);
}
module.exports=Object.freeze({
  version:'owd-meteo/3',generatorVersion:versions.GENERATOR_VERSION,rngVersion:versions.RNG_VERSION,
  calendar:Object.freeze({id:CALENDRIER,yearLength:336,monthLength:28,dateToDay,timeOf}),
  createEngine,
  profiles,getRegionEngine,phenomena,
  // Les modules originaux restent accessibles pour les futures règles.
  core:Object.freeze({generator,report,rng,classification,glyphs})
});
