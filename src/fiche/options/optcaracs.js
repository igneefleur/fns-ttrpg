  // ---- Réglages des caractéristiques : mêmes leviers, cinq étapes distinctes. ----
  function buildModCaracs() {
    var b=block('Réglages des caractéristiques'),B=boitesTable('caracsLeviers'),bande=bandeOnglets(b);
    function texte(v){return v===Infinity?'∞':fmtP(v);}
    function grid(page,nom,mot,borne,auto,rendu,lignes){
      grilleLevier(page,{cls:'levier',entete:['Carac.','Caractéristique'],
        lignes:(lignes||caracsOrdre()).map(function(c){return {cle:c,nom:abbrCarac(c),titre:libCarac(c)};}),
        rangee:function(hote,cls,ligne,i){return rangeeSigle(hote,cls,ligne.nom,i,ligne.titre);},
        lire:function(c){return B.lire(nom,c);},ecrire:function(c,boite,v){B.ecrire(nom,boite,c,v);},
        mot:mot,borne:borne,auto:auto,rendu:rendu});
    }
    function onglet(label,nom,mot,borne,auto,valeur,extra){
      bande.onglet(label,'',function(page){page.dataset.caracReglage=nom;
        grid(page,nom,mot,borne,auto,function(c){var v=valeur(c);return {texte:texte(v),zero:v===0,titre:chaineTexteDe(lireCarac(nom,c),'Base',texte(auto(c)))};});
        if(extra)extra(page);
      });
    }
    onglet('Création','creation',['Création','Points de création effectifs'],50,caracCreationAuto,caracBase);
    onglet('Valeur','valeur',['Valeur','Valeur hors points de création'],Number.MAX_SAFE_INTEGER,caracAchat,caracValeur,function(page){
      var anciens=caracsOrdre().filter(function(c){return levierRegleDe(lireCarac('total',c));});if(!anciens.length)return;
      var details=el('details');details.appendChild(el('summary','pc-block-note','Anciens réglages de total'));page.appendChild(details);
      grid(details,'total',['Total','Ancien réglage, avant le plafond'],9999,caracVal,function(c){return {texte:texte(chaine(lireCarac('total',c),caracVal(c))),titre:'Réglage conservé de la fiche précédente'};},anciens);
    });
    onglet('XP','xp',['Coût','XP dépensé pour la valeur acquise'],Number.MAX_SAFE_INTEGER,caracXpDe,caracXp);
    onglet('Maximum','max',['Maximum','Maximum avant les avantages'],Number.MAX_SAFE_INTEGER,caracMaxAuto,caracMaximum);
    onglet('Avantage','avantage',['Bonus','Bonus ajouté après tous les calculs'],Number.MAX_SAFE_INTEGER,function(){return 0;},caracAvantage);
    bande.montre(0);return b;
  }
