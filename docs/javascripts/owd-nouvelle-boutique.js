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
  // The navigation taxonomy does not change item IDs, recipes or their original catalogue fields.
  const animalResources = [
    ["Squelette", ["Os", "Cartilage", "Bois", "Dent", "Défense", "Corail", "Éponge"]],
    ["Armure naturelle", ["Écaille", "Ostéoderme", "Carapace", "Chitine", "Coquille"]],
    ["Appendice", ["Corne", "Griffe", "Sabot", "Bec", "Pince", "Piquant", "Aiguillon"]],
    ["Fibres", ["Poil", "Plume", "Filament"]],
    ["Tissus corporels", ["Chair", "Organe", "Tendon", "Membrane"]],
    ["Lipides", ["Graisse", "Cire"]],
    ["Fluides", ["Sang", "Lait", "Salive", "Mucus", "Suc digestif", "Urine"]],
    ["Substances", ["Résine", "Colorant", "Encre", "Adhésif", "Musc", "Toxine"]],
    ["Produits animaux", ["Œuf", "Miel", "Perle", "Concrétion", "Déjection"]]
  ];
  const materialRoot = ["Matériaux"], animalRoot = [...materialRoot, "Ressources animales"], skinRoot = [...animalRoot, "Peaux et cuirs"], rawSkinRoot = [...skinRoot, "Peaux brutes"], leatherRoot = [...skinRoot, "Cuirs"];
  const skinTypes = ["Peau à pelage", "Peau à écailles", "Peau nue"];
  const leatherTypes = new Map([["cuir-cru", "Cuir cru"], ["cuir-tanne", "Cuir tanné"], ["cuir-bouilli", "Cuir bouilli"], ["cuir-chamoise", "Cuir chamoisé"], ["cuir-megisse", "Cuir mégissé"]]);
  const textileGroups = ["Matières premières", "Fibres", "Fils", "Tissus"];
  const metalGroups = ["Minerais", "Lingots", "Plaques", "Anneaux", "Clous", "Débris"];
  function makeNavigation(items) {
    const root = {label:"Tous", key:"", items:[], children:new Map()};
    function ensure(path) {
      let node=root;
      for(const label of path){
        if(!node.children.has(label))node.children.set(label,{label,key:JSON.stringify([...JSON.parse(node.key||"[]"),label]),items:[],children:new Map()});
        node=node.children.get(label);
      }
      return node;
    }
    const resourcePaths = new Map();
    for(const label of textileGroups)ensure([...materialRoot,"Textiles",label]);
    for(const label of skinTypes){const path=[...rawSkinRoot,label];ensure(path);resourcePaths.set(fold(label),path);}
    for(const label of leatherTypes.values()){const path=[...leatherRoot,label];ensure(path);resourcePaths.set(fold(label),path);}
    ensure([...skinRoot,"Fourrures"]);
    for(const [group,types] of animalResources)for(const label of types){const path=[...animalRoot,group,label];ensure(path);resourcePaths.set(fold(label),path);}
    for(const label of metalGroups)ensure([...materialRoot,"Métaux",label]);
    ensure([...materialRoot,"Lacets"]);ensure([...materialRoot,"Combustibles"]);
    function pathFor(item) {
      const cat=item.categorieBoutique,sub=item.sousCategorieBoutique;
      if(cat!=="Matériaux")return [cat,sub];
      const type=item.animalType;
      if(type==="peau-brute"){
        const explicit=skinTypes.find(label=>fold(label)===fold(sub));
        return [...rawSkinRoot,explicit||(item.poidsPelage===0?"Peau nue":item.poidsPelage>0?"Peau à pelage":"Autres peaux")];
      }
      if(leatherTypes.has(type))return [...leatherRoot,leatherTypes.get(type)];
      if(type==="fourrure"||sub==="Fourrures")return [...skinRoot,"Fourrures"];
      if(sub==="Cuirs")return leatherRoot;
      if(resourcePaths.has(fold(sub)))return resourcePaths.get(fold(sub));
      if(item.id==="charcoal"||sub==="Combustibles")return [...materialRoot,"Combustibles"];
      if(textileGroups.includes(sub))return [...materialRoot,"Textiles",sub];
      if(metalGroups.includes(sub))return [...materialRoot,"Métaux",sub];
      return [...materialRoot,sub];
    }
    for(const item of items){
      const path=pathFor(item);root.items.push(item);
      for(let depth=1;depth<=path.length;depth++)ensure(path.slice(0,depth)).items.push(item);
    }
    return root;
  }
  function render(mount,data) {
    if(!data||!Array.isArray(data.equipements)||!data.fonds)throw Error("Catalogue invalide");
    const ids=new Set(),itemsById=new Map(data.equipements.map(item=>[item.id,item]));
    for(const item of data.equipements){if(!item.nom||!item.id||!item.categorieBoutique||!item.sousCategorieBoutique||ids.has(item.id))throw Error("Objet invalide");ids.add(item.id);}
    const navigation=makeNavigation(data.equipements);
    let activeNode=navigation,selected=null,showUndefined=false,showTechnical=false;
    const layout=el("div","nb-layout"),filters=el("aside","nb-panel nb-filters"),collection=el("section","nb-panel nb-collection"),detail=el("aside","nb-panel nb-detail");
    filters.setAttribute("aria-label","Filtres");collection.setAttribute("aria-label","Catalogue");detail.setAttribute("aria-label","Objet sélectionné");
    filters.append(el("h2","nb-heading","Filtres"));
    const filterBody=el("div","nb-panel-body nb-filter-body"),search=el("input","nb-search");search.type="search";search.placeholder="Rechercher…";search.setAttribute("aria-label","Rechercher un objet");
    const hide=button("nb-toggle","Afficher les objets non définis");hide.setAttribute("aria-pressed","false");
    const categoryList=el("nav","nb-filter-list");categoryList.setAttribute("aria-label","Catégories");
    filterBody.append(search,hide,categoryList);filters.append(filterBody);
    const title=el("h2","nb-heading","Tous les objets"),grid=el("ul","nb-gallery");collection.append(title,grid);
    const detailHeader=el("div","nb-detail-header"),detailTitle=el("h2","nb-heading","Objet"),eye=button("nb-technical-toggle"),detailBody=el("div","nb-panel-body nb-detail-body");
    const svgNS="http://www.w3.org/2000/svg";
    function eyeIcon(open){
      const svg=document.createElementNS(svgNS,"svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");
      for(const d of open?["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z","M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"]:["M3 3l18 18","M10.6 10.6a2 2 0 0 0 2.8 2.8","M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 3.8M6.7 6.7C3.6 8.7 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.2-.9"]) {const p=document.createElementNS(svgNS,"path");p.setAttribute("d",d);svg.append(p);}
      return svg;
    }
    function updateEye(){eye.replaceChildren(eyeIcon(showTechnical));eye.hidden=!selected;eye.setAttribute("aria-pressed",String(showTechnical));eye.setAttribute("aria-label",showTechnical?"Masquer les informations techniques":"Afficher les informations techniques");eye.title=eye.getAttribute("aria-label");}
    eye.setAttribute("aria-controls","nb-technical-info");eye.addEventListener("click",()=>{showTechnical=!showTechnical;updateEye();const technical=detailBody.querySelector("#nb-technical-info");if(technical)technical.hidden=!showTechnical;});
    detailHeader.append(detailTitle,eye);detail.append(detailHeader,detailBody);
    layout.append(filters,collection,detail);mount.replaceChildren(layout);
    const filterButtons=[];let tileButtons=new Map();
    let branchIndex=0;
    function addFilter(node,parent,depth,all=false){
      const hasChildren=!all&&node.children.size>0,section=el("div",depth===0&&!all?"nb-filter-group":"nb-filter-node"),row=el("div","nb-filter-row"),b=button("nb-filter "+(all?"nb-all":depth===0?"nb-filter-category":"nb-filter-subcategory"));
      section.dataset.path=node.key;
      const count=el("span","nb-filter-count","0");b.append(el("span","nb-filter-label",node.label),count);
      b.addEventListener("click",()=>{activeNode=node;refresh();});
      if(hasChildren){
        const toggle=button("nb-disclosure"),children=el("div","nb-filter-children");children.id="nb-branch-"+(++branchIndex);
        toggle.setAttribute("aria-controls",children.id);
        function setExpanded(expanded){children.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));toggle.setAttribute("aria-label",(expanded?"Replier ":"Déplier ")+node.label);}
        setExpanded(depth===0&&node.label==="Matériaux");toggle.addEventListener("click",()=>setExpanded(children.hidden));
        row.append(toggle,b);section.append(row,children);
        for(const child of node.children.values())addFilter(child,children,depth+1);
      }else{row.classList.add("nb-filter-leaf");row.append(b);section.append(row);}
      parent.append(section);filterButtons.push({b,node,count});
    }
    addFilter(navigation,categoryList,0,true);
    for(const node of navigation.children.values())addFilter(node,categoryList,0);
    function addInfo(dl,label,value,unit="",link=null,showMissing=false) {
      const missing=value===null||value===undefined||value===""||(typeof value==="number"&&!Number.isFinite(value));if(missing&&!showMissing)return;
      const row=el("div","nb-stat"),dd=el("dd");row.append(el("dt","",label),dd);
      if(link&&!missing){const a=el("a","",String(value));a.href=link;a.target="_blank";a.rel="noopener noreferrer";dd.append(a);}
      else dd.textContent=missing?"—":(typeof value==="number"?fmt.format(value):String(value))+unit;
      dl.append(row);
    }
    function safeURL(x){try{const u=new URL(x);return /^https?:$/.test(u.protocol)?u.href:null;}catch{return null;}}
    function drawDetail(){
      detailBody.replaceChildren();updateEye();if(!selected){detailTitle.textContent="Objet";detailBody.append(el("p","nb-empty","Sélectionner un objet"));return;}
      detailTitle.textContent=selected.nom;
      const description=el("section","nb-description"),figure=el("figure","nb-detail-figure");figure.append(portrait(selected,data.fonds,true));description.append(figure);
      const copy=typeof selected.description==="string"&&selected.description.trim();description.append(el("p",copy?"":"nb-description-empty",copy||"Description à renseigner."));detailBody.append(description);
      const dl=el("dl","nb-stats");
      addInfo(dl,"Poids",selected.poids," kg",null,true);addInfo(dl,"Volume",selected.volume," L",null,true);addInfo(dl,"Taille",selected.taille,"",null,true);addInfo(dl,"Mains",selected.mains,"",null,true);
      addInfo(dl,"Surface",selected.surface," m²");if(!selected.atelier)addInfo(dl,"Rigidité",selected.rigidite);addInfo(dl,"Prix d’achat",selected.prixAchat);addInfo(dl,"Prix de vente",selected.prixVente);detailBody.append(dl);
      const tech=el("dl","nb-stats nb-technical-info");tech.id="nb-technical-info";tech.hidden=!showTechnical;
      const src=selected.source||{},imageURL=new URL(selected.img,base).href,sourceURL=safeURL(src.page||src.url);
      addInfo(tech,"Rang",selected.rang,"",null,true);addInfo(tech,"Rareté",selected.rarete," / 10",null,true);addInfo(tech,"ID",selected.id,"",null,true);
      addInfo(tech,"Lien image","Ouvrir l’image","",imageURL,true);addInfo(tech,"Auteur image",src.auteur||src.jeu,"",null,true);addInfo(tech,"Source image",sourceURL?"Consulter la source":null,"",sourceURL,true);
      detailBody.append(tech);
      // Keep fabrication effects separate from physical characteristics and recipe ingredients.
      const affinityLabels={defense_chaud:"Défense chaud",defense_froid:"Défense froid",perte_pe:"Réduction perte PE",perte_pm:"Réduction perte PM",resistance_physique:"Résistance physique",resistance_feu:"Résistance feu",resistance_froid:"Résistance froid",resistance_eclair:"Résistance éclair",resistance_decomposition:"Résistance décomposition",resistance_ethere:"Résistance éthéré",protection_physique:"Protection physique"};
      for(const [id,label] of Object.entries({protection:"Protection",resistance:"Résistance",puissance:"Puissance",amplification:"Amplification"}))for(const [e,n] of Object.entries({physique:"physique",feu:"feu",froid:"froid",eclair:"éclair",decomposition:"décomposition",ethere:"éthéré",brut:"brut"}))affinityLabels[id+"_"+e]=label+" "+n;
      Object.assign(affinityLabels,{poches:"Poches",gain_pr:"Gain PR",gain_pi:"Gain PI",perte_pi:"Réduction perte PI",pc_max:"Chance (PC maximum)",resistance_alterations:"Résistance aux altérations"},{"unique_immunite_malefice":"Immunité au Maléfice","unique_immunite_affaiblissement":"Immunité à l’Affaiblissement","unique_bannissement_corruption":"Bannissement de la Corruption","unique_adaptation_environnementale":"Adaptation environnementale","unique_reflexion_elementaire":"Réflexion élémentaire"});
      for(const p of window.OwdAtelier?.properties||[])if(!affinityLabels[p.id])affinityLabels[p.id]=p.label;
      function section(title,cls){const box=el("section","nb-fabrication-section "+cls);box.append(el("h3","nb-section-label",title));detailBody.append(box);return box;}
      function rows(box,values){const list=el("ul","nb-fabrication-list");for(const value of values)list.append(el("li","",value));box.append(list);}
      if(selected.atelier){
        const box=section("Propriétés de l'équipement","nb-fabrication-effects");
        if(selected.recalculCompatible===false)box.append(el("p","","Fabrication à revoir : "+selected.recalculErreur+". Dernières valeurs enregistrées."));
        const properties=window.OwdAtelier.properties;
        rows(box,properties.filter(p=>selected.proprietes?.[p.id]).map(p=>p.label+" : "+(p.unique?"Acquise":fmt.format(selected.proprietes[p.id])+" "+p.unit)));
        const dl=el("dl","nb-stats");addInfo(dl,"Rigidité",selected.rigidite);addInfo(dl,"Travail",selected.dureeFabricationHeures," hr");addInfo(dl,"Attente",selected.dureeAttenteHeures," hr");box.append(dl);
        const original=button("nb-toggle","Télécharger le JSON original");original.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(selected.atelier,null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download=selected.id.replace(/[^a-zA-Z0-9_-]/g,"-")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};box.append(original);
      }
      // Clothing and weapon fabrication have independent property sets.
      const entries=(values,favorites)=>Object.entries(values||{}).filter(([id,value])=>Number.isFinite(value)&&value!==0).map(([id,value],index)=>[affinityLabels[id]||id,value*10,Array.isArray(favorites)?favorites.includes(id):index===0]);
      const notes=values=>(Array.isArray(values)?values:[]).filter(p=>typeof p==="string"&&p.trim());
      const clothing=entries(selected.affinites,selected.affinitesFavorites),weapons=entries(selected.affinitesArmes);
      const clothingNotes=notes(selected.proprietesFabrication),weaponNotes=notes(selected.proprietesFabricationArmes);
      for(const p of window.OwdAtelier?.properties||[])if(p.unique&&selected.affinites?.[p.id]>0)clothingNotes.push({title:p.label,text:"(Puissance "+p.power+", coût "+p.cost+" pts) "+p.description+" Cette propriété doit être achetée pendant la fabrication."});
      const adjacency=window.OwdAtelier?.usesMetalAdjacency(selected)||selected.adjacenceMetallique===true;
      if(adjacency)clothingNotes.unshift(window.OwdAtelier?.metalStructureNote||"En structure : chaque paire adjacente de lingots ou plaques impose -1 aux trois vitesses, +1 % aux pertes de PE et PM, -1 % au gain de PR.");
      if(Number.isFinite(selected.affinitePierreIncrustee)&&selected.affinitePierreIncrustee>0)clothing.push(["Première affinité de la pierre liée",selected.affinitePierreIncrustee*10]);
      if(clothing.length||weapons.length||clothingNotes.length||weaponNotes.length||selected.affinites!=null||selected.affinitesArmes!=null){
        const box=section("Propriétés de fabrication","nb-fabrication-properties");
        function card(title,values,descriptions){
          const block=el("div","nb-fabrication-card");block.append(el("h4","nb-fabrication-card-heading",title));
          for(const description of descriptions){
            const note=el("p","nb-fabrication-special");
            const split=typeof description==="string"?description.match(/^([^:]{1,90}):\s*(.*)$/s):null;
            const name=typeof description==="object"?description.title:split?split[1].trim():"Propriété";
            const body=typeof description==="object"?description.text:split?split[2]:description;
            const label=el("strong","nb-fabrication-special-label",name==="En structure"?"En Structure":name);
            note.append(label,document.createTextNode(body));
            block.append(note);
          }
          const list=el("dl","nb-fabrication-rows");
          for(const [label,value,primary] of values){
            const row=el("div","nb-fabrication-row"),name=el("dt","nb-fabrication-affinity");
            if(primary){const star=el("span","nb-affinity-primary");star.setAttribute("role","img");star.setAttribute("aria-label","Affinité primaire");star.title="Affinité primaire";name.append(star);}
            name.append(el("span","nb-fabrication-affinity-name",label));
            row.append(name,el("dd","",(value>0?"+":"")+fmt.format(value)));list.append(row);
          }
          if(values.length)block.append(list);else if(!descriptions.length)block.append(el("p","nb-fabrication-empty","—"));
          box.append(block);
        }
        card("Vêtements",clothing,clothingNotes);card("Armes",weapons,weaponNotes);
      }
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
    }
    function choose(item){selected=item;for(const [id,b]of tileButtons)b.setAttribute("aria-pressed",String(id===selected.id));drawDetail();if(window.matchMedia("(max-width: 720px)").matches)detail.scrollIntoView({block:"start",behavior:"instant"});}
    function refresh(){
      const query=fold(search.value.trim()),eligible=new Set(data.equipements.filter(item=>(showUndefined||item.defini===true)&&fold(item.nom).includes(query)));
      const items=activeNode.items.filter(item=>eligible.has(item));title.textContent=activeNode===navigation?"Tous les objets":activeNode.label;
      hide.setAttribute("aria-pressed",String(showUndefined));
      for(const {b,node,count}of filterButtons){b.setAttribute("aria-pressed",String(activeNode===node));count.textContent=fmt.format(node.items.filter(item=>eligible.has(item)).length);}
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
