/* Atelier de vêtements : nomenclature de la fiche et quantités de fabrication du barème. */
(function (root) {
  "use strict";
  var zones = { Tete:"Crâne", Visage:"Visage", Cou:"Cou", Torse:"Torse",
    Bras:"Bras", Main:"Main", Taille:"Bassin", Jambe:"Jambe", Pied:"Pied" };
  var labels = Object.assign({}, zones);
  ["Bras","Main","Jambe","Pied"].forEach(function (k) {
    labels[k+"G"] = zones[k] + " gauche"; labels[k+"D"] = zones[k] + " droit";
    if (k === "Main" || k === "Jambe") labels[k+"D"] += "e";
  });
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
    var quantities={},families={},techniques={};
    find("Emplacement|Unités").forEach(function(r){
      var key=Object.keys(zones).find(function(k){return zones[k]===r[0];});
      var n=Number(r[1]);if(!key||!Number.isSafeInteger(n)||n<=0)throw Error("Quantité de structure invalide.");
      quantities[key]=n;
    });
    find("Technique|Composant|Règle de quantité").forEach(function(r){
      var id=slug(r[0]);techniques[id]={id:id,label:r[0],component:r[1],rule:r[2]};
    });
    find("Famille|Rigidités|Techniques compatibles|Masse de référence (kg)").forEach(function(r){
      var id=slug(r[0]),rigidities=r[1].split(",").map(function(s){return s.trim();});
      var compatible=r[2].split(",").map(function(s){return slug(s.trim());});
      if(rigidities.some(function(s){return !rigidityNames.includes(s);})||
        compatible.length!==5||new Set(compatible).size!==5||
        compatible.some(function(k){return !techniques[k];}))throw Error("Famille invalide : "+r[0]);
      families[id]={id:id,label:r[0],rigidities:rigidities,techniques:compatible,weight:optionalNumber(r[3])};
    });
    if(Object.keys(quantities).length!==9||Object.keys(families).length!==7||Object.keys(techniques).length!==7)
      throw Error("Barème de fabrication incomplet.");
    var threadUnits=Object.create(null);
    find("Type technique|Fils par pièce").forEach(function(r){
      var n=Number(r[1]);if(!r[0]||!Number.isSafeInteger(n)||n<1||threadUnits[r[0]])throw Error("Quantité de fil invalide.");
      threadUnits[r[0]]=n;
    });
    return {quantities:quantities,families:families,techniques:techniques,threadUnits:threadUnits,catalogue:{},fonds:{},patrons:{},corps:{},creditsPatrons:{}};

  }
  function textValue(s,fallback) { return typeof s==="string"?s.slice(0,120):fallback; }
  function componentQuantity(technique,value) {
    var q=optionalNumber(value);
    if(q===null)return null;
    q=Math.floor(q);
    // L'apport de soudage est facultatif. En revanche une technique qui
    // exige un composant ne peut pas être déclarée complète avec zéro unité.
    return technique.rule==="À définir"&&technique.id!=="soudage"&&q<1?null:q;
  }
  function makeComponent(technique,old) {
    old=old||{};
    return {name:textValue(old.name,technique.component),quantity:componentQuantity(technique,old.quantity),weight:optionalNumber(old.weight)};
  }
  var properties=[{"id":"protection_physique","label":"Protection physique","unit":"pt","group":"Protection"},{"id":"protection_feu","label":"Protection feu","unit":"pt","group":"Protection"},{"id":"protection_froid","label":"Protection froid","unit":"pt","group":"Protection"},{"id":"protection_eclair","label":"Protection éclair","unit":"pt","group":"Protection"},{"id":"protection_decomposition","label":"Protection décomposition","unit":"pt","group":"Protection"},{"id":"protection_ethere","label":"Protection éthéré","unit":"pt","group":"Protection"},{"id":"protection_brut","label":"Protection brut","unit":"pt","group":"Protection"},{"id":"resistance_physique","label":"Résistance physique","unit":"%","group":"Résistance"},{"id":"resistance_feu","label":"Résistance feu","unit":"%","group":"Résistance"},{"id":"resistance_froid","label":"Résistance froid","unit":"%","group":"Résistance"},{"id":"resistance_eclair","label":"Résistance éclair","unit":"%","group":"Résistance"},{"id":"resistance_decomposition","label":"Résistance décomposition","unit":"%","group":"Résistance"},{"id":"resistance_ethere","label":"Résistance éthéré","unit":"%","group":"Résistance"},{"id":"resistance_brut","label":"Résistance brut","unit":"%","group":"Résistance"},{"id":"puissance_physique","label":"Puissance physique","unit":"pt","group":"Puissance"},{"id":"puissance_feu","label":"Puissance feu","unit":"pt","group":"Puissance"},{"id":"puissance_froid","label":"Puissance froid","unit":"pt","group":"Puissance"},{"id":"puissance_eclair","label":"Puissance éclair","unit":"pt","group":"Puissance"},{"id":"puissance_decomposition","label":"Puissance décomposition","unit":"pt","group":"Puissance"},{"id":"puissance_ethere","label":"Puissance éthéré","unit":"pt","group":"Puissance"},{"id":"puissance_brut","label":"Puissance brut","unit":"pt","group":"Puissance"},{"id":"amplification_physique","label":"Amplification physique","unit":"%","group":"Amplification"},{"id":"amplification_feu","label":"Amplification feu","unit":"%","group":"Amplification"},{"id":"amplification_froid","label":"Amplification froid","unit":"%","group":"Amplification"},{"id":"amplification_eclair","label":"Amplification éclair","unit":"%","group":"Amplification"},{"id":"amplification_decomposition","label":"Amplification décomposition","unit":"%","group":"Amplification"},{"id":"amplification_ethere","label":"Amplification éthéré","unit":"%","group":"Amplification"},{"id":"amplification_brut","label":"Amplification brut","unit":"%","group":"Amplification"},{"id":"perte_pv","label":"Perte PV","unit":"%","group":"Perte"},{"id":"perte_pe","label":"Perte PE","unit":"%","group":"Perte"},{"id":"perte_pm","label":"Perte PM","unit":"%","group":"Perte"},{"id":"perte_pi","label":"Perte PI","unit":"%","group":"Perte"},{"id":"perte_ps","label":"Perte PS","unit":"%","group":"Perte"},{"id":"perte_ph","label":"Perte PH","unit":"%","group":"Perte"},{"id":"perte_pr","label":"Perte PR","unit":"%","group":"Perte"},{"id":"gain_pv","label":"Gain PV","unit":"%","group":"Gain"},{"id":"gain_pe","label":"Gain PE","unit":"%","group":"Gain"},{"id":"gain_pm","label":"Gain PM","unit":"%","group":"Gain"},{"id":"gain_pi","label":"Gain PI","unit":"%","group":"Gain"},{"id":"gain_ps","label":"Gain PS","unit":"%","group":"Gain"},{"id":"gain_ph","label":"Gain PH","unit":"%","group":"Gain"},{"id":"gain_pr","label":"Gain PR","unit":"%","group":"Gain"},{"id":"defense_chaud","label":"Défense chaud","unit":"°C","group":"Défense"},{"id":"defense_froid","label":"Défense froid","unit":"°C","group":"Défense"},{"id":"vitesse","label":"Vitesse","unit":"pas","group":"Vitesse"},{"id":"recuperation_d_action","label":"Récupération d'action","unit":"DA","group":"Récupération"},{"id":"poches","label":"Poches","unit":"L","group":"Poches"}];
  var propertyMap=Object.fromEntries(properties.map(function(p){return [p.id,p];}));
  function integer(v,max){return Math.max(0,Math.min(max,Math.floor(Number(v)||0)));}
  function propertyCost(level,n){var p=Math.floor(level/n),r=level%n;return 10*(n*p*(p+1)/2+r*(p+1));}
  function affordableLevel(points,n){var low=0,high=Math.floor(points/10)+1;while(low+1<high){var mid=Math.floor((low+high)/2);if(propertyCost(mid,n)<=points)low=mid;else high=mid;}return low;}
  function slotBudget(craft,zone,n,jet){
    var free=integer(jet,1e7)*2,locked={},rows={},used=0,unknown=0;
    zone.materials.forEach(function(id,i){var mat=craft.catalogue[id];if(!mat)return;free+=integer(zone.qualities[i],10)*5;if(mat.pointsSpecifiques===null)unknown++;if(mat.proprieteNaturelle&&propertyMap[mat.proprieteNaturelle])locked[mat.proprieteNaturelle]=(locked[mat.proprieteNaturelle]||0)+mat.pointsSpecifiques;});
    properties.forEach(function(prop){var id=prop.id,l=locked[id]||0,base=affordableLevel(l,n),requested=integer(zone.allocations[id],1e7),limit=affordableLevel(l+free-used,n),extra=Math.max(0,Math.min(requested,limit-base)),lvl=base+extra,spent=Math.max(0,propertyCost(lvl,n)-l);used+=spent;
      rows[id]={id:id,level:lvl,base:base,extra:extra,locked:l,spent:spent,next:propertyCost(lvl+1,n)-Math.max(l,propertyCost(lvl,n))};
    });return {free:free,used:used,remaining:free-used,locked:locked,rows:rows,unknown:unknown};
  }
  function normalizeAllocations(craft,zone,n,jet){var b=slotBudget(craft,zone,n,jet);zone.allocations=Object.fromEntries(Object.values(b.rows).filter(function(r){return r.extra>0;}).map(function(r){return [r.id,r.extra];}));return b;}
  function totalsProperties(craft,slots,state){var total={},free=0,spent=0,locked=0,bySlot={};if(state.structure.family!=="textile")return {values:total,free:0,spent:0,locked:0,bySlot:bySlot};slots.forEach(function(key){var z=state.structure.bySlot[key],b=normalizeAllocations(craft,z,craft.quantities[zoneOf(key)],state.jet);bySlot[key]=b;free+=b.free;spent+=b.used;locked+=Object.values(b.locked).reduce(function(x,y){return x+y;},0);Object.values(b.rows).forEach(function(r){if(r.level)total[r.id]=(total[r.id]||0)+r.level;});});return {values:total,free:free,spent:spent,locked:locked,bySlot:bySlot};}
  function structureUnits(craft,slots){
    return slots.reduce(function(n,s){return n+craft.quantities[zoneOf(s)];},0);
  }
  function sewingUnits(craft,type,slots){
    var n=craft.threadUnits[type];
    if(!Number.isSafeInteger(n)||n<1)throw Error("Quantité de fil absente : "+type);
    var pair=["gant","gant_montant","jambiere","chaussure","cuissarde"].includes(type)
      &&slots.some(function(s){return /G$/.test(s);})&&slots.some(function(s){return /D$/.test(s);});
    return n*(pair?2:1);
  }
  function materialRecord(craft,value,category){
    if(!value)return null;
    var id=typeof value==="string"?value:value.id;
    if(id&&craft.catalogue[id]&&craft.catalogue[id].sousCategorieBoutique===category)return id;
    if(value&&typeof value==="object"&&value.name&&value.name!=="Textile"&&value.name!=="Fil")
      return {name:textValue(value.name,""),weight:optionalNumber(value.weight)};
    return null;
  }
  function makeStructure(craft,id,count) {
    var f=craft.families[id]||craft.families.textile;
    return {family:f.id,material:f.label,technique:f.techniques[0],rigidity:f.rigidities[0],weight:f.weight,
      materials:Array(count||0).fill(null),component:makeComponent(craft.techniques[f.techniques[0]])};
  }
  function normalizeCraft(craft,slots,source,type) {
    source=source||{};var count=structureUnits(craft,slots),out={structure:null,soles:{},threads:[],jet:integer(source.jet,1e7)};
    var legacy=!Array.isArray(source.layers)&&source.layers;
    var oldLayers=Array.isArray(source.layers)?source.layers:
      legacy? Array.from({length:Math.max(1,...slots.map(function(s){return (legacy[s]||[]).length;}))},function(_,i){
        var old=slots.map(function(s){return (legacy[s]||[])[i];}).find(Boolean)||{};
        var materials=[];slots.forEach(function(s){var l=(legacy[s]||[])[i];for(var j=0;j<craft.quantities[zoneOf(s)];j++)materials.push(l&&l.family==="textile"?{name:l.material,weight:l.weight}:null);});
        return Object.assign({},old,{materials:materials});
      }):[];
    // V7 : reprendre la première couche d'un ancien brouillon, sans multiplier les unités.
    var old=source.structure||oldLayers[0]||{},layer=makeStructure(craft,old.family,count),f=craft.families[layer.family];
    layer.material=textValue(old.material,layer.material);
    if(f.techniques.includes(old.technique))layer.technique=old.technique;
    if(f.rigidities.includes(old.rigidity))layer.rigidity=old.rigidity;
    if(Object.hasOwn(old,"weight"))layer.weight=optionalNumber(old.weight);
    var cursor=0,oldQty={Tete:2,Visage:1,Cou:1,Torse:10,Bras:3,Main:1,Taille:4,Jambe:6,Pied:1};layer.bySlot={};
    slots.forEach(function(key){var n=craft.quantities[zoneOf(key)],prior=old.bySlot&&old.bySlot[key],arr=prior?prior.materials:(old.bySlot?[]:(old.materials||[]).slice(cursor,cursor+oldQty[zoneOf(key)]));cursor+=oldQty[zoneOf(key)];
      var z={materials:Array.from({length:n},function(_,i){return materialRecord(craft,(arr||[])[i],"Tissus");}),qualities:Array.from({length:n},function(_,i){return integer(prior&&prior.qualities&&prior.qualities[i],10);}),allocations:prior&&prior.allocations||{}};
      normalizeAllocations(craft,z,n,out.jet);layer.bySlot[key]=z;
    });layer.materials=slots.flatMap(function(key){return layer.bySlot[key].materials;});
    layer.component=makeComponent(craft.techniques[layer.technique],old.component);
    out.structure=layer;
    var oldThread=source.components&&source.components.couture;
    out.threads=Array.from({length:sewingUnits(craft,type,slots)},function(_,i){
      return materialRecord(craft,Array.isArray(source.threads)?source.threads[i]:oldThread,"Fils");
    });
    slots.filter(function(s){return zoneOf(s)==="Pied";}).forEach(function(slot){
      var old=source.soles&&source.soles[slot]||{};
      out.soles[slot]={material:textValue(old.material,"Semelle"),rigidity:old.rigidity==="Rigide"?"Rigide":"Ferme",weight:optionalNumber(old.weight)};
    });
    return out;
  }
  function craftTotals(craft,slots,state) {
    var items=[],byId=new Map(),used={},rigidity=0,structure=0,knownWeight=0,complete=true,missing=0;
    function item(id,name,quantity,weight,kind,chosenId,unset) {
      if(quantity===0)return;
      if(unset){missing+=quantity;complete=false;}
      if(byId.has(id)&&quantity!==null){byId.get(id).quantity+=quantity;return;}
      var row={name:name,quantity:quantity,weight:weight,kind:kind};
      if(chosenId)row.id=chosenId;
      if(unset)row.missing=true;
      items.push(row);byId.set(id,row);
    }
    function material(v,category,kind){
      var rec=typeof v==="string"?craft.catalogue[v]:null;
      if(rec)item("catalogue:"+rec.id,rec.nom,1,optionalNumber(rec.poids),kind,rec.id,false);
      else if(v&&typeof v==="object")item(JSON.stringify([kind,v.name,v.weight]),v.name,1,v.weight,kind,null,false);
      else item("missing:"+category,category+" à choisir",1,null,kind,null,true);
    }
    var n=structureUnits(craft,slots);
    {
      var l=state.structure;structure=n;used[l.technique]=1;
      rigidity=Math.max(rigidity,rigidityNames.indexOf(l.rigidity));
      if(l.family==="textile")slots.forEach(function(key){l.bySlot[key].materials.forEach(function(v){material(v,"Tissu","structure");});});
      else item(JSON.stringify([l.family,l.material,l.weight]),l.material||craft.families[l.family].label,n,l.weight,"structure");
      var t=craft.techniques[l.technique],a=l.component;
      if(t.rule==="À définir"){
        var q=componentQuantity(t,a.quantity);
        item(JSON.stringify(["component",l.technique,a.name,a.weight,q===null?"inconnu":""]),a.name||t.component,q,a.weight,"assemblage");
      }
    }
    if(used.couture)state.threads.forEach(function(v){material(v,"Fil","assemblage");});
    slots.forEach(function(slot){var s=state.soles[slot];if(s){rigidity=Math.max(rigidity,rigidityNames.indexOf(s.rigidity));item(JSON.stringify(["sole",s.material,s.weight,s.rigidity]),s.material||"Semelle",1,s.weight,"semelle");}});
    items.forEach(function(r){if(r.quantity===null||r.weight===null)complete=false;else knownWeight+=r.quantity*r.weight;});
    knownWeight=Math.round(knownWeight*1e6)/1e6;
    return {items:items,used:used,structure:structure,rigidity:rigidityNames[rigidity],
      knownWeight:knownWeight,weight:complete?knownWeight:null,complete:complete,missing:missing};
  }
  function zoneOf(slot) { return slot.replace(/[GD]$/, ""); }
  function slotsFor(inv, type, side) {
    return inv.clothingCases(type,side,"vetement").map(function (k) { return k.slice(1); });
  }
  // Chaque patron possède une composition propre. Les coordonnées désignent
  // les cases de matière, jamais des coefficients ni des propriétés anatomiques.
  var garmentGroups={"Tête et cou":["couvre_chef","masque","casque","masque_col","col","passe_montagne","cache_face"],"Torse":["haut_sans_manches","haut","haut_montant_sans_manches","haut_montant"],"Bras et mains":["manche","bolero","gant","gant_montant"],"Bassin et jambes":["culotte","bas","bas_integral","jambiere"],"Pieds":["chaussure","cuissarde"],"Tenues complètes":["body_sans_manches","body_manches","robe_sans_manches","robe"]};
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
  var api = {properties:properties,propertyCost:propertyCost,slotBudget:slotBudget,totalsProperties:totalsProperties,slotsFor:slotsFor,parseCraftTables:parseCraftTables,makeStructure:makeStructure,normalizeCraft:normalizeCraft,craftTotals:craftTotals,structureUnits:structureUnits,sewingUnits:sewingUnits,silhouette:silhouette,garmentGroups:garmentGroups};
  if (typeof module === "object" && module.exports) module.exports=api;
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
  function mass(n) { return n===null?"À définir":Number(n).toLocaleString("fr-FR",{maximumFractionDigits:6})+" kg"; }
  function mountCraft(panel,shop,craft,state,getSlots,onChange,inv,activateCraft) {
    var selectedId="", activeCategory="Tissus", dragState=null, slotGroups=[], propertyViews=[];
    var dragMime="application/x-owd-material";
    var baseUrl=new URL("../",scriptUrl||location.href);
    function choose(parent,items,current,fn,icons) {
      var row=add(parent,"div",icons?"oa-icon-grid":"oa-choice-row");
      items.forEach(function(it){
        var b=button(row,"",function(){fn(it.id);},"oa-btn oa-choice");
        b.setAttribute("aria-pressed",String(it.id===current));
        if(icons){var icon=add(b,"span","oa-icon");icon.setAttribute("aria-hidden","true");icon.style.maskImage="url("+new URL(it.id+".svg?v=6",iconUrl).href+")";}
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
    shopTabs.setAttribute("aria-label","Catégories de matériaux");
    var categoryNames={Tissus:"Tissus",Fils:"Fils",Lacets:"Lacets","Œillets":"Œillets"},tabViews={};
    var search=add(shopBody,"input","oa-shop-search pc-field");search.type="search";search.placeholder="Rechercher un matériau";search.setAttribute("aria-label","Rechercher un matériau");
    var shopCaption=add(shopBody,"div","oa-shop-caption");
    var gallery=add(shopBody,"div","oa-shop-gallery");
    gallery.setAttribute("aria-label","Matériaux de la boutique");
    function canUse(category){return category==="Tissus"||category==="Fils";}
    function selectedFor(category){var r=craft.catalogue[selectedId];return r&&r.sousCategorieBoutique===category?r:null;}
    function updateSelection(){
      gallery.querySelectorAll("[data-material-id]").forEach(function(b){
        if(b.tagName==="BUTTON")b.setAttribute("aria-pressed",String(b.dataset.materialId===selectedId));
      });
      slotGroups.forEach(function(g){g.refresh();});
    }
    function selectMaterial(rec){
      selectedId=rec.id;activateCraft();updateSelection();
    }
    function stopDrag(){
      dragState=null;panel.classList.remove("oa-dragging");slotGroups.forEach(function(g){g.grid.classList.remove("oa-valid-target");g.grid.querySelectorAll(".oa-drop-over").forEach(function(e){e.classList.remove("oa-drop-over");});});
    }
    function startDrag(ev,rec,origin,index){
      if(!ev.dataTransfer||!canUse(rec.sousCategorieBoutique))return;
      if(!origin)activateCraft();selectedId=rec.id;dragState={id:rec.id,category:rec.sousCategorieBoutique,origin:origin,index:index};
      ev.dataTransfer.effectAllowed=origin?"move":"copy";
      ev.dataTransfer.setData(dragMime,rec.id);
      ev.dataTransfer.setData("text/plain",rec.nom);
      panel.classList.add("oa-dragging");updateSelection();
      slotGroups.forEach(function(g){g.grid.classList.toggle("oa-valid-target",g.category===dragState.category);});
    }
    function chooseCategory(category,focus){
      activeCategory=category;search.value="";renderShop();
      if(focus){search.focus();if(root.matchMedia&&root.matchMedia("(max-width: 760px)").matches)shop.scrollIntoView({block:"start"});}
    }
    Object.keys(categoryNames).forEach(function(category){
      if(!Object.values(craft.catalogue).some(function(r){return r.sousCategorieBoutique===category;}))return;
      var b=button(shopTabs,categoryNames[category],function(){chooseCategory(category,false);},"pc-tab");
      tabViews[category]=b;
    });
    function renderShop(){
      Object.keys(tabViews).forEach(function(category){var b=tabViews[category];b.classList.toggle("on",category===activeCategory);b.setAttribute("aria-pressed",String(category===activeCategory));});
      var query=slug(search.value.trim());
      var matches=Object.values(craft.catalogue).filter(function(rec){return rec.sousCategorieBoutique===activeCategory&&(!query||slug(rec.nom).includes(query));});
      shopCaption.textContent=matches.length+" article"+(matches.length===1?"":"s")+(canUse(activeCategory)?"":" · Aucun slot défini");
      gallery.replaceChildren();
      matches.forEach(function(rec){
        var usable=canUse(rec.sousCategorieBoutique);
        var card=usable?button(gallery,"",function(){selectMaterial(rec);},"oa-btn oa-shop-item"):add(gallery,"div","oa-shop-item oa-shop-readonly");
        card.dataset.materialId=rec.id;card.title=rec.nom;
        if(usable){card.draggable=true;card.setAttribute("aria-pressed",String(rec.id===selectedId));card.addEventListener("dragstart",function(ev){startDrag(ev,rec,null,null);});card.addEventListener("dragend",stopDrag);}
        portrait(card,rec,"oa-shop-portrait");add(card,"span","oa-shop-name",rec.nom);
        if(rec.sousCategorieBoutique==="Tissus"){
          var natural=propertyMap[rec.proprieteNaturelle];
          if(natural){add(card,"span","oa-shop-affinity","+10 pts · "+natural.label);card.title=rec.nom+" — +10 points en "+natural.label;}
          else if(rec.pointsSpecifiques===null)card.title=rec.nom+" — propriété naturelle à définir";
          else card.title=rec.nom+" — neutre";
        }
      });
      if(!matches.length)add(gallery,"p","oa-shop-empty","Aucun article.");
      gallery.scrollTop=0;updateSelection();
    }
    search.addEventListener("input",renderShop);
    renderShop();
    function slotGroup(parent,values,category,shape,patron,zone){
      var group=add(parent,"div","oa-slot-group "+(category==="Tissus"?"oa-fabric-group":"oa-thread-group"));
      var top=add(group,"div","oa-slot-group-head");
      var label=add(top,"strong","",category);
      var counter=add(top,"span","oa-slot-count");
      var tools=add(top,"div","oa-slot-tools");
      var fill=button(tools,"Remplir",function(){var r=selectedFor(category);if(r){values.forEach(function(v,i){if(zone&&v!==r.id)zone.qualities[i]=0;values[i]=r.id;});changed();}},"oa-btn oa-slot-action");
      var clear=button(tools,"Vider",function(){values.fill(null);if(zone)zone.qualities.fill(0);changed();},"oa-btn oa-slot-action");
      var grid=add(group,"div","oa-material-slots");
      grid.setAttribute("aria-label","Slots de "+category.toLowerCase());
      grid.dataset.category=category;
      if(shape){
        grid.classList.add("oa-shaped-slots");grid.style.setProperty("--shape-w",shape.w);grid.style.setProperty("--shape-h",shape.h);if(values.length>=24)grid.classList.add("oa-large-shape");
        if(patron){var bg=add(grid,"img","oa-patron-background");bg.src=new URL(patron,baseUrl).href;bg.alt="";bg.draggable=false;if(shape.mirror)bg.style.transform="scaleX(-1)";
          if(shape.pair&&state.type!=="chaussure"){bg.classList.add("oa-patron-pair");var twin=bg.cloneNode();twin.classList.add("oa-patron-twin");grid.appendChild(twin);}
        }
      }
      // Une composition compacte, centrée sur le filigrane. Des petits patrons
      // conservent 1-3 slots ; les grandes robes passent sur plusieurs rangées.
      var cols=category==="Fils"?Math.min(values.length,6):values.length<=3?values.length:values.length<=8?Math.ceil(values.length/2):values.length<=20?Math.ceil(Math.sqrt(values.length*1.35)):6;
      grid.style.setProperty("--oa-slot-cols",String(Math.max(1,cols)));
      function refresh(){
        var rec=selectedFor(category),n=values.filter(Boolean).length;
        counter.textContent=n+"/"+values.length;counter.classList.toggle("oa-slots-complete",n===values.length);
        fill.disabled=!rec;clear.disabled=n===0;
        grid.classList.toggle("oa-selection-compatible",!!rec);
      }
      function changed(){slotGroups.forEach(function(g){g.draw();});refreshProperties();onChange();updateSelection();}
      function assign(i){
        var rec=selectedFor(category);
        if(rec){if(zone&&values[i]!==rec.id)zone.qualities[i]=0;values[i]=rec.id;changed();}
        else chooseCategory(category,true);
      }
      function accepted(ev){
        return !!dragState&&dragState.category===category&&!!craft.catalogue[dragState.id]&&craft.catalogue[dragState.id].sousCategorieBoutique===category;
      }
      function drop(ev,i){
        if(!accepted(ev))return;
        ev.preventDefault();ev.stopPropagation();
        var id=ev.dataTransfer&&ev.dataTransfer.getData(dragMime);
        // Ne pas importer de texte arbitraire ou de données d'une autre page.
        if(id!==dragState.id){stopDrag();return;}
        var old=values[i],from=dragState.origin,fromI=dragState.index;
        if(from&&(from!==values||fromI!==i)){var origin=slotGroups.find(function(g){return g.values===from;});if(zone&&origin&&origin.zone){var q=zone.qualities[i];zone.qualities[i]=origin.zone.qualities[fromI];origin.zone.qualities[fromI]=q;}values[i]=id;from[fromI]=old;}
        else if(!from){if(zone&&old!==id)zone.qualities[i]=0;values[i]=id;}
        stopDrag();changed();
      }
      function draw(){
        grid.querySelectorAll(".oa-material-cell").forEach(function(e){e.remove();});
        values.forEach(function(v,i){
          var rec=typeof v==="string"?craft.catalogue[v]:null;
          var label=rec?rec.nom:v&&v.name?v.name:category==="Tissus"?"Tissu":"Fil";
          var cell=add(grid,"div","oa-material-cell"+(v?" filled":" empty"));
          if(shape){var pt=shape.points[i];cell.style.left=(pt[0]/shape.w*100)+"%";cell.style.top=(pt[1]/shape.h*100)+"%";}
          var b=button(cell,"",function(){assign(i);},"oa-btn oa-material-slot");
          b.dataset.slotIndex=String(i);b.dataset.category=category;
          b.setAttribute("aria-label",(v?label:"Slot vide : "+label)+" – "+(i+1)+" / "+values.length);
          b.title=v?label:"Déposer un "+label.toLowerCase();
          if(rec){portrait(b,rec,"oa-material-portrait");b.draggable=true;b.addEventListener("dragstart",function(ev){startDrag(ev,rec,values,i);});b.addEventListener("dragend",stopDrag);}
          else if(v)add(b,"span","oa-legacy-material",label);
          else {var icon=add(b,"span","oa-empty-icon");icon.setAttribute("aria-hidden","true");icon.style.maskImage="url("+new URL((category==="Tissus"?"textile":"couture")+".svg?v=6",iconUrl).href+")";add(b,"span","oa-slot-plus","+");}
          cell.addEventListener("dragover",function(ev){if(!accepted(ev)){if(ev.dataTransfer)ev.dataTransfer.dropEffect="none";return;}ev.preventDefault();ev.dataTransfer.dropEffect=dragState.origin?"move":"copy";cell.classList.add("oa-drop-over");});
          cell.addEventListener("dragleave",function(ev){if(!cell.contains(ev.relatedTarget))cell.classList.remove("oa-drop-over");});
          cell.addEventListener("drop",function(ev){drop(ev,i);});
          if(v){var x=button(cell,"×",function(){values[i]=null;if(zone)zone.qualities[i]=0;changed();},"oa-btn oa-material-remove");x.setAttribute("aria-label","Retirer "+label+" du slot "+(i+1));}
          if(zone){var qwrap=add(cell,"label","oa-quality");add(qwrap,"span","","Q");var quality=add(qwrap,"input");quality.type="number";quality.min="0";quality.max="10";quality.step="1";quality.value=zone.qualities[i];quality.disabled=!rec;quality.setAttribute("aria-label","Qualité du tissu "+(i+1));quality.addEventListener("change",function(){zone.qualities[i]=integer(quality.value,10);quality.value=zone.qualities[i];refreshProperties();onChange();});if(rec){var prop=propertyMap[rec.proprieteNaturelle];b.title=rec.nom+(prop?" • +10 pts "+prop.label:rec.pointsSpecifiques===null?" • Propriété naturelle à définir":" • Neutre");}}
        });refresh();
      }
      slotGroups.push({grid:grid,category:category,refresh:refresh,draw:draw,values:values,zone:zone});
      draw();
    }
    function refreshProperties(){propertyViews.forEach(function(v){v();});}
    function propertyEditor(parent,key,zone,n){
      var panel=add(parent,"div","oa-properties"),budget=add(panel,"div","oa-zone-budget"),rows=add(panel,"div","oa-property-rows"),controls=add(panel,"div","oa-property-add");
      var picker=add(controls,"select");picker.setAttribute("aria-label","Propriété de "+labels[key]);var groups={};properties.forEach(function(p){if(!groups[p.group]){groups[p.group]=add(picker,"optgroup");groups[p.group].label=p.group;}option(groups[p.group],p.id,p.label);});
      var plus=button(controls,"+",function(){adjust(picker.value,1);},"oa-btn oa-property-increase");
      function adjust(id,delta){var b=normalizeAllocations(craft,zone,n,state.craft.jet),r=b.rows[id];if(delta>0&&r.next>b.remaining)return;if(delta<0&&!r.extra)return;zone.allocations[id]=r.extra+delta;refreshProperties();onChange();}
      function refresh(){var b=normalizeAllocations(craft,zone,n,state.craft.jet);budget.replaceChildren();
        var gen=add(budget,"div","oa-budget-line");add(gen,"span","","Points libres");add(gen,"strong","",fmt(b.remaining)+" / "+fmt(b.free));
        var l=Object.entries(b.locked);if(l.length){var locked=add(budget,"div","oa-budget-line");add(locked,"span","","Points verrouillés");add(locked,"strong","",fmt(l.reduce(function(n,e){return n+e[1];},0)));}
        if(b.unknown)add(budget,"small","oa-muted",b.unknown+" tissu(s) : propriété naturelle à définir");
        rows.replaceChildren();Object.values(b.rows).filter(function(r){return r.level||r.locked;}).forEach(function(r){var prop=propertyMap[r.id],row=add(rows,"div","oa-property-row");var info=add(row,"div","oa-property-info");add(info,"strong","",prop.label);add(info,"small","",(r.locked?fmt(r.locked)+" verrouillés · ":"")+fmt(r.spent)+" libres");var value=add(row,"strong","oa-property-value","+"+r.level+" "+prop.unit);if(prop.label.startsWith("Perte "))value.textContent="−"+r.level+" %";var minus=button(row,"−",function(){adjust(r.id,-1);},"oa-btn");minus.disabled=!r.extra;minus.title="Retirer un niveau acheté";var inc=button(row,"+",function(){adjust(r.id,1);},"oa-btn");inc.disabled=r.next>b.remaining;inc.title="Coût : "+r.next+" points libres";});
        var next=b.rows[picker.value].next;plus.disabled=next>b.remaining;plus.textContent="+ · "+next+" pts";
      }picker.addEventListener("change",refresh);propertyViews.push(refresh);refresh();
    }
    function illustrationCredit(parent,ref){
      if(!ref||!ref.url)return;
      var a=add(parent,"a","oa-illustration-credit",ref.author||"Source");
      a.href=ref.url;a.target="_blank";a.rel="noopener noreferrer";a.title=ref.author?"Illustration : "+ref.author+" — voir la source":"Voir la source originale";
    }
    function patronStage(parent,layer,patron,threads,slots){
      var stage=add(parent,"div","oa-patron-stage oa-segmented-stage");if(patron){var bg=add(stage,"img","oa-patron-background");bg.src=new URL(patron,baseUrl).href;bg.alt="";bg.draggable=false;}
      var overlay=add(stage,"div","oa-patron-overlay");if(patron)illustrationCredit(overlay,craft.creditsPatrons[patron]);
      if(layer.family==="textile"){var layout=add(overlay,"div","oa-zones"),shownSlots=slots.slice();var g=shownSlots.indexOf("PiedG"),d=shownSlots.indexOf("PiedD");if(g>d&&d>=0){shownSlots[d]="PiedG";shownSlots[g]="PiedD";}shownSlots.forEach(function(key){var z=layer.bySlot[key],n=craft.quantities[zoneOf(key)],zone=add(layout,"section","oa-zone");zone.dataset.zone=key;var header=add(zone,"h3","oa-zone-title",labels[key]);add(header,"small","",n+" tissu"+(n===1?"":"s"));var ref=craft.corps[key];
        var materialArea=add(zone,"div","oa-zone-material-area");if(ref){materialArea.classList.add("oa-zone-illustrated");var img=add(materialArea,"img","oa-body-background");img.src=new URL(ref.img,baseUrl).href;img.alt="";img.draggable=false;illustrationCredit(materialArea,ref);}
        slotGroup(materialArea,z.materials,"Tissus",null,null,z);propertyEditor(zone,key,z,n);});}
      else if(patron){var image=add(overlay,"img","oa-patron-preview");image.src=new URL(patron,baseUrl).href;image.alt="";image.draggable=false;}
      if(threads)slotGroup(overlay,threads,"Fils");
    }
    function render(){
      var slots=getSlots(),count=structureUnits(craft,slots);
      stopDrag();slotGroups=[];propertyViews=[];panel.replaceChildren();
      var spec=inv.clothingTypes[state.type],patron=craft.patrons["vetement:"+state.type];
      var layer=state.craft.structure,f=craft.families[layer.family];
      var body=uiModule(panel,spec.label,count+" unités","oa-structure").body;
      var coverage=add(body,"div","oa-coverage");add(coverage,"span","",slots.map(function(s){return labels[s]||s;}).join(" · "));
      var roll=input(body,"number","Jet de crafting",state.craft.jet);roll.min="0";roll.step="1";roll.addEventListener("change",function(){state.craft.jet=integer(roll.value,1e7);roll.value=state.craft.jet;refreshProperties();onChange();});
      var editor=uiModule(panel,"Patron",undefined,"oa-material-module").body;
      patronStage(editor,layer,patron,layer.technique==="couture"?state.craft.threads:null,slots);
      var material=uiModule(panel,"Matériau",undefined,"oa-family-module").body;
      heading(material,"Famille");choose(material,Object.values(craft.families),layer.family,function(id){if(id===layer.family)return;state.craft.structure=normalizeCraft(craft,slots,{structure:{family:id},jet:state.craft.jet},state.type).structure;render();onChange();},true);
      if(layer.family!=="textile"){var fields=add(material,"div","oa-craft-fields");nameField(fields,"Matériau individuel",layer.material,function(v){layer.material=v;});number(fields,"Masse d'une unité (kg)",layer.weight,function(v){layer.weight=v;},false);}
      var method=uiModule(panel,"Assemblage",undefined,"oa-method-module").body;
      heading(method,"Rigidité");choose(method,f.rigidities.map(function(x){return {id:x,label:x};}),layer.rigidity,function(v){layer.rigidity=v;render();onChange();},false);
      heading(method,"Technique");choose(method,f.techniques.map(function(k){return craft.techniques[k];}),layer.technique,function(v){if(v===layer.technique)return;layer.technique=v;layer.component=makeComponent(craft.techniques[v]);render();onChange();},true);
      var technique=craft.techniques[layer.technique];
      if(technique.rule==="À définir"){var cf=add(method,"div","oa-craft-fields"),ac=layer.component;nameField(cf,"Composant",ac.name,function(v){ac.name=v;});number(cf,"Quantité (provisoire)",ac.quantity,function(v){ac.quantity=v;},true,technique.id==="soudage"?0:1);number(cf,"Masse unitaire (kg)",ac.weight,function(v){ac.weight=v;},false);}
      Object.keys(state.craft.soles).forEach(function(slot){
        var sole=state.craft.soles[slot],soleBox=uiModule(panel,"Semelle",labels[slot]+" · 1 unité obligatoire","oa-sole-module").body;
        choose(soleBox,["Ferme","Rigide"].map(function(x){return {id:x,label:x};}),sole.rigidity,function(v){sole.rigidity=v;render();onChange();},false);
        var sf=add(soleBox,"div","oa-craft-fields");nameField(sf,"Matériau de semelle",sole.material,function(v){sole.material=v;});number(sf,"Masse de la semelle (kg)",sole.weight,function(v){sole.weight=v;},false);
      });
    }
    return {render:render};
  }
  function mount(node,data,inv) {
    var state={name:"",type:"haut",side:"D"};
    try{stored=JSON.parse(localStorage.getItem(storeKey));}catch(_){}
    if(stored&&[1,2,3,4,5].includes(stored.schema)&&inv.clothingTypes[stored.type]){
      state.name=typeof stored.name==="string"?stored.name.slice(0,200):"";state.type=stored.type;
      state.side=["D","G","DG"].includes(stored.side)?stored.side:"D";
    }
    if(inv.clothingTypes[state.type].single&&state.side==="DG")state.side="D";
    function slots(){return slotsFor(inv,state.type,state.side);}
    if(stored&&stored.schema<5){try{var backupKey=storeKey+"-schema"+stored.schema+"-backup";if(!localStorage.getItem(backupKey))localStorage.setItem(backupKey,JSON.stringify(stored));}catch(_){}}
    state.craft=normalizeCraft(data.craft,slots(),stored&&stored.schema>=2?stored.craft:null,state.type);
    function save(){try{localStorage.setItem(storeKey,JSON.stringify(Object.assign({schema:5},state)));}catch(_){}}
    node.replaceChildren(); node.classList.add("oa","perso-fiche");
    var sheet=add(node,"div","pc-sheet oa-sheet");
    var top=add(sheet,"div","oa-top");
    add(top,"h1","pc-top-title oa-title","Atelier");
    var tools=add(top,"div","oa-top-actions");
    var toolbar=add(sheet,"div","oa-toolbar pc-head");
    var name=input(toolbar,"text","Nom du vêtement",state.name); name.maxLength=200;
    name.placeholder="Nom libre"; name.addEventListener("input",function(){state.name=name.value;save();});
    var type=select(toolbar,"Type de vêtement");
    Object.keys(garmentGroups).forEach(function(category){var group=add(type,"optgroup");group.label=category;garmentGroups[category].forEach(function(k){if(inv.clothingTypes[k])option(group,k,inv.clothingTypes[k].label);});});
    var extra=Object.keys(inv.clothingTypes).filter(function(k){return !Object.values(garmentGroups).flat().includes(k);});if(extra.length){var other=add(type,"optgroup");other.label="Autres";extra.forEach(function(k){option(other,k,inv.clothingTypes[k].label);});}
    type.value=state.type;
    var side=select(toolbar,"Côté");
    var doc=add(tools,"a","oa-btn pc-btn oa-link","Barème"); doc.href=docUrl;
    var reset=button(tools,"Réinitialiser",function(){
      if(!root.confirm("Réinitialiser la fabrication de ce vêtement ?"))return;
      state.craft=normalizeCraft(data.craft,slots(),null,state.type);craftUI.render();update();
    });
    var layout=add(sheet,"div","oa-layout");
    var shop=add(layout,"aside","oa-shop");shop.setAttribute("aria-label","Nouvelle Boutique");
    var workspace=add(layout,"div","oa-workspace");
    var fabrication=add(workspace,"div","oa-craft");
    var summary=add(workspace,"aside","oa-summary");summary.setAttribute("aria-label","Résultat du vêtement");
    var result=uiModule(summary,"Fabrication",undefined,"oa-result-module").body;
    var craftFigures=add(result,"div","oa-craft-summary");
    var stock=uiModule(summary,"Matériaux nécessaires",undefined,"oa-stock-module").body;
    var stockList=add(stock,"div","oa-stock-list");
    var actions=add(summary,"div","oa-result-actions");
    var copy=button(actions,"Copier le récapitulatif",function(){
      var ct=craftTotals(data.craft,slots(),state.craft);
      var text=[state.name||inv.clothingTypes[state.type].label,inv.clothingTypes[state.type].label];var pt=totalsProperties(data.craft,slots(),state.craft);Object.entries(pt.values).forEach(function(e){var p=propertyMap[e[0]];text.push(p.label+" : "+e[1]+" "+p.unit);});
      text.push("Rigidité : "+ct.rigidity,"Poids : "+(ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus (incomplet)"));
      ct.items.forEach(function(r){text.push((r.quantity===null?"?":r.quantity)+" × "+r.name);});
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text.join("\n")).then(function(){copy.textContent="Copié";},function(){root.prompt("Copier le récapitulatif",text.join("\n"));});
      else root.prompt("Copier le récapitulatif",text.join("\n"));
    },"oa-btn oa-primary");
    var exportBtn=button(actions,"Exporter le vêtement (JSON)",function(){
      var ct=craftTotals(data.craft,slots(),state.craft);
      var payload={format:"owd-atelier-v5",nom:state.name,type:state.type,cote:state.side,
        emplacements:slots(),fabrication:state.craft,materiaux:ct.items,rigidite:ct.rigidity,poids:ct.weight,poidsConnu:ct.knownWeight,
        fabricationComplete:ct.complete,proprietes:totalsProperties(data.craft,slots(),state.craft).values};
      var u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
      var a=el("a");a.href=u;a.download="vetement-owd.json";a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
    });
    function update() {
      var ct=craftTotals(data.craft,slots(),state.craft);
      var pp=totalsProperties(data.craft,slots(),state.craft);state.craft.structure.materials=slots().flatMap(function(k){return state.craft.structure.bySlot[k].materials;});
      craftFigures.replaceChildren();
      [["Rigidité",ct.rigidity],["Structure",fmt(ct.structure)+" unités"],["Poids",ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus"]].forEach(function(v){
        var r=add(craftFigures,"div","oa-craft-summary-row");add(r,"span","",v[0]);add(r,"strong","",v[1]);
      });
      if(!ct.complete)add(craftFigures,"small","oa-muted","Poids incomplet : masses ou quantités à renseigner.");
      if(state.craft.structure.family==="textile"){var br=add(craftFigures,"div","oa-craft-summary-row");add(br,"span","","Points libres restants");add(br,"strong","",fmt(pp.free-pp.spent));Object.entries(pp.values).forEach(function(e){var pr=propertyMap[e[0]],r=add(craftFigures,"div","oa-craft-summary-row");add(r,"span","",pr.label);add(r,"strong","",(pr.label.startsWith("Perte ")?"−":"+")+fmt(e[1])+" "+pr.unit);});}
      stockList.replaceChildren();
      ct.items.forEach(function(r){
        var line=add(stockList,"div","oa-stock-row"+(r.missing?" oa-unfilled":""));add(line,"span","",r.name);add(line,"strong","",r.quantity===null?"?":"×"+fmt(r.quantity));
      });
      exportBtn.textContent=ct.complete?"Exporter le vêtement (JSON)":"Exporter le brouillon (JSON)";
      save();
    }
    function configureSide() {
      var spec=inv.clothingTypes[state.type];
      side.replaceChildren(); option(side,"D","Droit");option(side,"G","Gauche");
      if(!spec.single)option(side,"DG","Les deux");
      side.parentElement.hidden=!spec.side; side.disabled=!spec.side;
      if(spec.single&&state.side==="DG")state.side="D"; side.value=state.side;
    }
    var craftUI=mountCraft(fabrication,shop,data.craft,state,slots,update,inv,function(){});
    function refreshType(){state.craft=normalizeCraft(data.craft,slots(),state.craft,state.type);craftUI.render();update();}
    type.addEventListener("change",function(){state.type=type.value;configureSide();refreshType();});
    side.addEventListener("change",function(){state.side=side.value;refreshType();});
    configureSide();craftUI.render();update();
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
      var res=await fetch(docUrl,{cache:"no-cache"});if(!res.ok)throw Error("Barème inaccessible ("+res.status+").");
      var page=new DOMParser().parseFromString(await res.text(),"text/html");
      var data={craft:parseCraftTables(readTables(page))};
      var catalogueResponse=await fetch(new URL("../data/owd-nouvelle-boutique.json",scriptUrl||location.href),{cache:"no-cache"});
      if(!catalogueResponse.ok)throw Error("Nouvelle Boutique inaccessible.");
      var cat=await catalogueResponse.json();
      data.craft.catalogue=Object.fromEntries(cat.equipements.map(function(e){return [e.id,e];}));
      data.craft.fonds=cat.fonds;data.craft.patrons=cat.patrons||{};data.craft.corps=cat.corps||{};data.craft.creditsPatrons=cat.creditsPatrons||{};
      if(node.isConnected)mount(node,data,root.OwdInventoryData);
    }catch(error){if(node.isConnected){node.replaceChildren();add(node,"p","oa-over","Impossible de charger l'Atelier : "+error.message);var link=add(node,"a","","Consulter le barème");link.href=docUrl;}}
  }
  if(typeof document$!=="undefined")document$.subscribe(init);
  else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
  else init();
})(typeof window!=="undefined"?window:globalThis);
