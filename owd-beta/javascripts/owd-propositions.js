(function(){
  "use strict";
  const P=window.OwdPropositionsData,A=window.OwdAtelier;
  const base=new URL("../",document.currentScript.src);
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  function button(text,fn){const b=el("button",text);b.type="button";b.onclick=fn;return b;}
  function field(parent,label,input){const box=el("label");box.append(el("span",label),input);parent.append(box);return input;}
  function input(parent,label,type="text",required=false){const n=el("input");n.type=type;n.required=required;if(type==="number"){n.min="0";n.step="any";}return field(parent,label,n);}
  function select(parent,label,options,optional=false){const n=el("select");if(optional)n.append(new Option("—",""));for(const value of options)n.append(new Option(typeof value==="string"?value:value[1],typeof value==="string"?value:value[0]));return field(parent,label,n);}
  function block(parent,title){const b=el("fieldset");b.append(el("legend",title));parent.append(b);return b;}
  const num=n=>n.value===""?null:Number(n.value);
  async function imageData(file){
    if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10*1024*1024)throw Error("Choisir une image PNG, JPEG ou WebP de moins de 10 Mo.");
    const b=await createImageBitmap(file);
    try{const c=el("canvas"),ratio=Math.min(1,768/Math.max(b.width,b.height));c.width=Math.max(1,Math.round(b.width*ratio));c.height=Math.max(1,Math.round(b.height*ratio));c.getContext("2d").drawImage(b,0,0,c.width,c.height);return c.toDataURL("image/png");}finally{b.close();}
  }
  function mount(node,data,craft){
    const form=el("form"),kind=select(form,"Type de proposition",[["materiau","Matériau"],["equipement","Équipement"]]),common=block(form,"Objet");
    const name=input(common,"Nom","text",true),desc=field(common,"Description",el("textarea"));
    const volume=input(common,"Volume (L)","number"),size=select(common,"Taille",P.sizes,true),buy=input(common,"Prix d'achat","number"),sell=input(common,"Prix de vente","number");
    const author=input(common,"Auteur de l'illustration","text",true),source=input(common,"Lien de la source","url",true),image=input(common,"Image","file",true);image.accept="image/png,image/jpeg,image/webp";
    const preview=el("img");preview.className="op-image";preview.alt="Aperçu de l'illustration";preview.hidden=true;common.append(preview);let png="";
    image.onchange=async()=>{png="";preview.hidden=true;try{png=await imageData(image.files[0]);preview.src=png;preview.hidden=false;status.textContent="";}catch(e){status.textContent=e.message;}};
    const material=block(form,"Matériau"),sub=select(material,"Sous-catégorie",P.materialCategories),family=select(material,"Famille",P.families),weight=input(material,"Poids (kg)","number"),hands=select(material,"Mains",["0","1","2"]),rank=input(material,"Rang","number"),rarity=input(material,"Rareté (1–10)","number");
    const affWrap=el("div");affWrap.className="op-full";material.append(affWrap);
    const affTitle=el("strong","Affinités naturelles"),affList=el("div"),affCount=el("p");affWrap.append(affTitle,affList,affCount);
    function count(){const metal=A.usesMetalAdjacency({sousCategorieBoutique:sub.value,matiere:family.value});for(const o of gem.options)o.disabled=o.value!=="0"&&o.value!==(metal?"5":"6");if(gem.selectedOptions[0]?.disabled)gem.value="0";affCount.textContent=Array.from(affList.querySelectorAll("input")).reduce((s,n)=>s+(Number(n.value)||0),0)+Number(gem.value)+" / "+(metal?1:2)*(Number(rank.value)||0);}
    function addAffinity(){const row=el("div");row.className="op-row";const s=el("select");for(const p of A.properties)s.append(new Option(p.label,p.id));const q=el("input");q.type="number";q.min="1";q.step="1";q.value="1";q.oninput=count;row.append(s,q,button("×",()=>{row.remove();count();}));affList.append(row);count();}
    affWrap.append(button("Ajouter une affinité",addAffinity));
    const gem=select(material,"Copie de la première affinité de la pierre liée",["0","5","6"]);gem.onchange=count;rank.oninput=count;sub.onchange=count;family.onchange=count;
    count();const special=field(material,"Propriétés spéciales (une par ligne)",el("textarea"));
    const recipes=el("div");recipes.className="op-full";material.append(recipes);const materials=data.equipements.filter(x=>x.categorieBoutique==="Matériaux");
    function addRecipe(){const recipe=block(recipes,"Recette"),tech=select(recipe,"Technique",Object.keys(A.techniqueRules),true),qty=input(recipe,"Quantité produite","number");qty.value=1;const list=el("div");list.className="op-full";recipe.append(list);
      function addIngredient(){const r=el("div");r.className="op-row";const s=el("select");for(const m of materials)s.append(new Option(m.nom,m.id));const q=el("input");q.type="number";q.min="0.000001";q.step="any";q.value=1;r.append(s,q,button("×",()=>r.remove()));list.append(r);}
      recipe.append(button("Ajouter un ingrédient",addIngredient),button("Retirer la recette",()=>recipe.remove()));recipe.read=()=>({technique:tech.value,quantite:num(qty),materiaux:Array.from(list.children,r=>({id:r.querySelector("select").value,quantite:num(r.querySelector("input"))}))});addIngredient();}
    material.append(button("Ajouter une recette",addRecipe));
    const equipment=block(form,"Équipement"),file=input(equipment,"Importer le JSON de l'Atelier","file");file.accept=".json,application/json";const json=field(equipment,"Ou coller le JSON intégral",el("textarea"));json.rows=5;const calculated=el("div");calculated.className="op-full";equipment.append(calculated);
    function show(item){calculated.replaceChildren(el("strong",item.categorieBoutique+" · "+item.sousCategorieBoutique),el("p",item.poids+" kg · rang "+(item.rang??"indéterminé")+" · "+item.rigidite));for(const p of A.properties)if(item.proprietes[p.id])calculated.append(el("div",p.label+" : "+item.proprietes[p.id]+" "+p.unit));}
    function read(){try{const raw=JSON.parse(json.value);show(P.equipmentInfo(raw,craft));if(!name.value)name.value=raw.nom||"";}catch(e){calculated.replaceChildren(el("p",json.value?e.message:""));}}
    file.onchange=async()=>{if(file.files[0]){json.value=await file.files[0].text();read();}};json.oninput=read;
    function switchKind(){equipment.hidden=kind.value!=="equipement";material.hidden=!equipment.hidden;}
    kind.onchange=switchKind;switchKind();
    const status=el("p");status.setAttribute("role","status");const result=el("div");result.className="op-full";form.append(status,result);
    const submit=el("button","Préparer la proposition");submit.type="submit";submit.className="op-primary";form.append(submit);
    form.onsubmit=e=>{e.preventDefault();result.replaceChildren();try{
      if(!png)throw Error("Choisir une image valide.");
      const metadata={nom:name.value,description:desc.value,volume:num(volume),taille:size.value||null,prixAchat:num(buy),prixVente:num(sell),auteur:author.value,source:source.value};
      const proposal={format:"owd-proposition-v1",type:kind.value,metadata,imagePng:png.split(",")[1]};
      if(kind.value==="equipement")proposal.atelier=JSON.parse(json.value);
      else {const affinites={};for(const r of affList.children){const id=r.querySelector("select").value;if(Object.hasOwn(affinites,id))throw Error("Affinité en double.");affinites[id]=num(r.querySelector("input"));}Object.assign(metadata,{sousCategorieBoutique:sub.value,matiere:family.value,poids:num(weight),mains:Number(hands.value),rang:num(rank),rarete:num(rarity),affinites,affinitePierreIncrustee:Number(gem.value),proprietesFabrication:special.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),recettes:Array.from(recipes.children,r=>r.read())});}
      const item=P.makeItem(proposal,craft,"preview","assets/preview.png");
      const url=URL.createObjectURL(new Blob([JSON.stringify(proposal)],{type:"text/plain;charset=utf-8"}));
      const download=el("a","Télécharger la proposition (.txt)");download.href=url;download.download="proposition-owd.txt";download.className="op-primary";
      const issue=el("a","Ouvrir la proposition sur GitHub");issue.className="op-primary";issue.target="_blank";issue.rel="noopener noreferrer";
      const body=["<!-- OWD-PROPOSITION-V1 -->","**Objet :** "+item.nom,"**Catégorie :** "+item.categorieBoutique+" / "+item.sousCategorieBoutique,"**Rang :** "+(item.rang??"indéterminé"),"**Poids :** "+item.poids+" kg","**Source :** "+item.source.page,"","Joindre le fichier proposition-owd.txt téléchargé. Vous pouvez également joindre l'image pour faciliter la revue."].join("\n");
      const target=new URL("https://github.com/igneefleur/fns-ttrpg/issues/new");target.searchParams.set("title","[OWD] "+item.nom);target.searchParams.set("body",body);issue.href=target.href;
      result.append(download,issue,el("p","Télécharger le fichier, ouvrir GitHub puis joindre le fichier à l'issue. Un compte GitHub est nécessaire."));status.textContent="Proposition vérifiée.";
      download.addEventListener("click",()=>setTimeout(()=>URL.revokeObjectURL(url),120000),{once:true});
    }catch(error){status.textContent=error.message;}};
    node.replaceChildren(form);
  }
  async function init(){const node=document.getElementById("owd-propositions");if(!node||node.dataset.mounted)return;node.dataset.mounted="1";try{const [r,b]=await Promise.all([fetch(new URL("data/owd-nouvelle-boutique.json",base)),fetch(new URL("atelier/bareme/",base))]);if(!r.ok||!b.ok)throw Error("Données indisponibles.");const data=await r.json(),doc=new DOMParser().parseFromString(await b.text(),"text/html"),tables=Array.from(doc.querySelectorAll("table"),t=>Array.from(t.rows,r=>Array.from(r.cells,c=>c.textContent.trim())));mount(node,data,P.makeCraft(tables,data));}catch(e){node.textContent=e.message;}}
  if(typeof document$!=="undefined")document$.subscribe(init);else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
