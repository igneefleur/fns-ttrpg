/* Données de Monde et conversion de l'ancien Camp. Aucune règle de personnage. */
(function(root){
  'use strict';
  var C=root.OwdSync||(typeof module==='object'&&module.exports?require('./owd-sync.js'):null);
  var sync=C.create({base:'owd_monde_base',prefix:'owd_monde_p_'});
  function value(a){return String(a&&typeof a==='object'?(a.current==null?'':a.current):(a==null?'':a));}
  function entier(n){n=Number(n);if(!Number.isFinite(n)||n<0)throw new Error('Horloge invalide');return Math.floor(n);}
  function clock(h){
    if(!h||typeof h!=='object'||Array.isArray(h))throw new Error('Horloge invalide');
    var s=entier(h.secondes),m=entier(h.minutes)+Math.floor(s/60),he=entier(h.heures)+Math.floor(m/60),j=entier(h.jours)+Math.floor(he/24);
    if(!Number.isSafeInteger(j)||j>999999999)throw new Error('Horloge hors limites');
    return {jours:j,heures:he%24,minutes:m%60,secondes:s%60};
  }
  var DEPART={annee:412,mois:2,jour:3};
  var MOIS=Object.freeze(['Clairciel','Ondepluie','Vertefeuille','Feusoleil','Hautzénith','Vifazur','Rousséclat','Âtrefeu','Soufflegivre','Soirétoile','Sombreciel','Primétoile']);
  var JOURS=Object.freeze(['Morndas','Tirdas','Middas','Turdas','Fredas','Loredas','Sundas']);
  var UNITES_TEMPS=Object.freeze([
    {nom:'Round',pluriel:'rounds',secondes:3},
    {nom:'Minute',pluriel:'minutes',secondes:60},
    {nom:'Heure',pluriel:'heures',secondes:3600},
    {nom:'Jour',pluriel:'jours',secondes:86400},
    {nom:'Semaine',pluriel:'semaines',secondes:7*86400},
    {nom:'Mois',pluriel:'mois',secondes:28*86400},
    {nom:'Année',pluriel:'années',secondes:336*86400}
  ].map(Object.freeze));
  // Convention OWD : le 1er de chaque mois est Morndas (quatre semaines).
  function jourSemaine(date){return JOURS[((date.jour-1)%7+7)%7];}
  function dateTexte(date){return jourSemaine(date)+' '+date.jour+' '+MOIS[date.mois-1]+' '+date.annee;}
  function dateDepart(d){
    if(d===undefined)return {annee:DEPART.annee,mois:DEPART.mois,jour:DEPART.jour};
    if(!d||typeof d!=='object'||Array.isArray(d)||!Number.isSafeInteger(d.annee)||d.annee<1||d.annee>1000000000||!Number.isInteger(d.mois)||d.mois<1||d.mois>12||!Number.isInteger(d.jour)||d.jour<1||d.jour>28)throw new Error('Date de départ invalide');
    return {annee:d.annee,mois:d.mois,jour:d.jour};
  }
  function dateMonde(h,depart){
    h=clock(h);depart=dateDepart(depart);
    var jours=(depart.annee-1)*336+(depart.mois-1)*28+depart.jour-1+h.jours-1;
    return dateDepuisJours(jours);
  }
  function dateDepuisJours(jours){
    var annee=Math.floor(jours/336)+1,reste=jours-(annee-1)*336,mois=Math.floor(reste/28)+1,jour=reste%28+1;
    return {annee:annee,mois:mois,jour:jour,saison:['Printemps','Été','Automne','Hiver'][Math.floor((mois-1)/3)]};
  }
  // Noms et ordre de https://fr.wikipedia.org/wiki/Loge_lunaire.
  // Convention OWD : une loge par nuit, Jiao le soir du 1er de chaque mois.
  // Ce calendrier fictif ne calcule pas la position astronomique des étoiles.
  var LOGES=[
    'Jiao','Kang','Di','Fang','Xin','Wei','Ji',
    'Nandou','Niu','Xunu','Xu','Wei','Yingshi','Dongbi',
    'Kui','Lou','Wei','Mao','Bi','Zuixi','Shen',
    'Dongjing','Yugui','Liu','Qixing','Zhang','Yi','Zhen'
  ];
  function luneDate(date){
    var j=date.jour,phase;
    if(j===1){phase='Nouvelle lune';}
    else if(j<8){phase='Premier croissant';}
    else if(j===8){phase='Premier quartier';}
    else if(j<15){phase='Gibbeuse croissante';}
    else if(j===15){phase='Pleine lune';}
    else if(j<22){phase='Gibbeuse décroissante';}
    else if(j===22){phase='Dernier quartier';}
    else{phase='Dernier croissant';}
    return {date:date,nom:LOGES[j-1],phase:phase};
  }
  function lunes(s){
    var date=dateMonde(s.horloge,s.dateDepart);
    var jours=(date.annee-1)*336+(date.mois-1)*28+date.jour-1;
    // La nuit est nommée par la date de son soir, y compris après minuit.
    return {matin:luneDate(dateDepuisJours(jours-1)),soir:luneDate(date)};
  }
  function secondesCampagne(h){h=clock(h);return Math.max(0,(h.jours-1)*86400+h.heures*3600+h.minutes*60+h.secondes);}
  function horlogePersonnage(total){
    if(!Number.isSafeInteger(total)||total<0)throw new Error('Horloge de personnage invalide');
    return {jours:Math.floor(total/86400),heures:Math.floor(total%86400/3600),minutes:Math.floor(total%3600/60),secondes:total%60};
  }
  function dureeTexte(n){var h=horlogePersonnage(n),out=[];[['jours','j'],['heures','hr'],['minutes','min'],['secondes','s']].forEach(function(k){if(h[k[0]])out.push(h[k[0]]+' '+k[1]);});return out.join(' ')||'0 s';}
  function contexteTemps(s){var n={v:1};['horloge','dateDepart','temperature','temperatureAuto','temperatureMode','temperatureSaisonMode','temperatureRegion','temperatureLieu','meteoSeed','meteoSeedMode','meteoChoix'].forEach(function(k){if(s[k]!==undefined)n[k]=C.copy(s[k]);});return n;}
  function idTemps(){return 't-'+Date.now().toString(36)+'-'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2));}
  function conditionsTemps(s,from,to){
    if(Math.ceil((to-from)/3600)>100000)throw new Error('Découpez cette durée en plusieurs publications plus courtes.');
    var base=secondesCampagne(s.horloge),rows=[];
    for(var t=from;t<to;t=Math.min(to,(Math.floor(t/3600)+1)*3600)){
      var n=contexteTemps(s);n.horloge=advance(s.horloge,t-base);var m=meteoMonde(n),sun=soleil(n);
      rows.push({t:t,date:dateMonde(n.horloge,n.dateDepart),lunes:lunes(n),temperature:m.temperature,soleil:sun,meteo:{humidite:m.humidity,nuages:m.cloudCover,vent:m.wind,precipitations:m.precipitation,visibilite:m.visibilityKm,phenomenes:m.phenomena.selection}});
    }
    var chunks=[];for(var i=0;i<rows.length;i+=12)chunks.push({id:'c'+i,donnees:JSON.stringify(rows.slice(i,i+12))});return chunks;
  }
  function validePublications(s){
    function check(list,start){
      if(!Array.isArray(list))throw new Error('Historique Monde invalide');
      var ids={},last=start;
      list.forEach(function(p){
        if(!p||p.format!==1||typeof p.contexte!=='string'||typeof p.id!=='string'||ids[p.id]||typeof p.titre!=='string'||!p.titre.trim()||typeof p.description!=='string'||!Number.isSafeInteger(p.debut)||p.debut!==last||!Number.isSafeInteger(p.fin)||p.fin<=p.debut||!Array.isArray(p.conditions)||!p.conditions.length)throw new Error('Historique de temps incomplet ou concurrent : recharger Monde.');
        lireConditions(p);ids[p.id]=true;last=p.fin;
      });return last;
    }
    var pubs=s.publications||[],pending=s.commitsEnAttente||[];
    if(pubs.length&&(typeof s.chronologieId!=='string'||!s.chronologieId))throw new Error('Historique de temps incomplet : identité absente.');
    var last=check(pubs,0);
    if(pubs.length&&last!==secondesCampagne(s.horloge))throw new Error('L’horloge ne correspond pas au dernier commit envoyé.');
    if(pending.length){var end=check(pending,last);if(end<=secondesCampagne(s.horloge))throw new Error('Historique de temps en attente invalide');}
    else if(s.commitsEnAttente!==undefined&&!Array.isArray(s.commitsEnAttente))throw new Error('Historique de temps en attente invalide');
  }
  function libelleCommit(p){
    if(p.debut===0&&p.titre==='Début de campagne'&&/^Temps écoulé avant la première publication\.?$/.test(p.description))return {titre:'5.0.0b',description:'Temps écoulé avant la 5.0.0b'};
    return {titre:p.titre,description:p.description};
  }
  function commitTemps(s,titre,description,secondes,meta){
    // Un seul geste public : préparer puis envoyer dans la même sauvegarde.
    return pousserCommits(creerCommitTemps(s,titre,description,secondes,meta));
  }
  function intervalleCommit(p){
    var contexte=JSON.parse(p.contexte);
    function instant(t){var h=advance({jours:1,heures:0,minutes:0,secondes:0},t);return {horloge:h,date:dateMonde(h,contexte.dateDepart)};}
    return {debut:instant(p.debut),fin:instant(p.fin)};
  }
  function synchronisationInvalide(s,cursor){
    if(!cursor)return false;
    if(cursor.source&&s.chronologieId&&cursor.source!==s.chronologieId)return true;
    return !!cursor.publication&&!(s.publications||[]).some(function(p){return p.id===cursor.publication&&p.fin===cursor.secondes;});
  }
  function supprimerCommit(s,id){
    validate(s);
    // Les anciens commits sont déjà des durées validées par leur auteur.
    var out=(s.commitsEnAttente||[]).length?pousserCommits(s):C.copy(s),pubs=out.publications||[],index=pubs.findIndex(function(p){return p.id===id;});
    if(index<0)throw new Error('Ce commit a déjà été supprimé.');
    var removed=pubs[index],duration=removed.fin-removed.debut;
    out.publications=pubs.slice(0,index).concat(pubs.slice(index+1).map(function(p){
      var next=C.copy(p),context=JSON.parse(p.contexte);
      next.id=idTemps();next.debut-=duration;next.fin-=duration;
      context.horloge=advance({jours:1,heures:0,minutes:0,secondes:0},next.debut);
      next.contexte=JSON.stringify(contexteTemps(context));
      next.conditions=conditionsTemps(context,next.debut,next.fin);next.nbConditions=next.conditions.length;
      return next;
    }));
    out.horloge=advance(out.horloge,-duration);out.commitsEnAttente=[];
    validate(out);return out;
  }
  function creerCommitTemps(s,titre,description,secondes,meta){
    validate(s);meta=meta||{};
    var preview=contexteTemps(s),published=s.publications||[],pending=s.commitsEnAttente||[];
    preview.publications=C.copy(published.concat(pending));if(s.chronologieId)preview.chronologieId=s.chronologieId;
    if(pending.length)preview.horloge=advance(s.horloge,pending[pending.length-1].fin-secondesCampagne(s.horloge));
    var prepared=publierTemps(preview,titre,description,secondes),out=C.copy(s),oldCount=preview.publications.length;
    prepared.publications.slice(oldCount).forEach(function(p){p.mode=meta.mode==='markdown'?'markdown':'plain';p.auteur={id:String(meta.auteur&&meta.auteur.id||''),name:String(meta.auteur&&meta.auteur.name||''),avatar:String(meta.auteur&&meta.auteur.avatar||'')};if(meta.durees)p.durees=C.copy(meta.durees);});
    out.chronologieId=prepared.chronologieId;out.commitsEnAttente=prepared.publications.slice(published.length);validate(out);return out;
  }
  function pousserCommits(s){
    validate(s);var pending=s.commitsEnAttente||[];if(!pending.length)throw new Error('Aucun commit à envoyer.');
    var out=C.copy(s),end=pending[pending.length-1].fin;out.publications=(out.publications||[]).concat(out.commitsEnAttente);out.commitsEnAttente=[];
    out.horloge=advance(s.horloge,end-secondesCampagne(s.horloge));validate(out);return out;
  }
  function publierTemps(s,titre,description,secondes){
    validate(s);if(typeof titre!=='string'||!titre.trim()||titre.length>160)throw new Error('Donnez un titre (160 caractères maximum).');
    if(typeof description!=='string'||description.length>10000)throw new Error('Description trop longue.');
    if(!Number.isSafeInteger(secondes)||secondes<=0)throw new Error('Choisissez une durée positive.');
    var n=C.copy(s),from=secondesCampagne(s.horloge),to=from+secondes;
    if(!Number.isSafeInteger(to))throw new Error('Durée trop grande');
    n.publications=n.publications||[];n.chronologieId=n.chronologieId||idTemps();
    function publication(a,b,title,desc){var conditions=conditionsTemps(s,a,b);return {id:idTemps(),titre:title,description:desc,debut:a,fin:b,contexte:JSON.stringify(contexteTemps(s)),conditions:conditions,nbConditions:conditions.length,creeLe:Date.now(),format:1};}
    if(!n.publications.length&&from>0)n.publications.push(publication(0,from,'5.0.0b','Temps écoulé avant la 5.0.0b'));
    n.publications.push(publication(from,to,titre.trim(),description));n.horloge=advance(s.horloge,secondes);validate(n);return n;
  }
  function lireConditions(p){
    if(!Array.isArray(p.conditions)||!Number.isInteger(p.nbConditions)||p.conditions.length!==p.nbConditions)throw new Error('Conditions historiques incomplètes');
    var rows=[];p.conditions.forEach(function(c,i){if(!c||c.id!=='c'+(i*12)||typeof c.donnees!=='string')throw new Error('Conditions historiques incomplètes');var data=JSON.parse(c.donnees);if(!Array.isArray(data))throw new Error('Conditions historiques invalides');rows=rows.concat(data);});
    if(rows.length!==1+Math.floor((p.fin-1)/3600)-Math.floor(p.debut/3600)||!rows.length||rows[0].t!==p.debut)throw new Error('Conditions historiques manquantes');
    rows.forEach(function(r,i){if(!Number.isSafeInteger(r.t)||r.t<p.debut||r.t>=p.fin||i&&r.t!==(Math.floor(rows[i-1].t/3600)+1)*3600||r.temperature!==null&&!Number.isFinite(r.temperature)||!r.soleil)throw new Error('Conditions historiques invalides');});return rows;
  }
  function validate(s){
    if(!s||s.v!==1)throw new Error('Version de Monde incompatible');
    var h=clock(s.horloge),t=s.temperature;validePublications(s);dateDepart(s.dateDepart);
    if(t!==null&&(typeof t!=='number'||!Number.isFinite(t)||Math.abs(t)>999))throw new Error('Température invalide');
    if(s.temperatureAuto!==undefined&&typeof s.temperatureAuto!=='boolean')throw new Error('Mode automatique invalide');
    if(s.temperatureMode!==undefined&&['brut','progressif'].indexOf(s.temperatureMode)<0)throw new Error('Mode de température invalide');
    if(s.temperatureSaisonMode!==undefined&&['brut','progressif'].indexOf(s.temperatureSaisonMode)<0)throw new Error('Mode saisonnier invalide');
    if(s.temperatureRegion!==undefined&&!Object.prototype.hasOwnProperty.call(REGIONS,s.temperatureRegion))throw new Error('Région inconnue');
    if(s.temperatureLieu!==undefined&&!Object.prototype.hasOwnProperty.call(LIEUX,s.temperatureLieu))throw new Error('Lieu inconnu');
    if(s.meteoSeed!==undefined&&(typeof s.meteoSeed!=='string'||!s.meteoSeed.trim()||s.meteoSeed.length>80))throw new Error('Graine météo invalide');
    if(s.meteoChoix!==undefined)moteurMeteo().phenomena.validateChoices(s.meteoChoix);
    if(s.meteoSeedMode!==undefined&&['default','custom'].indexOf(s.meteoSeedMode)<0)throw new Error('Mode de graine météo invalide');
    // Une base mal formée n'est jamais réécrite après une lecture partielle.
    if(Object.keys(h).some(function(k){return h[k]!==s.horloge[k];}))throw new Error('Horloge distante non normalisée');
    return s;
  }
  var REGIONS={chersonese:'Chersonèse',enmerkar:'Enmerkar','plateau-antique':'Plateau antique',abrassar:'Abrassar'};
  // Le milieu s'applique à la température extérieure finale ; les anciens états restent à l'extérieur.
  var LIEUX={exterieur:'Extérieur',ville:'Ville',interieur:'Intérieur',souterrain:'Souterrain'};
  function lieu(s){return s.temperatureLieu||'exterieur';}
  function soleilPossible(s){return lieu(s)==='exterieur'||lieu(s)==='ville';}
  function levant(s){return s.temperatureRegion==='abrassar'&&lieu(s)==='ville';}
  function temperatureLieu(s,exterieur,sun){
    if(lieu(s)==='souterrain')return s.temperatureRegion==='abrassar'?24:12;
    if(exterieur===null)return null;
    // Champ de force de Levant : amortir 75 % de l'ecart a 24 degres.
    if(levant(s))return arrondi(24+(exterieur-24)*0.25);
    var t=lieu(s)==='interieur'?arrondi((exterieur+18)/2):lieu(s)==='ville'?exterieur+(sun.jour?1:2):exterieur;
    return Math.max(-999,Math.min(999,t));
  }
  function lieuCommit(p){var c=JSON.parse(p.contexte);return {region:REGIONS[c.temperatureRegion||'chersonese'],lieu:LIEUX[lieu(c)],soleilPossible:soleilPossible(c)};}
  var SAISONS={
    'Printemps':{lever:8,pic:14,coucher:20,jour:16,nuit:4},
    'Été':{lever:7,pic:14,coucher:21,jour:32,nuit:16},
    'Automne':{lever:8,pic:14,coucher:20,jour:16,nuit:4},
    'Hiver':{lever:9,pic:14,coucher:19,jour:0,nuit:-8}
  };
  // Références Abrassar validées ; même calendrier et évolution du jour que les autres régions.
  var SAISONS_ABRASSAR=createSaisonsAbrassar();
  function createSaisonsAbrassar(){var o={},temps=[[48,12],[64,24],[48,12],[32,0]];Object.keys(SAISONS).forEach(function(k,i){o[k]=Object.assign({},SAISONS[k],{jour:temps[i][0],nuit:temps[i][1]});});return o;}
  var NOMS_SAISONS=['Printemps','Été','Automne','Hiver'],TRANSITIONS=[14,7,14,7];
  function arrondi(n){return Math.sign(n)*Math.floor(Math.abs(n)+0.5+1e-10)||0;}
  function jourAnnee(s){var d=dateMonde(s.horloge,s.dateDepart);return (d.mois-1)*28+d.jour-1;}
  function climatJour(s,jour){
    jour=((jour%336)+336)%336;
    var saison=Math.floor(jour/84),j=jour%84+1,x=j-0.5;
    var refs=s.temperatureRegion==='abrassar'?SAISONS_ABRASSAR:SAISONS,base=refs[NOMS_SAISONS[saison]],out={lever:base.lever,pic:14,coucher:base.coucher,jour:base.jour,nuit:base.nuit,jourSaison:j};
    if(s.temperatureSaisonMode!=='progressif')return out;
    var avant=(saison+3)%4,apres=(saison+1)%4,r=TRANSITIONS[saison];
    // Une transition commune de 21 jours, échantillonnée au milieu du jour.
    ['jour','nuit'].forEach(function(k){
      if(x<r){var a=refs[NOMS_SAISONS[avant]][k];out[k]=a+(base[k]-a)*(TRANSITIONS[avant]+x)/(TRANSITIONS[avant]+r);}
      else if(x>84-r){var b=refs[NOMS_SAISONS[apres]][k];out[k]=base[k]+(b-base[k])*(x-(84-r))/(r+TRANSITIONS[apres]);}
    });
    // 6 jours d'approche, 2 jours de pic (42–43), 6 jours de retour.
    var p=j>=36&&j<=41?4*(j-35)/7:j===42||j===43?4:j>=44&&j<=49?4*(50-j)/7:0;
    var delta=saison===1?p:saison===3?-p:0;out.jour+=delta;out.nuit+=delta;
    // Soleil au plus haut à 14 h ; horaires retenus à l'heure entière.
    out.lever=arrondi(8-Math.sin(2*Math.PI*(jour+0.5-42)/336));out.coucher=28-out.lever;
    return out;
  }
  function climat(s){return climatJour(s,jourAnnee(s));}
  function soleil(s){
    var c=climat(s),h=s.horloge.heures,position='Nuit';
    if(h===c.lever)position='Lever du soleil';
    else if(h===c.coucher)position='Coucher du soleil';
    else if(h===c.pic)position='Soleil au plus haut';
    else if(h>c.lever&&h<c.pic)position='Soleil montant';
    else if(h>c.pic&&h<c.coucher)position='Soleil descendant';
    return {lever:c.lever,pic:c.pic,coucher:c.coucher,position:position,jour:h>=c.lever&&h<c.coucher};
  }
  function temperatureBase(s){
    validate(s);
    if(s.temperatureAuto!==true)return s.temperature==null?null:arrondi(s.temperature);
    var jour=jourAnnee(s),c=climatJour(s,jour),h=s.horloge.heures;
    // Une seule valeur entière pour tout le créneau horaire.
    if(s.temperatureMode!=='progressif')return arrondi(h>=c.lever&&h<c.coucher?c.jour:c.nuit);
    var min=c.nuit-2,max=c.jour+2,f=c.lever-1,v;
    function nuit(depart,arrivee,heure){
      // Retrouver le profil validé : 4 h à l'équinoxe, 7 h en été,
      // 3 h en hiver. Adapter la durée pendant les transitions saisonnières.
      var duree=Math.max(1,Math.ceil(Math.abs(depart.jour-arrivee.nuit)/2));
      // La référence nocturne doit être atteinte avant l'approche du minimum.
      duree=Math.min(duree,24+arrivee.lever-3-depart.coucher);
      var u=Math.max(0,Math.min(1,(heure-depart.coucher)/duree));
      return depart.jour+(arrivee.nuit-depart.jour)*u;
    }
    if(h<f-1)v=nuit(climatJour(s,jour-1),c,h+24);
    else if(h===f-1)v=c.nuit-1;
    else if(h<=12)v=min+(c.jour-min)*(h-f)/(12-f);
    else if(h<=14)v=c.jour;
    else if(h<=17)v=c.jour+(h===16?2:1);
    else if(h<=c.coucher)v=c.jour;
    else v=nuit(c,climatJour(s,jour+1),h);
    var bas=arrondi(min),haut=arrondi(max);
    if(h===f)return bas;
    if(h===16)return haut;
    // Une seule tranche pour chaque extrême, même après l'arrondi final.
    return Math.max(bas+1,Math.min(haut-1,arrondi(v)));
  }

  function moteurMeteo(){
    var M=root.OwdMeteo||(typeof module==='object'&&module.exports?require('./owd-meteo.js'):null);
    if(!M)throw new Error('Moteur météo indisponible : recharger la fiche.');
    return M;
  }
  function meteoMonde(s){
    validate(s);
    var M=moteurMeteo();
    var date=dateMonde(s.horloge,s.dateDepart),day=M.calendar.dateToDay(date);
    var base=temperatureBase(s),sun=soleil(s);
    var m=M.getRegionEngine(s.temperatureRegion||'chersonese',s.meteoSeedMode==='default'?'0':s.meteoSeed||'0').getHourly(day,s.horloge.heures,base,sun);
    var thermal=M.phenomena.describe(m,sun.jour,s.meteoChoix);
    var exterior=base===null?null:arrondi(base+(s.temperatureAuto===true?thermal.modifier:0));
    // Une tempête forcée doit conserver une vitesse compatible avec son intensité.
    var storm=thermal.selection.sandstorm,visibility=m.visibilityKm,wind=m.wind,precipitation=m.precipitation;
    if(storm&&storm!=='none'){
      var range=M.phenomena.sandstormWind[storm];
      if(s.meteoChoix&&s.meteoChoix.sandstorm){wind=Object.assign({},wind,{speedKph:Math.max(range[0],Math.min(range[1],wind.speedKph))});precipitation={type:'none',active:false,amountMm:0,rateMmH:0,intensity:0};}
      if(!levant(s))visibility=Math.min(visibility,M.phenomena.sandstormVisibility[storm]);
    }
    // Le champ protege uniquement la ville ; les forcages de la region sont conserves.
    // Le ressenti exterieur (ci-dessus) est amorti une seule fois par temperatureLieu.
    if(levant(s)){
      var local=Object.assign({},thermal.selection,{sandstorm:'none'});
      if(local.wind==='strong'){local.wind='light';wind=Object.assign({},wind,{speedKph:Math.max(M.phenomena.thresholds.lightWindKph,Math.min(M.phenomena.thresholds.strongWindKph-1,wind.speedKph))});}
      else if(wind.speedKph>=M.phenomena.thresholds.strongWindKph)wind=Object.assign({},wind,{speedKph:M.phenomena.thresholds.strongWindKph-1});
      var components=M.phenomena.evaluate(local,sun.jour).map(function(c){return Object.assign({},c,{icon:M.phenomena.iconName(c.category,c.id,sun.jour)});});
      thermal={selection:local,components:components,modifier:components.reduce(function(n,c){return n+c.modifier;},0)};
    }
    return Object.assign({},m,{wind:wind,precipitation:precipitation,visibilityKm:visibility,phenomena:thermal,temperatureBase:base,temperatureExterieure:exterior,
      temperature:temperatureLieu(s,exterior,sun)});
  }
  function temperatureMonde(s){
    validate(s);
    // Une saisie manuelle est la température extérieure finale, sans correction météo.
    if(s.temperatureAuto!==true)return temperatureLieu(s,s.temperature==null?null:arrondi(s.temperature),soleil(s));
    return meteoMonde(s).temperature;
  }

  // Prévisions à la demande : 24 créneaux, sept jours ou douze mois OWD.
  // Même calcul et mêmes forçages que l'heure affichée ; aucun tirage autonome.
  var forecastCache=new Map();
  function previsions(s,period,offset){
    validate(s);s=contexteTemps(s);offset=offset||0;
    if(['day','week','year'].indexOf(period)<0||!Number.isInteger(offset)||Math.abs(offset)>10000)throw new Error('Période de prévision invalide');
    var cacheState=Object.assign({},s,{horloge:Object.assign({},s.horloge,{heures:0,minutes:0,secondes:0})});
    var key=JSON.stringify([cacheState,period,offset]);
    if(forecastCache.has(key))return C.copy(forecastCache.get(key));
    var initial=C.copy(s),out=[],firstDay=s.horloge.jours,currentDate=dateMonde(s.horloge,s.dateDepart),yearDay=(currentDate.mois-1)*28+currentDate.jour-1;
    function at(day,hour){
      // Une prévision peut précéder le début de campagne : déplacer son
      // origine locale, jamais l'horloge réelle ni les données enregistrées.
      var absolute=(currentDate.annee-1)*336+yearDay+day-firstDay;
      if(absolute<0)throw new Error('Prévision antérieure à l’année 1');
      var date=dateDepuisJours(absolute),n=C.copy(initial);
      n.dateDepart={annee:date.annee,mois:date.mois,jour:date.jour};
      n.horloge={jours:1,heures:hour,minutes:0,secondes:0};
      return {state:n,report:meteoMonde(n)};
    }
    function aggregate(day,count,label){
      var min=Infinity,max=-Infinity,total=0,samples=0,types={},sample=null,date=null;
      for(var d=0;d<count;d++)for(var h=0;h<24;h++){
        var a=at(day+d,h),m=a.report;
        if(m.temperature!==null){min=Math.min(min,m.temperature);max=Math.max(max,m.temperature);total+=m.temperature;samples++;}
        if(h===12){var id=JSON.stringify(m.phenomena.selection);types[id]=(types[id]||0)+1;if(!sample||types[id]>types[sample.key])sample={key:id,report:m};}
        if(!date)date=dateMonde(a.state.horloge,a.state.dateDepart);
      }
      // Moyenne de toutes les heures, nuit comprise ; pas le milieu des extrêmes.
      return {label:label,date:date,min:min===Infinity?null:min,max:max===-Infinity?null:max,mean:samples?total/samples:null,report:sample.report};
    }
    if(period==='day')for(var h=0;h<24;h++){
      var a=at(firstDay+offset,h);
      out.push({label:h+' h',hour:h,date:dateMonde(a.state.horloge,a.state.dateDepart),min:a.report.temperature,max:a.report.temperature,mean:a.report.temperature,report:a.report});
    }
    else if(period==='week')for(var d=0;d<7;d++)out.push(aggregate(firstDay+offset*7+d,1,null));
    else for(var m=0;m<12;m++)out.push(aggregate(firstDay-yearDay+offset*336+m*28,28,MOIS[m]));
    if(forecastCache.size>=4)forecastCache.delete(forecastCache.keys().next().value);
    forecastCache.set(key,out);return C.copy(out);
  }

  function advance(h,seconds){
    h=clock(h);var n=Number(seconds);
    if(!Number.isSafeInteger(n))throw new Error('Durée invalide');
    var total=Math.max(0,h.jours*86400+h.heures*3600+h.minutes*60+h.secondes+n);
    return clock({jours:Math.floor(total/86400),heures:Math.floor(total%86400/3600),minutes:Math.floor(total%3600/60),secondes:total%60});
  }
  function fromLegacy(attrs){
    var h={jours:1,heures:8,minutes:0,secondes:0},raw=value(attrs.owd_camp_h),c={},t=null;
    if(raw){
      var m=/^(\d+),(\d+)$/.exec(raw);if(!m)throw new Error('Ancienne horloge Camp illisible');
      h=clock({jours:Number(m[1]),heures:0,minutes:Number(m[2]),secondes:0});
    }
    raw=value(attrs.owd_camp_conf);
    if(raw){c=JSON.parse(raw);if(!c||typeof c!=='object'||Array.isArray(c)||Number(c.v||1)>1)throw new Error('Ancienne configuration Camp incompatible');}
    if(c.degres!=null){t=Number(c.degres);if(!Number.isFinite(t)||Math.abs(t)>999)throw new Error('Ancienne température illisible');}
    else if(c.milieu){
      // Table historique, utilisée UNIQUEMENT pour conserver la température
      // affichée à la conversion. Monde n'offre plus de milieu ni de calcul.
      var anciens={'souterrain':[12,12],'toundra':[-10,-25],'montagne':[-5,-15],'foret-hiver':[3,-3],'plateau':[12,0],'cote':[20,14],'foret-ete':[22,12],'marais':[28,22],'tropicale':[30,24],'volcanique':[40,32],'desert':[42,18]};
      var paire=anciens[c.milieu];if(paire)t=paire[h.heures>=5&&h.heures<22?0:1];
    }
    return {v:1,horloge:h,temperature:t};
  }
  function read(attrs){var r=sync.read(attrs);return r?validate(r.state):fromLegacy(attrs||{});}
  var api={contexteTemps:contexteTemps,supprimerCommit:supprimerCommit,intervalleCommit:intervalleCommit,synchronisationInvalide:synchronisationInvalide,commitTemps:commitTemps,libelleCommit:libelleCommit,creerCommitTemps:creerCommitTemps,pousserCommits:pousserCommits,secondesCampagne:secondesCampagne,horlogePersonnage:horlogePersonnage,dureeTexte:dureeTexte,publierTemps:publierTemps,lireConditions:lireConditions,sync:sync,clock:clock,advance:advance,dateDepart:dateDepart,dateMonde:dateMonde,mois:MOIS,jours:JOURS,unitesTemps:UNITES_TEMPS,jourSemaine:jourSemaine,dateTexte:dateTexte,validate:validate,read:read,fromLegacy:fromLegacy,regions:REGIONS,lieux:LIEUX,lieu:lieu,soleilPossible:soleilPossible,levant:levant,lieuCommit:lieuCommit,climatVersion:5,meteoMonde:meteoMonde,previsions:previsions,temperatureBase:temperatureBase,temperatureMonde:temperatureMonde,climat:climat,climatJour:climatJour,soleil:soleil,lunes:lunes,arrondi:arrondi};
  root.OwdMondeData=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
