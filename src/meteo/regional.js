/* Adaptation OWD : totaux journaliers Wadjet, évolution horaire reproductible.
 * Aucune température n'est générée ou modifiée par cette couche : le paramètre
 * de température reçoit la valeur calculée par Monde pour le créneau demandé. */
'use strict';
const {Generator,BLOCK}=require('./vendor/wadjet/core/generator');
const {evalCurve}=require('./vendor/wadjet/core/curve');
const {DrawStream,drawKey,uniform,normal}=require('./vendor/wadjet/core/rng');
const {visibilityKm,intensityFromMm}=require('./vendor/wadjet/core/report');
const profiles=require('./profiles');
const VERSION='owd-hourly/1';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const wrap=(v,n)=>((v%n)+n)%n;
const smooth=v=>v*v*(3-2*v);
function boundedSet(map,key,value,max){if(map.size>=max&&!map.has(key))map.delete(map.keys().next().value);map.set(key,value);return value;}
function buildClimate(profile){
  const climate={precipitation:{freezingPoint:0},humidity:{sd:profile.humiditySd},cloud:{sd:profile.cloudSd},wind:{wetDayScale:profile.windWetScale}};
  for(const param of Object.keys(profile.seasons[0].values)){
    const [family,key]=param.split('.');
    climate[family][key]=profile.seasons.map(s=>({at:s.at,value:s.values[param]}));
  }
  // Contrat technique du générateur amont. Ces valeurs neutres sont jetées ;
  // seuls précipitations, humidité, nuages et vent alimentent le résultat OWD.
  climate.temperature={mean:0,diurnalRange:0,phase:0,wetDayOffset:0,persistence:0,sd:0,sdHigh:0,sdLow:0,wetDayRangeOffset:0};
  return climate;
}
function createRegionalEngine({regionId,seed,timeOf}){
  const profile=profiles[regionId];if(!profile)throw new RangeError('Région météo inconnue');
  if(typeof seed!=='string'||!seed.trim()||seed.length>80)throw new RangeError('Graine météo invalide');
  const climate=buildClimate(profile),gen=new Generator({seed,zoneId:regionId,climate,regimes:profile.regimes,timeOf});
  const blocks=new Set(),packets=new Map(),hours=new Map();
  function key(index,name){return drawKey(seed,regionId,index,VERSION+'/'+name);}
  function raw(day){
    const block=Math.floor(day/BLOCK);
    if(!blocks.has(block)){if(blocks.size>=4){gen.clearCache();blocks.clear();}blocks.add(block);}
    return gen.day(day);
  }
  function noise(t,name){
    const i=Math.floor(t/3),k=smooth(wrap(t,3)/3);
    const n=j=>clamp(normal(new DrawStream(key(j,name))),-2.5,2.5);
    return n(i)*(1-k)+n(i+1)*k;
  }
  function packet(day){
    if(packets.has(day))return packets.get(day);
    const mm=raw(day).precipMm;
    const duration=2+12*intensityFromMm(mm);
    return boundedSet(packets,day,{start:day*24+24*uniform(key(day,'start')),duration,mm},16);
  }
  // Intégrale d'une averse à montée/descente cosinus. L'aire est exactement mm.
  // Une averse commencée la veille continue après minuit, sans nouveau tirage.
  function integral(p,t){
    const u=clamp((t-p.start)/p.duration);
    return p.mm*(u-Math.sin(2*Math.PI*u)/(2*Math.PI));
  }
  function amountAt(day,hour){
    let mm=0;
    for(const d of [day-1,day]){const p=packet(d);if(p.mm>0)mm+=Math.max(0,integral(p,day*24+hour+1)-integral(p,day*24+hour));}
    return mm;
  }
  function hourlyBase(day,hour){
    const t=day*24+hour+0.5;if(hours.has(t))return hours.get(t);
    // Interpoler les références de midi à midi assure aussi la continuité à minuit.
    const d=Math.floor((t-12)/24),k=smooth((t-(d*24+12))/24),a=raw(d),b=raw(d+1);
    const mix=field=>a[field]*(1-k)+b[field]*k;
    const mm=amountAt(day,hour),wet=1-Math.exp(-mm/2);
    const humidity=mix('humidity')+noise(t,'humidity')*profile.hourly.humidityNoise;
    const cloud=mix('cloudCover')+noise(t,'cloud')*profile.hourly.cloudNoise;
    const phase=timeOf(day).yearPhase;
    const windSd=evalCurve(climate.wind.speedSd,phase);
    const speed=Math.max(0,mix('windSpeedKph')+noise(t,'wind')*windSd*profile.hourly.windNoise);
    // Direction circulaire : 359° -> 1° ne traverse pas le sud.
    const delta=wrap(b.windDirectionDeg-a.windDirectionDeg+180,360)-180;
    const direction=wrap(a.windDirectionDeg+delta*k+noise(t,'direction')*profile.hourly.directionNoiseDeg,360);
    return boundedSet(hours,t,{mm,wet,humidity,cloud,speed,direction,regime:raw(day).regime},192);
  }
  function getHourly(day,hour,temperature,sun={lever:8,coucher:20}){
    if(!Number.isSafeInteger(day)||Math.abs(day)>1e12||!Number.isInteger(hour)||hour<0||hour>23)throw new RangeError('Créneau météo invalide');
    if(temperature!==null&&!Number.isFinite(temperature))throw new RangeError('Température de référence invalide');
    const v=hourlyBase(day,hour),cold=sun.lever-1;
    // Humidité plus haute à l'heure froide, plus basse à 16 h ; inverse pour le vent.
    const cycle=hour>=cold&&hour<=16?Math.cos(Math.PI*(hour-cold)/(16-cold)):-Math.cos(Math.PI*wrap(hour-16,24)/(24+cold-16));
    const humidity=clamp(v.humidity+profile.hourly.humidityCycle*cycle+v.wet*0.08);
    // Des précipitations imposent des nuages ; un ciel couvert peut rester sec.
    const cloud=clamp(Math.max(v.cloud,v.mm>1e-9?0.65+0.30*v.wet:0));
    const speed=Math.max(0,v.speed*(1-profile.hourly.windDayIncrease*cycle));
    const active=v.mm>1e-9;
    const type=!active?'none':temperature===null?'unknown':temperature<=0?'snow':temperature<=2?'sleet':v.mm<0.2?'drizzle':'rain';
    const visibility=visibilityKm(type,v.wet,cloud,humidity,speed);
    return {regionId,dayOrdinal:day,hour,temperature,regime:v.regime,
      precipitation:{type,active,amountMm:active?v.mm:0,rateMmH:active?v.mm:0,intensity:v.wet},
      humidity,cloudCover:cloud,wind:{speedKph:speed,directionDeg:v.direction},visibilityKm:visibility.km,conditions:visibility.fog?['fog']:[],
      provenance:{seed,generatorVersion:VERSION,profileVersion:profile.version,sourcePreset:profile.source.preset}};
  }
  return Object.freeze({getHourly,cacheInfo(){return {blocks:blocks.size,maxBlocks:4,packets:packets.size,maxPackets:16,hours:hours.size,maxHours:192};}});
}
module.exports={createRegionalEngine,VERSION};
