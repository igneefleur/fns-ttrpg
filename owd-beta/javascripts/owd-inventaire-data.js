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
  function backpack(items){return items.filter(function(o){return o.sac&&!o.dans&&Number(o.qte)===1&&o.ou==='dos';})[0]||null;}
  function weight(items,item){var tree=group({objets:items},item.ref);tree[0].dans='';return tree.reduce(function(n,o){return n+(Number(o.poids)||0)*totalQuantity(tree,o);},0);}
  function bind(items){var bag=backpack(items);items.forEach(function(o){
    if(o.ou==='poches'&&!o.dans&&!pocketFits(o)){o.ou='terre';o.emp=-1;}
    if(o!==bag&&!o.dans&&(o.ou==='sac'||o.ou==='sacep')){
      if(bag){var max=bag.tailleInterieure||(bag.cap>=100?'Moyenne':bag.cap>=50?'Petite':'Très petite');
        if(o.ou==='sac'&&o.taille&&TAILLES.indexOf(o.taille)>TAILLES.indexOf(max)){o.ou='terre';o.emp=-1;}
        else o.dans=bag.ref;
      }else{o.ou='terre';o.emp=-1;}
    }
  });} 
  // Les descendants décrivent le contenu d'UN exemplaire de la pile.
  // Les 55 zones anatomiques : ordre indépendant des emplacements de rangement.
  var equipGroups={
    sousvetement:['svTete','svTorse','svBrasD','svBrasG','svMainD','svMainG','svJambeD','svJambeG','svPiedD','svPiedG'],
    vetement:['vTete','vTorse','vBrasD','vBrasG','vMainD','vMainG','vJambeD','vJambeG','vPiedD','vPiedG'],
    survetement:['surCou','surEpauleD','surEpauleG','surCorps','surTorse','surHautDos','dos','surVentre','ceinture','surBrasD','surBrasG','mainD','mainG','surJambeD','surJambeG'],
    accessoire:['aCheveux','aFront','aOeilD','aOeilG','aOreilleD','aOreilleG','aCou','aPoitrine','aBrasD','aBrasG','aPoignetD','aPoignetG','aMainD1','aMainD2','aMainG1','aMainG2','aJambeD','aJambeG','aChevilleD','aChevilleG']
  };
  var equipSlots=Object.keys(equipGroups).reduce(function(a,k){return a.concat(equipGroups[k]);},[]);
  var aliases={tete:'vTete',haut:'vTorse',mains:'vMainD',bas:'vJambeD',pieds:'vPiedD',sousvet:'svTorse',oreilles:'aOreilleD',collier:'aCou',poignetG:'aPoignetG',poignetD:'aPoignetD',bagueG:'aMainG1',bagueD:'aMainD1',chevilleG:'aChevilleG',chevilleD:'aChevilleD',cape:'surHautDos'};
  var garment={tete:['Tete'],haut:['Torse','BrasD','BrasG'],mains:['MainD','MainG'],bas:['JambeD','JambeG'],pieds:['PiedD','PiedG'],hautbas:['Torse','BrasD','BrasG','JambeD','JambeG']};
  var accessories={oreilles:['aOreilleD','aOreilleG'],collier:['aCou'],poignet:['aPoignetD','aPoignetG'],bague:['aMainD1','aMainD2','aMainG1','aMainG2'],cheville:['aChevilleD','aChevilleG']};
  function migrateEquipment(o){
    var type=o.typeObjet, list=[],mode='tous',legacy=o.ou;
    if(Array.isArray(o.equipCases)){
      if(type==='rangement'){type=o.typeObjet='survetement';if(!o.equipCases.length)o.equipCases=[o.sac?'dos':'ceinture'];}
      if(equipGroups[type])o.equipCases=o.equipCases.filter(function(k,i,a){return equipGroups[type].indexOf(k)>=0&&a.indexOf(k)===i;});
      else o.equipCases=[];
      o.equipMode=o.equipMode==='un'?'un':'tous';
      if(aliases[legacy])o.ou=o.equipCases.indexOf(aliases[legacy])>=0?aliases[legacy]:(o.equipCases[0]||aliases[legacy]);
      return o;
    }
    var acc=String(o.acc||'').replace(/[GD]$/,'');
    if(o.vet==='tete'&&o.nom==='Scavenger Scarf'){type='survetement';list=['surCou'];if(legacy==='tete')o.ou='surCou';}
    else if(o.vet==='tete'&&o.nom==='Scholar Circlet'){type='accessoire';list=['aFront'];if(legacy==='tete')o.ou='aFront';}
    else if(acc==='sousvet'||type==='sousvetement'){
      type='sousvetement';list=garment.hautbas.map(function(k){return 'sv'+k;});
    }else if(o.sac||o.ceint||type==='rangement'||acc==='cape'){
      type='survetement';list=[o.sac?'dos':o.ceint?'ceinture':'surHautDos'];
    }else if(o.vet&&garment[o.vet]){
      type='vetement';list=garment[o.vet].map(function(k){return 'v'+k;});
    }else if(accessories[acc]){
      type='accessoire';list=accessories[acc].slice();mode=acc==='oreilles'?'tous':'un';
    }else if(equipGroups[type])list=[equipGroups[type][0]];
    if(list.length){o.typeObjet=type;o.equipCases=list;o.equipMode=mode;}
    if(aliases[legacy]&&o.ou===legacy)o.ou=aliases[legacy];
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
  var api={equipGroups:equipGroups,equipSlots:equipSlots,migrateEquipment:migrateEquipment,equipmentCases:equipmentCases,equipmentMode:equipmentMode,legacySlots:aliases,newRef:newRef,canContain:canContain,takeCost:takeCost,equipped:equipped,isolate:isolate,isolateAncestors:isolateAncestors,normalizeSlots:normalizeSlots,signature:signature,canMerge:canMerge,merge:merge,totalQuantity:totalQuantity,backpack:backpack,pocketFits:pocketFits,carrier:carrier,isCarried:isCarried,weight:weight,bind:bind,split:split,copy:copy,stable:stable,group:group,prepare:prepare,received:received,committed:committed,removed:removed,cancelled:function(state,job){return removed(state,{items:job.dest});}};
  root.OwdInventoryData=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
