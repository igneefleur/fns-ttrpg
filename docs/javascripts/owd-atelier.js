/* Atelier de vêtements : nomenclature de la fiche et quantités de fabrication du barème. */
(function (root) {
  "use strict";
  var modifiers=typeof module === "object" && module.exports ? require("./owd-fabrication-modificateurs.js") : root.OwdFabricationModifiers;
  var zones = { Tete:"Crâne", Visage:"Visage", Cou:"Cou", Torse:"Torse",
    Bras:"Bras", Main:"Main", Taille:"Bassin", Jambe:"Jambe", Pied:"Pied" };
  var labels = Object.assign({}, zones);
  ["Bras","Main","Jambe","Pied"].forEach(function (k) {
    labels[k+"G"] = zones[k] + " gauche"; labels[k+"D"] = zones[k] + " droit";
    if (k === "Main" || k === "Jambe") labels[k+"D"] += "e";
  });
  // Les survêtements disposent de leurs propres emplacements d'équipement.
  var outerZones={surTete:"Crâne",surVisage:"Visage",surCou:"Cou",surTorse:"Torse",surBras:"Bras",surMain:"Main",ceinture:"Bassin",surJambe:"Jambe",surPied:"Pied"};
  Object.assign(labels,outerZones);
  ["Bras","Main","Jambe","Pied"].forEach(function(k){labels["sur"+k+"G"]=labels[k+"G"];labels["sur"+k+"D"]=labels[k+"D"];});
  var validCategories=["sousvetement","vetement","survetement"];
  var rigidityNames=["Souple","Ferme","Rigide"];
  function slug(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); }
  function optionalNumber(n) {
    if(n===null||n===undefined||String(n).trim()==="")return null;
    var v=Number(String(n).replace(",","."));
    return Number.isFinite(v)&&v>=0&&v<=1e7?v:null;
  }
  function parseCraftTables(tables) {
    function find(head) {
      var t=tables.find(function(t){return t[0]&&t[0].join("|")===head;});
      if(!t)throw Error("Table de fabrication manquante : "+head);
      return t.slice(1);
    }
    var quantities={},techniques={};
    find("Emplacement|Unités").forEach(function(r){
      var key=Object.keys(zones).find(function(k){return zones[k]===r[0];});
      var n=Number(r[1]);if(!key||!Number.isSafeInteger(n)||n<=0)throw Error("Quantité de structure invalide.");
      quantities[key]=n;
    });
    find("Emplacement de survêtement|Unités").forEach(function(r){
      var key=Object.keys(outerZones).find(function(k){return outerZones[k]===r[0];});
      var n=Number(r[1]);if(!key||!Number.isSafeInteger(n)||n<=0||Object.hasOwn(quantities,key))throw Error("Quantité de survêtement invalide.");
      quantities[key]=n;
    });
    find("Technique|Structure|Composant secondaire|Emplacement 1|Emplacement 2|Outil|Lieu").forEach(function(r){
      var id=slug(r[0]),structure=r[1].split(",").map(function(v){return v.trim();}),components=!r[2]||r[2]==="—"?[]:r[2].split(",").map(function(v){return v.trim();}),slots=[r[3],r[4]],tool=r[5]||"",place=r[6]||"";
      if(!techniqueRules[id]||structure.join("|")!==techniqueRules[id].structure.join("|")||components.join("|")!==assemblyCategories[id].join("|")||slots.join("|")!==techniqueSlots[id].join("|")||tool!==techniqueRules[id].tool||place!==techniqueRules[id].place||techniques[id])throw Error("Technique incohérente : "+r[0]);
      techniques[id]={id:id,label:r[0],structure:structure,components:components,slots:slots,tool:tool,place:place};
    });
    find("Technique|Heures de travail par unité|Heures d’attente").forEach(function(r){
      var id=slug(r[0]),hours=Number(r[1]),waiting=Number(r[2]);
      if(!techniques[id]||Object.hasOwn(techniques[id],"hoursPerUnit")||!Number.isSafeInteger(hours)||hours<=0||hours%2||!Number.isSafeInteger(waiting)||waiting<0||waiting%2||r[2]==="")throw Error("Durée de fabrication invalide : "+r[0]);
      techniques[id].hoursPerUnit=hours;techniques[id].waitingHours=waiting;
    });
    if(!enabledTechniques.every(function(id){return techniques[id]&&techniques[id].hoursPerUnit>0&&Number.isFinite(techniques[id].waitingHours);}))throw Error("Barème des durées incomplet.");
    if(Object.keys(quantities).length!==Object.keys(zones).length+Object.keys(outerZones).length||Object.keys(techniques).length!==enabledTechniques.length)throw Error("Barème de fabrication incomplet.");
    return {quantities:quantities,techniques:techniques,catalogue:{},aliasMateriaux:{},fonds:{},patrons:{},corps:{},creditsPatrons:{}};

  }
  function textValue(s,fallback) { return typeof s==="string"?s.slice(0,120):fallback; }
  var properties=[{"id":"protection_physique","label":"Protection physique","unit":"pt","group":"Protection","step":5},{"id":"protection_feu","label":"Protection feu","unit":"pt","group":"Protection","step":5},{"id":"protection_froid","label":"Protection froid","unit":"pt","group":"Protection","step":5},{"id":"protection_eclair","label":"Protection éclair","unit":"pt","group":"Protection","step":5},{"id":"protection_decomposition","label":"Protection décomposition","unit":"pt","group":"Protection","step":5},{"id":"protection_ethere","label":"Protection éthéré","unit":"pt","group":"Protection","step":5},{"id":"protection_brut","label":"Protection brut","unit":"pt","group":"Protection","step":5},{"id":"resistance_physique","label":"Résistance physique","unit":"%","group":"Résistance"},{"id":"resistance_feu","label":"Résistance feu","unit":"%","group":"Résistance"},{"id":"resistance_froid","label":"Résistance froid","unit":"%","group":"Résistance"},{"id":"resistance_eclair","label":"Résistance éclair","unit":"%","group":"Résistance"},{"id":"resistance_decomposition","label":"Résistance décomposition","unit":"%","group":"Résistance"},{"id":"resistance_ethere","label":"Résistance éthéré","unit":"%","group":"Résistance"},{"id":"resistance_brut","label":"Résistance brut","unit":"%","group":"Résistance"},{"id":"puissance_physique","label":"Puissance physique","unit":"pt","group":"Puissance","step":5},{"id":"puissance_feu","label":"Puissance feu","unit":"pt","group":"Puissance","step":5},{"id":"puissance_froid","label":"Puissance froid","unit":"pt","group":"Puissance","step":5},{"id":"puissance_eclair","label":"Puissance éclair","unit":"pt","group":"Puissance","step":5},{"id":"puissance_decomposition","label":"Puissance décomposition","unit":"pt","group":"Puissance","step":5},{"id":"puissance_ethere","label":"Puissance éthéré","unit":"pt","group":"Puissance","step":5},{"id":"puissance_brut","label":"Puissance brut","unit":"pt","group":"Puissance","step":5},{"id":"amplification_physique","label":"Amplification physique","unit":"%","group":"Amplification"},{"id":"amplification_feu","label":"Amplification feu","unit":"%","group":"Amplification"},{"id":"amplification_froid","label":"Amplification froid","unit":"%","group":"Amplification"},{"id":"amplification_eclair","label":"Amplification éclair","unit":"%","group":"Amplification"},{"id":"amplification_decomposition","label":"Amplification décomposition","unit":"%","group":"Amplification"},{"id":"amplification_ethere","label":"Amplification éthéré","unit":"%","group":"Amplification"},{"id":"amplification_brut","label":"Amplification brut","unit":"%","group":"Amplification"},{"id":"perte_pv","label":"Perte PV","unit":"%","group":"Perte"},{"id":"perte_pe","label":"Perte PE","unit":"%","group":"Perte"},{"id":"perte_pm","label":"Perte PM","unit":"%","group":"Perte"},{"id":"perte_pi","label":"Perte PI","unit":"%","group":"Perte"},{"id":"perte_ps","label":"Perte PS","unit":"%","group":"Perte"},{"id":"perte_ph","label":"Perte PH","unit":"%","group":"Perte"},{"id":"perte_pr","label":"Perte PR","unit":"%","group":"Perte"},{"id":"gain_pv","label":"Gain PV","unit":"%","group":"Gain"},{"id":"gain_pe","label":"Gain PE","unit":"%","group":"Gain"},{"id":"gain_pm","label":"Gain PM","unit":"%","group":"Gain"},{"id":"gain_pi","label":"Gain PI","unit":"%","group":"Gain"},{"id":"gain_ps","label":"Gain PS","unit":"%","group":"Gain"},{"id":"gain_ph","label":"Gain PH","unit":"%","group":"Gain"},{"id":"gain_pr","label":"Gain PR","unit":"%","group":"Gain"},{"id":"defense_chaud","label":"Défense chaud","unit":"°C","group":"Défense"},{"id":"defense_froid","label":"Défense froid","unit":"°C","group":"Défense"},{"id":"vitesse_marche","label":"Vitesse de marche","unit":"pas","group":"Vitesse"},{"id":"vitesse_escalade","label":"Vitesse d’escalade","unit":"pas","group":"Vitesse"},{"id":"vitesse_nage","label":"Vitesse de nage","unit":"pas","group":"Vitesse"},{"id":"recuperation_d_action","label":"Récupération d'action","unit":"DA","group":"Récupération"},{"id":"poches","label":"Poches","unit":"L","group":"Poches","step":1},{"id":"acces_rapides","label":"Accès rapides","unit":"emplacement","group":"Utilitaire"},{"id":"accroches","label":"Accroches","unit":"emplacement","group":"Utilitaire"},{"id":"charge","label":"Charge","unit":"kg","group":"Utilitaire"},{"id":"pc_max","label":"PC maximum","unit":"pt","group":"Utilitaire"},{"id":"memoire","label":"Mémoire","unit":"pt","group":"Utilitaire"},{"id":"resistance_alterations","label":"Résistance aux altérations","unit":"pt","group":"Altérations"},{"id":"amplification_alterations","label":"Amplification des altérations","unit":"pt","group":"Altérations"}];
  properties=properties.concat(modifiers.uniqueProperties);
  var propertyMap=Object.fromEntries(properties.map(function(p){return [p.id,p];}));
  function integer(v,max){return Math.max(0,Math.min(max,Math.floor(Number(v)||0)));}
  var maximumPropertyLevel=1e7,maximumAllocatedPoints=1e9;
  function qualityLevel(v){return Math.max(-10,Math.min(10,Math.trunc(Number(v)||0)));}
  // Les affinités naturelles sont stockées sans facteur d'échelle : 1 point = 10 en Q0.
  function effectiveAffinity(base,quality){return integer(base,1e7)*(10+qualityLevel(quality));}
  function effectiveAffinities(mat,quality){return Object.fromEntries(Object.entries(mat.affinites||{}).filter(function(e){return propertyMap[e[0]]&&integer(e[1],1e7)>0;}).map(function(e){return [e[0],effectiveAffinity(e[1],quality)];}));}
  function propertyLevel(v){return integer(v,maximumPropertyLevel); }
  // Discount each individual level; cumulative price remains monotonic even
  // when the first levels are free. All allocations are explicit.
  function propertyCost(level,n,affinity,baseCost=100){
    level=propertyLevel(level);affinity=integer(affinity,1e9);
    // Le prix marginal du niveau N vaut N × le coût de niveau 1 de la propriété.
    // On retire l’affinité cumulée de chaque niveau marginal, sans prix négatif.
    var zero=Math.min(level,Math.floor(affinity/baseCost));
    return baseCost/2*(level*(level+1)-zero*(zero+1))-affinity*(level-zero);
  }
  function affordableLevel(points,n,affinity,baseCost){var low=0,high=1;while(high<1e7&&propertyCost(high,n,affinity,baseCost)<=points)high=Math.min(high*2,1e7);if(propertyCost(high,n,affinity,baseCost)<=points)return high;while(low+1<high){var mid=Math.floor((low+high)/2);if(propertyCost(mid,n,affinity,baseCost)<=points)low=mid;else high=mid;}return low;}
  // Les allocations ne peuvent jamais être négatives ; tranches de dix.
  function allocatedPoints(v){return Math.floor(integer(v,maximumAllocatedPoints)/10)*10;}
  function propertyAmount(prop,level){return prop.unique?Math.min(1,propertyLevel(level)):(prop.group==="Perte"?-1:1)*propertyLevel(level)*(prop.step||1); }
  // Purchased levels stay nonnegative. Only direct adjacency penalties may yield a negative net level.
  function netPropertyAmount(prop,level){return level<0&&metalPenaltyIds.includes(prop.id)?-propertyAmount(prop,-level):propertyAmount(prop,level);}
  function isPreciousStone(record){return !!record&&(record.pierrePrecieuse===true||[record.sousCategorieBoutique,record.typeGarniture,record.matiere].some(function(v){return typeof v==="string"&&/^pierres? precieuses?$/.test(slug(v.trim()));}));}
  // Main structure has a fixed two-column layout. Only orthogonal edges count.
  var metalStructureNote="En structure : chaque paire adjacente de lingots ou plaques impose -1 aux trois vitesses, +1 % aux pertes de PE et PM, -1 % au gain de PR. Les affinités de protection et résistance ne sont pas dupliquées.";
  var metalPenaltyIds=["vitesse_marche","vitesse_escalade","vitesse_nage","perte_pe","perte_pm","gain_pr"];
  function usesMetalAdjacency(mat){return !!mat&&["Lingots","Plaques"].includes(mat.sousCategorieBoutique)&&(mat.adjacenceMetallique===true||mat.metal===true||slug(mat.matiere||"")==="metal"||/^owd:(lingot|plaques):/.test(mat.id||""));}
  function metalAdjacency(craft,zone,n){
    var units=(zone.materials||[]).slice(0,n).map(function(id){return usesMetalAdjacency(craft.catalogue[id]);}),pairs=[],participants=new Set();
    [[0,1],[0,2],[1,3],[2,3]].forEach(function(e){if(units[e[0]]&&units[e[1]]){pairs.push(e);participants.add(e[0]);participants.add(e[1]);}});
    return {pairs:pairs,participants:participants,penalties:Object.fromEntries(metalPenaltyIds.map(function(id){return [id,-pairs.length];}))};
  }
  function structureAffinities(craft,zone,n){var affinities={},unknown=0,uniqueEligible=new Set(),adjacency=metalAdjacency(craft,zone,n);
    function give(id,amount){if(amount>0)affinities[id]=integer((affinities[id]||0)+amount,1e9);}
    function collect(values,qualities,linked){(values||[]).forEach(function(id,i){var mat=craft.catalogue[id];if(!mat)return;if(mat.affinites==null)unknown++;
      var quality=(qualities||[])[i],own=effectiveAffinities(mat,quality);
      Object.entries(mat.affinites||{}).forEach(function(e){if(propertyMap[e[0]]?.unique&&e[1]>0)uniqueEligible.add(e[0]);});
      // Only a main structure can reference the garnish at exactly the same index.
      if(linked&&Number.isInteger(mat.affinitePierreIncrustee)&&mat.affinitePierreIncrustee>0){var gem=craft.catalogue[(zone.garnitures||[])[i]];if(isPreciousStone(gem)){var first=Object.entries(gem.affinites||{}).find(function(e){return propertyMap[e[0]]&&Number(e[1])>0;});if(first)own[first[0]]=(own[first[0]]||0)+effectiveAffinity(mat.affinitePierreIncrustee,quality);}}
      Object.entries(own).forEach(function(e){give(e[0],e[1]);});
    });}
    collect((zone.materials||[]).slice(0,n),zone.qualities,true);
    // Secondary components and technique slots do not activate adjacency.
    (assemblyCategories[zone.technique]||[]).forEach(function(category){collect((zone.assembly||{})[category],(zone.assemblyQualities||{})[category]);});
    var t=zone.bonus&&zone.bonus[zone.technique];if(t)Object.keys(t.values||{}).forEach(function(category){collect(t.values[category],(t.qualities||{})[category]);});
    collect((zone.garnitures||[]).slice(0,n),zone.garnitureQualities);
    return {affinities:affinities,unknown:unknown,adjacency:adjacency,uniqueEligible:uniqueEligible};
  }
  function migratePoints(craft,zone,n){if(zone.allocationUnit==="points")return;var affinities=structureAffinities(craft,zone,n).affinities,old=zone.allocations||{};
    zone.allocations=Object.fromEntries(properties.filter(function(p){return propertyLevel(old[p.id])>0;}).map(function(p){var lvl=propertyLevel(old[p.id]),cost=propertyCost(lvl,n,affinities[p.id]||0,modifierFor(zone,p.id).cost);return [p.id,Math.max(10,Math.ceil(cost/10)*10)];}));zone.allocationUnit="points";
  }
  // Each anatomical slot carries its own category and slot context; persisted
  // investments remain nonnegative raw points in increments of ten.
  function modifierFor(zone,id){
    var context=zone.modifierContext;
    return context?modifiers.profile(id,context.slot,context.category):modifiers.neutralProfile(id);
  }
  function rawThreshold(level,n,affinity,mod){
    if(level<=0)return 0;
    if(mod.factor===0)return null;
    return Math.max(10,Math.ceil(propertyCost(level,n,affinity,mod.cost)*10/mod.factor)*10);
  }
  // Progress within the current level, expressed in EFFECTIVE points, after
  // applying the current slot's modifiers and its accumulated affinities.
  function propertyProgress(row,n){
    if(!row||row.modifier.factor===0||row.unique&&!row.eligible)return {current:0,target:0,ratio:0};
    if(row.unique){var target=Math.max(10,row.modifier.cost-row.affinity);return {current:Math.min(target,row.effective),target:target,ratio:row.level?1:Math.min(1,row.effective/target)};}

    var lower=propertyCost(row.level,n,row.affinity,row.modifier.cost),upper=propertyCost(row.level+1,n,row.affinity,row.modifier.cost),goal=Math.max(0,upper-lower),current=Math.max(0,Math.min(goal,row.effective-lower));return {current:current,target:goal,ratio:goal?current/goal:0};
  }

  function stepCost(points,delta){var next=points+delta;return next<0||next>maximumAllocatedPoints?Infinity:delta;}
  function slotBudget(craft,zone,n,jet){
    var base=10*(integer(jet===undefined?zone.jet:jet,1e7)+integer(zone.jetMateriau,1e7)),facts=structureAffinities(craft,zone,n),affinities=facts.affinities,rows={},used=0,requested={},profiles={};
    properties.forEach(function(prop){var id=prop.id,points=allocatedPoints((zone.allocations||{})[id]),mod=modifierFor(zone,id);profiles[id]=mod;requested[id]=points;});
    var free=base;
    properties.forEach(function(prop){var id=prop.id,affinity=affinities[id]||0,wanted=requested[id],mod=profiles[id],points=Math.min(wanted,free-used),eligible=!prop.unique||facts.uniqueEligible.has(id);
      if(!eligible)points=0;if(prop.unique)points=Math.min(points,rawThreshold(1,n,affinity,mod));
      var effective=modifiers.effectivePoints(points,mod),level=effective>0?(prop.unique?(effective>=Math.max(0,mod.cost-affinity)?1:0):affordableLevel(effective,n,affinity,mod.cost)):0;
      if(points>0)used+=points;
      rows[id]={id:id,unique:!!prop.unique,eligible:eligible,level:level,netLevel:level+(facts.adjacency.penalties[id]||0),extra:points,affinity:affinity,modifier:mod,effective:effective,earned:0,spent:points,threshold:rawThreshold(level,n,affinity,mod),nextThreshold:prop.unique&&level===1?null:rawThreshold(level+1,n,affinity,mod),next:!eligible||prop.unique&&level===1?Infinity:stepCost(points,10),previous:stepCost(points,-10)};
    });return {base:base,earned:0,free:free,used:used,remaining:free-used,affinities:affinities,rows:rows,unknown:facts.unknown,adjacentPairs:facts.adjacency.pairs.length};
  }
  function normalizeAllocations(craft,zone,n,jet){migratePoints(craft,zone,n);var b=slotBudget(craft,zone,n,jet);zone.allocations=Object.fromEntries(Object.values(b.rows).filter(function(r){return r.extra!==0;}).map(function(r){return [r.id,r.extra];}));return b;}
  function totalsProperties(craft,slots,state){var total={},values={},free=0,spent=0,earned=0,bySlot={};slots.forEach(function(key){var z=state.structure.bySlot[key],b=normalizeAllocations(craft,z,craft.quantities[zoneOf(key)]);bySlot[key]=b;free+=b.free;spent+=b.used;earned+=b.earned;Object.values(b.rows).forEach(function(r){if(r.netLevel)total[r.id]=propertyMap[r.id].unique?1:(total[r.id]||0)+r.netLevel;});});Object.keys(total).forEach(function(id){if(!total[id])delete total[id];else values[id]=netPropertyAmount(propertyMap[id],total[id]);});return {values:total,effectValues:values,free:free,spent:spent,earned:earned,bySlot:bySlot};}
  function structureUnits(craft,slots){
    return slots.reduce(function(n,s){return n+craft.quantities[zoneOf(s)];},0);
  }
  function sewingUnits(craft,type,slots){return slots.length;}
  function slotDuration(craft,slot,technique){
    var t=craft.techniques[technique];
    return t&&Number.isFinite(t.hoursPerUnit)?craft.quantities[zoneOf(slot)]*t.hoursPerUnit:null;
  }
  function slotWaiting(craft,slot,technique){var t=craft.techniques[technique];return t&&Number.isFinite(t.waitingHours)?t.waitingHours:null;}
  function craftDuration(craft,slots,technique){
    var entries=slots.map(function(slot){return [slot,slotDuration(craft,slot,technique)];});
    var waits=slots.map(function(slot){return [slot,slotWaiting(craft,slot,technique)];});
    var work=entries.some(function(e){return e[1]===null;})?null:entries.reduce(function(n,e){return n+e[1];},0);
    // Les pièces d'un même vêtement peuvent sécher, durcir ou refroidir ensemble.
    var waiting=waits.some(function(e){return e[1]===null;})?null:Math.max(0,...waits.map(function(e){return e[1];}));
    return {hours:work,bySlot:Object.fromEntries(entries),waitingHours:waiting,waitingBySlot:Object.fromEntries(waits),totalHours:work===null||waiting===null?null:work+waiting};
  }
  // Référentiel partagé par le barème, les cases de structure et la boutique.
  var techniqueRules={
    couture:{"mode":"Structure","structure":["Tissus","Peaux"],"components":["Fils"],"tool":"Aiguille","place":"","icon":"couture.svg"},
    lacage:{"mode":"Structure:lacage","structure":["Tissus","Peaux","Plaques"],"components":["Lacets"],"tool":"Passe-lacet","place":"","icon":"lacage-corset.svg"},
    tricotage:{"mode":"Fils","structure":["Fils"],"components":[],"tool":"Broches","place":"","icon":"tricotage.svg"},
    feutrage:{"mode":"Fibres","structure":["Fibres"],"components":[],"tool":"Natte","place":"","icon":"feutrage.svg"},
    tressage:{"mode":"Structure:tressage","structure":["Tiges","Lacets","Fils"],"components":[],"tool":"","place":"","icon":"lacage.svg"},
    rivetage:{"mode":"Structure:rivetage","structure":["Peaux","Plaques"],"components":["Clous"],"tool":"Bouterolle","place":"","icon":"fixation.svg"},
    maillage:{"mode":"Anneaux","structure":["Anneaux"],"components":[],"tool":"Pince","place":"","icon":"maillage.svg"},
    sculpture:{"mode":"Structure:sculpture","structure":["Blocs","Os","Cornes"],"components":[],"tool":"Ciseau","place":"","icon":"faconnage.svg"},
    forgeage:{"mode":"Structure:forgeage","structure":["Plaques"],"components":[],"tool":"Marteau","place":"Forge","icon":"soudage.svg"},
    coulage:{"mode":"Structure:coulage","structure":["Lingots"],"components":["Moules"],"tool":"Creuset","place":"Fonderie","icon":"coulage.svg"},
    moulage:{"mode":"Structure:moulage","structure":["Argiles","Résines","Peaux"],"components":["Matrices"],"tool":"Spatule","place":"","icon":"moulage.svg"},
    collage:{"mode":"Structure:lacage","structure":["Tissus","Peaux","Plaques"],"components":["Colles"],"tool":"","place":"","icon":"collage-pot.svg"}
  };
  var enabledTechniques=Object.keys(techniqueRules);
  var assemblyCategories=Object.fromEntries(enabledTechniques.map(function(id){return [id,techniqueRules[id].components];}));
  var techniqueSlots={"couture":["Fils","Structure"],"lacage":["Lacets","Anneaux"],"tricotage":["Structure","Structure"],"feutrage":["Structure","Structure"],"tressage":["Structure","Structure"],"rivetage":["Clous","Anneaux"],"maillage":["Structure","Structure"],"sculpture":["Structure","Garnitures"],"forgeage":["Structure","Structure"],"coulage":["Moules","Garnitures"],"moulage":["Matrices","Structure"],"collage":["Colles","Structure"]};
  function bonusCategories(technique){var mandatory=assemblyCategories[technique]||[];return (techniqueSlots[technique]||[]).filter(function(c){return !mandatory.includes(c);});}
  function bonusMode(technique,category){return category==="Structure"?materialMode(technique):category;}
  function slotCounts(materials,technique){var n=integer(materials,1e7);return {materials:n,technique:(techniqueSlots[technique]||[]).length,accessories:n};}
  function normalizeBonus(craft,prior){var out={};enabledTechniques.forEach(function(t){var cats=bonusCategories(t),p=prior&&prior[t]||{},values={},qualities={};Array.from(new Set(cats)).forEach(function(c){var n=cats.filter(function(x){return x===c;}).length;values[c]=Array.from({length:n},function(_,i){return materialRecord(craft,p.values&&p.values[c]&&p.values[c][i],bonusMode(t,c));});qualities[c]=values[c].map(function(v,i){return v?qualityLevel(p.qualities&&p.qualities[c]&&p.qualities[c][i]):0;});});out[t]={values:values,qualities:qualities};});return out;}
  var toolCategories={"couture":["Couture"],"lacage":["Laçage"],"tricotage":["Tricotage","Crochet"],"feutrage":["Feutrage"],"rivetage":["Rivetage"],"maillage":["Maillage"],"sculpture":["Sculpture"],"forgeage":["Forgeage"],"coulage":["Coulage"],"moulage":["Moulage"]};
  function toolRecord(craft,value,technique){var r=craft.catalogue[(craft.aliasMateriaux||{})[value]||value];return r&&r.categorieBoutique==='Outils'&&(toolCategories[technique]||[]).includes(r.sousCategorieBoutique)?r:null;}
  function materialMode(technique){return (techniqueRules[technique]||techniqueRules.couture).mode;}
  function normalizedCategory(category){if(['Écheveaux','Pelotes'].includes(category))return 'Fils';if(['Œillets','œillets','Oeillets'].includes(category))return 'Anneaux';if(category==='Tiges végétales')return 'Tiges';if(typeof category==='string'&&/^pierres? precieuses?$/.test(slug(category.trim())))return 'Garnitures';return category;}
  var modeCategories=Object.fromEntries(enabledTechniques.map(function(id){var r=techniqueRules[id];return [r.mode,r.structure];}));
  // Compétences de matière par famille. Une référence peut préciser sa matière réelle
  // (p. ex. une plaque non métallique ou un bloc de bois) via competenceMateriau.
  var materialSkillsByCategory={Tissus:"Travail du tissu",Fils:"Travail du tissu",Fibres:"Travail du tissu",Lacets:"Travail du tissu",Peaux:"Travail du cuir",Plaques:"Travail du métal",Anneaux:"Travail du métal",Lingots:"Travail du métal",Tiges:"Travail du bois",Blocs:"Travail de la pierre",Os:"Travail de l’os",Cornes:"Travail de la corne",Argiles:"Travail de l’argile",Résines:"Travail de la résine"};
  function materialSkill(record){
    if(!record)return null;
    if(typeof record.competenceMateriau==="string"&&record.competenceMateriau.trim())return record.competenceMateriau.trim();
    var category=normalizedCategory(record.sousCategorieBoutique);
    if((category==="Blocs"||category==="Plaques"||category==="Lacets"||category==="Anneaux")&&typeof record.matiere==="string"){
      var family=slug(record.matiere.trim());var explicit={bois:"Travail du bois",pierre:"Travail de la pierre",metal:"Travail du métal",cuir:"Travail du cuir",tissu:"Travail du tissu",os:"Travail de l’os",corne:"Travail de la corne",argile:"Travail de l’argile",resine:"Travail de la résine"}[family];if(explicit)return explicit;
    }
    return materialSkillsByCategory[category]||null;
  }
  function materialSkillChoices(craft,zone,n){
    var counts=new Map();(zone.materials||[]).slice(0,n).forEach(function(id){var skill=materialSkill(typeof id==="string"?craft.catalogue[id]:null);if(skill)counts.set(skill,(counts.get(skill)||0)+1);});
    var highest=Math.max(0,...counts.values());return Array.from(counts).filter(function(e){return e[1]===highest;}).map(function(e){return e[0];}).sort(function(a,b){return a.localeCompare(b,"fr");});
  }
  function resolveMaterialSkill(craft,zone,n){var choices=materialSkillChoices(craft,zone,n);zone.competenceMateriau=choices.length===1?choices[0]:choices.includes(zone.competenceMateriau)?zone.competenceMateriau:null;return choices;}
  function categoriesFor(mode){return modeCategories[mode]||[normalizedCategory(mode)];}
  function accepts(category,actual){return categoriesFor(category).includes(normalizedCategory(actual));}
  var metalPlateIds=new Set(["iron","steel","zinc","copper","lead","brass","tin","bronze","silver","gold","palladium","electrum"].map(function(m){return m+"_plate";}));
  function acceptsRecord(category,record){return !!record&&record.categorieBoutique!=="Outils"&&accepts(category,record.sousCategorieBoutique)&&(category!=="Structure:forgeage"||record.metal===true||metalPlateIds.has(record.id));}
  var singular={Tissus:"Tissu",Peaux:"Peau",Fils:"Fil",Fibres:"Fibre",Tiges:"Tige",Lacets:"Lacet",Plaques:"Plaque",Anneaux:"Anneaux",Lingots:"Lingot",Blocs:"Bloc",Os:"Os",Cornes:"Corne",Argiles:"Argile","Résines":"Résine",Moules:"Moule",Matrices:"Matrice",Clous:"Clous",Colles:"Colle",Garnitures:"Garniture"};
  function modeLabel(mode){return categoriesFor(mode).map(function(c){return singular[c]||c;}).join(" / ");}
  var materialIcons={Tissus:"textile.svg",Peaux:"peau.png",Fils:"fil.svg",Fibres:"pelote.svg",Tiges:"bois.svg",Lacets:"lacage.svg",Plaques:"metal.svg",Anneaux:"anneau.svg",Lingots:"metal.svg",Blocs:"mineral.svg",Os:"os.svg",Cornes:"os.svg",Argiles:"mineral.svg","Résines":"collage.svg",Moules:"emboitement.svg",Matrices:"emboitement.svg",Clous:"fixation.svg",Colles:"collage.svg",Garnitures:"anneau.svg"};
  function iconsFor(mode){var cats=categoriesFor(mode);if(cats.length>2){var t=enabledTechniques.find(function(id){return techniqueRules[id].mode===mode;});return [techniqueRules[t].icon];}return cats.map(function(c){return materialIcons[c]||"mineral.svg";}).filter(function(v,i,a){return a.indexOf(v)===i;});}
  function defaultCategory(craft,mode){var cats=categoriesFor(mode);return cats.find(function(c){return Object.values(craft.catalogue).some(function(r){return normalizedCategory(r.sousCategorieBoutique)===c&&acceptsRecord(mode,r);});})||cats[0];}
  function snapshot(z){return {materials:z.materials.slice(),qualities:z.qualities.slice(),allocations:Object.assign({},z.allocations),allocationUnit:z.allocationUnit};}
  function switchTechnique(craft,layer,technique){
    if(!enabledTechniques.includes(technique))return false;
    var before=materialMode(layer.technique),after=materialMode(technique);
    if(before!==after)Object.values(layer.bySlot).forEach(function(z){
      var previous=z.alternates||{},current=snapshot(z),n=z.materials.length;
      previous[before]=current;
      var target=previous[after];
      // Reprendre les matériaux compatibles en changeant de technique pour la première fois.
      // Les autres brouillons sont conservés par mode, au lieu de s'écraser en alternance.
      if(!target||!(target.materials||[]).some(function(v){return materialRecord(craft,v,after);})&&!Object.values(target.allocations||{}).some(Boolean))target=current;
      z.materials=Array.from({length:n},function(_,i){return materialRecord(craft,(target.materials||[])[i],after);});
      z.qualities=z.materials.map(function(v,i){return v?qualityLevel((target.qualities||[])[i]):0;});
      z.allocations=target===current&&!z.materials.some(Boolean)?{}:Object.assign({},target.allocations);z.allocationUnit=target.allocationUnit;
      z.alternates=previous;
    });
    Object.values(layer.bySlot).forEach(function(z){z.technique=technique;resolveMaterialSkill(craft,z,z.materials.length);normalizeAllocations(craft,z,z.materials.length);});
    layer.technique=technique;layer.materials=Object.values(layer.bySlot).flatMap(function(z){return z.materials;});return true;
  }
  var assemblyLabels={Fils:'Fil',Lacets:'Lacet',Clous:'Clous',Moules:'Moule',Matrices:'Matrice',Colles:'Colle',Anneaux:'Anneau',Garnitures:'Garniture'};
  var anatomicalRows=[['Tete','Visage','Cou'],['BrasD','Torse','BrasG'],['MainD','Taille','MainG'],['JambeD','JambeG'],['PiedD','PiedG']];
  var outerRows=anatomicalRows.map(function(row){return row.map(function(k){return k==="Taille"?"ceinture":"sur"+k;});});
  function rowsForCategory(category){return category==="survetement"?outerRows:anatomicalRows;}
  var morphologyOptions={Torse:{id:'poitrine',label:'Poitrine',choices:[{id:'plate',label:'Plate',symbol:'♂'},{id:'developpee',label:'Développée',symbol:'♀'}]},Taille:{id:'entrejambe',label:'Entrejambe',choices:[{id:'avec-penis',label:'Avec pénis',symbol:'♂'},{id:'sans-penis',label:'Sans pénis',symbol:'♀'}]}};
  function bodyReference(craft,key,morphology){var ref=craft.corps[key];if(key==="Torse"&&ref&&ref.variants)return ref.variants[(morphology||{}).poitrine]||ref.variants.plate||ref;return ref;}
  function normalizeMorphology(slots,source){var out={};source=source||{};slots.forEach(function(key){var spec=morphologyOptions[key];if(spec)out[spec.id]=spec.choices.some(function(choice){return choice.id===source[spec.id];})?source[spec.id]:null;});return out;}
  function normalizeCustomSlots(value,category){if(category==="survetement"&&Array.isArray(value))value=value.flatMap(function(k){return k==="surCorps"?["surTorse","surBrasD","surBrasG","ceinture","surJambeD","surJambeG"]:k==="surHautDos"?["surTorse"]:[k];});return rowsForCategory(category).flat().filter(function(k){return Array.isArray(value)&&value.includes(k);});}
  function anatomicalLayout(slots){return (slots.some(function(k){return outerRows.flat().includes(k);})?outerRows:anatomicalRows).map(function(row){return row.filter(function(key){return slots.includes(key);});}).filter(function(row){return row.length;});}
  function materialRecord(craft,value,category){
    if(!value)return null;
    var id=typeof value==="string"?value:value.id;
    if(id&&craft.aliasMateriaux&&craft.aliasMateriaux[id])id=craft.aliasMateriaux[id];
    if(id&&craft.catalogue[id])return acceptsRecord(category,craft.catalogue[id])?id:null;
    if(value&&typeof value==="object"&&value.name&&value.name!=="Textile"&&value.name!=="Fil")
      return {name:textValue(value.name,""),weight:optionalNumber(value.weight)};
    return null;
  }
  function makeStructure(craft,id,count) {
    return {technique:"couture",rigidity:"Souple",materials:Array(count||0).fill(null)};
  }
  function migratedTechnique(craft,old,legacy){
    old=old||{};var id=old.technique;
    if(id==="fixation")return "rivetage";
    if(id==="soudage")return "forgeage";
    if(id!=="faconnage"&&!(legacy&&id==="moulage"))return id;
    var values=old.bySlot?Object.values(old.bySlot).flatMap(function(z){return z.materials||[];}):old.materials||[];
    var candidates=id==="faconnage"?["sculpture","forgeage","coulage","moulage"]:["coulage","moulage"];
    var scores=candidates.map(function(t){return values.filter(function(v){return typeof v==="string"&&acceptsRecord(materialMode(t),craft.catalogue[(craft.aliasMateriaux||{})[v]||v]);}).length;});
    return candidates[scores.indexOf(Math.max(...scores))];
  }
  function migrateAlternates(prior,oldId,legacy){
    var previous=prior&&prior.alternates&&typeof prior.alternates==="object"?prior.alternates:{},next={};
    function targets(mode){
      if(mode==="Structure:fixation")return ["Structure:rivetage"];
      if(mode==="Plaques métalliques")return ["Structure:forgeage"];
      if(mode==="Structure:faconnage")return ["Structure:sculpture","Structure:forgeage","Structure:coulage","Structure:moulage"];
      if(legacy&&mode==="Structure:moulage")return ["Structure:coulage","Structure:moulage"];
      return [mode];
    }
    Object.entries(previous).forEach(function(entry){targets(entry[0]).forEach(function(mode){if(!next[mode])next[mode]=entry[1];});});
    if(prior&&(oldId==="faconnage"||(legacy&&oldId==="moulage"))){
      var current={materials:(prior.materials||[]).slice(),qualities:(prior.qualities||[]).slice(),allocations:Object.assign({},prior.allocations),allocationUnit:prior.allocationUnit};
      targets("Structure:"+oldId).forEach(function(mode){next[mode]=current;});
    }
    return next;
  }
  function normalizeCraft(craft,slots,source,type,legacyTechniques=false,category="vetement") {
    source=source||{};var count=structureUnits(craft,slots),out={structure:null,soles:{},morphologie:normalizeMorphology(slots,source.morphologie)};
    var legacy=!Array.isArray(source.layers)&&source.layers;
    var oldLayers=Array.isArray(source.layers)?source.layers:
      legacy? Array.from({length:Math.max(1,...slots.map(function(s){return (legacy[s]||[]).length;}))},function(_,i){
        var old=slots.map(function(s){return (legacy[s]||[])[i];}).find(Boolean)||{};
        var materials=[];slots.forEach(function(s){var l=(legacy[s]||[])[i];for(var j=0;j<craft.quantities[zoneOf(s)];j++)materials.push(l&&l.family==="textile"?{name:l.material,weight:l.weight}:null);});
        return Object.assign({},old,{materials:materials});
      }):[];
    // V7 : reprendre la première couche d'un ancien brouillon, sans multiplier les unités.
    var old=source.structure||oldLayers[0]||{},layer=makeStructure(craft,null,count);
    var migrated=migratedTechnique(craft,old,legacyTechniques);if(enabledTechniques.includes(migrated))layer.technique=migrated;
    if(["Souple","Ferme"].includes(old.rigidity))layer.rigidity=old.rigidity;
    var cursor=0,oldQty={Tete:2,Visage:1,Cou:1,Torse:10,Bras:3,Main:1,Taille:4,Jambe:6,Pied:1};layer.bySlot={};
    var previousOrder=old.bySlot?Object.keys(old.bySlot):slots;
    var oldThread=source.components&&source.components.couture;
    slots.forEach(function(key){var n=craft.quantities[zoneOf(key)],prior=old.bySlot&&old.bySlot[key],arr=prior?prior.materials:(old.bySlot?[]:(old.materials||[]).slice(cursor,cursor+(oldQty[zoneOf(key)]||n)));cursor+=oldQty[zoneOf(key)]||n;
      var z={jet:integer(prior&&Object.hasOwn(prior,"jet")?prior.jet:source.jet,1e7),jetMateriau:integer(prior&&prior.jetMateriau,1e7),competenceMateriau:prior&&prior.competenceMateriau||null,materials:Array.from({length:n},function(_,i){return materialRecord(craft,(arr||[])[i],materialMode(layer.technique));}),qualities:Array.from({length:n},function(_,i){return qualityLevel(prior&&prior.qualities&&prior.qualities[i]);}),allocations:prior&&prior.allocations||{},allocationUnit:prior&&prior.allocationUnit,technique:layer.technique};
      Object.defineProperty(z,"modifierContext",{value:{slot:key,category:category},enumerable:false});
      z.bonus=normalizeBonus(craft,prior&&prior.bonus);
      z.garnitures=Array.from({length:n},function(_,i){return materialRecord(craft,prior&&prior.garnitures&&prior.garnitures[i],"Garnitures");});
      z.garnitureQualities=z.garnitures.map(function(v,i){return v?qualityLevel(prior&&prior.garnitureQualities&&prior.garnitureQualities[i]):0;});
      z.tools={};enabledTechniques.forEach(function(t){var r=toolRecord(craft,prior&&prior.tools&&prior.tools[t],t);z.tools[t]=r?r.id:null;});
      z.alternates=migrateAlternates(prior,old.technique,legacyTechniques);
      // Les schémas 11 et antérieurs alternaient uniquement tissu/peau et fil.
      if(prior&&prior.alternate){var previousMode=layer.technique==="tricotage"?"Structure":"Fils";if(!z.alternates[previousMode])z.alternates[previousMode]=prior.alternate;if(previousMode==="Structure"&&!z.alternates["Structure:lacage"])z.alternates["Structure:lacage"]=prior.alternate;}
      z.qualities=z.qualities.map(function(q,i){return z.materials[i]?q:0;});
      z.assembly={};z.assemblyQualities={};
      Object.keys(assemblyLabels).forEach(function(category){
        var previousKey=category;
        var previous=prior&&prior.assembly&&prior.assembly[previousKey],index=previousOrder.indexOf(key);
        var legacyValue=category==='Fils'&&index>=0&&!(prior&&prior.assembly)?(Array.isArray(source.threads)?source.threads[index]:(index===0?oldThread:null)):null;
        var value=materialRecord(craft,previous?previous[0]:legacyValue,category);
        var q=previous?prior.assemblyQualities&&prior.assemblyQualities[previousKey]&&prior.assemblyQualities[previousKey][0]:category==='Fils'&&source.threadQualities&&source.threadQualities[index];
        z.assembly[category]=[value];z.assemblyQualities[category]=[value?qualityLevel(q):0];
      });
      resolveMaterialSkill(craft,z,n);normalizeAllocations(craft,z,n);z.propertySelections=Array.from(new Set((prior&&Array.isArray(prior.propertySelections)?prior.propertySelections:[]).filter(function(id){return id===""||propertyMap[id];}).concat(Object.keys(z.allocations))));layer.bySlot[key]=z;
    });layer.materials=slots.flatMap(function(key){return layer.bySlot[key].materials;});
    out.structure=layer;
    slots.filter(function(s){return category==="vetement"&&zoneOf(s)==="Pied";}).forEach(function(slot){
      var old=source.soles&&source.soles[slot]||{};
      out.soles[slot]={enabled:old.enabled===true||(old.enabled===undefined&&(old.weight!=null&&old.weight!==""||!!old.material&&old.material!=="Semelle")),material:textValue(old.material,"Semelle"),rigidity:old.rigidity==="Rigide"?"Rigide":"Ferme",weight:optionalNumber(old.weight)};
    });
    return out;
  }
  function craftTotals(craft,slots,state) {
    var items=[],byId=new Map(),used={},rigidity=0,structure=0,knownWeight=0,complete=true,missing=0;
    function item(id,name,quantity,weight,kind,chosenId,unset,quality) {
      if(quantity===0)return;
      if(unset){missing+=quantity;complete=false;}
      if(byId.has(id)&&quantity!==null){byId.get(id).quantity+=quantity;return;}
      var row={name:name,quantity:quantity,weight:weight,kind:kind};
      if(chosenId)row.id=chosenId;if(quality!==undefined)row.qualite=quality;
      if(unset)row.missing=true;
      items.push(row);byId.set(id,row);
    }
    function material(v,category,kind,quality){
      var rec=typeof v==="string"?craft.catalogue[v]:null;
      if(rec){var q=qualityLevel(quality);item("catalogue:"+rec.id+":Q"+q,rec.nom,1,optionalNumber(rec.poids),kind,rec.id,false,q);}
      else if(v&&typeof v==="object")item(JSON.stringify([kind,v.name,v.weight]),v.name,1,v.weight,kind,null,false);
      else item("missing:"+category,category+" à choisir",1,null,kind,null,true);
    }
    var n=structureUnits(craft,slots);
    {
      var l=state.structure;structure=n;used[l.technique]=1;
      rigidity=Math.max(rigidity,rigidityNames.indexOf(l.rigidity));
      slots.forEach(function(key){l.bySlot[key].materials.forEach(function(v,i){material(v,modeLabel(materialMode(l.technique)),"structure",l.bySlot[key].qualities[i]);});});
    }
    (assemblyCategories[state.structure.technique]||[]).forEach(function(category){slots.forEach(function(key){var z=state.structure.bySlot[key];material(z.assembly[category][0],assemblyLabels[category],"assemblage",z.assemblyQualities[category][0]);});});
    slots.forEach(function(key){var z=state.structure.bySlot[key],t=state.structure.technique,b=z.bonus&&z.bonus[t];if(b)Object.entries(b.values).forEach(function(e){e[1].forEach(function(v,i){if(v){if(e[0]==="Structure")structure++;material(v,modeLabel(bonusMode(t,e[0])),e[0]==="Structure"?"structure supplémentaire":"technique",b.qualities[e[0]][i]);}});});(z.garnitures||[]).forEach(function(v,i){if(v)material(v,"Garniture","garniture",z.garnitureQualities[i]);});});
    slots.forEach(function(slot){var s=state.soles[slot];if(s&&s.enabled){rigidity=Math.max(rigidity,rigidityNames.indexOf(s.rigidity));item(JSON.stringify(["sole",s.material,s.weight,s.rigidity]),s.material||"Semelle",1,s.weight,"semelle");}});
    items.forEach(function(r){if(r.quantity===null||r.weight===null)complete=false;else knownWeight+=r.quantity*r.weight;});
    var rankValues=items.map(function(r){var m=craft.catalogue[r.id];return m&&Number.isInteger(m.rang)&&m.rang>=0?m.rang:null;});
    var rang=items.length&&rankValues.every(Number.isInteger)?Math.max(...rankValues)+1:null;
    knownWeight=Math.round(knownWeight*1e6)/1e6;
    var duration=craftDuration(craft,slots,state.structure.technique);
    return {items:items,used:used,structure:structure,rang:rang,rigidity:rigidityNames[rigidity],durationHours:duration.hours,durationBySlot:duration.bySlot,waitingHours:duration.waitingHours,waitingBySlot:duration.waitingBySlot,totalHours:duration.totalHours,
      knownWeight:knownWeight,weight:complete?knownWeight:null,complete:complete,missing:missing};
  }
  function zoneOf(slot) { return slot.replace(/[GD]$/, ""); }
  function slotsFor(inv,type,side,category="vetement") {
    var slots=inv.presetCases(category,type,side==="G"?"G":side==="DG"?"DG":"D");
    return category==="survetement"?slots:slots.map(function(k){return k.slice(category==="sousvetement"?2:1);});
  }
  function equipmentCasesFor(slots,category){return category==="survetement"?slots.slice():slots.map(function(k){return (category==="sousvetement"?"sv":"v")+k;});}
  // Chaque patron possède une composition propre. Les coordonnées désignent
  // les cases de matière, jamais des coefficients ni des propriétés anatomiques.
  var garmentGroups={"Tête":["couvre_chef","masque","col","casque","passe_montagne","masque_col","cache_face"],"Haut du corps":["haut_sans_manches","haut_montant_sans_manches","haut","haut_montant"],"Bras et mains":["manche","bolero","gant","gant_montant"],"Bas du corps":["culotte","jambiere","bas","bas_integral"],"Pieds":["chaussure","cuissarde"],"Autre":["body_sans_manches","body_manches","robe_sans_manches","robe"],"Personnalisé":["personnalise"]};
  var garmentGroupRows=[["Tête"],["Haut du corps","Bras et mains"],["Bas du corps","Pieds"],["Autre","Personnalisé"]];
  var underwearGroups={"Tête":["sous_bonnet","sous_masque","cache_cou","cache_tete","cache_face","cache_tete_integral"],"Haut du corps":["camisole","camisole_montante","chemise","chemise_montante"],"Bras et mains":["manchon_bras","sous_gant","sous_gant_montant"],"Bas du corps":["culotte","manchon_jambe","braies","collant"],"Pieds":["chaussette","chausse"],"Autre":["body_sans_manches","body_manches","combinaison_sans_manches","combinaison"],"Personnalisé":["personnalise"]};
  var outerGroups={"Tête":["couvre_casque","voile","echarpe"],"Haut du corps":["cape","pelerine","manteau","baudrier"],"Bras et mains":["brassard","sur_gant"],"Bassin et jambes":["ceint","cuissard","harnais_superieur","harnais_inferieur","harnais_integral"],"Pieds":["surchaussure"],"Personnalisé":["personnalise"]};
  var outerGroupRows=[["Tête"],["Haut du corps","Bras et mains"],["Bassin et jambes","Pieds"],["Personnalisé"]];
  var domainDefs=[{"id":"materiaux","label":"Matériaux","icon":"assets/atelier/domaines/materiaux.svg","source":"https://game-icons.net/1x1/delapouite/wood-pile.html","author":"Delapouite"},{"id":"vetements","label":"Vêtements","icon":"assets/atelier/categories/vetement.svg","source":"https://game-icons.net/1x1/lucasms/shirt.html","author":"Lucas"},{"id":"accessoires","label":"Accessoires","icon":"assets/atelier/domaines/accessoires.svg","source":"https://game-icons.net/1x1/lorc/gem-necklace.html","author":"Lorc"},{"id":"armes","label":"Armes","icon":"assets/atelier/domaines/armes.svg","source":"https://game-icons.net/1x1/lorc/crossed-swords.html","author":"Lorc"},{"id":"outils","label":"Outils","icon":"assets/atelier/domaines/outils.svg","source":"https://game-icons.net/1x1/delapouite/toolbox.html","author":"Delapouite"},{"id":"equipement","label":"Équipement utilitaire","icon":"assets/atelier/domaines/equipement.svg","source":"https://game-icons.net/1x1/delapouite/light-backpack.html","author":"Delapouite"},{"id":"alchimie","label":"Alchimie","icon":"assets/atelier/domaines/alchimie.svg","source":"https://game-icons.net/1x1/lorc/fizzing-flask.html","author":"Lorc"},{"id":"cuisine","label":"Cuisine","icon":"assets/atelier/domaines/cuisine.svg","source":"https://game-icons.net/1x1/delapouite/camp-cooking-pot.html","author":"Delapouite"},{"id":"construction","label":"Construction","icon":"assets/atelier/domaines/construction.svg","source":"https://game-icons.net/1x1/delapouite/brick-wall.html","author":"Delapouite"}];
  function silhouette(type,side,count){
    function row(n,c,y,d){return Array.from({length:n},function(_,i){return [c+(i-(n-1)/2)*(d||1),y];});}
    function pack(w,h,rows){return {w:w,h:h,points:rows.flat()};}
    var l, pair=side==="DG"&&["gant","gant_montant","jambiere","chaussure","cuissarde"].includes(type);
    var torso=[row(3,3,1.5),row(3,3,2.5),row(2,3,3.5),row(2,3,4.5)];
    var sleeves=[[.8,1.2],[.6,2.4],[.45,3.6],[5.2,1.2],[5.4,2.4],[5.55,3.6]];
    var arms=[[.85,1.2],[.65,2.35],[.45,3.5],[5.15,1.2],[5.35,2.35],[5.55,3.5]];
    switch(type){
      case "couvre_chef": l=pack(4,4,[row(2,2,2)]);break;
      case "masque":case "col": l=pack(4,3,[[[2,1.5]]]);break;
      case "casque": l=pack(5,5,[row(2,2.7,1.5),[[3.2,2.7]]]);break;
      case "masque_col": l=pack(4,4,[[[2,1.2],[2,2.5]]]);break;
      case "passe_montagne": l=pack(4,5,[[[2,1],[2,2.15],[2,3.5]]]);break;
      case "cache_face": l=pack(4,5,[row(2,2,1.2),[[2,2.4],[2,3.7]]]);break;
      case "haut_sans_manches":case "haut_montant_sans_manches":l=pack(5,5.5,[row(3,2.5,1.35),row(3,2.5,2.35),row(2,2.5,3.35),row(2,2.5,4.35),...(type==="haut_montant_sans_manches"?[[[2.5,.48]]]:[])]);break;
      case "haut":case "haut_montant":l=pack(6,5.5,[...torso,arms,...(type==="haut_montant"?[[[3,.5]]]:[])]);break;
      case "manche":l=pack(4,5,[[[2.3,1.1],[1.75,2.2],[1.3,3.4]]]);break;
      case "bolero":l=pack(8,5,[[[1.3,1.55],[.8,2.7],[.55,3.98],[4.8,1.22],[5.95,1.48],[7.1,1.7]]]);break;
      case "gant":l=pack(pair?7:4,4,[pair?[[1.75,2],[5.25,2]]:[[2,2]]]);break;
      case "gant_montant":l=pack(pair?6:3,5,[Array.from({length:4},function(_,i){return [pair?1.5:1.5,i+0.65];}),...(pair?[Array.from({length:4},function(_,i){return [4.5,i+.65];})]:[])]);break;
      case "culotte":l=pack(4,4,[row(2,2,1.4),row(2,2,2.5)]);break;
      case "bas":case "bas_integral":l=pack(6,7.4,[row(4,3,.75),...Array.from({length:3},function(_,i){return [[1.45,1.9+i*1.35],[2.5,1.9+i*1.35],[3.5,1.9+i*1.35],[4.55,1.9+i*1.35]];}),...(type==="bas_integral"?[[[1.95,6.1],[4.05,6.1]]]:[])]);break;
      case "jambiere":case "cuissarde":{let two=type==="cuissarde", w=pair?6:3;let one=(c)=>[...row(2,c,1),...row(2,c,2.2),...row(2,c,3.4),...(two?[[c+.55,4.6]]:[])];l=pack(w,two?5.4:4.5,[one(pair?1.5:1.5),...(pair?[one(4.5)]:[])]);break;}
      case "chaussure":l=pack(pair?6:4,4,[pair?[[1.6,2],[4.4,2]]:[[2,2]]]);break;
      case "body_sans_manches":case "body_manches":{let c=3;let body=[row(3,c,1),row(3,c,2),row(2,c,3),row(2,c,4),row(3,c,5),[[c,6]]];l=pack(6,6.7,[...body,...(type==="body_manches"?[sleeves]:[])]);break;}
      case "robe_sans_manches":case "robe":{let rows=type==="robe"?[2,3,3,4,4,5,5,6]:[2,2,2,3,3,4,5,5];l=pack(8,8.7,rows.map(function(n,i){return row(n,4,i+.8,1.03);}));break;}
      default:l=pack(4,4,[row(count,2,2)]);
    }
    if(l.points.length!==count)throw Error("Composition de patron incohérente : "+type);
    // Position des cases dans le repère du dessin. Les pièces latéralisées
    // disposent de deux figures si une paire est sélectionnée.
    l.pair=pair;l.mirror=side==="G"&&["manche","gant","gant_montant","jambiere","chaussure","cuissarde"].includes(type);if(l.mirror)l.points=l.points.map(function(p){return [l.w-p[0],p[1]];});return l;
  }
  var api = {properties:properties,usesMetalAdjacency:usesMetalAdjacency,metalStructureNote:metalStructureNote,propertyAmount:propertyAmount,techniqueSlots:techniqueSlots,normalizeAllocations:normalizeAllocations,propertyCost:propertyCost,qualityLevel:qualityLevel,effectiveAffinity:effectiveAffinity,effectiveAffinities:effectiveAffinities,propertyProgress:propertyProgress,slotBudget:slotBudget,totalsProperties:totalsProperties,slotCounts:slotCounts,slotsFor:slotsFor,equipmentCasesFor:equipmentCasesFor,rowsForCategory:rowsForCategory,underwearGroups:underwearGroups,outerGroups:outerGroups,parseCraftTables:parseCraftTables,makeStructure:makeStructure,normalizeCraft:normalizeCraft,craftTotals:craftTotals,slotDuration:slotDuration,slotWaiting:slotWaiting,craftDuration:craftDuration,materialSkill:materialSkill,materialSkillChoices:materialSkillChoices,resolveMaterialSkill:resolveMaterialSkill,structureUnits:structureUnits,sewingUnits:sewingUnits,anatomicalLayout:anatomicalLayout,normalizeCustomSlots:normalizeCustomSlots,domainDefs:domainDefs,garmentGroupRows:garmentGroupRows,normalizeMorphology:normalizeMorphology,bodyReference:bodyReference,switchTechnique:switchTechnique,toolRecord:toolRecord,accepts:accepts,acceptsRecord:acceptsRecord,materialMode:materialMode,techniqueRules:techniqueRules,silhouette:silhouette,garmentGroups:garmentGroups};
  if (typeof module === "object" && module.exports) module.exports=api;
  root.OwdAtelier=api;
  if (typeof document === "undefined") return;
  var scriptUrl=document.currentScript && document.currentScript.src;
  var docUrl=new URL("../atelier/bareme/",scriptUrl || location.href).href;
  var iconUrl=new URL("../assets/atelier/",scriptUrl || location.href).href;
  var storeKey="owd-atelier-v1";
  var stored = null;
  function el(tag, cls, value) {
    var e=document.createElement(tag); if (cls) e.className=cls;
    if (value !== undefined) e.textContent=value; return e;
  }
  function add(parent,tag,cls,value) { var e=el(tag,cls,value); parent.appendChild(e); return e; }
  function button(parent,text,fn,cls) {
    var b=add(parent,"button",cls||"oa-btn",text); if(b.closest("#owd-atelier")&&!b.classList.contains("pc-tab"))b.classList.add("pc-btn"); b.type="button"; b.addEventListener("click",fn); return b;
  }
  function input(parent,type,label,value) {
    var wrap=add(parent,"label","oa-field pc-f"); add(wrap,"span","",label);
    var e=add(wrap,"input"); e.type=type; e.value=value; return e;
  }
  function select(parent,label) {
    var wrap=add(parent,"label","oa-field pc-f"); add(wrap,"span","",label); return add(wrap,"select");
  }
  // L’Atelier emploie les composants de la fiche (pc-sheet, pc-block, pc-tab,
  // pc-f, pc-btn, pc-stat). Aucun calcul ni sauvegarde de la fiche n’est appelé.
  function uiModule(parent,title,detail,extra) {
    var card=add(parent,"section","pc-block oa-card"+(extra?" "+extra:""));
    var h=add(card,"h2","pc-block-title oa-module-title",title);
    if(detail!==undefined)add(h,"small","",detail);
    return {card:card,header:h,body:add(card,"div","oa-card-body")};
  }
  function option(s,key,name) { var o=add(s,"option","",name); o.value=key; return o; }
  function fmt(n) { return Number(n).toLocaleString("fr-FR"); }
  function signedText(n){return (n>0?"+":n<0?"−":"")+fmt(Math.abs(n));}
  function propertyValue(prop,level){return prop.unique?(level>0?"Acquise":"Non acquise"):signedText(netPropertyAmount(prop,level))+" "+prop.unit;}
  function durationText(n){return n===null?"—":fmt(n)+" HR";}
  function mass(n) { return n===null?"À définir":Number(n).toLocaleString("fr-FR",{maximumFractionDigits:6})+" kg"; }
  function mountCraft(panel,shop,craft,state,getSlots,onChange,inv,activateCraft,showShop) {
    var selectedId="",activeCategory=state.techniqueChosen&&state.craft?defaultCategory(craft,materialMode(state.craft.structure.technique)):"Tissus",dragState=null,slotGroups=[],propertyViews=[],toolViews=[],catalogueQuality=Object.create(null);
    var dragMime="application/x-owd-material";
    var baseUrl=new URL("../",scriptUrl||location.href);
    function choose(parent,items,current,fn,icons,enabled) {
      var row=add(parent,"div",icons?"oa-icon-grid":"oa-choice-row");
      items.forEach(function(it){
        var b=button(row,"",function(){fn(it.id);},"oa-btn oa-choice");
        b.dataset.choice=it.id;b.disabled=!!enabled&&!enabled.includes(it.id);
        b.setAttribute("aria-pressed",String(it.id===current));
        if(icons){var icon=add(b,"span","oa-icon");icon.setAttribute("aria-hidden","true");icon.style.maskImage="url("+new URL((techniqueRules[it.id]?techniqueRules[it.id].icon:it.id+".svg")+"?v=6",iconUrl).href+")";}
        add(b,"span","",it.label);
      });return row;
    }
    function heading(parent,title){return add(parent,"h3","oa-craft-label",title);}
    function number(parent,title,val,fn,integer,minimum){
      var e=input(parent,"number",title,val===null?"":val);e.min=String(minimum||0);e.max="10000000";e.step=integer?"1":"0.001";
      e.placeholder="À définir";
      e.addEventListener("input",function(){var v=optionalNumber(e.value);if(v!==null&&integer)v=Math.floor(v);fn(v!==null&&v<(minimum||0)?null:v);onChange();});return e;
    }
    function nameField(parent,title,val,fn){var e=input(parent,"text",title,val);e.maxLength=120;e.addEventListener("input",function(){fn(e.value);onChange();});return e;}
    // La boutique ne modifie jamais son stock : chaque dépôt affecte une seule
    // unité de matière au brouillon. La même référence peut être réutilisée.
    function portrait(parent,rec,cls){
      var p=add(parent,"span",cls),fond=craft.fonds[rec.fond];
      if(fond){var back=add(p,"img","oa-item-back");back.src=new URL(fond.img,baseUrl).href;back.alt="";back.draggable=false;}
      var front=add(p,"img","oa-item-front");front.src=new URL(rec.img,baseUrl).href;front.alt="";front.draggable=false;
      return p;
    }
    var shopModule=uiModule(shop,"Nouvelle Boutique",undefined,"oa-shop-module");
    var shopBody=shopModule.body,shopTabs=add(shopBody,"div","pc-tabs oa-shop-tabs");
    shopTabs.setAttribute("aria-label","Catégories de la boutique");
    var categoryNames={Outils:"Outils",Tissus:"Tissus",Peaux:"Peaux",Fils:"Fils",Fibres:"Fibres",Lacets:"Lacets",Anneaux:"Anneaux",Plaques:"Plaques",Lingots:"Lingots",Clous:"Clous",Tiges:"Tiges",Blocs:"Blocs",Os:"Os",Cornes:"Cornes",Argiles:"Argiles","Résines":"Résines",Moules:"Moules",Matrices:"Matrices",Colles:"Colles",Garnitures:"Garnitures"},tabViews={};
    var shopControls=add(shopBody,"div","oa-shop-controls"),search=add(shopControls,"input","oa-shop-search pc-field");search.type="search";search.placeholder="Rechercher un objet";search.setAttribute("aria-label","Rechercher un objet");
    var qwrap=add(shopControls,"label","oa-shop-quality"),qlabel=add(qwrap,"span","","Qualité"),qualityPicker=add(qwrap,"select");qualityPicker.setAttribute("aria-label","Qualité du matériau sélectionné");for(var q=-10;q<=10;q++)option(qualityPicker,String(q),q>0?"+"+q:String(q));qualityPicker.value="0";qualityPicker.disabled=true;
    function qualityFor(id){return qualityLevel(catalogueQuality[id]);}
    qualityPicker.addEventListener("change",function(){if(selectedId)catalogueQuality[selectedId]=qualityLevel(qualityPicker.value);updateSelection();});
    var gallery=add(shopBody,"div","oa-shop-gallery");
    gallery.setAttribute("aria-label","Objets de la boutique");
    function canUse(rec){if(!rec)return false;if(!state.techniqueChosen||!state.craft)return true;var t=state.craft.structure.technique;if(rec.categorieBoutique==="Outils")return !!toolRecord(craft,rec.id,t);return acceptsRecord(materialMode(t),rec)||(assemblyCategories[t]||[]).some(function(c){return acceptsRecord(c,rec);})||bonusCategories(t).some(function(c){return acceptsRecord(bonusMode(t,c),rec);})||acceptsRecord("Garnitures",rec);}
    function categoryMatches(rec,category){return category==="Outils"?rec.categorieBoutique==="Outils":normalizedCategory(rec.sousCategorieBoutique)===category;}
    function selectedFor(category){var r=craft.catalogue[selectedId];return acceptsRecord(category,r)?r:null;}
    function updateSelection(){
      var selected=craft.catalogue[selectedId];qualityPicker.disabled=!selected||selected.categorieBoutique==="Outils"||!categoryMatches(selected,activeCategory)||!canUse(selected);qualityPicker.value=String(selected?qualityFor(selectedId):0);
      gallery.querySelectorAll("[data-material-id]").forEach(function(b){
        if(b.tagName==="BUTTON")b.setAttribute("aria-pressed",String(b.dataset.materialId===selectedId));var rec=craft.catalogue[b.dataset.materialId];if(rec)drawShopAffinities(b,rec);
      });
      slotGroups.forEach(function(g){g.refresh();});toolViews.forEach(function(v){v.refresh();});
    }
    function selectMaterial(rec){
      selectedId=rec.id;activateCraft();updateSelection();
    }
    function stopDrag(){
      dragState=null;panel.classList.remove("oa-dragging");toolViews.forEach(function(v){v.button.classList.remove("oa-drop-over");});slotGroups.forEach(function(g){g.grid.classList.remove("oa-valid-target");g.grid.querySelectorAll(".oa-drop-over").forEach(function(e){e.classList.remove("oa-drop-over");});});
    }
    function startDrag(ev,rec,origin,index){
      if(!ev.dataTransfer||!canUse(rec))return;
      var source=origin&&slotGroups.find(function(g){return g.values===origin;});
      if(!origin){activateCraft();selectedId=rec.id;}dragState={id:rec.id,category:rec.sousCategorieBoutique,origin:origin,index:index,quality:source?source.qualities[index]:qualityFor(rec.id)};
      ev.dataTransfer.effectAllowed=origin?"move":"copy";
      ev.dataTransfer.setData(dragMime,rec.id);
      ev.dataTransfer.setData("text/plain",rec.nom);
      panel.classList.add("oa-dragging");updateSelection();
      slotGroups.forEach(function(g){g.grid.classList.toggle("oa-valid-target",acceptsRecord(g.category,rec));});
    }
    function chooseCategory(category,focus){
      activeCategory=category;search.value="";renderShop();
      if(focus&&!shop.hidden){search.focus();if(root.matchMedia&&root.matchMedia("(max-width: 760px)").matches)shop.scrollIntoView({block:"start"});}
    }
    Object.keys(categoryNames).forEach(function(category){
      // Les familles prévues restent accessibles, même si elles n’ont pas encore d’articles.
      var b=button(shopTabs,categoryNames[category],function(){chooseCategory(category,false);},"pc-tab");
      tabViews[category]=b;
    });
    function drawShopAffinities(card,rec){
      var q=qualityFor(rec.id);if(card.dataset.affinityQuality===String(q))return;card.dataset.affinityQuality=String(q);
      card.querySelectorAll(".oa-shop-affinity").forEach(function(el){el.remove();});
      var description=Object.entries(effectiveAffinities(rec,q)).map(function(e){return propertyMap[e[0]].label+" +"+fmt(e[1]);});if(rec.affinitePierreIncrustee>0)description.push("Affinité de la pierre liée +"+fmt(effectiveAffinity(rec.affinitePierreIncrustee,q)));
      description.forEach(function(label){add(card,"span","oa-shop-affinity",label);});
      var title=rec.nom+(Number.isInteger(rec.rang)?" - Rang "+rec.rang:"")+(rec.categorieBoutique==="Outils"?"":" - Q"+(q>0?"+":"")+q);
      card.title=title+(description.length?" - "+description.join(" · "):rec.affinites===null?" - affinités à définir":rec.affinites?" - aucune affinité":"")+(usesMetalAdjacency(rec)?"\n"+metalStructureNote:"");
    }
    function renderShop(){
      Object.keys(tabViews).forEach(function(category){var b=tabViews[category];var hasItems=Object.values(craft.catalogue).some(function(r){return categoryMatches(r,category);}),active=state.techniqueChosen&&state.craft?state.craft.structure.technique:null;var relevant=active&&(categoriesFor(materialMode(active)).includes(category)||(assemblyCategories[active]||[]).includes(category)||bonusCategories(active).some(function(c){return categoriesFor(bonusMode(active,c)).includes(category);})||category==="Garnitures");b.hidden=category!=="Peaux"&&!hasItems&&!relevant&&category!==activeCategory;b.classList.toggle("on",category===activeCategory);b.setAttribute("aria-pressed",String(category===activeCategory));});
      var query=slug(search.value.trim());
      var matches=Object.values(craft.catalogue).filter(function(rec){return categoryMatches(rec,activeCategory)&&(!query||slug(rec.nom).includes(query));});
      gallery.replaceChildren();
      matches.forEach(function(rec){
        var usable=canUse(rec);
        var card=usable?button(gallery,"",function(){selectMaterial(rec);},"oa-btn oa-shop-item"):add(gallery,"div","oa-shop-item oa-shop-readonly");
        card.dataset.materialId=rec.id;card.title=rec.nom;
        if(usable){card.draggable=true;card.setAttribute("aria-pressed",String(rec.id===selectedId));card.addEventListener("dragstart",function(ev){startDrag(ev,rec,null,null);});card.addEventListener("dragend",stopDrag);}
        portrait(card,rec,"oa-shop-portrait");add(card,"span","oa-shop-name",rec.nom);
        if(Number.isInteger(rec.rang))add(card,"span","oa-shop-rank","Rang "+rec.rang);
        drawShopAffinities(card,rec);
      });
      if(!matches.length)add(gallery,"p","oa-shop-empty","Aucun article.");
      gallery.scrollTop=0;updateSelection();
    }
    search.addEventListener("input",renderShop);
    renderShop();
    function slotGroup(parent,values,category,qualities,structural=false,required=false){var group=add(parent,"div","oa-slot-group "+(structural?"oa-fabric-group":"oa-assembly-group"));
      group.dataset.slotCount=String(values.length);
      var grid=add(group,"div","oa-material-slots");grid.setAttribute("aria-label","Emplacements de "+category.toLowerCase());grid.dataset.category=category;
      var cols=category==="Fils"&&!structural?Math.min(values.length,6):values.length<=3?values.length:values.length<=8?Math.ceil(values.length/2):values.length<=20?Math.ceil(Math.sqrt(values.length*1.35)):6;
      grid.style.setProperty("--oa-slot-cols",String(Math.max(1,cols)));group.style.setProperty("--oa-slot-cols",String(Math.max(1,cols)));
      function refresh(){grid.classList.toggle("oa-selection-compatible",!!selectedFor(category));}
      function changed(){slotGroups.forEach(function(g){g.draw();});refreshProperties();onChange();updateSelection();}
      function assign(i){var rec=selectedFor(category);if(rec){values[i]=rec.id;qualities[i]=qualityFor(rec.id);changed();}else{showShop();chooseCategory(categoriesFor(category).includes(activeCategory)?activeCategory:defaultCategory(craft,category),true);}}
      function accepted(ev){return !!dragState&&acceptsRecord(category,craft.catalogue[dragState.id]);}
      function drop(ev,i){
        if(!accepted(ev))return;ev.preventDefault();ev.stopPropagation();
        var id=ev.dataTransfer&&ev.dataTransfer.getData(dragMime);if(id!==dragState.id){stopDrag();return;}
        var old=values[i],from=dragState.origin,fromI=dragState.index;
        if(from&&(from!==values||fromI!==i)){var origin=slotGroups.find(function(g){return g.values===from;});if(!origin||old&&typeof old==="string"&&!acceptsRecord(origin.category,craft.catalogue[old])){stopDrag();return;}var q=qualities[i];qualities[i]=dragState.quality;origin.qualities[fromI]=q;values[i]=id;from[fromI]=old;}
        else if(!from){values[i]=id;qualities[i]=dragState.quality;}
        stopDrag();changed();
      }
      function draw(){grid.querySelectorAll(".oa-material-cell").forEach(function(e){e.remove();});values.forEach(function(v,i){
        var rec=typeof v==="string"?craft.catalogue[v]:null,label=rec?rec.nom:v&&v.name?v.name:structural?modeLabel(category):assemblyLabels[category],cell=add(grid,"div","oa-material-cell"+(v?" filled":" empty"));
        var b=button(cell,"",function(){assign(i);},"oa-btn oa-material-slot");b.dataset.slotIndex=String(i);b.dataset.category=category;b.dataset.required=String(required);
        b.setAttribute("aria-label",(v?label+" — qualité "+qualities[i]:"Emplacement vide : "+label)+" "+(i+1));b.title=v?label+" — qualité "+qualities[i]+(usesMetalAdjacency(rec)?"\n"+metalStructureNote:""):"Déposer un "+label.toLowerCase();
        if(rec){portrait(b,rec,"oa-material-portrait");b.draggable=true;b.addEventListener("dragstart",function(ev){startDrag(ev,rec,values,i);});b.addEventListener("dragend",stopDrag);}
        else if(v)add(b,"span","oa-legacy-material",label);
        else{var files=iconsFor(category);var holder=files.length===2?add(b,"span","oa-mixed-icons"):b;files.forEach(function(file){var icon=add(holder,"span","oa-empty-icon");icon.setAttribute("aria-hidden","true");icon.style.maskImage="url("+new URL(file+"?v=15",iconUrl).href+")";});add(b,"span","oa-slot-plus","+");}
        if(v){add(b,"span","oa-material-q","Q"+(qualities[i]>0?"+":"")+qualities[i]);var x=button(cell,"×",function(){values[i]=null;qualities[i]=0;changed();},"oa-btn oa-material-remove");x.setAttribute("aria-label","Retirer "+label);}
        cell.addEventListener("dragover",function(ev){if(!accepted(ev)){if(ev.dataTransfer)ev.dataTransfer.dropEffect="none";return;}ev.preventDefault();ev.dataTransfer.dropEffect=dragState.origin?"move":"copy";cell.classList.add("oa-drop-over");});
        cell.addEventListener("dragleave",function(ev){if(!cell.contains(ev.relatedTarget))cell.classList.remove("oa-drop-over");});cell.addEventListener("drop",function(ev){drop(ev,i);});
      });refresh();}
      slotGroups.push({grid:grid,category:category,refresh:refresh,draw:draw,values:values,qualities:qualities});draw();
    }
    function materialColumn(parent,label,count,kind){var column=add(parent,"div","oa-material-column oa-material-column-"+kind);column.dataset.slotCount=String(count);var heading=add(column,"div","oa-material-column-label");add(heading,"span","",label);var body=add(column,"div","oa-material-column-body");body.setAttribute("role","group");body.setAttribute("aria-label",label+" : "+count+" case(s)");return body;}
    function accessorySlots(parent,count){var grid=add(parent,"div","oa-accessory-slots");for(var i=0;i<count;i++){var cell=add(grid,"div","oa-accessory-slot");cell.title="Accessoire facultatif — à définir";cell.setAttribute("role","img");cell.setAttribute("aria-label","Case d'accessoire facultative "+(i+1));add(cell,"span","oa-accessory-icon","◇");}if(!count)add(grid,"span","oa-no-material-slot","—");}
    function refreshProperties(){propertyViews.forEach(function(v){v();});}
    function propertyEditor(parent,key,zone,n){
      var panel=add(parent,"div","oa-properties"),budget=add(panel,"div","oa-zone-budget"),penalties=add(panel,"div","oa-structure-penalties"),rows=add(panel,"div","oa-property-rows"),controls=add(panel,"div","oa-property-add");rows.setAttribute("aria-label","Propriétés de "+labels[key]);
      var addBtn=button(controls,"Ajouter une propriété",function(){var list=selections();if(list.includes("")||list.length>=properties.length)return;zone.propertySelections=list.concat("");refresh();onChange();var select=rows.querySelector('[data-property-id=""] select');if(select)select.focus();},"oa-btn oa-property-new");
      function selections(){return Array.from(new Set((zone.propertySelections||[]).filter(function(id){return id===""||propertyMap[id];}).concat(Object.keys(zone.allocations||{}))));}
      function adjust(id,delta){var b=normalizeAllocations(craft,zone,n),r=b.rows[id];if(!r)return;var cost=delta>0?r.next:r.previous;if(!Number.isFinite(cost)||r.extra+delta*10<0||(delta>0&&cost>b.remaining))return;zone.allocations[id]=r.extra+delta*10;refreshProperties();onChange();}
      function setupStep(btn,r,delta,remaining){var change=r?(delta>0?r.next:r.previous):Infinity;btn.disabled=!r||!Number.isFinite(change)||(delta<0&&r.extra<10)||(delta>0&&change>remaining);btn.setAttribute("aria-label",(r?propertyMap[r.id].label+" ":"")+(delta>0?"Ajouter 10 points":"Retirer 10 points"));}
      function refresh(){var b=normalizeAllocations(craft,zone,n),list=selections();zone.propertySelections=list;budget.replaceChildren();
        var meter=add(budget,"div","oa-points-meter");var gauge=add(meter,"div","oa-points-gauge");gauge.setAttribute("role","progressbar");gauge.setAttribute("aria-label","Points libres");gauge.setAttribute("aria-valuemin","0");gauge.setAttribute("aria-valuemax",String(Math.max(1,b.free)));gauge.setAttribute("aria-valuenow",String(Math.max(0,b.remaining)));var fill=add(gauge,"i");fill.style.width=(b.free?Math.max(0,Math.min(100,100*b.remaining/b.free)):0)+"%";var val=add(gauge,"span","oa-points-gauge-value");add(val,"b","",fmt(b.remaining)+" / "+fmt(b.free));
        penalties.replaceChildren();penalties.hidden=!b.adjacentPairs;if(b.adjacentPairs){var nPairs=b.adjacentPairs;add(penalties,"span","","Structure : −"+nPairs+" aux 3 vitesses");add(penalties,"span","","Pertes PE / PM +"+nPairs+" % · Gain PR −"+nPairs+" %");}rows.replaceChildren();list.forEach(function(id,index){var r=b.rows[id],prop=propertyMap[id],row=add(rows,"div","oa-property-row "+(r&&r.level>0?"oa-property-positive":"oa-property-neutral"));row.dataset.propertyId=id;row.dataset.propertyTier=String(Math.max(0,Math.min(6,r?r.level:0)));
          var remove=button(row,"×",function(){delete zone.allocations[id];zone.propertySelections=list.filter(function(_,i){return i!==index;});refreshProperties();onChange();},"oa-btn oa-property-remove");remove.setAttribute("aria-label","Supprimer la propriété"+(prop?" "+prop.label:""));
          var dec=button(row,"−",function(){adjust(id,-1);},"oa-btn oa-property-decrease");setupStep(dec,r,-1,b.remaining);
          var info=add(row,"div","oa-property-info"),picker=add(info,"select","oa-property-select");picker.setAttribute("aria-label","Propriété de "+labels[key]);option(picker,"","Choisir une propriété");var groups={};properties.forEach(function(p){if(p.id!==id&&(list.includes(p.id)||(p.unique&&!b.rows[p.id].eligible)))return;if(!groups[p.group]){groups[p.group]=add(picker,"optgroup");groups[p.group].label=p.group;}option(groups[p.group],p.id,p.label);});picker.value=id;picker.title=prop?prop.label:"";picker.addEventListener("change",function(){var next=picker.value;if(next===id||next&&list.includes(next)){picker.value=id;return;}var old=r?r.extra:0;if(old){delete zone.allocations[id];if(next)zone.allocations[next]=old;}zone.propertySelections=list.map(function(p,i){return i===index?next:p;});refreshProperties();onChange();});
          var progress=propertyProgress(r,n),rail=add(info,"div","oa-property-progress");rail.setAttribute("role","progressbar");rail.setAttribute("aria-label",prop?"Progression : "+prop.label:"Progression");rail.setAttribute("aria-valuemin","0");rail.setAttribute("aria-valuemax",String(Math.max(1,progress.target)));rail.setAttribute("aria-valuenow",String(progress.current));if(r)rail.title=fmt(progress.current)+" / "+fmt(progress.target)+" pts";var indicator=add(rail,"i");indicator.style.width=Math.max(0,Math.min(100,progress.ratio*100))+"%";var progressValue=add(rail,"span","oa-property-progress-value");add(progressValue,"b","",r?fmt(progress.current)+" / "+fmt(progress.target):"—");
          var inc=button(row,"+",function(){adjust(id,1);},"oa-btn oa-property-increase");setupStep(inc,r,1,b.remaining);
          var result=add(row,"div","oa-property-result");add(result,"strong","oa-property-value",r?propertyValue(prop,r.netLevel):"—");result.setAttribute("aria-label",prop?"Valeur finale : "+prop.label:"Valeur finale");
        });addBtn.disabled=list.includes("")||list.length>=properties.length;
      }propertyViews.push(refresh);refresh();
    }
    function illustrationCredit(parent,ref){
      if(!ref||!ref.url)return;
      var a=add(parent,"a","oa-illustration-credit","Source");
      a.href=ref.url;a.target="_blank";a.rel="noopener noreferrer";a.title=ref.author?"Illustration : "+ref.author+" — voir la source":"Voir la source originale";
    }
    function morphologyPicker(parent,key,onMorphologyChange){
      var spec=morphologyOptions[key];if(!spec)return;
      var group=add(parent,"div","oa-morphology-choices");group.dataset.morphology=spec.id;group.setAttribute("role","group");group.setAttribute("aria-label",spec.label);
      spec.choices.forEach(function(choice){var b=button(group,"",function(){state.craft.morphologie[spec.id]=choice.id;Array.from(group.querySelectorAll('button')).forEach(function(btn){btn.setAttribute('aria-pressed',String(btn.dataset.morphologyChoice===choice.id));});if(onMorphologyChange)onMorphologyChange();onChange();},"oa-btn oa-morphology-choice");b.dataset.morphologyChoice=choice.id;b.setAttribute('aria-pressed',String(state.craft.morphologie[spec.id]===choice.id));b.setAttribute('aria-label',spec.label+' '+choice.label.toLowerCase());b.title=spec.label+' : '+choice.label;
        var symbol=add(b,"span","oa-morphology-symbol",choice.symbol);symbol.setAttribute('aria-hidden','true');
      });
    }
    function patronStage(parent,layer,slots){
      var categories=assemblyCategories[layer.technique]||[];
      var layout=add(parent,"div","oa-zones oa-anatomical-layout");
      anatomicalLayout(slots).forEach(function(keys){
        var row=add(layout,"div","oa-anatomical-row");row.dataset.columns=String(keys.length);row.style.setProperty("--oa-zone-count",String(keys.length));
        // Une hauteur de matières commune par rangée anatomique aligne aussi le début des propriétés.
        row.style.setProperty("--oa-material-rows",String(Math.max(1,...keys.map(function(key){var c=slotCounts(craft.quantities[zoneOf(key)],layer.technique);return Math.ceil(Math.max(c.materials,c.technique,c.accessories)/2);}))));
        keys.forEach(function(key){
          var z=layer.bySlot[key],n=craft.quantities[zoneOf(key)],zone=add(row,"section","oa-zone");zone.dataset.zone=key;
          var title=add(zone,"div","oa-zone-header");add(title,"h3","oa-zone-title",labels[key]);
          var fabrication=add(zone,"div","oa-zone-fabrication");
          var tool=add(fabrication,"div","oa-fabrication-field oa-tool-field");
          add(tool,"span","oa-fabrication-label","OUTILS & LIEU");
          var toolPlace=add(tool,"div","oa-tool-place-slots");
          var toolCell=add(toolPlace,"div","oa-tool-cell");
          var toolSlot=button(toolCell,"",function(){var r=toolRecord(craft,selectedId,layer.technique);if(r){z.tools[layer.technique]=r.id;drawTool();onChange();}else{showShop();chooseCategory("Outils",true);}},"oa-tool-slot");
          var removeTool=button(toolCell,"×",function(){z.tools[layer.technique]=null;drawTool();onChange();},"oa-btn oa-material-remove");
          removeTool.setAttribute("aria-label","Retirer l'outil : "+labels[key]);
          function drawTool(){var r=toolRecord(craft,z.tools[layer.technique],layer.technique);toolSlot.replaceChildren();toolSlot.disabled=!(toolCategories[layer.technique]||[]).length;toolSlot.dataset.required=String(!toolSlot.disabled);if(r){portrait(toolSlot,r,"oa-material-portrait");toolSlot.title=r.nom;toolSlot.dataset.toolId=r.id;}else{if(toolSlot.disabled)toolSlot.textContent="–";else{var toolIcon=add(toolSlot,"span","oa-empty-icon");toolIcon.setAttribute("aria-hidden","true");toolIcon.style.maskImage="url("+new URL("domaines/outils.svg",iconUrl).href+")";add(toolSlot,"span","oa-slot-plus","+");}toolSlot.title=toolSlot.disabled?"Aucun outil requis":"Choisir : "+craft.techniques[layer.technique].tool;delete toolSlot.dataset.toolId;}toolSlot.setAttribute("aria-label","Outil : "+labels[key]+(r?" - "+r.nom:craft.techniques[layer.technique].tool?" - "+craft.techniques[layer.technique].tool:""));removeTool.hidden=!r;toolSlot.classList.toggle("filled",!!r);refreshTool();}
          function refreshTool(){toolSlot.classList.toggle("oa-tool-compatible",!!toolRecord(craft,selectedId,layer.technique));}
          toolSlot.addEventListener("dragover",function(ev){if(!dragState||!toolRecord(craft,dragState.id,layer.technique))return;ev.preventDefault();ev.dataTransfer.dropEffect="copy";toolSlot.classList.add("oa-drop-over");});
          toolSlot.addEventListener("dragleave",function(){toolSlot.classList.remove("oa-drop-over");});
          toolSlot.addEventListener("drop",function(ev){var r=dragState&&toolRecord(craft,dragState.id,layer.technique);if(!r||ev.dataTransfer.getData(dragMime)!==r.id)return;ev.preventDefault();ev.stopPropagation();z.tools[layer.technique]=r.id;stopDrag();drawTool();onChange();});
          toolViews.push({button:toolSlot,refresh:refreshTool});drawTool();
          var place=craft.techniques[layer.technique].place,placeCell=add(toolPlace,"div","oa-place-cell"),placeSlot=add(placeCell,"div","oa-place-slot"+(place?" oa-place-required":""));placeSlot.dataset.required=String(!!place);if(place){var placeIcon=add(placeSlot,"span","oa-empty-icon");placeIcon.setAttribute("aria-hidden","true");placeIcon.style.maskImage="url("+new URL("domaines/construction.svg",iconUrl).href+")";}else placeSlot.textContent="–";
          placeSlot.setAttribute("role","img");placeSlot.setAttribute("aria-label",place?"Lieu requis : "+place:"Aucun lieu requis");placeSlot.title=place?"Lieu requis : "+place:"Aucun lieu requis";
          var time=add(fabrication,"div","oa-fabrication-field oa-time-field");add(time,"span","oa-fabrication-label","TEMPS");
          var timeRows=add(time,"div","oa-fabrication-rows");
          [[slotDuration(craft,key,layer.technique),"TRA","Travail"],[slotWaiting(craft,key,layer.technique),"ATT","Attente"]].forEach(function(entry){var line=add(timeRows,"div","oa-fabrication-line oa-duration-line");line.title=entry[2]+" : "+durationText(entry[0]);add(line,"strong","oa-zone-duration",durationText(entry[0]));add(line,"span","oa-fabrication-abbr",entry[1]);});
          var jets=add(fabrication,"div","oa-fabrication-field oa-roll-field");add(jets,"span","oa-fabrication-label","JETS");var jetRows=add(jets,"div","oa-fabrication-rows");
          function jetInput(field,abbr,label){var line=add(jetRows,"label","oa-fabrication-line oa-jet-line"),roll=add(line,"input");roll.type="number";roll.min="0";roll.step="1";roll.max="10000000";roll.value=z[field]||0;roll.dataset.jet=abbr.toLowerCase();roll.setAttribute("aria-label",label+" : "+labels[key]);line.title=label;add(line,"span","oa-fabrication-abbr",abbr);roll.addEventListener("change",function(){z[field]=integer(roll.value,1e7);roll.value=z[field];refreshProperties();onChange();});return roll;}
          var techniqueRoll=jetInput("jet","TEC","Jet de technique — "+craft.techniques[layer.technique].label);
          var materialRoll=jetInput("jetMateriau","MAT","Jet de matériau");
          var materialAbbr=materialRoll.parentNode.querySelector(".oa-fabrication-abbr");
          function refreshMaterialSkill(){var choices=resolveMaterialSkill(craft,z,n),chosen=z.competenceMateriau;materialAbbr.replaceChildren();if(choices.length>1){var picker=add(materialAbbr,"select","oa-material-skill-select");picker.setAttribute("aria-label","MAT · Compétence de matériau : "+labels[key]);option(picker,"","MAT");choices.forEach(function(skill){option(picker,skill,skill);});picker.value=chosen||"";picker.title=chosen||"MAT : choisir la compétence";picker.addEventListener("change",function(){z.competenceMateriau=picker.value||null;refreshMaterialSkill();onChange();});}else materialAbbr.textContent="MAT";var description=chosen||"Jet de matériau";materialAbbr.title=description;materialRoll.title=description;materialRoll.setAttribute("aria-label","Jet de matériau"+(chosen?" - "+chosen:"")+" : "+labels[key]);}
          propertyViews.push(refreshMaterialSkill);refreshMaterialSkill();
          var materialArea;
          function refreshIllustration(){var ref=bodyReference(craft,key,state.craft.morphologie);zone.querySelectorAll(":scope > .oa-body-background").forEach(function(e){e.remove();});title.querySelectorAll(":scope > .oa-illustration-credit").forEach(function(e){e.remove();});zone.classList.toggle("oa-zone-illustrated",!!ref);if(ref){var img=el("img","oa-body-background");img.src=new URL(ref.img,baseUrl).href;img.alt="";img.draggable=false;zone.prepend(img);illustrationCredit(title,ref);}}
          morphologyPicker(title,key,refreshIllustration);materialArea=add(zone,"div","oa-zone-material-area");refreshIllustration();
          var strip=add(materialArea,"div","oa-material-strip"),counts=slotCounts(n,layer.technique);
          var materials=materialColumn(strip,"STRUCTURE",counts.materials,"materials");slotGroup(materials,z.materials,materialMode(layer.technique),z.qualities,true,true);
          var assembly=materialColumn(strip,"TECHNIQUE",counts.technique,"technique"),assemblySlots=add(assembly,"div","oa-zone-assembly");
          categories.forEach(function(category){slotGroup(assemblySlots,z.assembly[category],category,z.assemblyQualities[category],false,true);});
          var bonus=z.bonus[layer.technique];Object.keys(bonus.values).forEach(function(category){slotGroup(assemblySlots,bonus.values[category],bonusMode(layer.technique,category),bonus.qualities[category],category==="Structure");});
          slotGroup(materialColumn(strip,"GARNITURES",counts.accessories,"accessories"),z.garnitures,"Garnitures",z.garnitureQualities);
          propertyEditor(zone,key,z,n);
        });
      });
    }
    function render(){
      stopDrag();slotGroups=[];propertyViews=[];toolViews=[];panel.replaceChildren();if(!state.type||!state.craft)return;
      var slots=getSlots();
      var layer=state.craft.structure;
      var method=uiModule(panel,"Technique de fabrication",undefined,"oa-method-module").body;
      choose(method,Object.values(craft.techniques),state.techniqueChosen?layer.technique:"",function(v){
        if(state.techniqueChosen&&v===layer.technique)return;
        if(!switchTechnique(craft,layer,v))return;
        state.techniqueChosen=true;
        chooseCategory(defaultCategory(craft,materialMode(v)),false);render();onChange();
      },true,enabledTechniques);
      if(!state.techniqueChosen)return;
      var spec=craft.techniques[layer.technique];
      if(spec.tool||spec.place){var requirements=add(method,"p","oa-method-requirements");requirements.textContent=[spec.tool?"Outil : "+spec.tool:"",spec.place?"Lieu : "+spec.place:""].filter(Boolean).join(" · ");}
      heading(method,"Rigidité");choose(method,["Souple","Ferme"].map(function(x){return {id:x,label:x};}),layer.rigidity,function(v){layer.rigidity=v;render();onChange();},false);
      var editor=uiModule(panel,"Patron",undefined,"oa-material-module").body;
      var fields=add(editor,"div","oa-patron-fields");
      var name=input(fields,"text","Nom",state.name);name.maxLength=200;name.addEventListener("input",function(){state.name=name.value;onChange();});

      patronStage(editor,layer,slots);
      Object.keys(state.craft.soles).forEach(function(slot){var sole=state.craft.soles[slot],soleBox=uiModule(panel,"Semelle",labels[slot],"oa-sole-module").body;
        choose(soleBox,[{id:"off",label:"Sans semelle"},{id:"on",label:"Avec semelle"}],sole.enabled?"on":"off",function(v){sole.enabled=v==="on";render();onChange();},false);if(!sole.enabled)return;
        choose(soleBox,["Ferme","Rigide"].map(function(x){return {id:x,label:x};}),sole.rigidity,function(v){sole.rigidity=v;render();onChange();},false);
        var sf=add(soleBox,"div","oa-craft-fields");nameField(sf,"Matériau de semelle",sole.material,function(v){sole.material=v;});number(sf,"Masse de la semelle (kg)",sole.weight,function(v){sole.weight=v;},false);});
    }
    return {render:render};
  }
  function mount(node,data,inv) {
    var state={name:"",domain:"",category:"",type:"",side:"",customSlots:[],techniqueChosen:false,craft:null};
    try{stored=JSON.parse(localStorage.getItem(storeKey));}catch(_){}
    function meaningful(old){if(!old)return false;if(old.name)return true;var c=old.craft;if(!c)return false;var z=c.structure||{};return !!(c.jet||z.family&&z.family!=="textile"||z.technique&&z.technique!=="couture"||z.materials&&z.materials.some(Boolean)||c.threads&&c.threads.some(Boolean)||Object.values(z.bySlot||{}).some(function(v){return v.jet||v.jetMateriau||(v.materials||[]).some(Boolean)||Object.values(v.assembly||{}).some(function(a){return a.some(Boolean);})||Object.values(v.tools||{}).some(Boolean)||Object.keys(v.allocations||{}).length;}));}
    if(stored&&[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].includes(stored.schema)){
      if(stored.schema<18){try{var backupKey=storeKey+"-schema"+stored.schema+"-backup";if(!localStorage.getItem(backupKey))localStorage.setItem(backupKey,JSON.stringify(stored));}catch(_){} }
      if(stored.schema<16&&stored.craft&&stored.craft.structure){
        var by=stored.craft.structure.bySlot||{};
        if(stored.category==="survetement"){
          if(by.surHautDos&&!by.surTorse)by.surTorse=by.surHautDos;
          if(by.surCorps){var old=by.surCorps,offset=0;
            ["surTorse","surBrasD","surBrasG","ceinture","surJambeD","surJambeG"].forEach(function(k,i){var n=data.craft.quantities[zoneOf(k)],z=i===0?Object.assign({},old):{};
              ["materials","qualities","garnitures","garnitureQualities"].forEach(function(f){z[f]=(old[f]||[]).slice(offset,offset+n);});
              if(!by[k])by[k]=z;offset+=n;
            });delete by.surCorps;
          }delete by.surHautDos;
        }
        // Le brouillon conserve le nombre de points investi, en marche par défaut.
        Object.values(by).forEach(function(z){[z].concat(Object.values(z.alternates||{})).forEach(function(v){if(v.allocations&&Object.hasOwn(v.allocations,"vitesse")){if(!Object.hasOwn(v.allocations,"vitesse_marche"))v.allocations.vitesse_marche=v.allocations.vitesse;delete v.allocations.vitesse;}});});
      }
      var restore=stored.schema>=6?validCategories.includes(stored.category):meaningful(stored);
      if(stored.schema>=9&&stored.domain==="vetements")state.domain="vetements";
      if(restore){state.domain="vetements";state.category=stored.schema>=6?stored.category:"vetement";state.name=typeof stored.name==="string"?stored.name.slice(0,200):"";
        if(stored.type==="personnalise"&&stored.schema>=9){state.type="personnalise";state.customSlots=normalizeCustomSlots(stored.customSlots,state.category);}
        else if((inv.equipmentTypes(state.category)||{})[stored.type]){state.type=stored.type;state.side=stored.side==="G"?"G":stored.side==="D"||stored.schema<6?"D":"";}
        if(slots().length){state.techniqueChosen=(stored.schema<6||!!stored.techniqueChosen)&&enabledTechniques.includes(migratedTechnique(data.craft,stored.craft&&stored.craft.structure,stored.schema<14));state.craft=normalizeCraft(data.craft,slots(),stored.craft,state.type,stored.schema<14,state.category);}
      }
    }
    function categoryLabel(){return ({vetement:"Vêtement",sousvetement:"Sous-vêtement",survetement:"Survêtement"})[state.category]||"Vêtement";}
    function types(){return inv.equipmentTypes(state.category)||{};}
    function slots(){if(state.type==="personnalise")return normalizeCustomSlots(state.customSlots,state.category);var spec=types()[state.type];return spec&&(!spec.side||state.side)?slotsFor(inv,state.type,state.side,state.category):[];}
    function typeLabel(){return state.type==="personnalise"?"Patron personnalisé":(types()[state.type]||{}).label||categoryLabel();}
    function save(){try{localStorage.setItem(storeKey,JSON.stringify(Object.assign({schema:18},state)));}catch(_){} }
    node.replaceChildren();node.classList.add("oa","perso-fiche");
    var sheet=add(node,"div","pc-sheet oa-sheet"),top=add(sheet,"div","oa-top");add(top,"h1","pc-top-title oa-title","Atelier");var tools=add(top,"div","oa-top-actions");
    var shopToggle=button(tools,"Afficher Boutique",function(){setShop(!shopOpen);},"oa-btn");shopToggle.setAttribute("aria-expanded","false");shopToggle.setAttribute("aria-controls","oa-shop-panel");
    var doc=add(tools,"a","oa-btn pc-btn oa-link","Barème");doc.href=docUrl;
    var reset=button(tools,"Réinitialiser",function(){if(!state.craft||!root.confirm("Réinitialiser cette fabrication ?"))return;state.craft=normalizeCraft(data.craft,slots(),null,state.type,false,state.category);state.techniqueChosen=false;refreshSetup();},"oa-btn");
    var setup=add(sheet,"div","oa-setup-grid"),domainModule=uiModule(setup,"Domaine",undefined,"oa-domain-module"),categoryModule=uiModule(setup,"Catégorie",undefined,"oa-category-module"),typeModule=uiModule(setup,"Type de vêtement",undefined,"oa-type-module"),customModule=uiModule(setup,"Emplacements",undefined,"oa-custom-module");
    var toolbar=add(sheet,"div","oa-toolbar pc-head");
    var sideArea=add(toolbar,"div","oa-side-area");
    var layout=add(sheet,"div","oa-layout"),shop=add(layout,"aside","oa-shop");shop.id="oa-shop-panel";shop.hidden=true;shop.setAttribute("aria-label","Nouvelle Boutique");var shopOpen=false;
    var workspace=add(layout,"div","oa-workspace"),fabrication=add(workspace,"div","oa-craft"),summary=add(workspace,"aside","oa-summary");summary.setAttribute("aria-label","Résultat du vêtement");
    function setShop(open){shopOpen=!!open;shop.hidden=!shopOpen;sheet.classList.toggle("oa-shop-open",shopOpen);shopToggle.textContent=shopOpen?"Masquer Boutique":"Afficher Boutique";shopToggle.setAttribute("aria-expanded",String(shopOpen));}
    var result=uiModule(summary,"Fabrication",undefined,"oa-result-module").body;
    var craftFigures=add(result,"div","oa-craft-summary");
    var stock=uiModule(summary,"Matériaux nécessaires",undefined,"oa-stock-module").body;
    var stockList=add(stock,"div","oa-stock-list");
    var actions=add(summary,"div","oa-result-actions");
    var copy=button(actions,"Copier le récapitulatif",function(){
      var ct=craftTotals(data.craft,slots(),state.craft);
      var text=[state.name||typeLabel(),categoryLabel()+" : "+typeLabel(),"Rang : "+(ct.rang===null?"À définir":ct.rang)];var pt=totalsProperties(data.craft,slots(),state.craft);Object.entries(pt.values).forEach(function(e){var p=propertyMap[e[0]];text.push(p.label+" : "+propertyValue(p,e[1]));});
      Object.entries(morphologyOptions).forEach(function(entry){var spec=entry[1],choice=spec.choices.find(function(c){return c.id===state.craft.morphologie[spec.id];});if(choice)text.push(spec.label+" : "+choice.label);});
      text.push("Travail : "+durationText(ct.durationHours),"Attente : "+durationText(ct.waitingHours),"Durée totale : "+durationText(ct.totalHours),"Rigidité : "+ct.rigidity,"Poids : "+(ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus (incomplet)"));
      ct.items.forEach(function(r){text.push((r.quantity===null?"?":r.quantity)+" × "+r.name+(r.qualite!==undefined?" (Q"+(r.qualite>0?"+":"")+r.qualite+")":""));});
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text.join("\n")).then(function(){copy.textContent="Copié";},function(){root.prompt("Copier le récapitulatif",text.join("\n"));});
      else root.prompt("Copier le récapitulatif",text.join("\n"));
    },"oa-btn oa-primary");
    var exportBtn=button(actions,"Exporter le vêtement (JSON)",function(){
      var ct=craftTotals(data.craft,slots(),state.craft);
      var payload={format:"owd-atelier-v6",nom:state.name,type:state.type,cote:state.side,categorie:state.category,typeObjet:state.category,sousType:state.type,equipCases:equipmentCasesFor(slots(),state.category),equipMode:"tous",
        emplacements:slots(),fabrication:state.craft,materiaux:ct.items,rang:ct.rang,rigidite:ct.rigidity,poids:ct.weight,poidsConnu:ct.knownWeight,
        dureeFabricationHeures:ct.durationHours,dureeParEmplacementHeures:ct.durationBySlot,dureeAttenteHeures:ct.waitingHours,dureeAttenteParEmplacementHeures:ct.waitingBySlot,dureeTotaleHeures:ct.totalHours,fabricationComplete:ct.complete,proprietes:totalsProperties(data.craft,slots(),state.craft).effectValues,niveauxProprietes:totalsProperties(data.craft,slots(),state.craft).values};
      var u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
      var a=el("a");a.href=u;a.download=state.category+"-owd.json";a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
    });
    function update() {
      reset.disabled=!state.craft;summary.setAttribute("aria-label","Résultat : "+categoryLabel());summary.hidden=!state.craft||!state.techniqueChosen;if(summary.hidden){save();return;}
      var ct=craftTotals(data.craft,slots(),state.craft);
      var pp=totalsProperties(data.craft,slots(),state.craft);state.craft.structure.materials=slots().flatMap(function(k){return state.craft.structure.bySlot[k].materials;});
      craftFigures.replaceChildren();
      [["Rang",ct.rang===null?"À définir":fmt(ct.rang)],["Travail",durationText(ct.durationHours)],["Attente",durationText(ct.waitingHours)],["Durée totale",durationText(ct.totalHours)],["Rigidité",ct.rigidity],["Structure",fmt(ct.structure)+" unités"],["Poids",ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus"]].forEach(function(v){
        var r=add(craftFigures,"div","oa-craft-summary-row");add(r,"span","",v[0]);add(r,"strong","",v[1]);
      });
      if(!ct.complete)add(craftFigures,"small","oa-muted","Poids incomplet : masses ou quantités à renseigner.");
      {var br=add(craftFigures,"div","oa-craft-summary-row");add(br,"span","","Points libres restants");add(br,"strong","",fmt(pp.free-pp.spent));Object.entries(pp.values).forEach(function(e){var pr=propertyMap[e[0]],r=add(craftFigures,"div","oa-craft-summary-row "+(e[1]<0?"oa-property-negative":"oa-property-positive"));add(r,"span","",pr.label);add(r,"strong","",propertyValue(pr,e[1]));});}
      stockList.replaceChildren();
      ct.items.forEach(function(r){
        var line=add(stockList,"div","oa-stock-row"+(r.missing?" oa-unfilled":""));add(line,"span","",r.name+(r.qualite!==undefined?" (Q"+(r.qualite>0?"+":"")+r.qualite+")":""));add(line,"strong","",r.quantity===null?"?":"×"+fmt(r.quantity));
      });
      exportBtn.textContent=ct.complete?"Exporter le "+categoryLabel().toLowerCase()+" (JSON)":"Exporter le brouillon (JSON)";
      save();
    }
    var craftUI=mountCraft(fabrication,shop,data.craft,state,slots,update,inv,function(){},function(){setShop(true);});
    var close=button(shop.querySelector(".oa-shop-module .oa-module-title"),"×",function(){setShop(false);shopToggle.focus();},"oa-btn oa-shop-close");close.setAttribute("aria-label","Masquer Boutique");
    var categoryDefs=[{id:"sousvetement",label:"Sous-vêtement",icon:"assets/atelier/categories/lingerie.png"},{id:"vetement",label:"Vêtement",icon:"assets/atelier/categories/vetement.svg"},{id:"survetement",label:"Survêtement",icon:"assets/atelier/categories/survetement.svg"}];
    var fallbackIcons={masque:"casque",masque_col:"col",cache_face:"passe_montagne",haut_montant_sans_manches:"haut_sans_manches",gant_montant:"gant",bas_integral:"bas"};
    var baseUrl=new URL("../",scriptUrl||location.href);
    function tile(parent,id,label,asset,selected,fn,disabled,extra){var b=button(parent,"",fn,"oa-btn oa-choice oa-garment-choice"+(extra?" "+extra:""));b.dataset.choice=id;b.disabled=!!disabled;b.setAttribute("aria-pressed",String(!!selected));if(asset){var icon=add(b,"span","oa-garment-icon");icon.setAttribute("aria-hidden","true");icon.style.maskImage="url("+new URL(asset,baseUrl).href+")";var credit=data.craft.creditsPatrons[asset];if(credit)b.title=label+(credit.author?" — "+credit.author:"");}else b.classList.add("oa-garment-no-image");if(id==="sousvetement")b.title="Sous-vêtement — Smashicons / Flaticon";add(b,"span","oa-garment-name",label);return b;}
    function typeAsset(id){return id==="personnalise"?"assets/atelier/domaines/personnalise.svg":data.craft.patrons[state.category+":"+id]||(state.category==="vetement"?data.craft.patrons["vetement:"+fallbackIcons[id]]:null);}
    function pickCategory(id){if(state.category===id||!validCategories.includes(id))return;state.category=id;state.type="";state.side="";state.customSlots=[];state.techniqueChosen=false;state.craft=null;refreshSetup();}
    function pickType(id){if(state.type===id||id!=="personnalise"&&!types()[id])return;state.type=id;state.side="";state.customSlots=[];state.techniqueChosen=false;state.craft=null;if(id!=="personnalise"&&!types()[id].side)state.craft=normalizeCraft(data.craft,slots(),null,id,false,state.category);refreshSetup();}
    function pickZone(key){var next=state.customSlots.includes(key)?state.customSlots.filter(function(k){return k!==key;}):state.customSlots.concat(key);state.customSlots=normalizeCustomSlots(next,state.category);if(slots().length){state.craft=normalizeCraft(data.craft,slots(),state.craft,state.type,false,state.category);}else{state.craft=null;state.techniqueChosen=false;}refreshSetup();var focus=customModule.body.querySelector('[data-custom-zone="'+key+'"]');if(focus)focus.focus({preventScroll:true});}
    function refreshSetup(){
      domainModule.body.replaceChildren();var drow=add(domainModule.body,"div","oa-domain-choices");drow.setAttribute("role","group");drow.setAttribute("aria-label","Domaine de fabrication");
      domainDefs.forEach(function(d){var b=tile(drow,d.id,d.label,d.icon,state.domain===d.id,function(){state.domain=d.id;refreshSetup();},d.id!=="vetements","oa-domain-choice");b.dataset.domain=d.id;b.title=d.label+" - "+d.author+(b.disabled?" (non disponible)":"");});
      categoryModule.card.hidden=state.domain!=="vetements";categoryModule.body.replaceChildren();
      if(!categoryModule.card.hidden){var cats=add(categoryModule.body,"div","oa-category-choices");cats.setAttribute("role","group");cats.setAttribute("aria-label","Catégorie de vêtements");categoryDefs.forEach(function(c){tile(cats,c.id,c.label,c.icon,state.category===c.id,function(){pickCategory(c.id);},false);});}
      typeModule.card.querySelector(".oa-module-title").textContent="Type de "+categoryLabel().toLowerCase();typeModule.body.replaceChildren();typeModule.card.hidden=state.domain!=="vetements"||!state.category;
      if(!typeModule.card.hidden){var grid=add(typeModule.body,"div","oa-type-groups");grid.dataset.category=state.category;var groups=state.category==="sousvetement"?underwearGroups:state.category==="survetement"?outerGroups:garmentGroups,groupRows=state.category==="survetement"?outerGroupRows:garmentGroupRows;groupRows.forEach(function(names){var line=add(grid,"div","oa-type-row");names.forEach(function(name){var section=add(line,"section","oa-type-group");add(section,"h3","oa-type-group-title",name);var list=add(section,"div","oa-type-options");list.setAttribute("role","group");list.setAttribute("aria-label",name);groups[name].forEach(function(id){var def=types()[id];if(def||id==="personnalise"){tile(list,id,id==="personnalise"?"Patron personnalisé":def.label,typeAsset(id),state.type===id,function(){pickType(id);},false);}});});});}
      customModule.card.hidden=typeModule.card.hidden||state.type!=="personnalise";customModule.body.replaceChildren();
      if(!customModule.card.hidden){var zonePicker=add(customModule.body,"div","oa-custom-zones");zonePicker.setAttribute("role","group");zonePicker.setAttribute("aria-label","Emplacements du patron personnalisé");rowsForCategory(state.category).forEach(function(keys){var line=add(zonePicker,"div","oa-custom-row");keys.forEach(function(key){var b=button(line,labels[key],function(){pickZone(key);},"oa-btn oa-choice oa-custom-zone");b.dataset.customZone=key;b.setAttribute("aria-pressed",String(state.customSlots.includes(key)));});});}
      var spec=types()[state.type];toolbar.hidden=!spec||!spec.side;sideArea.replaceChildren();sideArea.hidden=!spec||!spec.side;
      if(spec&&spec.side){add(sideArea,"span","oa-side-label","Côté");var row=add(sideArea,"div","oa-choice-row");[["G","Gauche"],["D","Droite"]].forEach(function(pair){var b=button(row,pair[1],function(){if(state.side===pair[0])return;state.side=pair[0];state.craft=normalizeCraft(data.craft,slots(),state.craft,state.type,false,state.category);refreshSetup();},"oa-btn oa-choice");b.dataset.side=pair[0];b.setAttribute("aria-pressed",String(state.side===pair[0]));});}
      craftUI.render();update();
    }
    refreshSetup();
  }
  function readTables(page) {
    return Array.from(page.querySelectorAll("table")).map(function(t){
      return Array.from(t.rows).map(function(r){return Array.from(r.cells).map(function(c){return c.textContent.trim();});});
    });
  }
  async function init() {
    var node=document.getElementById("owd-atelier");
    if(!node||node.dataset.oaMounted)return;node.dataset.oaMounted="1";
    try {
      if(!root.OwdInventoryData)throw Error("Types de vêtements indisponibles.");
      if(!modifiers)throw Error("Modificateurs de fabrication indisponibles.");
      var res=await fetch(docUrl,{cache:"no-cache"});if(!res.ok)throw Error("Barème inaccessible ("+res.status+").");
      var page=new DOMParser().parseFromString(await res.text(),"text/html");
      var data={craft:parseCraftTables(readTables(page))};
      var catalogueResponse=await fetch(new URL("../data/owd-nouvelle-boutique.json",scriptUrl||location.href),{cache:"no-cache"});
      if(!catalogueResponse.ok)throw Error("Nouvelle Boutique inaccessible.");
      var cat=await catalogueResponse.json();
      data.craft.catalogue=Object.fromEntries(cat.equipements.map(function(e){return [e.id,e];}));
      data.craft.aliasMateriaux=cat.aliasMateriaux||{};
      data.craft.fonds=cat.fonds;data.craft.patrons=cat.patrons||{};data.craft.corps=cat.corps||{};data.craft.creditsPatrons=cat.creditsPatrons||{};
      if(node.isConnected)mount(node,data,root.OwdInventoryData);
    }catch(error){if(node.isConnected){node.replaceChildren();add(node,"p","oa-over","Impossible de charger l'Atelier : "+error.message);var link=add(node,"a","","Consulter le barème");link.href=docUrl;}}
  }
  if(typeof document$!=="undefined")document$.subscribe(init);
  else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
  else init();
})(typeof window!=="undefined"?window:globalThis);
