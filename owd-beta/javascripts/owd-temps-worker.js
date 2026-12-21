/* Le même moteur que la fiche, sans DOM ni persistance, dans un thread dédié. */
'use strict';
self.window=self;
self.document={currentScript:null,readyState:'complete',documentElement:{},addEventListener:function(){},querySelector:function(){return null;},getElementById:function(){return null;}};
self.__owdSimulationOnly=true;
self.__owdLocalStorage={getItem:function(){return null;},setItem:function(){},removeItem:function(){}};
self.__owdChat=function(){};
['owd-inventaire-data.js','owd-sync.js','owd-meteo.js','owd-monde-data.js','owd-fiche.js'].forEach(function(name){var u=new URL(name,self.location.href);u.search=self.location.search;importScripts(u.href);});
var data=null;
self.onmessage=function(ev){
  var m=ev.data;
  try{
    if(m.data)data=m.data;
    if(!data)throw new Error('Données de simulation indisponibles.');
    var result=self.Owd.__simuleTemps(m.initial,data,m.world,m.plans,m.ignore);
    self.postMessage({id:m.id,result:result});
  }catch(e){self.postMessage({id:m.id,error:e.message||String(e),preview:e.owdTempsPreview||null});}
};
