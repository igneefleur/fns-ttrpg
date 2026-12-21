'use strict';
const assert=require('node:assert/strict'),D=require('../docs/javascripts/owd-monde-data.js');
const initial={v:1,temperature:12,temperatureAuto:true,temperatureMode:'progressif',temperatureSaisonMode:'progressif',dateDepart:{annee:412,mois:1,jour:1},horloge:{jours:1,heures:0,minutes:0,secondes:0}};
const before=JSON.stringify(initial),a=D.publierTemps(initial,'Voyage','Vers Berg',25*3600+60);
assert.equal(JSON.stringify(initial),before);assert.equal(a.publications.length,1);assert.equal(D.secondesCampagne(a.horloge),90060);
const samples=D.lireConditions(a.publications[0]);assert.equal(samples.length,26);assert.equal(samples[0].t,0);assert.ok(samples.some(s=>s.soleil.jour));assert.ok(samples.some(s=>!s.soleil.jour));
assert.ok(new Set(samples.map(s=>s.temperature)).size>1);assert.ok(samples.every(s=>s.date&&s.lunes));
const truncated=JSON.parse(JSON.stringify(a));truncated.publications[0].conditions.pop();assert.throws(()=>D.validate(truncated));
assert.equal(D.previsions(a,'year',0).length,12);
const partial=JSON.parse(JSON.stringify(a));delete partial.chronologieId;assert.throws(()=>D.validate(partial));
const cut=JSON.parse(JSON.stringify(a));let rows=JSON.parse(cut.publications[0].conditions[0].donnees);rows.pop();cut.publications[0].conditions[0].donnees=JSON.stringify(rows);assert.throws(()=>D.validate(cut));
const saved=JSON.stringify(a.publications[0]);a.temperature=-99;a.temperatureAuto=false;a.meteoSeed='change';
const b=D.publierTemps(a,'Repos','Une nuit',8*3600);assert.equal(JSON.stringify(b.publications[0]),saved);assert.equal(b.publications[1].debut,90060);
assert.equal(D.lireConditions(b.publications[1])[0].temperature,-99);
const legacy=D.publierTemps({...initial,horloge:{jours:5,heures:12,minutes:0,secondes:0}},'Suite','',3600);assert.equal(legacy.publications.length,2);assert.equal(legacy.publications[0].debut,0);assert.equal(legacy.publications[0].fin,4*86400+12*3600);
const store={[D.sync.BASE]:JSON.stringify({format:1,state:b})};assert.deepEqual(D.read(store),b);
for(const secs of [0,-1,.5,Infinity])assert.throws(()=>D.publierTemps(initial,'Voyage','',secs));assert.throws(()=>D.publierTemps(initial,'','',1));
assert.throws(()=>D.validate({...b,horloge:initial.horloge}));assert.throws(()=>D.validate({...b,publications:b.publications.concat(b.publications[1])}));
const player=D.horlogePersonnage(D.secondesCampagne(b.horloge));assert.equal(player.jours,b.horloge.jours-1);assert.equal(player.heures,b.horloge.heures);assert.equal(player.minutes,b.horloge.minutes);
console.log('OK publications : instantanés horaires immuables, soleil/météo, jours de campagne, reprise des anciennes horloges, validation et stockage.');
// La garde avant/après existante rend la validation atomique et idempotente,
// y compris pour les extensions déjà signées qui ne connaissent pas Monde 5.
{
 const E=require('../docs/javascripts/owd-sync.js').Compact,M=require('../docs/javascripts/owd-attr-map.js');
 const initial=M.blank();initial.etat.pe=80;initial.horloge={jours:0,heures:0,minutes:0,secondes:0};initial.inv.objets=[{ref:'r',nom:'Ration',qte:3}];
 const attrs=E.encode(initial),a=new E.Session(attrs,initial,null,{id:'a',actor:{id:'p',name:'Joueur'}}),b=new E.Session(attrs,initial,null,{id:'b',actor:{id:'p',name:'Joueur'}}),next=E.copy(initial);
 next.horloge.heures=1;next.etat.pe=60;next.inv.objets[0].qte=2;next.syncMonde={publication:'pub',secondes:3600};
 function guard(session){session.capture(next,{history:{kind:'synchronisation'},absolute:Object.fromEntries(Object.keys(E.flatten(next)).map(k=>[k,true]))});const op=Object.values(session.pending)[0];op.reversible.before=Object.assign({},E.flatten(initial),op.reversible.before);op.reversible.after=Object.assign({},E.flatten(next),op.reversible.after);return op;}
 const first=guard(a),duplicate=guard(b);attrs.owd_ops_test={current:JSON.stringify({epoch:a.epoch,ops:[first,duplicate]})};
 let read=E.read(attrs);assert.equal(read.state.horloge.heures,1);assert.equal(read.state.etat.pe,60);assert.equal(read.state.inv.objets[0].qte,2);assert.ok(read.conflicts.some(c=>c.id===duplicate.id&&c.rejected));
 const changed=E.copy(initial);changed.name='Autre modification';const edit=new E.Session(E.encode(initial),initial,null,{id:'before',actor:{id:'other'}});edit.capture(changed);const foreign=Object.values(edit.pending)[0];foreign.clock=0;
 attrs.owd_ops_test={current:JSON.stringify({epoch:a.epoch,ops:[foreign,first]})};read=E.read(attrs);assert.equal(read.state.horloge.heures,0);assert.equal(read.state.inv.objets[0].qte,3);
 attrs.owd_ops_test={current:JSON.stringify({epoch:a.epoch,ops:[first]})};read=E.read(attrs);
 const undo=E.historyPlan(read.state,read.ops.map(op=>{op=E.copy(op);if(op.history&&op.history.kind==='synchronisation')delete op.history;return op;}),'p',false,read.conflicts);
 assert.equal(undo.state.horloge.heures,0);assert.equal(undo.state.inv.objets[0].qte,3);
 console.log('OK transaction de synchronisation : doublon concurrent rejeté, aucune application partielle, conflit sur la fiche et annulation complète.');
}
{
 const fs=require('node:fs'),vm=require('node:vm'),E=require('../docs/javascripts/owd-sync.js').Compact,M=require('../docs/javascripts/owd-attr-map.js');
 const initial=M.blank(),attrs=E.encode(initial),session=new E.Session(attrs,initial,null,{id:'real-boot'}),source=fs.readFileSync('docs/javascripts/owd-roll20-boot.js','utf8');
 const context={window:{},C:E,storageIntent:{absolute:{}},mem:{'owd-perso':JSON.stringify(initial)},versionBloquee:false,SAVE_KEYS:{'owd-perso':true},ready:true,collaborationApplique:false,edition:true,miseANiveauDemandee:false,collaboration:session,journalPlayer:{id:'p'},updateStorageMaxima(){},actualiseStatutEnregistrement(){},scheduleSave(){}};
 vm.createContext(context);
 let a=source.indexOf('  window.__owdSyncMondeTransaction='),b=source.indexOf('  window.__owdRecupAccelere=',a);vm.runInContext(source.slice(a,b),context);
 a=source.indexOf('  window.__owdLocalStorage = {');b=source.indexOf('\n  };',a)+5;vm.runInContext(source.slice(a,b),context);
 context.window.__owdSyncMondeTransaction(initial);assert.equal(Object.keys(session.pending).length,0,'Armer la validation ne modifie pas le personnage');
 const next=E.copy(initial);next.horloge.heures=1;next.syncMonde={publication:'p1',secondes:3600};context.window.__owdLocalStorage.setItem('owd-perso',JSON.stringify(next));
 const op=Object.values(session.pending)[0];assert.equal(op.history.kind,'synchronisation');assert.ok(op.reversible.before['[["k","name"]]']);assert.ok(op.reversible.after['[["k","horloge"]]']);
 console.log('OK amorce réelle : garde armée sans écriture, capture complète uniquement à la sauvegarde finale.');
}
{
 const author={id:'mj',name:'MJ',avatar:'https://example.test/avatar.png'},meta={auteur:author,mode:'markdown',durees:{Heure:1}};
 const queued=D.creerCommitTemps(initial,'Premier commit','**Description**',3600,meta);
 assert.equal(D.secondesCampagne(queued.horloge),0);assert.equal((queued.publications||[]).length,0);assert.equal(queued.commitsEnAttente.length,1);
 assert.deepEqual(queued.commitsEnAttente[0].auteur,author);assert.equal(queued.commitsEnAttente[0].mode,'markdown');
 const saved=JSON.stringify(queued.commitsEnAttente[0]);author.name='Autre';assert.equal(queued.commitsEnAttente[0].auteur.name,'MJ');
 const second=D.creerCommitTemps({...queued,temperatureAuto:false,temperature:35},'Deuxième commit','Brut',1800,{auteur:author});
 assert.equal(second.commitsEnAttente.length,2);assert.equal(second.commitsEnAttente[1].debut,3600);assert.equal(JSON.stringify(second.commitsEnAttente[0]),saved);
 assert.equal(D.secondesCampagne(second.horloge),0);const pushed=D.pousserCommits(second);
 assert.equal(pushed.commitsEnAttente.length,0);assert.equal(pushed.publications.length,2);assert.equal(D.secondesCampagne(pushed.horloge),5400);
 assert.equal(JSON.stringify(pushed.publications[0]),saved);assert.equal(D.lireConditions(pushed.publications[1])[0].temperature,35);
 assert.throws(()=>D.pousserCommits(pushed));assert.equal(second.commitsEnAttente.length,2);
 const attrs={[D.sync.BASE]:JSON.stringify({format:1,state:second})};assert.equal(D.read(attrs).commitsEnAttente[1].titre,'Deuxième commit');
 console.log('OK Commit / Push : identité et Markdown conservés, plusieurs commits en attente, aucun temps diffusé avant Push, conditions figées et file vidée après envoi.');
}

{
 const author={id:'mj',name:'MJ'},direct=D.commitTemps(initial,'Direct','Description',61,{auteur:author,mode:'markdown'});
 assert.equal(D.secondesCampagne(direct.horloge),61);assert.equal(direct.publications.length,1);assert.equal(direct.commitsEnAttente.length,0);assert.equal(direct.publications[0].auteur.name,'MJ');
 const legacy={id:'legacy',debut:0,fin:100,titre:'Début de campagne',description:'Temps écoulé avant la première publication.'};const before=JSON.stringify(legacy);
 assert.deepEqual(D.libelleCommit(legacy),{titre:'5.0.0b',description:'Temps écoulé avant la 5.0.0b'});assert.equal(JSON.stringify(legacy),before);
 const bootstrap=D.commitTemps({...initial,horloge:{jours:1,heures:12,minutes:0,secondes:0}},'Suite','',1);
 assert.equal(bootstrap.publications[0].titre,'5.0.0b');assert.equal(bootstrap.publications[0].description,'Temps écoulé avant la 5.0.0b');
 const pending=D.creerCommitTemps(initial,'Ancien commit','',30),recovered=D.commitTemps(pending,'Nouveau commit','',31);
 assert.deepEqual(recovered.publications.map(p=>p.titre),['Ancien commit','Nouveau commit']);assert.equal(D.secondesCampagne(recovered.horloge),61);
 console.log('OK Commit direct, secondes, récupération des anciennes attentes et libellé 5.0.0b sans toucher aux conditions historiques.');
}
{
 const base={...initial,dateDepart:{annee:412,mois:12,jour:28},temperatureAuto:true,temperatureMode:'progressif',meteoSeed:'suppression'};
 const first=D.commitTemps(base,'Avant','',23*3600+57),middle=D.commitTemps(first,'À retirer','',3*3600+13),last=D.commitTemps({...middle,temperatureRegion:'enmerkar'},'Après','**Suite**',7200,{mode:'markdown',auteur:{id:'mj',name:'MJ'},durees:{Heure:2}});
 const snapshot=JSON.stringify(last),removed=last.publications[1],following=last.publications[2],edited=D.supprimerCommit(last,removed.id);
 assert.equal(JSON.stringify(last),snapshot,'La suppression travaille sur une copie');D.validate(edited);
 assert.deepEqual(edited.publications[0],last.publications[0]);assert.equal(edited.chronologieId,last.chronologieId);
 assert.equal(edited.publications.length,2);assert.equal(D.secondesCampagne(edited.horloge),last.publications[2].fin-(removed.fin-removed.debut));
 const moved=edited.publications[1];assert.equal(moved.debut,removed.debut);assert.equal(moved.fin-moved.debut,7200);assert.notEqual(moved.id,following.id);
 assert.equal(moved.titre,following.titre);assert.equal(moved.description,following.description);assert.equal(moved.mode,'markdown');assert.deepEqual(moved.auteur,following.auteur);assert.deepEqual(moved.durees,following.durees);
 const context=JSON.parse(moved.contexte),samples=D.lireConditions(moved);assert.equal(context.temperatureRegion,'enmerkar');assert.equal(samples[0].t,moved.debut);assert.equal(samples[0].temperature,D.meteoMonde(context).temperature);
 assert.deepEqual(samples[0].date,D.dateMonde(context.horloge,context.dateDepart));assert.equal(samples.at(-1).t,Math.floor((moved.fin-1)/3600)*3600);
 const period=D.intervalleCommit(moved);assert.equal(period.debut.date.annee,412);assert.equal(period.debut.date.mois,12);assert.equal(period.fin.date.annee,413);assert.equal(period.fin.date.mois,1);
 assert.equal(D.synchronisationInvalide(edited,{source:last.chronologieId,publication:first.publications[0].id,secondes:first.publications[0].fin}),false);
 for(const p of [removed,following])assert.equal(D.synchronisationInvalide(edited,{source:last.chronologieId,publication:p.id,secondes:p.fin}),true);
 const tail=D.supprimerCommit(last,following.id);assert.deepEqual(tail.publications,middle.publications);assert.deepEqual(tail.horloge,middle.horloge);
 const head=D.supprimerCommit(last,last.publications[0].id);assert.equal(head.publications[0].debut,0);D.validate(head);
 const empty=D.supprimerCommit(first,first.publications[0].id);assert.equal(empty.publications.length,0);assert.equal(D.secondesCampagne(empty.horloge),0);assert.throws(()=>D.supprimerCommit(empty,'absent'));
 const queued=D.creerCommitTemps(first,'Ancienne attente','',60),queuedDeletion=D.supprimerCommit(queued,first.publications[0].id);assert.equal(queuedDeletion.commitsEnAttente.length,0);assert.equal(D.secondesCampagne(queuedDeletion.horloge),60);
 assert.deepEqual(D.read({[D.sync.BASE]:JSON.stringify({format:1,state:edited})}),edited);
 console.log('OK suppression : durée retirée, calendrier et conditions recalculés, préfixe conservé, curseurs affectés invalidés, aucune mutation de la fiche.');
}

// Milieux indépendants de la région : température finale et contexte figés.
{
 const s={...initial,temperatureAuto:false,temperature:0,horloge:{jours:1,heures:12,minutes:0,secondes:0}};
 for(const region of Object.keys(D.regions)){
  const base={...s,temperatureRegion:region};
  for(const [lieu,jour,nuit] of [['exterieur',0,0],['ville',region==='abrassar'?18:1,region==='abrassar'?18:2],['interieur',9,9],['souterrain',region==='abrassar'?24:12,region==='abrassar'?24:12]]){
   const local={...base,temperatureLieu:lieu},night={...local,horloge:{...local.horloge,heures:0}};
   assert.equal(D.temperatureMonde(local),jour);assert.equal(D.temperatureMonde(night),nuit);
   assert.equal(D.meteoMonde(local).temperature,jour);assert.equal(D.meteoMonde(night).temperature,nuit);
   assert.equal(D.meteoMonde(local).temperatureExterieure,0);
   assert.equal(D.soleilPossible(local),lieu==='exterieur'||lieu==='ville');
  }
  assert.equal(D.temperatureMonde({...base,temperature:-20,temperatureLieu:'interieur'}),-1);
  assert.equal(D.temperatureMonde({...base,temperature:40,temperatureLieu:'interieur'}),29);
  assert.equal(D.temperatureMonde({...base,temperature:null,temperatureLieu:'souterrain'}),region==='abrassar'?24:12);
  assert.equal(D.temperatureMonde({...base,temperature:null,temperatureLieu:'interieur'}),null);
  const auto={...base,temperatureAuto:true,meteoChoix:{sky:'covered',wind:'strong',rain:'heavy',snow:'none',hail:'none',fog:'present',thunder:'present'}},out=D.temperatureMonde(auto);
  assert.equal(D.temperatureMonde({...auto,temperatureLieu:'ville'}),region==='abrassar'?D.arrondi(24+(out-24)/4):out+1);
  assert.equal(D.temperatureMonde({...auto,temperatureLieu:'interieur'}),D.arrondi((out+18)/2));
 }
 assert.throws(()=>D.validate({...s,temperatureLieu:'inconnu'}));
 const first=D.commitTemps({...s,horloge:{...s.horloge,heures:0},temperatureLieu:'ville',temperatureRegion:'enmerkar'},'Ville','',24*3600);
 const snapshot=JSON.stringify(first.publications[0]);
 const second=D.commitTemps({...first,temperatureLieu:'souterrain',temperatureRegion:'plateau-antique'},'Cave','',24*3600);
 assert.equal(JSON.stringify(second.publications[0]),snapshot);assert.deepEqual(D.lieuCommit(second.publications[0]),{region:'Enmerkar',lieu:'Ville',soleilPossible:true});
 assert.ok(D.lireConditions(second.publications[0]).every(r=>r.temperature===(r.soleil.jour?1:2)));
 assert.deepEqual(D.lieuCommit(second.publications[1]),{region:'Plateau antique',lieu:'Souterrain',soleilPossible:false});
 assert.ok(D.lireConditions(second.publications[1]).every(r=>r.temperature===12));
 assert.ok(D.previsions({...s,temperatureLieu:'souterrain'},'day',0).every(r=>r.mean===12));
 assert.ok(D.previsions({...s,temperatureLieu:'interieur'},'day',0).every(r=>r.mean===9));
 assert.equal(D.lieuCommit(a.publications[0]).lieu,'Extérieur');
 console.log('OK lieux : 4 régions, jour/nuit, automatique et manuel, prévisions, champs optionnels, commits immuables.');
}
