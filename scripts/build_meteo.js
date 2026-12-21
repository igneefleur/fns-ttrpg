#!/usr/bin/env node
/* Assemblage sans dépendance externe, Node >= 22.13.
 * Le sous-ensemble TypeScript importé n'utilise que des imports/exports nommés.
 * Node retire les types ; les modules sont ensuite enfermés dans une IIFE.
 * --verifie compare le produit servi sans écrire. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {stripTypeScriptTypes}=require('node:module');
const root=path.resolve(__dirname,'..'),base=path.join(root,'src/meteo'),vendor=path.join(base,'vendor/wadjet');
if(!stripTypeScriptTypes)throw new Error('La construction météo demande Node >= 22.13');
const source=JSON.parse(fs.readFileSync(path.join(vendor,'source.json'),'utf8'));
const entries=Object.keys(source.files).sort().map(p=>'vendor/wadjet/'+p).concat('profiles.js','regional.js','icons.js','phenomena.js','index.js');
const ids=new Set(entries.map(p=>p.replace(/\.(ts|js)$/,'')));
function resolve(from,relative){
  const target=path.posix.normalize(path.posix.join(path.posix.dirname(from),relative)).replace(/\.(ts|js)$/,'');
  if(!ids.has(target))throw new Error('Import météo inconnu : '+from+' -> '+relative);
  return target;
}
function transpile(file){
  const id=file.replace(/\.(ts|js)$/,''),raw=fs.readFileSync(path.join(base,file),'utf8').replace(/\r\n/g,'\n');
  if(file.startsWith('vendor/')){
    const expected=source.files[file.slice('vendor/wadjet/'.length)];
    if(crypto.createHash('sha256').update(raw).digest('hex')!==expected)throw new Error('Source Wadjet modifiée : '+file);
  }
  // Les trois constructeurs importés ont chacun une propriété de paramètre.
  // La développer en affectation avant l'effacement évite un compilateur externe.
  const erasable=raw.replace(/constructor\(readonly\s+(\w+)\s*:\s*([^)]*)\)\s*\{/g,(_,name,type)=>'constructor('+name+': '+type+') { this.'+name+' = '+name+';');
  let js=file.endsWith('.ts')?stripTypeScriptTypes(erasable,{mode:'strip'}):raw;
  const names=[];
  js=js.replace(/^import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["'];?\s*$/gm,(_,list,dep)=>{
    const members=list.split(',').map(x=>x.trim()).filter(Boolean).map(x=>x.replace(/\s+as\s+/,': ')).join(', ');
    return 'const { '+members+' } = __require('+JSON.stringify(resolve(id,dep))+');';
  });
  js=js.replace(/^export\s*\{([^}]+)\}\s*from\s*["']([^"']+)["'];?\s*$/gm,(_,list,dep)=>{
    const target=JSON.stringify(resolve(id,dep));
    return list.split(',').map(x=>{const [name,alias]=x.trim().split(/\s+as\s+/);return 'exports.'+(alias||name)+' = __require('+target+').'+name+';';}).join('\n');
  });
  js=js.replace(/^export\s+(const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm,(_,kind,name)=>{names.push(name);return kind+' '+name;});
  js=js.replace(/\brequire\((["'])([^"']+)\1\)/g,(_,q,dep)=>'__require('+JSON.stringify(resolve(id,dep))+')');
  if(/^\s*(import|export)\s/m.test(js))throw new Error('Syntaxe de module non gérée : '+file);
  return JSON.stringify(id)+':function(module,exports,__require){\n'+js+'\n'+names.map(n=>'exports.'+n+'='+n+';').join('\n')+'\n}';
}
const license=fs.readFileSync(path.join(vendor,'LICENSE'),'utf8').replace(/\r\n/g,'\n');
const output='/*! U+13080 Weather / Wadjet — '+source.commit+'\n'+license+'*/\n'+
  '/* Produit par scripts/build_meteo.js ; sources : src/meteo/. */\n'+
  '(function(root){"use strict";\nconst modules={\n'+entries.map(transpile).join(',\n')+'\n},cache={};\n'+
  'function __require(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,__require);return m.exports;}\n'+
  'const api=__require("index");if(typeof module==="object"&&module.exports)module.exports=api;else root.OwdMeteo=api;\n'+
  '})(typeof window!=="undefined"?window:globalThis);\n';
const target=path.join(root,'docs/javascripts/owd-meteo.js');
if(process.argv.includes('--verifie')){
  if(!fs.existsSync(target)||fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==output)throw new Error('owd-meteo.js ne correspond pas aux sources');
  console.log('OK assemblage météo : sources MIT intactes et fichier servi conforme.');
}else{fs.writeFileSync(target,output);console.log('Moteur météo assemblé : '+Buffer.byteLength(output)+' octets.');}
