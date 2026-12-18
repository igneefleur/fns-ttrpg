/* Atelier autonome de vêtements. La page Barème est la source de vérité :
   aucune valeur tarifaire ni aucun coefficient n'est codé dans le générateur.
   Les empreintes des types sont lues dans OwdInventoryData, sans le modifier. */
(function (root) {
  "use strict";
  var zones = { Tete:"Crâne", Visage:"Visage", Cou:"Cou", Torse:"Torse",
    Bras:"Bras", Main:"Main", Taille:"Taille", Jambe:"Jambe", Pied:"Pied" };
  var labels = Object.assign({}, zones);
  ["Bras","Main","Jambe","Pied"].forEach(function (k) {
    labels[k+"G"] = zones[k] + " gauche"; labels[k+"D"] = zones[k] + " droit";
    if (k === "Main" || k === "Jambe") labels[k+"D"] += "e";
  });
  var tierNames = ["0,8","1,0","1,2","1,4","1,6"];
  var groups = ["Protection","Résistance","Puissance","Amplification","Perte","Gain","Défense","Autres"];
  var tableHeads = ["Propriété","Unité","Coût initial","Palier"].concat(Object.values(zones));
  function parseTables(tables) {
    var rateTable = tables.find(function (rows) { return rows[0] && rows[0].join("|") === "Conversion|Points"; });
    var matrix = tables.find(function (rows) { return rows[0] && rows[0].join("|") === tableHeads.join("|"); });
    var rate = Number(rateTable && rateTable[1] && rateTable[1][1]);
    if (!Number.isSafeInteger(rate) || rate <= 0 || !matrix) throw Error("Le barème est incomplet.");
    var props = Object.create(null);
    matrix.slice(1).forEach(function (r) {
      var name = r[0], base = Number(r[2]), step = Number(r[3]);
      if (r.length !== tableHeads.length || !name || props[name] || !r[1] ||
          !Number.isSafeInteger(base) || base <= 0 || base % 5 ||
          !Number.isSafeInteger(step) || step <= 0) throw Error("Tarif invalide : " + name);
      var weights = Object.create(null);
      Object.keys(zones).forEach(function(k,i) {
        // Stocker les cinquièmes sous forme entière : 0,8 = 4/5.
        var num = Number(r[i+4].replace(",", ".")), fifths = Math.round(num*5);
        if (fifths < 4 || fifths > 8 || Math.abs(num*5-fifths) > 1e-8)
          throw Error("Coefficient invalide : " + name + " / " + zones[k]);
        weights[k] = fifths;
      });
      props[name] = { name:name, unit:r[1], base:base, step:step, weights:weights,
        group:groups.find(function (g) { return name.indexOf(g+" ") === 0; }) || "Autres" };
    });
    if (Object.keys(props).length !== 47) throw Error("47 propriétés attendues dans le barème.");
    return { rate:rate, props:props, craft:parseCraftTables(tables) };
  }
  // La documentation garde les quantités, compatibilités et masses de
  // référence. Les valeurs non calibrées restent null (jamais zéro).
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
    find("Emplacement|Unités par couche").forEach(function(r){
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
    return {quantities:quantities,families:families,techniques:techniques,maxLayers:3};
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
  function makeLayer(craft,id) {
    var f=craft.families[id]||craft.families.textile;
    return {family:f.id,material:f.label,technique:f.techniques[0],rigidity:f.rigidities[0],weight:f.weight,
      component:makeComponent(craft.techniques[f.techniques[0]])};
  }
  function normalizeCraft(craft,slots,source) {
    source=source||{};var out={layers:{},soles:{},components:{}};
    slots.forEach(function(slot){
      var layers=source.layers&&source.layers[slot];
      out.layers[slot]=(Array.isArray(layers)&&layers.length?layers.slice(0,craft.maxLayers):[makeLayer(craft,"textile")]).map(function(old){
        old=old||{};var layer=makeLayer(craft,old.family),f=craft.families[layer.family];
        layer.material=textValue(old.material,layer.material);
        if(f.techniques.includes(old.technique))layer.technique=old.technique;
        if(f.rigidities.includes(old.rigidity))layer.rigidity=old.rigidity;
        if(Object.hasOwn(old,"weight"))layer.weight=optionalNumber(old.weight);
        layer.component=makeComponent(craft.techniques[layer.technique],old.component);
        return layer;
      });
      if(zoneOf(slot)==="Pied"){
        var old=source.soles&&source.soles[slot]||{};
        out.soles[slot]={material:textValue(old.material,"Semelle"),rigidity:old.rigidity==="Rigide"?"Rigide":"Ferme",weight:optionalNumber(old.weight)};
      }
    });
    out.components.couture=makeComponent(craft.techniques.couture,source.components&&source.components.couture);
    return out;
  }
  function craftTotals(craft,slots,state) {
    var items=[],byId=new Map(),used={},rigidity=0,structure=0,layerCount=0,knownWeight=0,complete=true;
    function item(id,name,quantity,weight,kind) {
      if(quantity===0)return;
      if(byId.has(id)&&quantity!==null){byId.get(id).quantity+=quantity;return;}
      var row={name:name,quantity:quantity,weight:weight,kind:kind};
      items.push(row);byId.set(id,row);
    }
    slots.forEach(function(slot){
      var n=craft.quantities[zoneOf(slot)],taken=new Set();
      state.layers[slot].forEach(function(l){
        structure+=n;layerCount++;taken.add(l.technique);
        rigidity=Math.max(rigidity,rigidityNames.indexOf(l.rigidity));
        item(JSON.stringify([l.family,l.material,l.weight]),l.material||craft.families[l.family].label,n,l.weight,"structure");
        var t=craft.techniques[l.technique],a=l.component;
        if(t.rule==="À définir"){
          // Une technique peut employer des composants différents sur chaque
          // couche. Les quantités inconnues ne sont jamais additionnées à zéro.
          var q=componentQuantity(t,a.quantity);
          item(JSON.stringify(["component",l.technique,a.name,a.weight,q===null?slot+":"+layerCount:""]),
            a.name||t.component,q,a.weight,"assemblage");
        }
      });
      taken.forEach(function(t){used[t]=(used[t]||0)+1;});
      var s=state.soles[slot];
      if(s){rigidity=Math.max(rigidity,rigidityNames.indexOf(s.rigidity));item(JSON.stringify(["sole",s.material,s.weight,s.rigidity]),s.material||"Semelle",1,s.weight,"semelle");}
    });
    if(used.couture){
      var c=state.components.couture;
      item("component:couture",c.name||craft.techniques.couture.component,used.couture,c.weight,"assemblage");
    }
    items.forEach(function(r){
      if(r.quantity===null||r.weight===null)complete=false;
      else knownWeight+=r.quantity*r.weight;
    });
    knownWeight=Math.round(knownWeight*1e6)/1e6;
    return {items:items,used:used,structure:structure,layerCount:layerCount,rigidity:rigidityNames[rigidity],
      knownWeight:knownWeight,weight:complete?knownWeight:null,complete:complete};
  }
  function zoneOf(slot) { return slot.replace(/[GD]$/, ""); }
  function factor(prop, slot) {
    var weight = prop.weights[zoneOf(slot)];
    if (!Number.isInteger(weight)) throw Error("Emplacement non reconnu : " + slot);
    return weight;
  }
  function cost(prop, slot, n) {
    if (!Number.isSafeInteger(n) || n < 0 || n > 10000) throw Error("Valeur invalide.");
    var q = Math.floor(n/prop.step), r = n%prop.step;
    var units = prop.step*q*(q+1)/2+(q+1)*r;
    return (prop.base/5)*factor(prop, slot)*units;
  }
  function slotsFor(inv, type, side) {
    return inv.clothingCases(type,side,"vetement").map(function (k) { return k.slice(1); });
  }
  function totals(data, slots, allocations) {
    var spent=0, stats=Object.create(null), bySlot=Object.create(null);
    slots.forEach(function (slot) {
      bySlot[slot]=0; var row=allocations[slot] || {};
      Object.keys(row).forEach(function (name) {
        var p=data.props[name], n=row[name];
        if (!p || !n) return;
        var c=cost(p,slot,n);
        spent+=c; bySlot[slot]+=c; stats[name]=(stats[name]||0)+n;
      });
    });
    return { spent:spent, stats:stats, bySlot:bySlot };
  }
  // Diagrammes : les quatre zones latérales deviennent huit emplacements
  // indépendants, dans l'ordre anatomique. Aucune seconde matrice de poids.
  var chartSlots = Object.keys(zones).reduce(function (a,k) {
    return a.concat(["Bras","Main","Jambe","Pied"].includes(k)?[k+"G",k+"D"]:[k]);
  },[]);
  function chartRows(prop) {
    return chartSlots.map(function(slot) {
      var fifths=factor(prop,slot);
      return {slot:slot,label:labels[slot],fifths:fifths,
        coefficient:tierNames[fifths-4],percent:fifths/8*100};
    });
  }
  function chartFamilies(data) {
    return groups.filter(function(g){return g!=="Autres";}).map(function(group) {
      return {label:group,props:Object.keys(data.props).filter(function(n){return data.props[n].group===group;})};
    }).concat(Object.keys(data.props).filter(function(n){return data.props[n].group==="Autres";}).map(function(n){
      return {label:n,props:[n]};
    })).filter(function(f){return f.props.length;});
  }
  var api = { parseTables:parseTables, cost:cost, slotsFor:slotsFor, totals:totals, tableHeads:tableHeads,
    chartRows:chartRows, chartFamilies:chartFamilies, parseCraftTables:parseCraftTables,
    makeLayer:makeLayer, normalizeCraft:normalizeCraft, craftTotals:craftTotals };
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
  function mountCraft(panel,craft,state,getSlots,onChange) {
    var selectedSlot=null,selectedLayer=0;
    function choose(parent,items,current,fn,icons) {
      var row=add(parent,"div",icons?"oa-icon-grid":"oa-choice-row");
      items.forEach(function(it){
        var b=button(row,"",function(){fn(it.id);},"oa-btn oa-choice");
        b.setAttribute("aria-pressed",String(it.id===current));
        if(icons){
          var icon=add(b,"span","oa-icon");icon.setAttribute("aria-hidden","true");
          icon.style.maskImage="url("+new URL(it.id+".svg?v=6",iconUrl).href+")";
        }
        add(b,"span","",it.label);
      });
      return row;
    }
    function heading(parent,title) {return add(parent,"h3","oa-craft-label",title);}
    function number(parent,title,val,fn,integer,minimum) {
      var e=input(parent,"number",title,val===null?"":val);
      e.min=String(minimum||0);e.max="10000000";e.step=integer?"1":"0.001";
      e.placeholder="À définir";
      function value(){
        var v=optionalNumber(e.value);v=v===null?null:integer?Math.floor(v):v;
        return v!==null&&v<(minimum||0)?null:v;
      }
      e.addEventListener("input",function(){
        fn(value());onChange();
      });
      e.addEventListener("change",function(){if(value()===null)e.value="";});
      return e;
    }
    function nameField(parent,title,val,fn) {
      var e=input(parent,"text",title,val);e.maxLength=120;
      e.addEventListener("input",function(){fn(e.value);onChange();});return e;
    }
    function render() {
      var slots=getSlots();if(!slots.includes(selectedSlot)){selectedSlot=slots[0];selectedLayer=0;}
      var ls=state.craft.layers[selectedSlot];
      selectedLayer=Math.max(0,Math.min(selectedLayer,ls.length-1));
      panel.replaceChildren();
      var structure=uiModule(panel,"Structure",slots.length+" emplacement"+(slots.length>1?"s":""),"oa-structure");
      var body=structure.body;body.classList.add("oa-craft-body");
      heading(body,"Emplacement");
      var slotRow=add(body,"div","oa-slot-choices");
      slots.forEach(function(s){
        var b=button(slotRow,"",function(){selectedSlot=s;selectedLayer=0;render();},"oa-btn oa-slot-choice");
        b.setAttribute("aria-pressed",String(s===selectedSlot));
        add(b,"strong","",labels[s]||s);
        add(b,"small","",state.craft.layers[s].length+" couche"+(state.craft.layers[s].length>1?"s":"")+" · "+craft.quantities[zoneOf(s)]+" u./couche");
      });
      heading(body,"Couches — "+labels[selectedSlot]);
      var layerBar=add(body,"div","oa-layer-bar");
      ls.forEach(function(l,i){
        var b=button(layerBar,"",function(){selectedLayer=i;render();},"oa-btn oa-layer-tab");
        b.setAttribute("aria-pressed",String(i===selectedLayer));
        add(b,"strong","","Couche "+(i+1));
        add(b,"small","",l.material||craft.families[l.family].label);
      });
      var more=button(layerBar,"+ Couche",function(){
        if(ls.length>=craft.maxLayers)return;
        ls.push(makeLayer(craft,"textile"));selectedLayer=ls.length-1;render();onChange();
      },"oa-btn oa-layer-more");more.disabled=ls.length>=craft.maxLayers;
      var layer=ls[selectedLayer],f=craft.families[layer.family];
      var layerActions=add(body,"div","oa-layer-actions");
      var remove=button(layerActions,"Retirer la couche",function(){
        if(ls.length<=1)return;ls.splice(selectedLayer,1);render();onChange();
      });remove.disabled=ls.length<=1;
      var paste=button(layerActions,"Copier les couches aux autres emplacements",function(){
        if(!root.confirm("Remplacer les couches des autres emplacements par celles de "+labels[selectedSlot]+" ?"))return;
        slots.forEach(function(s){if(s!==selectedSlot)state.craft.layers[s]=ls.map(function(l){return Object.assign({},l,{component:Object.assign({},l.component)});});});
        render();onChange();
      });paste.disabled=slots.length<2;
      var count=craft.quantities[zoneOf(selectedSlot)];
      var detail=labels[selectedSlot]+" · couche "+(selectedLayer+1)+" · "+count+" unité"+(count>1?"s":"");
      var editor=uiModule(panel,"Matériau",detail,"oa-material-module").body;
      editor.classList.add("oa-craft-body","oa-layer-editor");
      heading(editor,"Famille de matériau");
      choose(editor,Object.values(craft.families),layer.family,function(id){
        if(id===layer.family)return;ls[selectedLayer]=makeLayer(craft,id);render();onChange();
      },true);
      var fields=add(editor,"div","oa-craft-fields");
      nameField(fields,"Matériau individuel",layer.material,function(v){
        layer.material=v;layerBar.querySelectorAll(".oa-layer-tab small")[selectedLayer].textContent=v||f.label;
      });
      number(fields,"Masse d'une unité (kg)",layer.weight,function(v){layer.weight=v;},false);
      var method=uiModule(panel,"Assemblage",labels[selectedSlot]+" · couche "+(selectedLayer+1),"oa-method-module").body;
      method.classList.add("oa-craft-body");
      heading(method,"Rigidité");
      choose(method,f.rigidities.map(function(x){return {id:x,label:x};}),layer.rigidity,function(v){layer.rigidity=v;render();onChange();},false);
      heading(method,"Technique");
      choose(method,f.techniques.map(function(k){return craft.techniques[k];}),layer.technique,function(v){
        if(v===layer.technique)return;layer.technique=v;layer.component=makeComponent(craft.techniques[v]);render();onChange();
      },true);
      var technique=craft.techniques[layer.technique];
      if(technique.rule==="À définir"){
        heading(method,"Composant d'assemblage");
        var cf=add(method,"div","oa-craft-fields"),ac=layer.component;
        nameField(cf,"Composant",ac.name,function(v){ac.name=v;});
        number(cf,"Quantité (provisoire)",ac.quantity,function(v){ac.quantity=v;},true,technique.id==="soudage"?0:1);
        number(cf,"Masse unitaire (kg)",ac.weight,function(v){ac.weight=v;},false);
      }
      var sole=state.craft.soles[selectedSlot];
      if(sole){
        var soleBox=uiModule(panel,"Semelle",labels[selectedSlot]+" · 1 unité obligatoire","oa-sole-module").body;soleBox.classList.add("oa-craft-body","oa-sole-editor");heading(soleBox,"Rigidité");
        choose(soleBox,["Ferme","Rigide"].map(function(x){return {id:x,label:x};}),sole.rigidity,function(v){sole.rigidity=v;render();onChange();},false);
        var sf=add(soleBox,"div","oa-craft-fields");
        nameField(sf,"Matériau de semelle",sole.material,function(v){sole.material=v;});
        number(sf,"Masse de la semelle (kg)",sole.weight,function(v){sole.weight=v;},false);
      }
      var totals=craftTotals(craft,slots,state.craft);
      var need=Object.keys(totals.used).filter(function(k){return craft.techniques[k].rule==="Emplacements cousus";});
      var assembly=uiModule(panel,"Couture","Commun à tous les emplacements cousus","oa-assembly");
      var ab=assembly.body;ab.classList.add("oa-craft-body");
      if(!need.length)assembly.card.hidden=true;
      need.forEach(function(k){
        var t=craft.techniques[k],c=state.craft.components[k],auto=t.rule==="Emplacements cousus";
        var row=add(ab,"div","oa-assembly-row");
        var af=add(row,"div","oa-craft-fields");
        nameField(af,"Composant",c.name,function(v){c.name=v;});
        if(auto){var qty=add(af,"div","oa-field pc-f");add(qty,"span","","Quantité automatique");add(qty,"strong","oa-readonly",String(totals.used[k])+" fil(s)");}
        else number(af,"Quantité (provisoire)",c.quantity,function(v){c.quantity=v;},true);
        number(af,"Masse unitaire (kg)",c.weight,function(v){c.weight=v;},false);
      });
    }
    return {render:render,slot:function(){return selectedSlot;},selectSlot:function(s){if(s&&s!==selectedSlot){selectedSlot=s;selectedLayer=0;render();}}};
  }
  function mount(node,data,inv) {
    var state={name:"", type:"haut", side:"D", price:100, allocations:{}};
    try { stored=JSON.parse(localStorage.getItem(storeKey)); } catch (_) {}
    if (stored && (stored.schema===1||stored.schema===2) && inv.clothingTypes[stored.type]) {
      state.name=typeof stored.name==="string" ? stored.name.slice(0,200) : "";
      state.type=stored.type;
      state.side=["D","G","DG"].includes(stored.side)?stored.side:"D";
      if (Number.isSafeInteger(stored.price) && stored.price>=0 && stored.price<=10000000) state.price=stored.price;
      slotsFor(inv,state.type,state.side).forEach(function(slot){
        var row=stored.allocations && stored.allocations[slot];
        if (!row || typeof row!=="object") return;
        state.allocations[slot]={};
        Object.keys(row).forEach(function(name){
          if (data.props[name] && Number.isSafeInteger(row[name]) && row[name]>=0 && row[name]<=10000)
            state.allocations[slot][name]=row[name];
        });
      });
    }
    if (inv.clothingTypes[state.type].single && state.side==="DG") state.side="D";
    function slots() { return slotsFor(inv,state.type,state.side); }
    state.craft=normalizeCraft(data.craft,slots(),stored&&stored.schema===2?stored.craft:null);
    function save() { try { localStorage.setItem(storeKey,JSON.stringify(Object.assign({schema:2},state))); } catch (_) {} }
    node.replaceChildren(); node.classList.add("oa","perso-fiche");
    var sheet=add(node,"div","pc-sheet oa-sheet");
    var top=add(sheet,"div","oa-top");
    add(top,"h1","pc-top-title oa-title","Atelier");
    var tools=add(top,"div","oa-top-actions");
    var toolbar=add(sheet,"div","oa-toolbar pc-head");
    var name=input(toolbar,"text","Nom du vêtement",state.name); name.maxLength=200;
    name.placeholder="Nom libre"; name.addEventListener("input",function(){state.name=name.value;save();});
    var type=select(toolbar,"Type de vêtement");
    Object.keys(inv.clothingTypes).forEach(function(k){option(type,k,inv.clothingTypes[k].label);});
    type.value=state.type;
    var side=select(toolbar,"Côté");
    var price=input(toolbar,"number","Prix d'achat (argent)",state.price);
    price.min="0"; price.max="10000000"; price.step="1";
    var doc=add(tools,"a","oa-btn pc-btn oa-link","Barème"); doc.href=docUrl;
    var reset=button(tools,"Réinitialiser",function(){
      if(!root.confirm("Réinitialiser la fabrication et les propriétés de ce vêtement ?"))return;
      state.allocations={};state.craft=normalizeCraft(data.craft,slots(),null);renderSlots();craftUI.render();update();
    });
    var layout=add(sheet,"div","oa-layout");
    var workspace=add(layout,"div","oa-workspace");
    var stageNav=add(workspace,"nav","pc-tabs oa-stage-nav");stageNav.setAttribute("aria-label","Étapes de création");
    var fabrication=add(workspace,"div","oa-craft");
    var cards=add(workspace,"div","oa-slots");
    var craftBtn=button(stageNav,"Fabrication",function(){stage("craft");},"pc-tab");
    var propsBtn=button(stageNav,"Propriétés",function(){stage("props");},"pc-tab");
    var selectedPropSlot=null,activeStage=null;
    function stage(which){
      var changed=which!==activeStage;activeStage=which;var crafting=which==="craft";fabrication.hidden=!crafting;cards.hidden=crafting;
      craftBtn.setAttribute("aria-pressed",String(crafting));propsBtn.setAttribute("aria-pressed",String(!crafting));
      craftBtn.classList.toggle("on",crafting);propsBtn.classList.toggle("on",!crafting);
      if(craftUI&&changed){if(crafting)craftUI.selectSlot(selectedPropSlot);else{selectedPropSlot=craftUI.slot();renderSlots();update();}}
    }
    stage("craft");
    var summary=add(layout,"aside","oa-summary");summary.setAttribute("aria-label","Résultat du vêtement");
    var budgetModule=uiModule(summary,"Budget",undefined,"oa-budget-module").body;
    var figures=add(budgetModule,"div","pc-stat oa-figures");
    function figure(label) { var box=add(figures,"div","c oa-figure"+(label==="Restant"?" grand":""));var out=add(box,"strong","v","0");add(box,"span","k",label);return out; }
    var budgetOut=figure("Disponible"),spentOut=figure("Utilisé"), leftOut=figure("Restant");
    var meter=add(budgetModule,"div","oa-meter"); meter.setAttribute("role","progressbar");meter.setAttribute("aria-label","Budget utilisé");
    var fill=add(meter,"div");
    var status=add(budgetModule,"p","oa-status");status.setAttribute("aria-live","polite");
    var result=uiModule(summary,"Fabrication",undefined,"oa-result-module").body;
    var craftFigures=add(result,"div","oa-craft-summary");
    var stock=uiModule(summary,"Matériaux nécessaires",undefined,"oa-stock-module").body;
    var stockList=add(stock,"div","oa-stock-list");
    var stats=uiModule(summary,"Propriétés finales",undefined,"oa-stats-module").body;
    var statList=add(stats,"div","oa-stat-list");
    var actions=add(summary,"div","oa-result-actions");
    var copy=button(actions,"Copier le récapitulatif",function(){
      var t=totals(data,slots(),state.allocations),ct=craftTotals(data.craft,slots(),state.craft);
      var text=[state.name||inv.clothingTypes[state.type].label,inv.clothingTypes[state.type].label,
        "Prix : "+state.price+" argent","Coût : "+t.spent+" / "+state.price*data.rate+" points"];
      text.push("Rigidité : "+ct.rigidity,"Poids : "+(ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus (incomplet)"));
      ct.items.forEach(function(r){text.push((r.quantity===null?"?":r.quantity)+" × "+r.name);});
      Object.keys(t.stats).forEach(function(n){text.push(n+" : "+t.stats[n]+" "+data.props[n].unit);});
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text.join("\n")).then(function(){copy.textContent="Copié";},function(){root.prompt("Copier le récapitulatif",text.join("\n"));});
      else root.prompt("Copier le récapitulatif",text.join("\n"));
    },"oa-btn oa-primary");
    var exportBtn=button(actions,"Exporter le vêtement (JSON)",function(){
      var t=totals(data,slots(),state.allocations);
      if (t.spent>state.price*data.rate) return;
      var ct=craftTotals(data.craft,slots(),state.craft);
      var payload={format:"owd-atelier-v2",nom:state.name,type:state.type,cote:state.side,
        prix:state.price,budget:state.price*data.rate,cout:t.spent,
        emplacements:slots(),attributions:state.allocations,proprietes:t.stats,
        fabrication:state.craft, materiaux:ct.items, rigidite:ct.rigidity, poids:ct.weight, poidsConnu:ct.knownWeight,
        fabricationComplete:ct.complete};
      var u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
      var a=el("a");a.href=u;a.download="vetement-owd.json";a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
    });
    var rowViews=[];
    function update() {
      var t=totals(data,slots(),state.allocations), budget=state.price*data.rate, remaining=budget-t.spent;
      var ct=craftTotals(data.craft,slots(),state.craft);
      craftFigures.replaceChildren();
      [["Rigidité",ct.rigidity],["Structure",fmt(ct.structure)+" unités"],["Poids",ct.complete?mass(ct.weight):mass(ct.knownWeight)+" connus"]].forEach(function(v){
        var r=add(craftFigures,"div","oa-craft-summary-row");add(r,"span","",v[0]);add(r,"strong","",v[1]);
      });
      if(!ct.complete)add(craftFigures,"small","oa-muted","Poids incomplet : masses ou quantités à renseigner.");
      stockList.replaceChildren();
      ct.items.forEach(function(r){
        var line=add(stockList,"div","oa-stock-row");add(line,"span","",r.name);add(line,"strong","",r.quantity===null?"?":"×"+fmt(r.quantity));
      });
      budgetOut.textContent=fmt(budget); spentOut.textContent=fmt(t.spent); leftOut.textContent=fmt(remaining);
      leftOut.classList.toggle("oa-over",remaining<0);
      fill.style.width=(budget?Math.min(100,t.spent/budget*100):t.spent?100:0)+"%";
      meter.classList.toggle("oa-over",remaining<0);
      meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax",String(Math.max(budget,1)));
      meter.setAttribute("aria-valuenow",String(Math.min(t.spent,Math.max(budget,1))));
      status.textContent=remaining<0?"Budget dépassé de "+fmt(-remaining)+" points.":remaining===0?"Budget entièrement utilisé.":"Budget restant : "+fmt(remaining)+" points.";
      status.classList.toggle("oa-over",remaining<0); exportBtn.disabled=remaining<0;
      exportBtn.textContent=ct.complete?"Exporter le vêtement (JSON)":"Exporter le brouillon (JSON)";
      statList.replaceChildren();
      var props=Object.keys(data.props).filter(function(n){return t.stats[n]>0;});
      if(!props.length)add(statList,"p","oa-muted","Aucune propriété attribuée.");
      props.forEach(function(n){
        var row=add(statList,"div","oa-stat"); add(row,"span","",n);
        add(row,"strong","", "+"+fmt(t.stats[n])+" "+data.props[n].unit);
      });
      node.querySelectorAll("[data-oa-slot-cost]").forEach(function(e){e.textContent=fmt(t.bySlot[e.dataset.oaSlotCost]||0)+" pts";});
      rowViews.forEach(function(v){
        var n=state.allocations[v.slot][v.prop]||0;
        v.cost.textContent=fmt(cost(data.props[v.prop],v.slot,n))+" pts";
        v.next.textContent="+"+fmt(n===10000?0:cost(data.props[v.prop],v.slot,n+1)-cost(data.props[v.prop],v.slot,n))+" / unité";
      });
      save();
    }
    function configureSide() {
      var spec=inv.clothingTypes[state.type];
      side.replaceChildren(); option(side,"D","Droit");option(side,"G","Gauche");
      if(!spec.single)option(side,"DG","Les deux");
      side.parentElement.hidden=!spec.side; side.disabled=!spec.side;
      if(spec.single&&state.side==="DG")state.side="D"; side.value=state.side;
    }
    function trimSlots() {
      var keep=slots(); Object.keys(state.allocations).forEach(function(k){if(!keep.includes(k))delete state.allocations[k];});
    }
    function renderSlots() {
      trimSlots(); cards.replaceChildren();rowViews=[];
      var availableSlots=slots();if(!availableSlots.includes(selectedPropSlot))selectedPropSlot=availableSlots[0];
      var slotSelect=uiModule(cards,"Emplacements",availableSlots.length+" emplacement"+(availableSlots.length>1?"s":""),"oa-property-slots").body;
      var propSlotRow=add(slotSelect,"div","oa-slot-choices");
      availableSlots.forEach(function(slot){
        var b=button(propSlotRow,"",function(){selectedPropSlot=slot;renderSlots();update();},"oa-btn oa-slot-choice");
        b.setAttribute("aria-pressed",String(slot===selectedPropSlot));add(b,"strong","",labels[slot]||slot);
        var costLabel=add(b,"small","","0 pts");costLabel.dataset.oaSlotCost=slot;
      });
      [selectedPropSlot].forEach(function(slot){
        var row=state.allocations[slot]||(state.allocations[slot]={});
        var propModule=uiModule(cards,"Propriétés — "+(labels[slot]||slot),"0 pts","oa-property-module");
        propModule.header.lastElementChild.dataset.oaSlotCost=slot;
        var body=propModule.body;
        var list=add(body,"div","oa-allocations");
        function renderList() {
          rowViews=rowViews.filter(function(v){return v.slot!==slot;});
          list.replaceChildren();
          Object.keys(row).forEach(function(pname){
            var p=data.props[pname];if(!p)return;
            var line=add(list,"div","oa-allocation");
            var desc=add(line,"div","oa-prop-name");add(desc,"strong","",pname);
            add(desc,"small","","×"+tierNames[factor(p,slot)-4]+" · "+p.unit+" · "+p.base+" pts / palier "+p.step);
            var controls=add(line,"div","oa-counter pc-segs");
            var dec=button(controls,"−",function(){v.value=Math.max(0,Number(v.value)-1);change();},"oa-btn c pc-action");
            dec.setAttribute("aria-label","Réduire "+pname+" "+labels[slot]);
            var v=add(controls,"input","c pc-field");v.type="number";v.min="0";v.max="10000";v.step="1";v.value=row[pname];v.setAttribute("aria-label",pname+" "+labels[slot]);
            function change(){var n=Number(v.value);if(!Number.isFinite(n))n=0;row[pname]=Math.max(0,Math.min(10000,Math.floor(n)));v.value=row[pname];update();}
            v.addEventListener("change",change);
            var inc=button(controls,"+",function(){v.value=Math.min(10000,Number(v.value)+1);change();},"oa-btn c pc-action");
            inc.setAttribute("aria-label","Augmenter "+pname+" "+labels[slot]);
            var cbox=add(line,"div","oa-cost");var c=add(cbox,"strong");var next=add(cbox,"small");
            rowViews.push({slot:slot,prop:pname,cost:c,next:next});
            var remove=button(line,"×",function(){delete row[pname];renderList();populate();update();},"oa-btn oa-remove");
            remove.setAttribute("aria-label","Retirer "+pname+" "+labels[slot]);
          });
          if(!Object.keys(row).length)add(list,"p","oa-muted","Aucune propriété.");
        }
        var choose=add(body,"div","oa-add");
        var picker=add(choose,"select");picker.setAttribute("aria-label","Propriété à ajouter : "+labels[slot]);
        var plus=button(choose,"Ajouter",function(){
          var n=picker.value;if(!data.props[n]||Object.hasOwn(row,n))return;
          row[n]=1;renderList();populate();update();
        },"oa-btn oa-primary");
        function populate(){
          picker.replaceChildren(); option(picker,"","Choisir une propriété");
          groups.forEach(function(group){
            var available=Object.keys(data.props).filter(function(n){return data.props[n].group===group&&!Object.hasOwn(row,n);});
            if(!available.length)return;
            var og=add(picker,"optgroup");og.label=group;
            available.forEach(function(n){var p=data.props[n];option(og,n,n+" · ×"+tierNames[factor(p,slot)-4]);});
          });
          plus.disabled=true;
        }
        picker.addEventListener("change",function(){plus.disabled=!picker.value;});
        renderList();populate();
      });
    }
    var craftUI=mountCraft(fabrication,data.craft,state,slots,update);
    function refreshType(){state.craft=normalizeCraft(data.craft,slots(),state.craft);renderSlots();craftUI.render();update();}
    type.addEventListener("change",function(){state.type=type.value;configureSide();refreshType();});
    side.addEventListener("change",function(){state.side=side.value;refreshType();});
    price.addEventListener("input",function(){var n=Number(price.value);if(!Number.isFinite(n))return;state.price=Math.max(0,Math.min(10000000,Math.floor(n)));update();});
    price.addEventListener("change",function(){price.value=state.price;});
    configureSide();renderSlots();craftUI.render();update();
  }
  function readTables(page) {
    return Array.from(page.querySelectorAll("table")).map(function(t){
      return Array.from(t.rows).map(function(r){return Array.from(r.cells).map(function(c){return c.textContent.trim();});});
    });
  }
  function mountBareme(node,data) {
    var families=chartFamilies(data), selectedByFamily=Object.create(null);
    node.replaceChildren(); node.classList.add("oa-bareme");
    var mainTabs=add(node,"div","oa-chart-tabs"); mainTabs.setAttribute("role","tablist");
    mainTabs.setAttribute("aria-label","Familles de propriétés");
    var familyPanel=add(node,"section","oa-chart-panel"); familyPanel.id="oa-family-panel";familyPanel.setAttribute("role","tabpanel");
    var subTabs=add(familyPanel,"div","oa-chart-subtabs");subTabs.setAttribute("role","tablist");
    subTabs.setAttribute("aria-label","Propriétés de la famille");
    var panel=add(familyPanel,"section","oa-chart-content"); panel.id="oa-property-panel";
    var tabButtons=[], subButtons=[];
    function tab(parent,text,id,control,fn) {
      var b=button(parent,text,fn,"oa-chart-tab");
      b.id=id;b.setAttribute("role","tab");b.setAttribute("aria-controls",control);
      return b;
    }
    function active(list,selected) {
      list.forEach(function (b,i){b.setAttribute("aria-selected",String(i===selected));b.tabIndex=i===selected?0:-1;});
    }
    function keys(container,list) {
      container.addEventListener("keydown",function(e){
        var tabs=list(),index=tabs.indexOf(e.target),next=index;
        if(index<0)return;
        if(e.key==="ArrowRight")next=(index+1)%tabs.length;
        else if(e.key==="ArrowLeft")next=(index+tabs.length-1)%tabs.length;
        else if(e.key==="Home")next=0;
        else if(e.key==="End")next=tabs.length-1;
        else return;
        e.preventDefault();tabs[next].click();tabs[next].focus();
      });
    }
    keys(mainTabs,function(){return tabButtons;});
    keys(subTabs,function(){return subButtons;});
    function showProperty(familyIndex,propIndex) {
      var family=families[familyIndex], name=family.props[propIndex],prop=data.props[name];
      selectedByFamily[familyIndex]=propIndex;
      active(subButtons,propIndex);
      if(subButtons.length){panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",subButtons[propIndex].id);}
      else {panel.removeAttribute("role");panel.removeAttribute("aria-labelledby");}
      panel.replaceChildren();
      var top=add(panel,"div","oa-chart-top");
      add(top,"h2","oa-chart-title",name);
      var metrics=add(top,"div","oa-chart-metrics");
      var base=add(metrics,"div","oa-chart-metric");add(base,"span","","Coût initial");add(base,"strong","",fmt(prop.base)+" pts / "+prop.unit);
      var step=add(metrics,"div","oa-chart-metric");add(step,"span","","Augmentation du coût");add(step,"strong","",prop.step===1?"Chaque unité":"Toutes les "+prop.step+" unités");
      var chart=add(panel,"div","oa-rect-chart");chart.setAttribute("role","group");
      chart.setAttribute("aria-label","Coefficients par emplacement : "+name);
      var axis=add(chart,"div","oa-chart-axis oa-chart-grid");
      add(axis,"span","oa-chart-axis-label","Emplacement");
      var ticks=add(axis,"div","oa-chart-ticks");
      ["0","0,4","0,8","1,2","1,6"].forEach(function(v,i){
        var tick=add(ticks,"span","",v);tick.style.left=(i*25)+"%";
      });
      add(axis,"span","oa-chart-axis-value","Coeff.");
      chartRows(prop).forEach(function(row){
        var line=add(chart,"div","oa-chart-row oa-chart-grid");
        line.dataset.slot=row.slot;line.dataset.coefficient=row.coefficient;
        add(line,"span","oa-chart-label",row.label);
        var track=add(line,"div","oa-chart-track");track.setAttribute("aria-hidden","true");
        var rect=add(track,"div","oa-chart-rect");rect.style.width=row.percent+"%";
        add(track,"div","oa-chart-neutral");
        add(line,"strong","oa-chart-value","×"+row.coefficient);
      });
      var legend=add(panel,"div","oa-chart-legend");
      add(legend,"span","oa-chart-legend-note","Plus la barre est courte, moins la propriété coûte cher.");
      var ref=add(legend,"span","oa-chart-ref");add(ref,"i");add(ref,"span","","Référence ×1,0");
    }
    function showFamily(index) {
      active(tabButtons,index);familyPanel.setAttribute("aria-labelledby",tabButtons[index].id);
      var family=families[index];
      subTabs.replaceChildren();subButtons=[];
      subTabs.hidden=family.props.length<=1;
      if(family.props.length>1)family.props.forEach(function(name,i){
        var suffix=name.slice(family.label.length).trim()||name;
        var caption=suffix.charAt(0).toUpperCase()+suffix.slice(1);
        subButtons.push(tab(subTabs,caption,"oa-subtab-"+i,"oa-property-panel",function(){showProperty(index,i);}));
      });
      showProperty(index,selectedByFamily[index]||0);
    }
    families.forEach(function(f,i){
      tabButtons.push(tab(mainTabs,f.label,"oa-family-tab-"+i,"oa-family-panel",function(){showFamily(i);}));
    });
    showFamily(0);
    // Garder le tableau d'origine disponible pour l'audit et la lecture sans
    // JavaScript ; le générateur continue à lire ses cellules, même repliées.
    var matrix=Array.from(document.querySelectorAll("table")).find(function(t){
      return t.rows[0]&&Array.from(t.rows[0].cells).map(function(c){return c.textContent.trim();}).join("|")===tableHeads.join("|");
    });
    if(matrix && !matrix.closest(".oa-reference-table")){
      var target=matrix.closest(".md-typeset__scrollwrap")||matrix.closest(".md-typeset__table")||matrix;
      var details=el("details","oa-reference-table");add(details,"summary","","Afficher le tableau complet des 47 propriétés");
      target.parentNode.insertBefore(details,target);details.appendChild(target);
    }
  }
  async function init() {
    var bar=document.getElementById("owd-bareme");
    if(bar&&!bar.dataset.oaMounted){
      bar.dataset.oaMounted="1";
      try { mountBareme(bar,parseTables(readTables(document))); }
      catch(error){bar.replaceChildren();add(bar,"p","oa-over","Diagrammes indisponibles : "+error.message);}
    }
    var node=document.getElementById("owd-atelier");
    if(!node||node.dataset.oaMounted)return;node.dataset.oaMounted="1";
    try {
      if(!root.OwdInventoryData)throw Error("Types de vêtements indisponibles.");
      var res=await fetch(docUrl,{cache:"no-cache"});if(!res.ok)throw Error("Barème inaccessible ("+res.status+").");
      var page=new DOMParser().parseFromString(await res.text(),"text/html");
      var data=parseTables(readTables(page));
      if(node.isConnected)mount(node,data,root.OwdInventoryData);
    }catch(error){if(node.isConnected){node.replaceChildren();add(node,"p","oa-over","Impossible de charger l'Atelier : "+error.message);var link=add(node,"a","","Consulter le barème");link.href=docUrl;}}
  }
  if(typeof document$!=="undefined")document$.subscribe(init);
  else if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
  else init();
})(typeof window!=="undefined"?window:globalThis);
