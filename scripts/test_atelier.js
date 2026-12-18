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
assert.equal(atelier.cost(p["Protection physique"],"Torse",6),280);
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
const broken=structuredClone(tables);broken[1][1][2]="51";
assert.throws(()=>atelier.parseTables(broken),/Tarif invalide/);
console.log("Atelier : 47 propriétés, 25 types, tarifs exacts, paliers et côtés indépendants, total sans doublons — OK.");
