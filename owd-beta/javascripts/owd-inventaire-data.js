/* Données du transfert : copies complètes, références distinctes et reçu
 * durable. Aucun don par le chat, aucune réduction des métadonnées d'objet. */
(function(root){'use strict';
  function copy(v){return JSON.parse(JSON.stringify(v));}
  function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+':'+stable(v[k]);}).join(',')+'}';return JSON.stringify(v);}
  function group(inv,ref){var items=inv&&inv.objets||[],first=items.filter(function(x){return x.ref===ref;})[0];if(!first)throw Error('Cet objet n’est plus dans cet inventaire.');
    var out=[first],ids=Object.create(null);ids[first.ref]=true;for(var i=0;i<out.length;i++)items.forEach(function(x){if(x.dans===out[i].ref&&!ids[x.ref]){ids[x.ref]=true;out.push(x);}});return copy(out);}
  function prepare(source,target,items,id){if(!source||!target||source===target||!items||!items.length)throw Error('Transfert invalide.');
    var refs=Object.create(null);items.forEach(function(x,i){if(!x.ref||refs[x.ref])throw Error('Référence d’objet invalide.');refs[x.ref]='ot'+id.replace(/[^a-zA-Z0-9]/g,'')+'_'+i;});
    var dest=copy(items);dest.forEach(function(x){var ref=x.ref;x.ref=refs[ref];x.dans=refs[x.dans]||'';x.ou='terre';x.emp=-1;});
    return {id:id,source:source,target:target,items:copy(items),dest:dest,phase:'receive'};}
  function received(state,job){var items=state&&state.inv&&state.inv.objets||[];return job.dest.every(function(x){var a=items.filter(function(o){return o.ref===x.ref;})[0];return !!a&&stable(a)===stable(x);});}
  function committed(state,job){return !!(state&&state.inv&&state.inv.transferts&&state.inv.transferts[job.id]===true);}
  function removed(state,job){var items=state&&state.inv&&state.inv.objets||[];return job.items.every(function(x){return !items.some(function(o){return o.ref===x.ref;});});}
  // Backpack links use the same stable refs as ordinary container contents.
  // « Par terre » appartient à la fiche, pas au chargement du personnage.
  // Les objets imbriqués suivent la localisation de leur contenant, même
  // lorsqu'ils conservent l'ancien repli technique ou="sac".
  var TAILLES=['Minuscule','Très petite','Petite','Moyenne','Grande','Très grande','Gigantesque'];
  function pocketFits(o){return !!o && TAILLES.indexOf(o.taille)>=0 && TAILLES.indexOf(o.taille)<=1;}
  function carrier(items){
    // Un seul index par calcul : le groupe au sol peut contenir des centaines
    // d'objets et leurs contenus sans multiplier les parcours de l'inventaire.
    var byRef=Object.create(null);
    (items||[]).forEach(function(o){if(o&&o.ref)byRef[o.ref]=o;});
    return function(item){
      var seen=Object.create(null),current=item;
      while(current){
        if(current.ref){if(seen[current.ref])return false;seen[current.ref]=true;}
        if(!current.dans || !byRef[current.dans])return current.ou!=='terre';
        current=byRef[current.dans];
      }
      return false;
    };
  }
  function isCarried(items,item){return carrier(items)(item);}
  // Le sac par défaut sert uniquement aux anciens ou="sac" sans référence.
  // Toutes les opérations explicites désignent le contenant par son ref.
  function bags(items){return portageSlots.map(function(k){return items.find(function(o){return o.sac&&!o.dans&&Number(o.qte)===1&&o.ou===k;});}).filter(Boolean);}
  function backpack(items){return bags(items)[0]||null;}
  function bagFor(items,lieu){
    var all=bags(items),m=/^sac(?:ep)?:(.+)$/.exec(String(lieu||''));
    return m?all.find(function(o){return o.ref===m[1];})||null:all[0]||null;
  }
  function bagFits(o,bag){
    if(!o||!bag||o===bag||o.ref&&o.ref===bag.ref)return false;
    var max=bag.tailleInterieure||(bag.cap>=100?'Moyenne':bag.cap>=50?'Petite':'Très petite');
    return !o.taille||TAILLES.indexOf(o.taille)<=TAILLES.indexOf(max);
  }
  function bagAccepts(items,o,bag){
    if(!bagFits(o,bag))return false;
    if(!o.ref||!items.some(function(x){return x.ref===o.ref;}))return true;
    try{return !group({objets:items},o.ref).some(function(x){return x.ref===bag.ref;});}catch(e){return false;}
  }
  function storageLieu(o){return o.dans&&(o.ou==='sac'||o.ou==='sacep')?o.ou+':'+o.dans:o.ou;}
  function weight(items,item){var tree=group({objets:items},item.ref);tree[0].dans='';return tree.reduce(function(n,o){return n+(Number(o.poids)||0)*totalQuantity(tree,o);},0);}
  function bind(items){var all=bags(items);items.forEach(function(o){
    if(o.ou==='poches'&&!o.dans&&!pocketFits(o)){o.ou='terre';o.emp=-1;}
    // Une destination explicite ne bascule jamais silencieusement vers un
    // autre contenant. Les liens existants suivent le sac sur le sol.
    var target=/^(sac|sacep):(.+)$/.exec(String(o.ou||''));
    if(target){
      var bag=bagFor(items,o.ou);
      if(bag&&bag!==o&&(target[1]==='sacep'||bagAccepts(items,o,bag))){o.ou=target[1];o.dans=bag.ref;}
      else{o.ou='terre';o.dans='';o.emp=-1;}
    }
    if(!o.dans&&(o.ou==='sac'||o.ou==='sacep')){
      var dest=all.find(function(b){return o!==b&&(o.ou==='sacep'||bagAccepts(items,o,b));});
      if(dest)o.dans=dest.ref;else{o.ou='terre';o.emp=-1;}
    }
  });} 
  // Les descendants décrivent le contenu d'UN exemplaire de la pile.
  // Deux couches habillées aux mêmes zones ; les mains et le portage
  // ont leurs propres cases, hors des quatre onglets anatomiques.
  var clothingZones=['Tete','Visage','Cou','Torse','BrasD','BrasG','MainD','MainG','Taille','JambeD','JambeG','PiedD','PiedG'];
  var equipGroups={
    sousvetement:clothingZones.map(function(k){return 'sv'+k;}),
    vetement:clothingZones.map(function(k){return 'v'+k;}),
    survetement:['surTete','surVisage','surCou','surTorse','surBrasD','surBrasG','surMainD','surMainG','ceinture','surJambeD','surJambeG','surPiedD','surPiedG'],
    accessoire:['aCheveux','aFront','aOeilD','aOeilG','aOreilleD','aOreilleG','aCou','aPoitrine','aBrasD','aBrasG','aPoignetD','aPoignetG','aMainD1','aMainG1','aJambeD','aJambeG','aChevilleD','aChevilleG']
  };
  var handSlots=['mainD','mainG'],portageSlots=['dos','ventre','flancD','flancG'];
  var independentSlots=handSlots.concat(portageSlots);
  var equipSlots=Object.keys(equipGroups).reduce(function(a,k){return a.concat(equipGroups[k]);},[]).concat(independentSlots);
  function equipmentGroup(type){return type==='sac'?['dos','ventre']:type==='besace'?['flancD','flancG']:equipGroups[type];}
  var aliases={tete:'vTete',haut:'vTorse',mains:'vMainD',bas:'vJambeD',pieds:'vPiedD',sousvet:'svTorse',oreilles:'aOreilleD',collier:'aCou',poignetG:'aPoignetG',poignetD:'aPoignetD',bagueG:'aMainG1',bagueD:'aMainD1',chevilleG:'aChevilleG',chevilleD:'aChevilleD',cape:'surTorse'};
  var garment={tete:['Tete'],haut:['Torse','BrasD','BrasG'],mains:['MainD','MainG'],bas:['JambeD','JambeG'],pieds:['PiedD','PiedG'],hautbas:['Torse','BrasD','BrasG','JambeD','JambeG']};
  // Les 25 types de vêtements : une seule définition partagée par la
  // Boutique, la migration et l'éditeur. vTete reste la clé stable du crâne.
  // Les types latéralisés peuvent occuper droite, gauche ou les deux côtés.
  var clothingTypes={
    couvre_chef:{label:'Couvre-chef',zones:['Tete']},
    masque:{label:'Masque',zones:['Visage']},
    casque:{label:'Casque',zones:['Tete','Visage']},
    masque_col:{label:'Masque à col',zones:['Visage','Cou']},
    col:{label:'Col',zones:['Cou']},
    passe_montagne:{label:'Passe-montagne',zones:['Tete','Cou']},
    cache_face:{label:'Passe-montagne intégral',zones:['Tete','Visage','Cou']},
    haut_sans_manches:{label:'Haut sans manches',zones:['Torse']},
    haut:{label:'Haut',zones:['Torse','BrasD','BrasG']},
    haut_montant_sans_manches:{label:'Haut montant sans manches',zones:['Cou','Torse']},
    haut_montant:{label:'Haut montant',zones:['Cou','Torse','BrasD','BrasG']},
    manche:{label:'Manche',side:['Bras'],single:true},
    bolero:{label:'Boléro',zones:['BrasD','BrasG']},
    gant:{label:'Gant',side:['Main']},
    gant_montant:{label:'Gant montant',side:['Main','Bras']},
    culotte:{label:'Pagne',zones:['Taille']},
    bas:{label:'Bas',zones:['Taille','JambeD','JambeG']},
    bas_integral:{label:'Bas intégral',zones:['Taille','JambeD','JambeG','PiedD','PiedG']},
    jambiere:{label:'Jambière',side:['Jambe']},
    chaussure:{label:'Chaussure',side:['Pied']},
    cuissarde:{label:'Cuissarde',side:['Pied','Jambe']},
    body_sans_manches:{label:'Justaucorps sans manches',zones:['Torse','Taille']},
    body_manches:{label:'Justaucorps',zones:['Torse','Taille','BrasD','BrasG']},
    robe_sans_manches:{label:'Robe sans manches',zones:['Torse','Taille','JambeD','JambeG']},
    robe:{label:'Robe',zones:['Torse','Taille','BrasD','BrasG','JambeD','JambeG']}
  };
  // Les sous-vêtements ont leur propre nomenclature et leurs propres
  // empreintes, non une traduction automatique des types de vêtements.
  // Une pièce anatomique unilatérale n'est jamais une paire : deux
  // manchons, deux chaussettes, etc. sont des objets indépendants.
  var underwearTypes={
    sous_bonnet:{label:'Sous-bonnet',zones:['Tete']},
    sous_masque:{label:'Sous-masque',zones:['Visage']},
    cache_cou:{label:'Cache-cou',zones:['Cou']},
    cache_tete:{label:'Cache-tête',zones:['Tete','Cou']},
    cache_face:{label:'Cache-face',zones:['Visage','Cou']},
    cache_tete_integral:{label:'Cache-tête intégral',zones:['Tete','Visage','Cou']},
    camisole:{label:'Camisole',zones:['Torse']},
    chemise:{label:'Chemise',zones:['Torse','BrasD','BrasG']},
    camisole_montante:{label:'Camisole montante',zones:['Cou','Torse']},
    chemise_montante:{label:'Chemise montante',zones:['Cou','Torse','BrasD','BrasG']},
    manchon_bras:{label:'Manchon de bras',side:['Bras'],single:true},
    sous_gant:{label:'Sous-gant',side:['Main'],single:true},
    sous_gant_montant:{label:'Sous-gant montant',side:['Main','Bras'],single:true},
    culotte:{label:'Culotte',zones:['Taille']},
    braies:{label:'Braies',zones:['Taille','JambeD','JambeG']},
    manchon_jambe:{label:'Manchon de jambe',side:['Jambe'],single:true},
    chaussette:{label:'Chaussette',side:['Pied'],single:true},
    chausse:{label:'Chausse',side:['Pied','Jambe'],single:true},
    collant:{label:'Collant',zones:['Taille','JambeD','JambeG','PiedD','PiedG']},
    body_sans_manches:{label:'Body sans manches',zones:['Torse','Taille']},
    body_manches:{label:'Body à manches',zones:['Torse','Taille','BrasD','BrasG']},
    combinaison_sans_manches:{label:'Combinaison sans manches',zones:['Torse','Taille','JambeD','JambeG']},
    combinaison:{label:'Combinaison',zones:['Torse','Taille','BrasD','BrasG','JambeD','JambeG']}
  };
  var outerwearTypes={
    couvre_casque:{label:'Couvre-casque',zones:['surTete']},
    voile:{label:'Voile',zones:['surVisage']},
    sur_gant:{label:'Sur-gant',side:['surMain'],single:true},
    surchaussure:{label:'Surchaussure',side:['surPied'],single:true},
    echarpe:{label:'Écharpe',zones:['surCou']},
    manteau:{label:'Manteau',zones:['surTorse','surBrasD','surBrasG','ceinture','surJambeD','surJambeG']},
    baudrier:{label:'Baudrier',zones:['surTorse']},
    cape:{label:'Cape',zones:['surTorse']},
    ceint:{label:'Ceinture',zones:['ceinture']},
    brassard:{label:'Brassard',side:['surBras']},
    cuissard:{label:'Cuissard',side:['surJambe']},
    pelerine:{label:'Pèlerine',zones:['surCou','surTorse']},
    harnais_superieur:{label:'Harnais supérieur',zones:['surTorse','ceinture']},
    harnais_inferieur:{label:'Harnais inférieur',zones:['ceinture','surJambeD','surJambeG']},
    harnais_integral:{label:'Harnais intégral',zones:['surTorse','ceinture','surJambeD','surJambeG']}
  };
  function equipmentTypes(type){
    return type==='vetement'?clothingTypes:type==='sousvetement'?underwearTypes:type==='survetement'?outerwearTypes:null;
  }
  function presetCases(type,key,side){
    var t=(equipmentTypes(type)||{})[key];if(!t)return [];
    var sides=side==='G'?['G']:side==='D'||t.single?['D']:['D','G'];
    var prefix=type==='sousvetement'?'sv':type==='vetement'?'v':'';
    return (t.zones||sides.reduce(function(a,b){return a.concat(t.side.map(function(k){return k+b;}));},[])).map(function(k){return prefix+k;});
  }
  function clothingCases(key,side,type){return presetCases(type||'vetement',key,side);}
  function sameCases(a,b){return a.length===b.length&&a.every(function(k){return b.indexOf(k)>=0;});}
  function clothingSide(o){
    var a=o.equipCases||[],d=a.some(function(k){return /D$/.test(k);}),g=a.some(function(k){return /G$/.test(k);});
    return d&&g?'DG':g?'G':d?'D':'DG';
  }
  function inferClothingType(o){
    if(o.equipMode==='un')return 'personnalise';
    var type=o.typeObjet||'vetement',types=equipmentTypes(type)||{},list=o.equipCases||[],keys=Object.keys(types);
    if(types[o.sousType]&&(types[o.sousType].side?['D','G','DG']:['DG']).some(function(side){return sameCases(list,presetCases(type,o.sousType,side));}))return o.sousType;
    for(var i=0;i<keys.length;i++){
      var key=keys[i],t=types[key];
      if((t.side?['D','G','DG']:['DG']).some(function(side){return sameCases(list,presetCases(type,key,side));}))return key;
    }
    return 'personnalise';
  }
  function applyClothingType(o,key,side){
    var type=o.typeObjet||'vetement',types=equipmentTypes(type)||{};
    if(!types[key]){o.sousType='personnalise';return o;}
    o.sousType=key;o.equipMode='tous';o.equipCases=presetCases(type,key,side);
    if(type==='survetement')o.ceint=key==='ceint';
    return o;
  }
  // Répartition des 101 anciens couvre-chefs, vérifiée sur leurs illustrations.
  var legacyHeads={"Ash-Filter Mask":"masque","Dancer Mask":"masque","Gold-Lich Mask":"masque","Jade-Lich Mask":"masque","Kazite Light Helmet":"masque","Kazite Cat Mask":"masque","Kazite Mask":"masque","Kazite Oni Mask":"masque","Krypteia Mask":"masque","Looter Mask":"masque","Master Kazite Cat Mask":"masque","Master Kazite Mask":"masque","Master Kazite Oni Mask":"masque","Pathfinder Mask":"masque","Scavenger Mask":"masque","Shadow Kazite Light Helmet":"masque","Slayer's Helmet":"masque","Virgin Helmet":"masque","Wolf Medic Helmet":"masque","Coralhorn Mask":"masque","Hound Mask":"masque","Scarab Mask":"masque","Tuanosaur Mask":"masque","Ammolite Helm":"casque","Antique Plate Sallet":"casque","Black Fur Helmet":"casque","Black Plate Helm":"casque","Blue Sand Helm":"casque","Brigand's Hat":"casque","Caged Armor Helm":"casque","Caldera Mail Helm":"casque","Crimson Plate Mask":"casque","Elite Plate Helm":"casque","Purple Festive Hat":"casque","Red Festive Hat":"casque","Fur Helm":"casque","Horror Helm":"casque","Kintsugi Helm":"casque","Manawall Helm":"casque","Noble Mask":"casque","Bright Nobleman Hat":"casque","Dark Nobleman Hat":"casque","Orichalcum Helmet":"casque","Padded Helm":"casque","Palladium Helm":"casque","Plate Helm":"casque","Runic Helm":"casque","Rust Lich Helmet":"casque","Scarlet Mask":"casque","Silver Helm":"casque","Tsar Helm":"casque","White Kintsugi Helmet":"casque","White Priest Mitre":"casque","Wolf Mage Helmet":"casque","Wolf Plate Full-Helm":"casque","Black Pearlbird Mask":"casque","Cauldron Helm":"casque","Jewel Bird Mask":"casque","Pearlbird Mask":"casque","Arcane Hood":"passe_montagne","Elite Hood":"passe_montagne","Jade Acolyte Cowl":"passe_montagne","Light Clothes Hood":"passe_montagne","Scavenger Hood":"passe_montagne","Tattered Hood":"passe_montagne","White Arcane Hood":"passe_montagne","White Priest Hood":"passe_montagne","Dark Worker Hood":"passe_montagne","Pale Worker's Hood":"passe_montagne","Patterned Worker Hood":"passe_montagne","Desert Veil":"cache_face","Elite Desert Veil":"cache_face","Master Desert Veil":"cache_face","Tenebrous Helm":"cache_face"};
  function legacyClothingType(o){
    switch(o.vet){
      case 'tete':return legacyHeads[o.nom]||(/mask|masque/i.test(o.nom||'')?'masque':/full.helm|casque intégral/i.test(o.nom||'')?'casque':'couvre_chef');
      case 'haut':return 'haut';case 'mains':return 'gant';case 'bas':return 'bas';case 'pieds':return 'chaussure';case 'hautbas':return 'robe';
    }return '';
  }
  function upgradeClothing(o){
    if(!o)return o;
    if(!Array.isArray(o.equipCases)){migrateEquipment(o);return o;}
    var old=o.equipCases.slice(),worn=old.indexOf(o.ou)>=0&&!o.dans,prev=o.ou;
    if(o.typeObjet==='sousvetement'&&sameCases(old,['svTorse','svBrasD','svBrasG','svJambeD','svJambeG'])&&o.equipMode!=='un'){
      o.equipCases=['svTorse','svBrasD','svBrasG','svTaille','svJambeD','svJambeG'];
    }else if(o.typeObjet==='vetement'){
      var legacy=garment[o.vet]||[],key=legacyClothingType(o);
      // Une configuration personnalisée préexistante ne perd aucune zone.
      if(key&&o.equipMode!=='un'&&sameCases(old,legacy.map(function(k){return 'v'+k;})))applyClothingType(o,key,'DG');
      else if(o.equipMode!=='un'&&sameCases(old,['vTorse','vBrasD','vBrasG','vJambeD','vJambeG']))applyClothingType(o,'robe');
      else o.sousType=inferClothingType(o);
    }
    if(worn&&o.equipCases.indexOf(prev)<0)o.ou=o.equipCases[0]||'terre';
    return o;
  }
  // Les anciennes zones d'épaule, de ventre et de dos deviennent le torse.
  // Le manteau couvre six zones, et dos reste réservé au sac.
  var removedOuter={surEpauleD:'surTorse',surEpauleG:'surTorse',surVentre:'surTorse',dos:'surTorse',surHautDos:'surTorse',surCorps:'surTorse'};
  var removedAccessory={aMainD2:'aMainD1',aMainG2:'aMainG1'};
  function upgradeAccessory(o){
    if(o.typeObjet!=='accessoire'||!Array.isArray(o.equipCases))return;
    if(!o.dans&&removedAccessory[o.ou]&&o.equipCases.indexOf(o.ou)>=0)o.ou=removedAccessory[o.ou];
    o.equipCases=Array.from(new Set(o.equipCases.map(function(k){return removedAccessory[k]||k;})));
  }
  function upgradeLayers(o){
    if(!o)return o;
    if(!Array.isArray(o.equipCases)){migrateEquipment(o);return o;}
    var old=o.equipCases.slice(),prev=o.ou;
    if(o.sac||o.typeObjet==='sac'||o.typeObjet==='besace'){
      var type=o.typeObjet==='besace'?'besace':'sac',zones=equipmentGroup(type);
      o.typeObjet=type;o.sac=true;o.ceint=false;o.sousType=type;o.equipCases=zones;o.equipMode='un';
      if(!o.dans&&old.indexOf(prev)>=0&&handSlots.indexOf(prev)<0&&zones.indexOf(prev)<0)o.ou=zones[0];
      return o;
    }
    if(o.typeObjet==='sousvetement'){
      if(o.sousType!=='personnalise'&&sameCases(old,['svTorse','svBrasD','svBrasG','svJambeD','svJambeG'])&&o.equipMode!=='un')applyClothingType(o,'combinaison');
      else if(o.sousType!=='personnalise')o.sousType=inferClothingType(o);
    }
    if(o.typeObjet==='rangement'&&o.ceint)o.typeObjet='survetement';
    if(o.typeObjet==='survetement'){
      var baldric=o.typeRangement==='baldric'||/\bbaldric\b/i.test(o.nom||'');
      if(baldric&&o.ceint&&sameCases(old,['ceinture'])){
        applyClothingType(o,'baudrier');
        if(prev==='ceinture'&&!o.dans)o.ou='surTorse';
      }else{
        o.equipCases=old.flatMap(function(k){return k==='surCorps'?['surTorse','surBrasD','surBrasG','ceinture','surJambeD','surJambeG']:[removedOuter[k]||k];}).filter(function(k,i,a){return equipGroups.survetement.indexOf(k)>=0&&a.indexOf(k)===i;});
        if(!o.equipCases.length&&o.ceint)o.equipCases=['ceinture'];
        if(!o.equipCases.length&&old.length&&old.every(function(k){return k==='mainD'||k==='mainG';})){
          o.typeObjet='autre';o.sousType='autre';o.ceint=false;return o;
        }
        if(o.sousType!=='personnalise'&&old.includes('surHautDos')&&!o.sousType)o.sousType=old.includes('surCou')?'pelerine':'cape';
        if(o.sousType!=='personnalise')o.sousType=inferClothingType(o);
        o.ceint=o.sousType==='ceint'||!!(o.ceint&&o.equipCases.indexOf('ceinture')>=0&&o.sousType==='personnalise');
        if(!o.dans&&old.indexOf(prev)>=0&&independentSlots.indexOf(prev)<0&&o.equipCases.indexOf(prev)<0)o.ou=removedOuter[prev]||o.equipCases[0]||'terre';
        if(prev==='dos'&&!o.dans&&old.indexOf(prev)>=0)o.ou='surTorse';
      }
    }
    return o;
  }
  function remapAttachments(items,o,wasBelt){
    if(wasBelt===!!o.ceint||!o.ref)return;
    var from=wasBelt?'ceint':'attache:'+o.ref,to=wasBelt?'attache:'+o.ref:'ceint';
    items.forEach(function(a){if(a.ou===from)a.ou=to;});
  }
  function upgradeInventory(items){
    var moved=[];
    items.forEach(function(o){
      if(!o)return;
      var wasBelt=!!o.ceint&&o.ou==='ceinture'&&!o.dans,prev=o.ou;
      var before=JSON.stringify(o.equipCases||[]);
      upgradeLayers(o);upgradeAccessory(o);
      if(wasBelt&&!o.ceint)remapAttachments(items,o,true);
      if((prev!==o.ou||(o.typeObjet==='survetement'&&before!==JSON.stringify(o.equipCases||[])))&&equipSlots.indexOf(o.ou)>=0&&independentSlots.indexOf(o.ou)<0)moved.push(o);
    });
    // Un passage direct depuis un schéma antérieur à 21 peut avoir déjà
    // déplacé le baudrier, alors que les accroches gardent l'ancienne clé.
    if(items.some(function(o){return o&&o.ou==='ceint';})&&!items.some(function(o){return o&&o.ceint&&o.ou==='ceinture'&&!o.dans;})){
      var candidates=items.filter(function(o){return o&&o.typeObjet==='survetement'&&o.sousType==='baudrier'&&o.ou==='surTorse'&&!o.dans&&(o.typeRangement==='baldric'||/\bbaldric\b/i.test(o.nom||''));});
      if(candidates.length===1)remapAttachments(items,candidates[0],true);
    }
    // Les pièces déjà en place ont priorité sur les supports déplacés.
    var taken=Object.create(null);
    items.filter(function(o){return o&&moved.indexOf(o)<0;}).concat(moved).forEach(function(o){
      if(o.dans||!equipmentGroup(o.typeObjet)||o.equipCases.indexOf(o.ou)<0||+o.qte!==1)return;
      var zones=o.equipMode==='un'?[o.ou]:o.equipCases;
      if(zones.some(function(k){return taken[k];})){
        if(moved.indexOf(o)>=0){o.ou='terre';o.emp=-1;}
        return;
      }
      zones.forEach(function(k){taken[k]=true;});
    });
    return items;
  }
  function upgradeStyles(items,restored){
    // Migration unique ; deux anciennes besaces du catalogue sont des
    // contenants latéraux. Les références et les enfants restent intacts.
    var occupied=Object.create(null),move=[];
    items.forEach(function(o){if(!o)return;
      if(restored&&restored.indexOf(o)>=0){if(o.sac&&!o.dans&&portageSlots.indexOf(o.ou)>=0)occupied[o.ou]=true;return;}
      migrateEquipment(o);
      if(o.typeObjet==='sac'&&(o.nom==='Primitive Satchel'||o.nom==='Scaled Satchel')){
        var was=o.ou;o.typeObjet='besace';o.sousType='besace';o.equipCases=equipmentGroup('besace');o.equipMode='un';
        if(!o.dans&&portageSlots.indexOf(was)>=0)move.push(o);
      }else if(o.sac&&!o.dans&&portageSlots.indexOf(o.ou)>=0)occupied[o.ou]=true;
    });
    move.forEach(function(o){var place=['flancD','flancG'].find(function(k){return !occupied[k];});o.ou=place||'terre';if(place)occupied[place]=true;});
    return items;
  }
  var accessories={oreilles:['aOreilleD','aOreilleG'],collier:['aCou'],poignet:['aPoignetD','aPoignetG'],bague:['aMainD1','aMainG1'],cheville:['aChevilleD','aChevilleG']};
  function migrateEquipment(o){
    var type=o.typeObjet, list=[],mode='tous',legacy=o.ou;
    if(Array.isArray(o.equipCases)){
      if(type==='rangement'){type=o.typeObjet=o.sac?'sac':'survetement';if(!o.equipCases.length)o.equipCases=[o.sac?'dos':'ceinture'];}
      if(type==='sousvetement'||type==='survetement'||type==='sac'||type==='besace'||o.sac)upgradeLayers(o);
      upgradeAccessory(o);
      type=o.typeObjet;var allowed=equipmentGroup(type);
      if(allowed)o.equipCases=o.equipCases.filter(function(k,i,a){return allowed.indexOf(k)>=0&&a.indexOf(k)===i;});
      else o.equipCases=[];
      o.equipMode=o.equipMode==='un'?'un':'tous';
      if(equipmentTypes(type)&&o.sousType!=='personnalise')o.sousType=inferClothingType(o);
      if(aliases[legacy])o.ou=o.equipCases.indexOf(aliases[legacy])>=0?aliases[legacy]:(o.equipCases[0]||aliases[legacy]);
      return o;
    }
    var acc=String(o.acc||'').replace(/[GD]$/,'');
    if(o.vet==='tete'&&o.nom==='Scavenger Scarf'){type='survetement';list=['surCou'];if(legacy==='tete')o.ou='surCou';}
    else if(o.vet==='tete'&&o.nom==='Scholar Circlet'){type='accessoire';list=['aFront'];if(legacy==='tete')o.ou='aFront';}
    else if(acc==='sousvet'||type==='sousvetement'){
      type='sousvetement';list=['svTorse','svBrasD','svBrasG','svTaille','svJambeD','svJambeG'];
    }else if(o.sac||o.ceint||type==='rangement'||acc==='cape'){
      type=o.sac?(type==='besace'?'besace':'sac'):'survetement';list=[type==='besace'?'flancD':o.sac?'dos':o.ceint?'ceinture':'surTorse'];
    }else if(o.vet&&garment[o.vet]){
      type='vetement';o.typeObjet=type;applyClothingType(o,legacyClothingType(o),'DG');list=o.equipCases;
    }else if(accessories[acc]){
      type='accessoire';list=accessories[acc].slice();mode=acc==='oreilles'?'tous':'un';
    }else if(equipmentGroup(type))list=[equipmentGroup(type)[0]];
    if(list.length){o.typeObjet=type;o.equipCases=list;o.equipMode=mode;}
    if(type==='accessoire'&&removedAccessory[legacy]&&!o.dans&&list.includes(removedAccessory[legacy]))o.ou=removedAccessory[legacy];
    if(aliases[legacy]&&o.ou===legacy)o.ou=list.indexOf(aliases[legacy])>=0?aliases[legacy]:(list[0]||aliases[legacy]);
    if(type==='vetement')o.sousType=inferClothingType(o);
    else if(type==='sousvetement'||type==='survetement'||type==='sac'||type==='besace')upgradeLayers(o);
    return o;
  }
  function equipmentCases(o){return (Array.isArray(o.equipCases)?o:migrateEquipment(Object.assign({},o))).equipCases||[];}
  function equipmentMode(o){return (Array.isArray(o.equipCases)?o:migrateEquipment(Object.assign({},o))).equipMode||'tous';}
  var slots=equipSlots.concat(Object.keys(aliases),['ceint','sacep']);
  function equipped(o){return (slots.indexOf(o.ou)>=0||String(o.ou||'').indexOf('attache:')===0)&&(!o.dans||o.ou==='sacep'||o.ou==='attache');}
  // Les anciennes références peuvent encore exister dans le Journal après une fusion.
  // Un espace aléatoire par vue et un compteur évitent aussi les collisions entre fenêtres.
  var refNamespace='',refSerial=0;
  function newRef(items,prefix){
    if(!refNamespace){
      try{if(root.crypto&&typeof root.crypto.randomUUID==='function')refNamespace=root.crypto.randomUUID().replace(/-/g,'');}catch(e){}
      if(!refNamespace)refNamespace=Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
    }
    var ref;do{ref=(prefix||'o')+refNamespace+'_'+(++refSerial).toString(36);}while(items&&items.some(function(o){return o.ref===ref;}));return ref;
  }
  function fresh(items){return newRef(items);}
  function split(items,item,q,ref){q=Number(q);if(!(q>0&&q<Number(item.qte)))throw Error('Indiquez une quantité inférieure à la pile.');
    if(!ref||items.some(function(o){return o.ref===ref;}))throw Error('Référence de pile invalide.');
    isolateAncestors(items,item);
    var tree=group({objets:items},item.ref),refs={},reserved=items.concat([{ref:ref}]);refs[item.ref]=ref;
    tree.slice(1).forEach(function(o){var child=fresh(reserved);refs[o.ref]=child;reserved.push({ref:child});});
    tree.forEach(function(o,i){o.ref=refs[o.ref];o.dans=refs[o.dans]||o.dans;if(i===0){o.qte=q;if(equipped(o)){o.ou='terre';o.emp=-1;o.dans='';}}});
    item.qte=Math.round((Number(item.qte)-q)*100)/100;Array.prototype.push.apply(items,tree);return tree[0];}
  function isolateAncestors(items,item,seen){seen=seen||{};if(!item.dans||seen[item.ref])return;seen[item.ref]=true;
    var p=items.filter(function(o){return o.ref===item.dans;})[0];if(p){isolateAncestors(items,p,seen);isolateSelf(items,p);}}
  function isolateSelf(items,item){if(Number(item.qte)>1)split(items,item,Math.round((Number(item.qte)-1)*100)/100,fresh(items));return item;}
  function isolate(items,item){isolateAncestors(items,item);return isolateSelf(items,item);}
  function normalizeSlots(items){items.slice().forEach(function(o){if(!equipped(o))return;
    if(Number(o.qte)<1||!isFinite(Number(o.qte))){o.ou='terre';o.dans='';o.emp=-1;}
    else if(Number(o.qte)>1)isolate(items,o);
  });}
  function signature(items,item,seen,child){seen=seen||{};if(seen[item.ref])throw Error('Contenu cyclique.');var next=Object.assign({},seen);next[item.ref]=true;var value={};
    Object.keys(item).forEach(function(k){if(['ref','dans','ou','emp','qte'].indexOf(k)<0)value[k]=item[k];});
    if(child&&item.ou==='sacep'){value.ou='sacep';value.emp=item.emp;}
    var contents=Object.create(null);items.filter(function(o){return o.dans===item.ref;}).forEach(function(o){var key=signature(items,o,next,true);contents[key]=Math.round(((contents[key]||0)+Number(o.qte))*100)/100;});
    return stable({objet:value,contenu:contents});}
  // Un contenant conserve une seule identité de contenu ; la quantité peut varier.
  function canContain(items,item,container){
    if(!item||!container||item===container||!item.contenu||!container.contenant||String(item.contenu)!==String(container.contenant))return false;
    try{
      if(group({objets:items},item.ref).some(function(o){return o.ref===container.ref;}))return false;
      var key=signature(items,item);
      return items.filter(function(o){return o!==item&&o.dans===container.ref;}).every(function(o){return signature(items,o)===key;});
    }catch(e){return false;}
  }
  function canMerge(items,a,b){if(!a||!b||a===b||equipped(a)||equipped(b)||a.ou!==b.ou||(a.dans||'')!==(b.dans||'')||!(Number(a.qte)>0&&Number(b.qte)>0))return false;
    try{return signature(items,a)===signature(items,b);}catch(e){return false;}}
  function merge(items,target,source){if(!canMerge(items,target,source))throw Error('Ces objets ne sont pas identiques.');
    isolateAncestors(items,target);isolateAncestors(items,source);
    var refs=group({objets:items},source.ref).map(function(o){return o.ref;});target.qte=Math.round((Number(target.qte)+Number(source.qte))*100)/100;
    for(var i=items.length-1;i>=0;i--)if(refs.indexOf(items[i].ref)>=0)items.splice(i,1);return target;}
  function totalQuantity(items,item){var q=Number(item.qte)||0,seen={},p=item;while(p&&p.dans){if(seen[p.ref])return 0;seen[p.ref]=true;p=items.filter(function(o){return o.ref===p.dans;})[0];if(p)q*=Number(p.qte)||0;}return q;}
  function takeCost(item){var hands=item&&item.mains;if(hands==null&&item&&item.arme)hands=item.arme.mains;return Math.max(0,(hands==='2 obligatoires'?3:Number(hands)===2?2:1)-(item&&item.rapide?1:0));}
  var api={underwearTypes:underwearTypes,portageSlots:portageSlots,handSlots:handSlots,bags:bags,bagFor:bagFor,bagFits:bagFits,bagAccepts:bagAccepts,storageLieu:storageLieu,upgradeStyles:upgradeStyles,outerwearTypes:outerwearTypes,equipmentTypes:equipmentTypes,presetCases:presetCases,equipmentGroup:equipmentGroup,independentSlots:independentSlots,upgradeLayers:upgradeLayers,upgradeInventory:upgradeInventory,remapAttachments:remapAttachments,clothingTypes:clothingTypes,clothingCases:clothingCases,clothingSide:clothingSide,inferClothingType:inferClothingType,applyClothingType:applyClothingType,upgradeClothing:upgradeClothing,equipGroups:equipGroups,equipSlots:equipSlots,migrateEquipment:migrateEquipment,equipmentCases:equipmentCases,equipmentMode:equipmentMode,legacySlots:aliases,newRef:newRef,canContain:canContain,takeCost:takeCost,equipped:equipped,isolate:isolate,isolateAncestors:isolateAncestors,normalizeSlots:normalizeSlots,signature:signature,canMerge:canMerge,merge:merge,totalQuantity:totalQuantity,backpack:backpack,pocketFits:pocketFits,carrier:carrier,isCarried:isCarried,weight:weight,bind:bind,split:split,copy:copy,stable:stable,group:group,prepare:prepare,received:received,committed:committed,removed:removed,cancelled:function(state,job){return removed(state,{items:job.dest});}};
  root.OwdInventoryData=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
