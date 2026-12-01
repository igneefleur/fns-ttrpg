/* Règles OWD de ressenti, indépendantes du générateur physique Wadjet.
 * Une valeur par catégorie ; aucune humidité ni formule NWS supplémentaire,
 * aucun état Mouillé. Les coefficients sont des conventions de jeu validées.
 * La classification utilise la référence Monde, jamais le résultat corrigé :
 * une baisse de ressenti ne transforme pas sa propre pluie en neige. */
'use strict';
const {uniform,drawKey}=require('./vendor/wadjet/core/rng');
const ICONS=require('./icons');
const CHOICES={
  sky:{clear:'Ciel dégagé',partly:'Ciel partiellement nuageux',covered:'Ciel couvert'},
  wind:{none:'Sans vent',light:'Vent léger',strong:'Vent fort'},
  rain:{none:'Sans pluie',light:'Pluie légère',heavy:'Pluie forte'},
  snow:{none:'Sans neige',light:'Neige légère',heavy:'Neige forte'},
  hail:{none:'Sans grêle',light:'Grêle légère',heavy:'Grêle forte'},
  fog:{none:'Sans brouillard',present:'Brouillard'},
  thunder:{none:'Sans orage',present:'Orage'}
};
const RULES={sky:{clear:[2,-2],partly:[0,0],covered:[-2,2]},wind:{none:0,light:-2,strong:-5},
  rain:{none:0,light:-1,heavy:-3},snow:{none:0,light:-1,heavy:-3},hail:{none:0,light:-1,heavy:-3},fog:{none:0,present:-4},thunder:{none:0,present:0}};
// Seuils et fréquences de conception, distincts des coefficients thermiques.
const THRESHOLDS={clearCloud:.25,coveredCloud:.75,lightWindKph:6,strongWindKph:30,heavyPrecipMmH:2.5};
function validateChoices(choices){
  if(choices===undefined)return;
  if(!choices||typeof choices!=='object'||Array.isArray(choices))throw new Error('Choix météo invalides');
  for(const [category,value] of Object.entries(choices)){
    if(!Object.hasOwn(CHOICES,category)||!Object.hasOwn(CHOICES[category],value))throw new Error('Phénomène météo invalide : '+category);
  }
}
function events(m){
  const p=m.precipitation,t=m.temperature;
  const roll=name=>uniform(drawKey(m.provenance.seed,m.regionId,Math.floor((m.dayOrdinal*24+m.hour)/6),'owd-events/1/'+name));
  // Épisodes reproductibles de six heures, soumis aux conditions horaires.
  // Les probabilités sont des réglages OWD, pas des observations terrestres.
  const thunder=m.conditions.includes('thunderstorm')||(p.active&&t!==null&&t>5&&m.cloudCover>=.65&&p.rateMmH>=1&&roll('thunder')<.18);
  const hail=p.type==='hail'||(thunder&&roll('hail')<.15);
  return {thunder,hail};
}
function classify(m,choices={}){
  validateChoices(choices);
  const e=events(m),p=m.precipitation;
  const force=p.rateMmH>=THRESHOLDS.heavyPrecipMmH?'heavy':'light';
  const automatic={sky:m.cloudCover<THRESHOLDS.clearCloud?'clear':m.cloudCover<THRESHOLDS.coveredCloud?'partly':'covered',
    wind:m.wind.speedKph<THRESHOLDS.lightWindKph?'none':m.wind.speedKph<THRESHOLDS.strongWindKph?'light':'strong',
    rain:p.active&&!['snow','hail'].includes(p.type)?(p.type==='sleet'?'light':force):'none',
    snow:p.active&&['snow','sleet'].includes(p.type)?(p.type==='sleet'?'light':force):'none',
    hail:e.hail?force:'none',
    fog:m.conditions.includes('fog')?'present':'none',thunder:e.thunder?'present':'none'};
  return {...automatic,...choices};
}
function evaluate(selection,isDay){
  validateChoices(selection);
  return Object.keys(CHOICES).map(category=>{
    const id=selection[category]|| (category==='sky'?'partly':'none'),rule=RULES[category][id];
    return {category,id,label:CHOICES[category][id],modifier:Array.isArray(rule)?rule[isDay?0:1]:rule};
  });
}
function iconName(category,id,isDay){
  const prefix=isDay?'day-':'night-';
  if(category==='sky')return id==='clear'?(isDay?'day-sunny':'night-clear'):id==='partly'?(isDay?'day-cloudy':'night-partly-cloudy'):'cloudy';
  if(id==='none')return null;
  if(category==='wind')return id==='light'?'windy':'strong-wind';
  if(category==='fog')return prefix+'fog';
  if(category==='thunder')return prefix+'lightning';
  return prefix+(category==='rain'?(id==='light'?'sprinkle':'rain'):category==='snow'?'snow':'hail');
}
function describe(m,isDay,choices){
  const selection=classify(m,choices),components=evaluate(selection,isDay).map(c=>({...c,icon:iconName(c.category,c.id,isDay)}));
  return {selection,components,modifier:components.reduce((n,c)=>n+c.modifier,0)};
}
module.exports={choices:CHOICES,rules:RULES,thresholds:THRESHOLDS,validateChoices,classify,evaluate,describe,iconName,icons:ICONS};
