'use strict';
const assert=require('node:assert/strict');
const D=require('../docs/javascripts/owd-monde-data.js');
const noms=['Jiao','Kang','Di','Fang','Xin','Wei','Ji','Nandou','Niu','Xunu','Xu','Wei','Yingshi','Dongbi','Kui','Lou','Wei','Mao','Bi','Zuixi','Shen','Dongjing','Yugui','Liu','Qixing','Zhang','Yi','Zhen'];
const phases=['Nouvelle lune',...Array(6).fill('Premier croissant'),'Premier quartier',...Array(6).fill('Gibbeuse croissante'),'Pleine lune',...Array(6).fill('Gibbeuse décroissante'),'Dernier quartier',...Array(6).fill('Dernier croissant')];
const groupes=['Dragon vert de l’Est','Tortue noire du Nord','Tigre blanc de l’Ouest','Oiseau vermillon du Sud'];
function etat(jours,depart={annee:412,mois:1,jour:1}){return {v:1,temperature:null,dateDepart:depart,horloge:{jours,heures:0,minutes:0,secondes:0}};}
let precedent=D.lunes(etat(1)).matin;
for(let j=1;j<=336;j++){
 const s=etat(j),avant=JSON.stringify(s),lunes=D.lunes(s),index=(j-1)%28;
 assert.deepEqual(lunes.matin,precedent,'Même nuit du soir au matin suivant, jour '+j);
 assert.equal(lunes.soir.nom,noms[index]);assert.equal(lunes.soir.phase,phases[index]);assert.equal(lunes.soir.groupe,groupes[Math.floor(index/7)]);
 assert.equal(lunes.soir.date.jour,index+1);assert.equal(lunes.soir.date.mois,Math.floor((j-1)/28)+1);
 for(let h=0;h<24;h++){
  assert.deepEqual(D.lunes({...s,horloge:{...s.horloge,heures:h,minutes:59,secondes:59}}),lunes,'Les deux nuits dépendent de la date, pas de l’heure');
 }
 assert.equal(JSON.stringify(s),avant,'Aucune mutation ni donnée lunaire enregistrée');precedent=lunes.soir;
}
const debut=D.lunes(etat(1));
assert.deepEqual(debut.matin.date,{annee:411,mois:12,jour:28,saison:'Hiver'});
assert.equal(debut.matin.nom,'Zhen');assert.equal(debut.soir.nom,'Jiao');
assert.deepEqual(D.lunes(etat(337)).matin,precedent,'Passage au nouvel an');
assert.equal(D.lunes(etat(337)).soir.nom,'Jiao');
assert.equal(D.lunes(etat(0)).soir.nom,'Zhen','Jour de campagne zéro déjà permis par Monde');
assert.equal(D.lunes(etat(1,{annee:412,mois:7,jour:15})).soir.phase,'Pleine lune','Départ décalé');
assert.equal(D.lunes({...etat(1),dateDepart:undefined}).soir.nom,'Di','Anciennes campagnes sans date explicite');
const cycle=Array.from({length:28},(_,i)=>D.lunes(etat(i+1)).soir.phase);
for(const phase of ['Nouvelle lune','Premier quartier','Pleine lune','Dernier quartier'])assert.equal(cycle.filter(x=>x===phase).length,1);
for(const phase of ['Premier croissant','Gibbeuse croissante','Gibbeuse décroissante','Dernier croissant'])assert.equal(cycle.filter(x=>x===phase).length,6);
console.log('OK lunes : 336 jours, 8 064 créneaux horaires, 28 loges, 8 phases, continuité soir/matin, mois, années et date de départ.');
