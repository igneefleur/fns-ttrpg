(function () {
  "use strict";
  const base = new URL("../", document.currentScript.src);
  const catalogueURL = new URL("data/owd-nouvelle-boutique.json", base);
  const fmt = new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 3});
  const fold = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function el(tag, cls, text) { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n; }
  function button(cls,text){const n=el("button",cls,text);n.type="button";return n;}
  function img(path,cls) {
    if(typeof path!=="string"||!path.startsWith("assets/")||path.split("/").includes(".."))throw Error("Image invalide");
    const n=el("img",cls);n.src=new URL(path,base).href;n.width=84;n.height=128;n.alt="";n.draggable=false;n.decoding="async";return n;
  }
  function portrait(item,fonds,large=false) {
    const p=el("div","nb-portrait"+(large?" nb-portrait-large":""));
    const bg=fonds[item.fond];if(!bg)throw Error("Fond invalide");
    const front=img(item.img,"nb-foreground");if(item.imageFallback){front.onerror=()=>{front.onerror=null;front.classList.add("nb-external");front.src=item.imageFallback;};}p.append(img(large?(bg.hd||bg.img):bg.img,"nb-background"),front);return p;
  }
  function render(mount,data) {
    if(!data||!Array.isArray(data.equipements)||!data.fonds)throw Error("Catalogue invalide");
    const ids=new Set(),categories=new Map(),itemsById=new Map(data.equipements.map(item=>[item.id,item]));
    for(const item of data.equipements){if(!item.nom||!item.id||!item.categorieBoutique||!item.sousCategorieBoutique||ids.has(item.id))throw Error("Objet invalide");ids.add(item.id);if(!categories.has(item.categorieBoutique))categories.set(item.categorieBoutique,new Map());const group=categories.get(item.categorieBoutique);if(!group.has(item.sousCategorieBoutique))group.set(item.sousCategorieBoutique,[]);group.get(item.sousCategorieBoutique).push(item);}
    let category=null,subcategory=null,selected=null,showUndefined=false;
    const layout=el("div","nb-layout"),filters=el("aside","nb-panel nb-filters"),collection=el("section","nb-panel nb-collection"),detail=el("aside","nb-panel nb-detail");
    filters.setAttribute("aria-label","Filtres");collection.setAttribute("aria-label","Catalogue");detail.setAttribute("aria-label","Objet sélectionné");
    filters.append(el("h2","nb-heading","Filtres"));
    const filterBody=el("div","nb-panel-body nb-filter-body"),search=el("input","nb-search");search.type="search";search.placeholder="Rechercher…";search.setAttribute("aria-label","Rechercher un objet");
    const hide=button("nb-toggle","Afficher les objets non définis");hide.setAttribute("aria-pressed","false");
    const categoryList=el("nav","nb-filter-list");categoryList.setAttribute("aria-label","Catégories");
    filterBody.append(search,hide,categoryList);filters.append(filterBody);
    const title=el("h2","nb-heading","Tous les objets"),grid=el("ul","nb-gallery");collection.append(title,grid);
    const detailTitle=el("h2","nb-heading","Objet"),detailBody=el("div","nb-panel-body nb-detail-body");detail.append(detailTitle,detailBody);
    layout.append(filters,collection,detail);mount.replaceChildren(layout);
    const filterButtons=[];let tileButtons=new Map();
    function addFilter(label,cat,sub,cls,parent){const b=button("nb-filter "+cls,label);b.addEventListener("click",()=>{category=cat;subcategory=sub;refresh();});parent.append(b);filterButtons.push({b,cat,sub});return b;}
    addFilter("Tous",null,null,"nb-all",categoryList);
    for(const [cat,subs] of categories){const section=el("div","nb-filter-group");addFilter(cat,cat,null,"nb-filter-category",section);const children=el("div","nb-filter-children");for(const [sub]of subs)addFilter(sub,cat,sub,"nb-filter-subcategory",children);section.append(children);categoryList.append(section);}
    function visible(item){return (!category||item.categorieBoutique===category)&&(!subcategory||item.sousCategorieBoutique===subcategory)&&(showUndefined||item.defini===true)&&fold(item.nom).includes(fold(search.value.trim()));}
    function addInfo(dl,label,value,unit="") {if(value===null||value===undefined||value===""||(typeof value==="number"&&!Number.isFinite(value)))return;const row=el("div","nb-stat");row.append(el("dt","",label),el("dd","",(typeof value==="number"?fmt.format(value):String(value))+unit));dl.append(row);}
    function safeURL(x){try{const u=new URL(x);return /^https?:$/.test(u.protocol)?u.href:null;}catch{return null;}}
    function drawDetail(){
      detailBody.replaceChildren();if(!selected){detailTitle.textContent="Objet";detailBody.append(el("p","nb-empty","Sélectionner un objet"));return;}
      detailTitle.textContent=selected.nom;
      const p=portrait(selected,data.fonds,true),figure=el("figure","nb-detail-figure");figure.append(p);
      const src=selected.source||{},credit=src.auteur||src.jeu,destination=safeURL(src.page||src.url);
      if(credit&&destination){const a=el("a","nb-credit",credit);a.href=destination;a.target="_blank";a.rel="noopener noreferrer";a.title="Source de l’illustration";figure.append(a);}detailBody.append(figure);
      const dl=el("dl","nb-stats");
      addInfo(dl,"Poids",selected.poids," kg");addInfo(dl,"Volume",selected.volume," L");addInfo(dl,"Taille",selected.taille);addInfo(dl,"Surface",selected.surface," m²");if(!selected.atelier)addInfo(dl,"Rigidité",selected.rigidite);addInfo(dl,"Mains",selected.mains);addInfo(dl,"Rang",selected.rang);addInfo(dl,"Rareté",selected.rarete,selected.rarete==null?"":" / 10");addInfo(dl,"Prix d’achat",selected.prixAchat);addInfo(dl,"Prix de vente",selected.prixVente);if(dl.childElementCount)detailBody.append(dl);
      // Keep fabrication effects separate from physical characteristics and recipe ingredients.
      const affinityLabels={defense_chaud:"Défense chaud",defense_froid:"Défense froid",perte_pe:"Réduction perte PE",perte_pm:"Réduction perte PM",resistance_physique:"Résistance physique",resistance_feu:"Résistance feu",resistance_froid:"Résistance froid",resistance_eclair:"Résistance éclair",resistance_decomposition:"Résistance décomposition",resistance_ethere:"Résistance éthéré",protection_physique:"Protection physique"};
      for(const [id,label] of Object.entries({protection:"Protection",resistance:"Résistance",puissance:"Puissance",amplification:"Amplification"}))for(const [e,n] of Object.entries({physique:"physique",feu:"feu",froid:"froid",eclair:"éclair",decomposition:"décomposition",ethere:"éthéré",brut:"brut"}))affinityLabels[id+"_"+e]=label+" "+n;
      Object.assign(affinityLabels,{poches:"Poches",gain_pr:"Gain PR"});
      for(const p of window.OwdAtelier?.properties||[])if(!affinityLabels[p.id])affinityLabels[p.id]=p.label;
      function section(title,cls){const box=el("section","nb-fabrication-section "+cls);box.append(el("h3","nb-section-label",title));detailBody.append(box);return box;}
      function rows(box,values){const list=el("ul","nb-fabrication-list");for(const value of values)list.append(el("li","",value));box.append(list);}
      if(selected.atelier){
        const box=section("Propriétés de l'équipement","nb-fabrication-effects");
        if(selected.recalculCompatible===false)box.append(el("p","","Fabrication à revoir : "+selected.recalculErreur+". Dernières valeurs enregistrées."));
        const properties=window.OwdAtelier.properties;
        rows(box,properties.filter(p=>selected.proprietes?.[p.id]).map(p=>p.label+" : "+fmt.format(selected.proprietes[p.id])+" "+p.unit));
        const dl=el("dl","nb-stats");addInfo(dl,"Rigidité",selected.rigidite);addInfo(dl,"Travail",selected.dureeFabricationHeures," hr");addInfo(dl,"Attente",selected.dureeAttenteHeures," hr");box.append(dl);
        const original=button("nb-toggle","Télécharger le JSON original");original.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(selected.atelier,null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download=selected.id.replace(/[^a-zA-Z0-9_-]/g,"-")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};box.append(original);
      }
      const affinities=Object.entries(selected.affinites||{}).filter(([id,value])=>Number.isFinite(value)&&value>0).map(([id,value])=>(affinityLabels[id]||id)+" : +"+fmt.format(value*10));
      if(Number.isFinite(selected.affinitePierreIncrustee)&&selected.affinitePierreIncrustee>0)affinities.push((selected.affinitePierreIncrustee===6?"Première affinité de la pierre liée : +":"Pierre incrustée (provisoire) : +")+fmt.format(selected.affinitePierreIncrustee*10));
      if(affinities.length)rows(section("Affinités de fabrication (Q0)","nb-fabrication-properties"),affinities);
      const effects=(Array.isArray(selected.proprietesFabrication)?selected.proprietesFabrication:[]).filter(p=>typeof p==="string"&&p.trim());
      if(effects.length)rows(section("Propriétés de fabrication","nb-fabrication-effects"),effects);
      const recipe=selected.fabrication||{};
      function describeRecipe(r){
        if(!Array.isArray(r.materiaux)||!r.materiaux.length||!r.resultat)return null;
        const validQuantity=n=>Number.isFinite(n)&&n>0;
        const describe=p=>{const item=itemsById.get(p.id);return item&&validQuantity(p.quantite)?{item,quantity:p.quantite}:null;};
        const inputs=r.materiaux.map(describe),output=describe(r.resultat);
        return inputs.every(Boolean)&&output?{inputs,output}:null;
      }
      const recipes=[recipe,...(Array.isArray(recipe.alternatives)?recipe.alternatives:[])].map(describeRecipe).filter(Boolean);
      if(recipes.length){
        const box=section("Fabrication","nb-fabrication-recipe"),list=el("div","nb-recipe-list");box.append(list);
        function term(entry){
          const card=portrait(entry.item,data.fonds);card.classList.add("nb-recipe-portrait");
          card.title=entry.item.nom+" — x"+fmt.format(entry.quantity);
          card.setAttribute("role","img");card.setAttribute("aria-label",card.title);
          card.append(el("span","nb-recipe-quantity","x"+fmt.format(entry.quantity)));return card;
        }
        for(const {inputs,output} of recipes){
          const line=el("div","nb-recipe-line");line.setAttribute("role","group");line.setAttribute("aria-label","Recette de fabrication");
          function part(entry,operator,result=false){const group=el("div","nb-recipe-part"+(result?" nb-recipe-result":""));if(operator)group.append(el("span","nb-recipe-operator",operator));group.append(term(entry));line.append(group);}
          inputs.forEach((entry,index)=>part(entry,index?"+":""));part(output,"→",true);list.append(line);
        }
      }
      if(typeof selected.description==="string"&&selected.description.trim()){const box=el("section","nb-description");box.append(el("h3","nb-section-label","Description"),el("p","",selected.description));detailBody.append(box);}
    }
    function choose(item){selected=item;for(const [id,b]of tileButtons)b.setAttribute("aria-pressed",String(id===selected.id));drawDetail();if(window.matchMedia("(max-width: 720px)").matches)detail.scrollIntoView({block:"nearest",behavior:"instant"});}
    function refresh(){
      const items=data.equipements.filter(visible);title.textContent=subcategory||category||"Tous les objets";
      hide.setAttribute("aria-pressed",String(showUndefined));
      for(const {b,cat,sub}of filterButtons)b.setAttribute("aria-pressed",String(category===cat&&subcategory===sub));
      if(selected&&!items.includes(selected))selected=null;
      tileButtons=new Map();const frag=document.createDocumentFragment();
      for(const item of items){const li=el("li","nb-item"),b=button("nb-item-button");li.dataset.id=item.id;b.setAttribute("aria-pressed",String(selected===item));b.append(portrait(item,data.fonds),el("span","nb-name",item.nom));b.addEventListener("click",()=>choose(item));tileButtons.set(item.id,b);li.append(b);frag.append(li);}
      grid.replaceChildren(frag);if(!items.length){const empty=el("li","nb-empty","Aucun objet");grid.append(empty);}drawDetail();
    }
    search.addEventListener("input",refresh);hide.addEventListener("click",()=>{showUndefined=!showUndefined;refresh();});refresh();
  }
  async function init(){const mount=document.getElementById("owd-nouvelle-boutique");if(!mount||mount.dataset.nbMounted)return;mount.dataset.nbMounted="1";try{const r=await fetch(catalogueURL,{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(data.equipements.some(i=>i.atelier)){try{const b=await fetch(new URL("atelier/bareme/",base),{cache:"no-cache"});if(!b.ok)throw Error("Barème inaccessible");const doc=new DOMParser().parseFromString(await b.text(),"text/html"),tables=Array.from(doc.querySelectorAll("table"),t=>Array.from(t.rows,r=>Array.from(r.cells,c=>c.textContent.trim()))),P=window.OwdPropositionsData,craft=P.makeCraft(tables,data);data.equipements=data.equipements.map(i=>P.refresh(i,craft));}catch(e){data.equipements=data.equipements.map(i=>i.atelier?{...i,recalculCompatible:false,recalculErreur:e.message}:i);}}if(mount.isConnected)render(mount,data);}catch(e){if(mount.isConnected){delete mount.dataset.nbMounted;mount.replaceChildren(el("p","nb-error","Impossible de charger la Nouvelle Boutique."));console.error("[Nouvelle Boutique]",e);}}}
  if(typeof document$!=="undefined")document$.subscribe(init);else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
