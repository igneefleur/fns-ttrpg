/* Shared proposal validation and live equipment calculation. Never mutate the export. */
(function(root) {
  "use strict";
  const A=typeof module==="object"&&module.exports?require("./owd-atelier.js"):root.OwdAtelier;
  const I=typeof module==="object"&&module.exports?require("./owd-inventaire-data.js"):root.OwdInventoryData;
  const categories={sousvetement:"Sous-vêtements",vetement:"Vêtements",survetement:"Survêtements"};
  const families=["Tissu","Cuir","Métal","Bois","Pierre","Os","Corne","Argile","Résine","Autre"];
  const sizes=["Minuscule","Très petite","Petite","Moyenne","Grande","Très grande","Gigantesque"];
  const materialCategories=[...new Set(["Matières premières","Minerais","Débris","Pierres précieuses",...Object.values(A.techniqueRules).flatMap(t=>[...t.structure,...t.components]),...Object.values(A.techniqueSlots).flat().filter(x=>x!=="Structure")])];
  const propIds=new Set(A.properties.map(p=>p.id));
  const own=(o,k)=>Object.hasOwn(o,k);
  const obj=o=>o!==null&&typeof o==="object"&&!Array.isArray(o);
  const clone=o=>JSON.parse(JSON.stringify(o));
  const assert=(test,msg)=>{if(!test)throw Error(msg);};
  const sorted=a=>[...a].sort();
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function string(v,label,max=160,required=true){
    if(!required&&(v==null||v===""))return "";
    assert(typeof v==="string"&&v.trim()&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),label+" invalide.");
    return v.trim();
  }
  function number(v,label,min=0,max=1e7,integer=false,optional=false){
    if(optional&&(v==null||v===""))return null;
    assert(typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isInteger(v)),label+" invalide.");
    return v;
  }
  function sourceURL(value){
    const u=new URL(string(value,"Lien de la source",2048));
    assert(u.protocol==="https:"||u.protocol==="http:","Lien de la source invalide.");
    return u.href;
  }
  function makeCraft(tables,data){
    const craft=A.parseCraftTables(tables);
    craft.catalogue=Object.fromEntries(data.equipements.map(x=>[x.id,x]));
    craft.aliasMateriaux=data.aliasMateriaux||{};
    return craft;
  }
  function markdownTables(md){
    return md.split(/\r?\n\s*\r?\n/).filter(s=>s.trim().startsWith("|")).map(s=>s.trim().split(/\r?\n/).filter(l=>!/^\|\s*[-:]+\s*\|/.test(l)).map(l=>l.split("|").slice(1,-1).map(v=>v.trim())));
  }
  function equipmentInfo(raw,craft){
    assert(obj(raw)&&raw.format==="owd-atelier-v6","JSON de l'Atelier non compatible.");
    assert(own(categories,raw.categorie),"Catégorie de vêtement invalide.");
    const slots=raw.emplacements,cat=raw.categorie;
    assert(Array.isArray(slots)&&slots.length>0&&slots.length<=13&&new Set(slots).size===slots.length&&A.normalizeCustomSlots(slots,cat).length===slots.length,"Emplacements invalides.");
    const types=cat==="sousvetement"?I.underwearTypes:cat==="survetement"?I.outerwearTypes:I.clothingTypes;
    assert(raw.type==="personnalise"||own(types,raw.type),"Patron invalide.");
    if(raw.type!=="personnalise")assert(equal(sorted(slots),sorted(A.slotsFor(I,raw.type,raw.cote,cat))),"Patron et emplacements incompatibles.");
    const structure=raw.fabrication?.structure,by=structure?.bySlot,tech=structure?.technique;
    assert(obj(by)&&own(A.techniqueRules,tech)&&equal(sorted(Object.keys(by)),sorted(slots)),"Structure ou technique invalide.");
    const active=A.techniqueRules[tech],n=slot=>craft.quantities[slot.replace(/[GD]$/,"")];
    function material(v,mode,optional=false){
      if(v==null&&optional)return;
      assert(typeof v==="string"&&A.acceptsRecord(mode,craft.catalogue[craft.aliasMateriaux[v]||v]),"Matériau manquant ou incompatible : "+String(v));
      const m=craft.catalogue[craft.aliasMateriaux[v]||v];
      assert(m.defini!==false&&Number.isFinite(m.poids)&&Number.isInteger(m.rang),"Matériau non défini : "+m.nom);
    }
    function checkValues(values,qualities,count,mode,optional=false){
      assert(Array.isArray(values)&&values.length===count&&Array.isArray(qualities)&&qualities.length===count,"Quantité de composants incompatible avec le barème.");
      values.forEach((v,i)=>{material(v,mode,optional);number(qualities[i],"Qualité",-10,10,true);});
    }
    for(const slot of slots){
      const z=by[slot];
      assert(obj(z)&&z.technique===tech&&z.allocationUnit==="points"&&obj(z.allocations),"Fabrication ou allocations invalides : "+slot);
      const budget=10*(number(z.jet,"Jet TEC",0,1e7,true)+number(z.jetMateriau,"Jet MAT",0,1e7,true));
      let total=0;for(const [id,p] of Object.entries(z.allocations)){
        assert(propIds.has(id),"Propriété inconnue : "+id);
        number(p,"Points d'allocation",0,1e9,true);assert(p%10===0,"Les allocations se font par 10.");total+=p;
      }
      assert(total<=budget,"Budget dépassé : "+slot);
      checkValues(z.materials,z.qualities,n(slot),active.mode);
      for(const c of active.components)checkValues(z.assembly?.[c],z.assemblyQualities?.[c],1,c);
      checkValues(z.garnitures,z.garnitureQualities,n(slot),"Garnitures",true);
      const bonus=A.techniqueSlots[tech].filter(c=>!active.components.includes(c));
      for(const c of new Set(bonus))checkValues(z.bonus?.[tech]?.values?.[c],z.bonus?.[tech]?.qualities?.[c],bonus.filter(k=>k===c).length,c==="Structure"?active.mode:c,true);
    }
    const normalized=A.normalizeCraft(craft,slots,clone(raw.fabrication),raw.type,false,cat);
    for(const slot of slots)for(const [id,p] of Object.entries(by[slot].allocations))assert((normalized.structure.bySlot[slot].allocations[id]||0)===p,"Allocation devenue incompatible : "+slot+" / "+id);
    const totals=A.craftTotals(craft,slots,normalized),props=A.totalsProperties(craft,slots,normalized);
    assert(totals.complete,"Fabrication incomplète.");
    return {categorieBoutique:categories[cat],sousCategorieBoutique:types[raw.type]?.label||"Patron personnalisé",equipCases:A.equipmentCasesFor(slots,cat),rang:totals.rang,rigidite:totals.rigidity,poids:totals.weight,dureeFabricationHeures:totals.durationHours,dureeAttenteHeures:totals.waitingHours,dureeTotaleHeures:totals.totalHours,proprietes:props.effectValues,niveauxProprietes:props.values};
  }
  function makeItem(proposal,craft,id,imagePath){
    assert(obj(proposal)&&proposal.format==="owd-proposition-v1"&&["materiau","equipement"].includes(proposal.type),"Format de proposition invalide.");
    const m=proposal.metadata;assert(obj(m),"Informations manquantes.");
    const item={id,nom:string(m.nom,"Nom"),description:string(m.description,"Description",4000,false),volume:number(m.volume,"Volume",0,1e7,false,true),taille:m.taille||null,prixAchat:number(m.prixAchat,"Prix d'achat",0,1e7,false,true),prixVente:number(m.prixVente,"Prix de vente",0,1e7,false,true),defini:true,img:imagePath,fond:proposal.type==="materiau"?"rouge":"marron",source:{auteur:string(m.auteur,"Auteur de l'image"),page:sourceURL(m.source)}};
    assert(item.taille===null||sizes.includes(item.taille),"Taille invalide.");
    if(proposal.type==="equipement"){
      assert(proposal.atelier?.fabricationComplete===true,"Il faut exporter un équipement terminé.");
      const computed=equipmentInfo(proposal.atelier,craft);
      return {...item,...computed,atelier:clone(proposal.atelier)};
    }
    assert(materialCategories.includes(m.sousCategorieBoutique),"Catégorie de matériau invalide.");
    assert(families.includes(m.matiere),"Famille de matériau invalide.");
    Object.assign(item,{categorieBoutique:"Matériaux",sousCategorieBoutique:m.sousCategorieBoutique,matiere:m.matiere,poids:number(m.poids,"Poids"),mains:number(m.mains,"Mains",0,2,true),rang:number(m.rang,"Rang",0,100,true),rarete:number(m.rarete,"Rareté",1,10,true,true)});
    if(m.matiere==="Métal")item.metal=true;
    const aff=m.affinites;assert(obj(aff),"Affinités invalides.");
    item.affinites={};let sum=0;
    for(const [k,v] of Object.entries(aff)){assert(propIds.has(k),"Affinité inconnue : "+k);number(v,"Affinité",1,200,true);item.affinites[k]=v;sum+=v;}
    const gem=number(m.affinitePierreIncrustee??0,"Affinité de pierre liée",0,6,true);
    assert(gem===0||gem===(A.usesMetalAdjacency(item)?5:6),"Valeur de l'affinité de pierre liée incompatible avec la famille.");if(gem)item.affinitePierreIncrustee=gem;sum+=gem;
    const factor=A.usesMetalAdjacency(item)?1:2;assert(sum===item.rang*factor,"Les affinités doivent totaliser rang × "+factor+".");
    if(m.proprietesFabrication){assert(Array.isArray(m.proprietesFabrication)&&m.proprietesFabrication.length<=20,"Propriétés spéciales invalides.");item.proprietesFabrication=m.proprietesFabrication.map(s=>string(s,"Propriété spéciale",250));}
    const recipes=m.recettes||[];assert(Array.isArray(recipes)&&recipes.length<=10,"Recettes invalides.");
    const validated=recipes.map(r=>{
      assert(obj(r)&&Array.isArray(r.materiaux)&&r.materiaux.length>0&&r.materiaux.length<=40,"Ingrédients manquants.");
      const materiaux=r.materiaux.map(x=>{assert(typeof x.id==="string"&&own(craft.catalogue,x.id)&&craft.catalogue[x.id].categorieBoutique==="Matériaux","Ingrédient inconnu.");return {id:x.id,quantite:number(x.quantite,"Quantité",0.000001,1e5)};});
      const out={materiaux,resultat:{id,quantite:number(r.quantite,"Quantité produite",0.000001,1e5)}};
      if(r.technique){assert(own(A.techniqueRules,r.technique),"Technique inconnue.");out.technique=r.technique;}return out;
    });
    item.fabrication=validated.length?{...validated[0],alternatives:validated.slice(1)}:{materiaux:[],statut:"matiere-premiere"};
    return item;
  }
  function refresh(item,craft){
    if(!item.atelier)return item;
    try{return {...item,...equipmentInfo(item.atelier,craft),recalculCompatible:true};}
    catch(e){return {...item,recalculCompatible:false,recalculErreur:e.message};}
  }
  const api={categories,families,sizes,materialCategories,makeCraft,markdownTables,equipmentInfo,makeItem,refresh};
  if(typeof module==="object"&&module.exports)module.exports=api;
  root.OwdPropositionsData=api;
})(typeof window!=="undefined"?window:globalThis);
