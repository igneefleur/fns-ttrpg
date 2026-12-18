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
    return { rate:rate, props:props };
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
    chartRows:chartRows, chartFamilies:chartFamilies };
  if (typeof module === "object" && module.exports) module.exports=api;
  if (typeof document === "undefined") return;
  var scriptUrl=document.currentScript && document.currentScript.src;
  var docUrl=new URL("../atelier/bareme/",scriptUrl || location.href).href;
  var storeKey="owd-atelier-v1";
  var stored = null;
  function el(tag, cls, value) {
    var e=document.createElement(tag); if (cls) e.className=cls;
    if (value !== undefined) e.textContent=value; return e;
  }
  function add(parent,tag,cls,value) { var e=el(tag,cls,value); parent.appendChild(e); return e; }
  function button(parent,text,fn,cls) {
    var b=add(parent,"button",cls||"oa-btn",text); b.type="button"; b.addEventListener("click",fn); return b;
  }
  function input(parent,type,label,value) {
    var wrap=add(parent,"label","oa-field"); add(wrap,"span","",label);
    var e=add(wrap,"input"); e.type=type; e.value=value; return e;
  }
  function select(parent,label) {
    var wrap=add(parent,"label","oa-field"); add(wrap,"span","",label); return add(wrap,"select");
  }
  function option(s,key,name) { var o=add(s,"option","",name); o.value=key; return o; }
  function fmt(n) { return Number(n).toLocaleString("fr-FR"); }
  function mount(node,data,inv) {
    var state={name:"", type:"haut", side:"D", price:100, allocations:{}};
    try { stored=JSON.parse(localStorage.getItem(storeKey)); } catch (_) {}
    if (stored && stored.schema===1 && inv.clothingTypes[stored.type]) {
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
    function save() { try { localStorage.setItem(storeKey,JSON.stringify(Object.assign({schema:1},state))); } catch (_) {} }
    function slots() { return slotsFor(inv,state.type,state.side); }
    node.replaceChildren(); node.classList.add("oa");
    var toolbar=add(node,"div","oa-toolbar");
    var name=input(toolbar,"text","Nom du vêtement",state.name); name.maxLength=200;
    name.placeholder="Nom libre"; name.addEventListener("input",function(){state.name=name.value;save();});
    var type=select(toolbar,"Type de vêtement");
    Object.keys(inv.clothingTypes).forEach(function(k){option(type,k,inv.clothingTypes[k].label);});
    type.value=state.type;
    var side=select(toolbar,"Côté");
    var price=input(toolbar,"number","Prix d'achat (argent)",state.price);
    price.min="0"; price.max="10000000"; price.step="1";
    var doc=add(toolbar,"a","oa-btn oa-link","Barème"); doc.href=docUrl;
    var reset=button(toolbar,"Réinitialiser",function(){
      if(Object.values(state.allocations).some(function(r){return Object.values(r).some(Boolean);}) &&
          !root.confirm("Effacer les propriétés de ce vêtement ?"))return;
      state.allocations={}; renderSlots(); update();
    });
    var layout=add(node,"div","oa-layout");
    var cards=add(layout,"div","oa-slots");
    var summary=add(layout,"aside","oa-summary");
    add(summary,"h2","","Budget");
    var figures=add(summary,"div","oa-figures");
    function figure(label) { var box=add(figures,"div","oa-figure");add(box,"span","",label);return add(box,"strong","","0"); }
    var budgetOut=figure("Disponible"),spentOut=figure("Utilisé"), leftOut=figure("Restant");
    var meter=add(summary,"div","oa-meter"); meter.setAttribute("role","progressbar");meter.setAttribute("aria-label","Budget utilisé");
    var fill=add(meter,"div");
    var status=add(summary,"p","oa-status");status.setAttribute("aria-live","polite");
    add(summary,"h2","","Propriétés finales");
    var statList=add(summary,"div","oa-stat-list");
    var copy=button(summary,"Copier le récapitulatif",function(){
      var t=totals(data,slots(),state.allocations);
      var text=[state.name||inv.clothingTypes[state.type].label,inv.clothingTypes[state.type].label,
        "Prix : "+state.price+" argent","Coût : "+t.spent+" / "+state.price*data.rate+" points"];
      Object.keys(t.stats).forEach(function(n){text.push(n+" : "+t.stats[n]+" "+data.props[n].unit);});
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text.join("\n")).then(function(){copy.textContent="Copié";},function(){root.prompt("Copier le récapitulatif",text.join("\n"));});
      else root.prompt("Copier le récapitulatif",text.join("\n"));
    },"oa-btn oa-primary");
    var exportBtn=button(summary,"Exporter le vêtement (JSON)",function(){
      var t=totals(data,slots(),state.allocations);
      if (t.spent>state.price*data.rate) return;
      var payload={format:"owd-atelier-v1",nom:state.name,type:state.type,cote:state.side,
        prix:state.price,budget:state.price*data.rate,cout:t.spent,
        emplacements:slots(),attributions:state.allocations,proprietes:t.stats};
      var u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
      var a=el("a");a.href=u;a.download="vetement-owd.json";a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
    });
    var rowViews=[];
    function update() {
      var t=totals(data,slots(),state.allocations), budget=state.price*data.rate, remaining=budget-t.spent;
      budgetOut.textContent=fmt(budget); spentOut.textContent=fmt(t.spent); leftOut.textContent=fmt(remaining);
      leftOut.classList.toggle("oa-over",remaining<0);
      fill.style.width=(budget?Math.min(100,t.spent/budget*100):t.spent?100:0)+"%";
      meter.classList.toggle("oa-over",remaining<0);
      meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax",String(Math.max(budget,1)));
      meter.setAttribute("aria-valuenow",String(Math.min(t.spent,Math.max(budget,1))));
      status.textContent=remaining<0?"Budget dépassé de "+fmt(-remaining)+" points.":remaining===0?"Budget entièrement utilisé.":"Budget restant : "+fmt(remaining)+" points.";
      status.classList.toggle("oa-over",remaining<0); exportBtn.disabled=remaining<0;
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
      slots().forEach(function(slot){
        var row=state.allocations[slot]||(state.allocations[slot]={});
        var card=add(cards,"section","oa-card");
        var bar=add(card,"header","oa-card-head"); add(bar,"h2","",labels[slot]||slot);
        var slotCost=add(bar,"strong","","0 pts");slotCost.dataset.oaSlotCost=slot;
        var body=add(card,"div","oa-card-body");
        var list=add(body,"div","oa-allocations");
        function renderList() {
          rowViews=rowViews.filter(function(v){return v.slot!==slot;});
          list.replaceChildren();
          Object.keys(row).forEach(function(pname){
            var p=data.props[pname];if(!p)return;
            var line=add(list,"div","oa-allocation");
            var desc=add(line,"div","oa-prop-name");add(desc,"strong","",pname);
            add(desc,"small","","×"+tierNames[factor(p,slot)-4]+" · "+p.unit+" · "+p.base+" pts / palier "+p.step);
            var controls=add(line,"div","oa-counter");
            var dec=button(controls,"−",function(){v.value=Math.max(0,Number(v.value)-1);change();},"oa-btn");
            dec.setAttribute("aria-label","Réduire "+pname+" "+labels[slot]);
            var v=add(controls,"input");v.type="number";v.min="0";v.max="10000";v.step="1";v.value=row[pname];v.setAttribute("aria-label",pname+" "+labels[slot]);
            function change(){var n=Number(v.value);if(!Number.isFinite(n))n=0;row[pname]=Math.max(0,Math.min(10000,Math.floor(n)));v.value=row[pname];update();}
            v.addEventListener("change",change);
            var inc=button(controls,"+",function(){v.value=Math.min(10000,Number(v.value)+1);change();},"oa-btn");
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
    type.addEventListener("change",function(){state.type=type.value;configureSide();renderSlots();update();});
    side.addEventListener("change",function(){state.side=side.value;renderSlots();update();});
    price.addEventListener("input",function(){var n=Number(price.value);if(!Number.isFinite(n))return;state.price=Math.max(0,Math.min(10000000,Math.floor(n)));update();});
    price.addEventListener("change",function(){price.value=state.price;});
    configureSide();renderSlots();update();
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
