"use strict";
// GitHub issue approval is bound to the exact issue body. No issue contents are
// interpolated into shell commands. Each accepted proposal is append-only.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process"),zlib=require("node:zlib");
const P=require("../docs/javascripts/owd-propositions-data.js");
const root=path.resolve(__dirname,".."),catalogPath=path.join(root,"docs/data/owd-nouvelle-boutique.json");
const hash=s=>crypto.createHash("sha256").update(s,"utf8").digest("hex");
const marker="<!-- OWD-PROPOSITION-V1 -->";
function requireCondition(test,msg){if(!test)throw Error(msg);}
function approvalMatches(issue,comments){
  return typeof issue.body==="string"&&issue.body.startsWith(marker)&&comments.some(c=>c.user?.login==="github-actions[bot]"&&c.body==="OWD-APPROVAL-V1 "+hash(issue.body));
}
function attachment(body){
  const links=[...body.matchAll(/https:\/\/github\.com\/user-attachments\/files\/\d+\/[A-Za-z0-9._%+-]+\.txt(?=[\s)>\]]|$)/g)].map(m=>m[0]);
  requireCondition(links.length===1,"Joindre exactement un fichier de proposition .txt à l'issue.");
  return links[0];
}
async function download(url){
  for(let i=0;i<5;i++){
    const u=new URL(url);requireCondition(u.protocol==="https:"&&(!u.port||u.port==="443")&&!u.username&&!u.password&&(u.hostname==="github.com"||u.hostname.endsWith(".githubusercontent.com")||u.hostname==="github-production-user-asset-6210df.s3.amazonaws.com"),"Hôte de téléchargement non autorisé.");
    const r=await fetch(u,{redirect:"manual",signal:AbortSignal.timeout(30000)});
    if(r.status>=300&&r.status<400&&r.headers.get("location")){url=new URL(r.headers.get("location"),u).href;continue;}
    requireCondition(r.ok,"Pièce jointe inaccessible (HTTP "+r.status+").");
    const chunks=[];let size=0;for await(const chunk of r.body){size+=chunk.length;requireCondition(size<=6*1024*1024,"Pièce jointe trop volumineuse.");chunks.push(chunk);}return Buffer.concat(chunks).toString("utf8");
  }throw Error("Trop de redirections.");
}
function sanitizeImage(png){
  requireCondition(typeof png==="string"&&png.length<4*1024*1024&&/^[A-Za-z0-9+/]+={0,2}$/.test(png),"Image PNG invalide.");
  const buffer=Buffer.from(png,"base64");
  requireCondition(buffer.length>=24&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"Image PNG invalide.");
  const w=buffer.readUInt32BE(16),h=buffer.readUInt32BE(20);
  requireCondition(w>0&&h>0&&w<=768&&h<=768,"Dimensions de l'image invalides.");
  // Canvas exports 8-bit RGB/RGBA PNG. Validate and rebuild its critical
  // chunks from bounded, inflated scanlines; discard all ancillary metadata.
  let offset=8,header=null,ended=false;const idat=[];
  while(offset+12<=buffer.length){
    const length=buffer.readUInt32BE(offset),end=offset+12+length;
    requireCondition(end<=buffer.length,"Chunk PNG tronqué.");
    const type=buffer.toString("ascii",offset+4,offset+8),value=buffer.subarray(offset+8,end-4);
    requireCondition(zlib.crc32(buffer.subarray(offset+4,end-4))===buffer.readUInt32BE(end-4),"CRC PNG invalide.");
    if(type==="IHDR"){requireCondition(offset===8&&length===13,"En-tête PNG invalide.");header=value;}
    else if(type==="IDAT"){requireCondition(header!==null,"PNG invalide.");idat.push(value);}
    else if(type==="IEND"){requireCondition(length===0&&end===buffer.length,"Fin PNG invalide.");ended=true;break;}
    else requireCondition((type.charCodeAt(0)&32)!==0,"Chunk PNG critique non autorisé.");
    offset=end;
  }
  requireCondition(ended&&header&&idat.length&&header[8]===8&&[2,6].includes(header[9])&&header[10]===0&&header[11]===0&&header[12]===0,"PNG non compatible.");
  const stride=w*(header[9]===6?4:3)+1,expected=stride*h,plain=zlib.inflateSync(Buffer.concat(idat),{maxOutputLength:expected});
  requireCondition(plain.length===expected,"Données PNG incomplètes.");
  for(let i=0;i<plain.length;i+=stride)requireCondition(plain[i]<=4,"Filtre PNG invalide.");
  function chunk(type,value){const name=Buffer.from(type),length=Buffer.alloc(4),crc=Buffer.alloc(4);length.writeUInt32BE(value.length);crc.writeUInt32BE(zlib.crc32(Buffer.concat([name,value])));return Buffer.concat([length,name,value,crc]);}
  return Buffer.concat([buffer.subarray(0,8),chunk("IHDR",header),chunk("IDAT",zlib.deflateSync(plain)),chunk("IEND",Buffer.alloc(0))]);
}
function prepare(proposal,data,craft,number,bodyHash,cleanImage=sanitizeImage){
  requireCondition(Number.isSafeInteger(number)&&number>0,"Numéro d'issue invalide.");
  const found=data.equipements.find(x=>x.propositionIssue===number);
  const slug=String(proposal.metadata?.nom||"item").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,80).replace(/_+$/g,"");
  const baseId=/^[a-z]/.test(slug)?slug:"item_"+(slug||number);
  let id=baseId;while(data.equipements.some(x=>x.id===id))id+="_"+number;
  if(found){
    requireCondition(found.propositionIssue===number&&found.propositionHash===bodyHash,"Cette issue a déjà importé un autre contenu.");
    return {existing:true,item:found};
  }
  const imagePath="assets/objets/propositions/"+number+".png",item=P.makeItem(proposal,craft,id,imagePath);
  item.propositionIssue=number;item.propositionHash=bodyHash;
  const image=cleanImage(proposal.imagePng);
  return {item,image,imagePath,existing:false};
}
function gh(args){return cp.execFileSync("gh",args,{encoding:"utf8",maxBuffer:24*1024*1024});}
async function main(){
  const mode=process.argv[2],report=process.argv[3];
  requireCondition(report&&["prepare","close"].includes(mode),"Utilisation : prepare|close rapport.json");
  if(mode==="close"){
    const done=JSON.parse(fs.readFileSync(report,"utf8"));
    for(const n of done){requireCondition(Number.isSafeInteger(n)&&n>0,"Issue invalide.");gh(["issue","close",String(n),"--comment","Proposition ajoutée à la Nouvelle Boutique OWD beta."]);}
    return;
  }
  const data=JSON.parse(fs.readFileSync(catalogPath,"utf8")),craft=P.makeCraft(P.markdownTables(fs.readFileSync(path.join(root,"docs/atelier/bareme.md"),"utf8")),data);
  const issues=JSON.parse(gh(["issue","list","--state","open","--label","validate item","--limit","1000","--json","number,body"])).sort((a,b)=>a.number-b.number);
  const done=[];
  for(const issue of issues){
    if(!issue.body?.startsWith(marker))continue;
    try{
      const comments=JSON.parse(gh(["api","--paginate","--slurp","repos/igneefleur/fns-ttrpg/issues/"+issue.number+"/comments"])).flat();
      if(!approvalMatches(issue,comments)){console.log("Issue #"+issue.number+": approbation absente ou contenu modifié.");continue;}
      const digest=hash(issue.body),existing=data.equipements.find(e=>e.propositionIssue===issue.number);
      if(existing){requireCondition(existing.propositionHash===digest&&existing.propositionIssue===issue.number,"Issue déjà utilisée.");done.push(issue.number);continue;}
      const proposal=JSON.parse(await download(attachment(issue.body)));
      const result=prepare(proposal,data,craft,issue.number,digest);
      const dest=path.join(root,"docs",result.imagePath);fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,result.image,{flag:"wx"});
      data.equipements.push(result.item);craft.catalogue[result.item.id]=result.item;done.push(issue.number);
      console.log("Issue #"+issue.number+": validée.");
    }catch(error){console.log("Issue #"+issue.number+": refusée : "+error.message);}
  }
  if(done.length)fs.writeFileSync(catalogPath,JSON.stringify(data,null,2)+"\n","utf8");
  fs.writeFileSync(report,JSON.stringify(done),"utf8");
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={hash,approvalMatches,attachment,prepare,sanitizeImage};
