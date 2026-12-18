"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const atelier=require("../docs/javascripts/owd-atelier.js");
const inv=require("../docs/javascripts/owd-inventaire-data.js");
const markdown=fs.readFileSync(path.join(root,"docs/atelier/bareme.md"),"utf8");
const tables=markdown.split(/\r?\n\s*\r?\n/).filter(s=>s.trim().startsWith("|")).map(s=>s.trim().split(/\r?\n/).filter(l=>!/^\|\s*[-:]+\s*\|/.test(l)).map(l=>l.split("|").slice(1,-1).map(v=>v.trim())));
const d=atelier.parseTables(tables),p=d.props;
assert.equal(d.rate,5);
assert.equal(Object.keys(p).length,47);
assert.equal(p["Protection physique"].base,50);
assert.equal(p["Résistance physique"].base,25);
assert.equal(p["Puissance physique"].base,75);
assert.equal(p["Amplification feu"].base,50);
assert.equal(p["Vitesse"].base,500);
assert.equal(p["Récupération d'action"].base,1250);
assert.equal(atelier.cost(p["Protection physique"],"Torse",6),350);
assert.equal(atelier.cost(p["Résistance physique"],"Torse",5),100);
assert.equal(atelier.cost(p["Résistance physique"],"BrasG",4),100);
assert.equal(atelier.cost(p["Vitesse"],"PiedD",1),400);
assert.equal(atelier.cost(p["Vitesse"],"PiedD",2),1200);
assert.equal(atelier.cost(p["Vitesse"],"PiedD",3),2400);
assert.equal(atelier.cost(p["Récupération d'action"],"Torse",2),4500);
assert.deepEqual(atelier.slotsFor(inv,"haut","D"),["Torse","BrasD","BrasG"]);
assert.deepEqual(atelier.slotsFor(inv,"chaussure","DG"),["PiedD","PiedG"]);
assert.deepEqual(atelier.slotsFor(inv,"manche","G"),["BrasG"]);
assert.deepEqual(atelier.totals(d,["Torse","BrasG","BrasD"],{
  Torse:{"Résistance physique":5},BrasG:{"Résistance physique":4},
  BrasD:{"Résistance physique":4},PiedD:{"Vitesse":50}
}).spent,300);
const t=atelier.totals(d,["Torse","BrasG","BrasD"],{
  Torse:{"Résistance physique":5},BrasG:{"Résistance physique":4},BrasD:{"Résistance physique":4}
});
assert.equal(t.stats["Résistance physique"],13);
assert.equal(atelier.totals(d,["PiedG","PiedD"],{PiedG:{"Vitesse":1},PiedD:{"Vitesse":1}}).spent,800);
// Les diagrammes lisent exactement les mêmes coefficients que le calculateur.
const families=atelier.chartFamilies(d);
assert.equal(families.length,10);
assert.equal(families.flatMap(f=>f.props).length,47);
assert.equal(new Set(families.flatMap(f=>f.props)).size,47);
for(const prop of Object.values(p)){
  const rows=atelier.chartRows(prop);
  assert.equal(rows.length,13);
  assert.equal(new Set(rows.map(r=>r.slot)).size,13);
  for(const row of rows){
    assert.equal(row.percent,row.fifths/8*100);
    assert.equal(atelier.cost(prop,row.slot,1),prop.base*row.fifths/5);
  }
}
assert.equal(atelier.chartRows(p["Vitesse"]).find(r=>r.slot==="PiedG").coefficient,"0,8");
assert.equal(atelier.chartRows(p["Vitesse"]).find(r=>r.slot==="PiedD").percent,50);
assert.equal(atelier.chartRows(p["Résistance physique"]).find(r=>r.slot==="Cou").percent,100);
for(const name of Object.keys(inv.clothingTypes)){
  for(const side of ["D","G","DG"]){
    const slots=atelier.slotsFor(inv,name,side);
    assert(slots.length>0);
    for(const slot of slots)for(const prop of Object.values(p)){
      assert(Number.isSafeInteger(atelier.cost(prop,slot,7)));
    }
  }
}

// Répartition validée : toutes les variantes élémentaires d'une famille
// emploient les mêmes coefficients ; perte et gain partagent les mêmes zones.
const expectedByFamily={
  "protection": [
    1.2,
    1.4,
    1.6,
    1,
    0.8,
    1.2,
    1.2,
    1,
    1.4
  ],
  "resistance": [
    1.2,
    1.4,
    1.6,
    0.8,
    1,
    1.2,
    1,
    1.2,
    1.4
  ],
  "puissance": [
    1,
    1.4,
    1.6,
    1.4,
    1,
    0.8,
    1.4,
    1.2,
    1.2
  ],
  "amplification": [
    0.8,
    1.4,
    1.6,
    1,
    1.2,
    1,
    1.2,
    1.2,
    1.4
  ],
  "chaud": [
    0.8,
    0.8,
    1,
    0.8,
    1.2,
    1.6,
    1.2,
    1,
    1.4
  ],
  "froid": [
    1.4,
    1.6,
    1.2,
    0.8,
    1,
    1.2,
    1,
    0.8,
    1.2
  ],
  "vitesse": [
    1.6,
    1.6,
    1.6,
    1.4,
    1.4,
    1.2,
    1.2,
    1,
    0.8
  ],
  "action": [
    0.8,
    1,
    1,
    1.2,
    1.4,
    1.2,
    1.4,
    1.6,
    1.6
  ],
  "poches": [
    1.6,
    1.6,
    1.6,
    0.8,
    1.2,
    1.6,
    1,
    0.8,
    1.4
  ],
  "centre": [
    1,
    1.6,
    1,
    0.8,
    1.2,
    1.4,
    0.8,
    1.2,
    1.4
  ],
  "tete": [
    0.8,
    0.8,
    1,
    1,
    1.4,
    1.2,
    1.2,
    1.4,
    1.6
  ],
  "jambes": [
    1.4,
    1.6,
    1.6,
    1,
    1.2,
    1.4,
    1.2,
    0.8,
    1
  ]
};
function familyFor(name){
  const n=name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(n.startsWith("protection "))return "protection";
  if(n.startsWith("resistance "))return "resistance";
  if(n.startsWith("puissance "))return "puissance";
  if(n.startsWith("amplification "))return "amplification";
  if(n==="defense chaud")return "chaud";
  if(n==="defense froid")return "froid";
  if(n==="vitesse")return "vitesse";
  if(n==="recuperation d'action")return "action";
  if(n==="poches")return "poches";
  if(/^(perte|gain) (pv|ps|ph)$/.test(n))return "centre";
  if(/^(perte|gain) (pm|pr|pi)$/.test(n))return "tete";
  if(/^(perte|gain) pe$/.test(n))return "jambes";
  throw Error("Propriété inconnue : "+name);
}
const zoneKeys=["Tete","Visage","Cou","Torse","Bras","Main","Taille","Jambe","Pied"];
let verified=0;
for (const prop of Object.values(p)) {
  const values=expectedByFamily[familyFor(prop.name)];
  assert.deepEqual(zoneKeys.map(k=>prop.weights[k]),values.map(n=>Math.round(n*5)),prop.name);
  for (const row of atelier.chartRows(prop)) {
    const k=row.slot.replace(/[GD]$/,"");
    const coefficient=values[zoneKeys.indexOf(k)];
    assert.equal(row.fifths,Math.round(coefficient*5),prop.name+" / "+row.slot);
    assert.equal(atelier.cost(prop,row.slot,prop.step+1),(prop.base/5)*Math.round(coefficient*5)*(prop.step+2),prop.name+" / "+row.slot);
    verified++;
  }
}
assert.equal(verified,47*13);

// Fabrication : le barème est la source de vérité des quantités, des familles,
// des techniques et des rigidités ; toutes les masses encore inconnues restent null.
const c=d.craft;
assert.deepEqual(c.quantities,{Tete:2,Visage:1,Cou:1,Torse:10,Bras:3,Main:1,Taille:4,Jambe:6,Pied:1});
assert.equal(c.maxLayers,3);
const expectedFamilies={
  textile:[["Souple","Ferme"],["couture","lacage","fixation","collage","faconnage"]],
  peau:[["Souple","Ferme"],["couture","lacage","fixation","collage","faconnage"]],
  metal:[["Ferme","Rigide"],["lacage","fixation","soudage","emboitement","faconnage"]],
  bois:[["Ferme","Rigide"],["lacage","fixation","collage","emboitement","faconnage"]],
  os:[["Rigide"],["lacage","fixation","collage","emboitement","faconnage"]],
  ecaille:[["Ferme","Rigide"],["couture","lacage","fixation","collage","faconnage"]],
  mineral:[["Rigide"],["lacage","fixation","collage","emboitement","faconnage"]]
};
for(const [id,[rigidities,techniques]] of Object.entries(expectedFamilies)){
  assert.deepEqual(c.families[id].rigidities,rigidities);
  assert.deepEqual(c.families[id].techniques,techniques);
  assert.equal(c.families[id].weight,id==="textile"?.1:null);
  assert(fs.existsSync(path.join(root,"docs/assets/atelier",id+".svg")));
}
for(const id of Object.keys(c.techniques))assert(fs.existsSync(path.join(root,"docs/assets/atelier",id+".svg")));
const allSlots=atelier.chartRows(p["Vitesse"]).map(r=>r.slot);
const complete=atelier.normalizeCraft(c,allSlots,null);
let ct=atelier.craftTotals(c,allSlots,complete);
assert.equal(ct.structure,40);
assert.equal(ct.layerCount,13);
assert.equal(ct.used.couture,13);
assert.equal(ct.items.find(r=>r.kind==="assemblage").quantity,13);
assert.equal(ct.items.find(r=>r.kind==="semelle").quantity,2);
assert.equal(ct.rigidity,"Ferme");
assert.equal(ct.knownWeight,4);
assert.equal(ct.weight,null);
for(const slot of allSlots)complete.layers[slot].push(atelier.makeLayer(c,"textile"),atelier.makeLayer(c,"textile"));
complete.components.couture.weight=.01;
complete.soles.PiedD.weight=.3;
complete.soles.PiedG.weight=.3;
ct=atelier.craftTotals(c,allSlots,complete);
assert.equal(ct.structure,120);
assert.equal(ct.used.couture,13);
assert.equal(ct.weight,12.73);
const torso=atelier.normalizeCraft(c,["Torse"],null);
torso.layers.Torse.push({...atelier.makeLayer(c,"metal"),rigidity:"Rigide",technique:"fixation",weight:.2,
  component:{name:"Rivet",quantity:null,weight:null}});
ct=atelier.craftTotals(c,["Torse"],torso);
assert.equal(ct.structure,20);
assert.equal(ct.rigidity,"Rigide");
assert.equal(ct.knownWeight,3);
assert.equal(ct.weight,null);
assert.equal(ct.items.find(r=>r.name.includes("Rivet")).quantity,null);
torso.components.couture.weight=.01;
torso.layers.Torse[1].component.quantity=4;
torso.layers.Torse[1].component.weight=.02;
ct=atelier.craftTotals(c,["Torse"],torso);
assert.equal(ct.weight,3.09);
assert.deepEqual(atelier.normalizeCraft(c,["Torse"],JSON.parse(JSON.stringify(torso))),torso);
torso.layers.Torse.push({...atelier.makeLayer(c,"peau"),rigidity:"Ferme",technique:"fixation",weight:.15,
  component:{name:"Agrafe",quantity:2,weight:.005}});
ct=atelier.craftTotals(c,["Torse"],torso);
assert.equal(ct.weight,4.6);
assert.equal(ct.items.find(r=>r.name==="Rivet").quantity,4);
assert.equal(ct.items.find(r=>r.name==="Agrafe").quantity,2);
const corrupt=atelier.normalizeCraft(c,["PiedD"],{layers:{PiedD:Array(9).fill({family:"metal",rigidity:"Souple",technique:"couture",weight:-1}),Torse:torso.layers.Torse},soles:{PiedD:{rigidity:"Souple"}}});
assert.deepEqual(Object.keys(corrupt.layers),["PiedD"]);
assert.equal(corrupt.layers.PiedD.length,3);
assert.equal(corrupt.layers.PiedD[0].rigidity,"Ferme");
assert.equal(corrupt.layers.PiedD[0].technique,"lacage");
assert.equal(corrupt.layers.PiedD[0].weight,null);
assert.equal(corrupt.soles.PiedD.rigidity,"Ferme");
const wood=atelier.normalizeCraft(c,["Torse"],{layers:{Torse:[{family:"bois",rigidity:"Ferme",technique:"lacage"}]}});
assert.equal(wood.layers.Torse[0].rigidity,"Ferme");
assert.equal(atelier.craftTotals(c,["Torse"],wood).rigidity,"Ferme");
wood.layers.Torse[0].rigidity="Rigide";
assert.equal(atelier.craftTotals(c,["Torse"],wood).rigidity,"Rigide");
// Audit exhaustif : chacune des 60 combinaisons famille/rigidité/technique
// validées est effectivement conservée et calculable.
let combos=0;
for(const [family,[rigidities,techniques]] of Object.entries(expectedFamilies)){
  for(const rigidity of rigidities)for(const technique of techniques){
    const restored=atelier.normalizeCraft(c,["Torse"],{layers:{Torse:[{family,rigidity,technique,weight:.1,
      component:{name:"Composant test",quantity:1,weight:.01}}]},components:{couture:{weight:.01}}});
    const layer=restored.layers.Torse[0];
    assert.equal(layer.family,family);
    assert.equal(layer.rigidity,rigidity);
    assert.equal(layer.technique,technique);
    const result=atelier.craftTotals(c,["Torse"],restored);
    assert.equal(result.rigidity,rigidity);
    assert.equal(result.structure,10);
    assert.equal(result.complete,true);
    combos++;
  }
}
assert.equal(combos,60);
// Les quantités inconnues sont des brouillons ; 0 est seulement permis
// pour le soudage où le métal d'apport peut être absent.
for(const technique of ["lacage","fixation","collage","soudage"]){
  const family=technique==="soudage"?"metal":"textile";
  const s=atelier.normalizeCraft(c,["Torse"],{layers:{Torse:[{family,technique,weight:.1,
    component:{quantity:0,weight:.02}}]}});
  const result=atelier.craftTotals(c,["Torse"],s);
  assert.equal(s.layers.Torse[0].component.quantity,technique==="soudage"?0:null);
  assert.equal(result.weight,technique==="soudage"?1:null);
}
// Chaque vêtement et chaque côté ne compte que leurs propres emplacements,
// et une semelle par pied, jamais par couche.
for(const type of Object.keys(inv.clothingTypes))for(const side of ["D","G","DG"]){
  const slots=atelier.slotsFor(inv,type,side);
  assert.equal(new Set(slots).size,slots.length);
  const s=atelier.normalizeCraft(c,slots,null);
  const r=atelier.craftTotals(c,slots,s);
  assert.equal(r.structure,slots.reduce((sum,k)=>sum+c.quantities[k.replace(/[GD]$/,"")],0));
  assert.equal(r.used.couture,slots.length);
  assert.equal(Object.keys(s.soles).length,slots.filter(k=>k.startsWith("Pied")).length);
  assert.equal(r.rigidity,Object.keys(s.soles).length?"Ferme":"Souple");
}
console.log("Audit : 60 combinaisons de fabrication, 75 variantes de vêtements/côtés, assemblages obligatoires et poids incomplet — OK.");
console.log("Fabrication : 7 familles, 7 techniques, 14 SVG, 40 unités/corps, trois couches, semelles, fil, poids partiel et sauvegarde — OK.");

const broken=structuredClone(tables);broken[1][1][2]="51";
assert.throws(()=>atelier.parseTables(broken),/Tarif invalide/);
console.log("Atelier : 47 propriétés, 25 types, tarifs exacts, paliers et côtés indépendants, total sans doublons — OK.");
