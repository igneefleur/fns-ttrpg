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
    let category=null,subcategory=null,selected=null,hideUndefined=false;
    const layout=el("div","nb-layout"),filters=el("aside","nb-panel nb-filters"),collection=el("section","nb-panel nb-collection"),detail=el("aside","nb-panel nb-detail");
    filters.setAttribute("aria-label","Filtres");collection.setAttribute("aria-label","Catalogue");detail.setAttribute("aria-label","Objet sélectionné");
    filters.append(el("h2","nb-heading","Filtres"));
    const filterBody=el("div","nb-panel-body nb-filter-body"),search=el("input","nb-search");search.type="search";search.placeholder="Rechercher…";search.setAttribute("aria-label","Rechercher un objet");
    const hide=button("nb-toggle","Masquer les objets non définis");hide.setAttribute("aria-pressed","false");
    const categoryList=el("nav","nb-filter-list");categoryList.setAttribute("aria-label","Catégories");
    filterBody.append(search,hide,categoryList);filters.append(filterBody);
    const title=el("h2","nb-heading","Tous les objets"),grid=el("ul","nb-gallery");collection.append(title,grid);
    const detailTitle=el("h2","nb-heading","Objet"),detailBody=el("div","nb-panel-body nb-detail-body");detail.append(detailTitle,detailBody);
    layout.append(filters,collection,detail);mount.replaceChildren(layout);
    const filterButtons=[];let tileButtons=new Map();
    function addFilter(label,cat,sub,cls,parent){const b=button("nb-filter "+cls,label);b.addEventListener("click",()=>{category=cat;subcategory=sub;refresh();});parent.append(b);filterButtons.push({b,cat,sub});return b;}
    addFilter("Tous",null,null,"nb-all",categoryList);
    for(const [cat,subs] of categories){const section=el("div","nb-filter-group");addFilter(cat,cat,null,"nb-filter-category",section);const children=el("div","nb-filter-children");for(const [sub]of subs)addFilter(sub,cat,sub,"nb-filter-subcategory",children);section.append(children);categoryList.append(section);}
    function visible(item){return (!category||item.categorieBoutique===category)&&(!subcategory||item.sousCategorieBoutique===subcategory)&&(!hideUndefined||item.defini!==false)&&fold(item.nom).includes(fold(search.value.trim()));}
    function addInfo(dl,label,value,unit="") {if(value===null||value===undefined||value===""||(typeof value==="number"&&!Number.isFinite(value)))return;const row=el("div","nb-stat");row.append(el("dt","",label),el("dd","",(typeof value==="number"?fmt.format(value):String(value))+unit));dl.append(row);}
    function safeURL(x){try{const u=new URL(x);return /^https?:$/.test(u.protocol)?u.href:null;}catch{return null;}}
    function drawDetail(){
      detailBody.replaceChildren();if(!selected){detailTitle.textContent="Objet";detailBody.append(el("p","nb-empty","Sélectionner un objet"));return;}
      detailTitle.textContent=selected.nom;
      const p=portrait(selected,data.fonds,true),figure=el("figure","nb-detail-figure");figure.append(p);
      const src=selected.source||{},credit=src.auteur||src.jeu,destination=safeURL(src.page||src.url);
      if(credit&&destination){const a=el("a","nb-credit",credit);a.href=destination;a.target="_blank";a.rel="noopener noreferrer";a.title="Source de l’illustration";figure.append(a);}detailBody.append(figure);
      const dl=el("dl","nb-stats");
      addInfo(dl,"Poids",selected.poids," kg");addInfo(dl,"Volume",selected.volume," L");addInfo(dl,"Taille",selected.taille);addInfo(dl,"Mains",selected.mains);addInfo(dl,"Prix d’achat",selected.prixAchat);addInfo(dl,"Prix de vente",selected.prixVente);if(dl.childElementCount)detailBody.append(dl);
      // Keep fabrication effects separate from physical characteristics and recipe ingredients.
      const naturalLabels={defense_chaud:"Défense chaud",defense_froid:"Défense froid",perte_pe:"Perte PE",perte_pm:"Perte PM"};
      function section(title,cls){const box=el("section","nb-fabrication-section "+cls);box.append(el("h3","nb-section-label",title));detailBody.append(box);return box;}
      function rows(box,values){const list=el("ul","nb-fabrication-list");for(const value of values)list.append(el("li","",value));box.append(list);}
      const propertySection=section("Propriété de Fabrication","nb-fabrication-properties");
      const effects=[];
      if(selected.proprieteNaturelle&&Number.isFinite(selected.pointsSpecifiques)&&selected.pointsSpecifiques!==0){
        effects.push((naturalLabels[selected.proprieteNaturelle]||selected.proprieteNaturelle)+" : "+(selected.pointsSpecifiques>0?"+":"")+fmt.format(selected.pointsSpecifiques)+" pts");
      }
      if(Array.isArray(selected.proprietesFabrication))for(const p of selected.proprietesFabrication){if(typeof p==="string"&&p.trim())effects.push(p);}
      if(effects.length)rows(propertySection,effects);
      else propertySection.append(el("p","nb-fabrication-note",selected.pointsSpecifiques===0?"Neutre":"À définir"));
      const recipeSection=section("Fabrication","nb-fabrication-recipe"),recipe=selected.fabrication||{},materials=Array.isArray(recipe.materiaux)?recipe.materiaux:[];
      if(materials.length){
        rows(recipeSection,materials.map(m=>{const rec=itemsById.get(m.id),name=rec?rec.nom:m.nom||"Matériau à définir";return Number.isFinite(m.quantite)?fmt.format(m.quantite)+" × "+name:name;}));
        if(materials.some(m=>!Number.isFinite(m.quantite)))recipeSection.append(el("p","nb-fabrication-note","Quantités à définir"));
      }else recipeSection.append(el("p","nb-fabrication-note",recipe.statut==="matiere-premiere"?"Matière première":"Matériaux à définir"));
      if(typeof selected.description==="string"&&selected.description.trim()){const box=el("section","nb-description");box.append(el("h3","nb-section-label","Description"),el("p","",selected.description));detailBody.append(box);}
    }
    function choose(item){selected=item;for(const [id,b]of tileButtons)b.setAttribute("aria-pressed",String(id===selected.id));drawDetail();if(window.matchMedia("(max-width: 720px)").matches)detail.scrollIntoView({block:"nearest",behavior:"instant"});}
    function refresh(){
      const items=data.equipements.filter(visible);title.textContent=subcategory||category||"Tous les objets";
      hide.setAttribute("aria-pressed",String(hideUndefined));hide.textContent=hideUndefined?"Afficher les objets non définis":"Masquer les objets non définis";
      for(const {b,cat,sub}of filterButtons)b.setAttribute("aria-pressed",String(category===cat&&subcategory===sub));
      if(selected&&!items.includes(selected))selected=null;
      tileButtons=new Map();const frag=document.createDocumentFragment();
      for(const item of items){const li=el("li","nb-item"),b=button("nb-item-button");li.dataset.id=item.id;b.setAttribute("aria-pressed",String(selected===item));b.append(portrait(item,data.fonds),el("span","nb-name",item.nom));b.addEventListener("click",()=>choose(item));tileButtons.set(item.id,b);li.append(b);frag.append(li);}
      grid.replaceChildren(frag);if(!items.length){const empty=el("li","nb-empty","Aucun objet");grid.append(empty);}drawDetail();
    }
    search.addEventListener("input",refresh);hide.addEventListener("click",()=>{hideUndefined=!hideUndefined;refresh();});refresh();
  }
  async function init(){const mount=document.getElementById("owd-nouvelle-boutique");if(!mount||mount.dataset.nbMounted)return;mount.dataset.nbMounted="1";try{const r=await fetch(catalogueURL,{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(mount.isConnected)render(mount,data);}catch(e){if(mount.isConnected){delete mount.dataset.nbMounted;mount.replaceChildren(el("p","nb-error","Impossible de charger la Nouvelle Boutique."));console.error("[Nouvelle Boutique]",e);}}}
  if(typeof document$!=="undefined")document$.subscribe(init);else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
