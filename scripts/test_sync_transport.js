'use strict';
// Deterministic clock and Roll20 fetches: test transport, not latency of a live campaign.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../docs/javascripts/owd-sync.js').Transport;
assert.deepEqual(T.cadence,{character:2000,world:12000,presence:12000,save:400,retry:12000,presenceExpiry:36000,readTimeout:36000});
const bridge=fs.readFileSync('extension/firefox/beta/roll20-page.js','utf8');
assert.equal(bridge,fs.readFileSync('extension/firefox/stable/roll20-page.js','utf8'));
assert.equal(fs.readFileSync('docs/javascripts/owd-sync.js','utf8'),fs.readFileSync('extension/firefox/sync-engine.js','utf8'));
let now=100000,nextTimer=0,timers=new Map(),fetches=[],messages=[];
let attrs={owd_monde_base:{current:'history',max:''},owd_presence:{current:'a',max:''}};
const clock={now:()=>now},ch={id:'world',attribs:{fetch(req){fetches.push(req);}}};
const ctx={Transport:T,cadence:T.cadence,RESYNC_MIN:T.cadence.character,Date:clock,Math,Object,JSON,
 campId:ch.id,resyncJobs:{},srcFrames:[],srcIds:[],readSubscriptions:new WeakMap(),inventoryFrames:new WeakMap(),
 presenceLocal:{},presenceRead:()=>[],menage(){},readAll:()=>JSON.parse(JSON.stringify(attrs)),
 donneesMondeDepuisAttrs(a){return {owd_monde_base:a.owd_monde_base};},
 inventoryAccess:()=>true,etatAttributs:()=>'sur',reply:(e,m)=>messages.push({source:e.source,...m}),
 setTimeout(fn,delay){const id=++nextTimer;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)};
vm.createContext(ctx);
vm.runInContext(bridge.slice(bridge.indexOf('  var readRevisions='),bridge.indexOf('  // Toutes les frames')),ctx);
function advance(ms){const target=now+ms;while(true){const next=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=target;}
const a=new T.Client(),b=new T.Client();
const ask=(source,client,force=false,id)=>ctx.demandeLectureMonde({source},client.request({forceRead:force,requestId:id}),ch);
const result=(source,client)=>{const m=messages.filter(x=>x.source===source).at(-1);return {message:m,...client.receive(m)};};
ask('a',a);ask('b',b);assert.equal(fetches.length,1);fetches[0].success();
assert.equal(result('a',a).changed,true);assert.equal(result('b',b).changed,true);
const first=a.revision;
advance(2000);ask('a',a);ask('b',b);assert.equal(fetches.length,1);
assert.equal(result('a',a).changed,false);assert.equal(result('b',b).message.attrs,undefined);
attrs.owd_presence.current='b';advance(10000);ask('a',a);ask('b',b);assert.equal(fetches.length,2);fetches[1].success();
assert.equal(result('a',a).message.revision,first);assert.equal(result('b',b).message.unchanged,true);
advance(2000);attrs.owd_monde_base.current='new';ask('a',a,true,'force');assert.equal(fetches.length,3);fetches[2].success();
const forced=result('a',a);assert.equal(forced.changed,true);assert.equal(forced.message.requestId,'force');
advance(12000);ask('b',b);assert.equal(fetches.length,4);advance(1);ask('a',a,true,'during');fetches[3].success();
assert.equal(messages.filter(x=>x.requestId==='during').length,0,'older in-flight read cannot confirm a later request');
advance(1999);assert.equal(fetches.length,5);attrs.owd_monde_base.current='newer';fetches[4].success();
const later=result('a',a);assert.equal(later.message.requestId,'during');assert.equal(later.changed,true);
assert.equal(a.receive({unchanged:true,revision:'unknown'}),null);
a.reset();assert.equal(a.request({}).readRevision,null);
assert.equal(a.receive({attrs}).changed,true);assert.equal(a.receive({attrs:JSON.parse(JSON.stringify(attrs))}).changed,false);
assert.equal(a.receive({attrs:{...attrs,owd_presence:{current:'c',max:''}}}).changed,false);
assert.equal(a.receive({attrs:{...attrs,owd_monde_base:{current:'actual',max:''}}}).changed,true);
console.log('OK Transport: cadences, coalescence de lectures Monde, confirmation petite, presence, vraie revision, lecture fraiche pendant une lecture en cours, ancien pont.');

