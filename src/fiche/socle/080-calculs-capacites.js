  // ---------- calculs ----------
  // Chaque valeur dérivée existe en DEUX TEMPS : <nom>Brut fait le calcul,
  // <nom> le passe aux filtres. Les fonctions <nom>Auto, elles, sont AUTRE
  // CHOSE : la valeur AVANT le forçage du MJ — c'est ce que montre le
  // placeholder du champ « Forcé », et ce que dit l'infobulle quand un forçage
  // est en place.

  // ---- LA CHAÎNE À NEUF BOÎTES ----
  // Toute valeur dérivée de la fiche passe par elle, et elle ne sait rien
  // d'Outward : elle prend une base et rend un nombre.
  //
  //     le forçage, s'il est posé — il court-circuite TOUT
  //     sinon  (((base + a1 + a2) × m1 × m2) + a3 + a4) × m3 × m4
  //
  // QUATRE GROUPES ET NON TROIS : trois ne savent pas dire « ajoute 20 puis
  // double le tout ». L'ordre DANS un groupe, lui, est sans effet.
  //
  // La chaîne ne sait pas où dorment ses nombres : elle ne reçoit qu'une
  // fonction qui rend une boîte. Trois lecteurs la nourrissent — les
  // caractéristiques, les capacités, les compétences — et un quatrième
  // s'écrirait sans toucher à ces lignes.
  function chaineAdd(v) { return v === undefined ? 0 : v; }
  function chaineMul(v) { return v === undefined ? 1 : v; }
  function chaineAuto(lire, base) {
    var v = (((base + chaineAdd(lire("a1")) + chaineAdd(lire("a2"))) *
              chaineMul(lire("m1")) * chaineMul(lire("m2"))) +
             chaineAdd(lire("a3")) + chaineAdd(lire("a4"))) *
            chaineMul(lire("m3")) * chaineMul(lire("m4"));
    // un NaN né ici traverserait la fiche entière sans qu'on sache d'où il vient
    if (!isFinite(v)) return base;
    return Math.round(v * 100) / 100;   // arrondi au centième, À LA TOUTE FIN
  }
  function chaine(lire, base) {
    var f = lire("force");
    return f === undefined ? chaineAuto(lire, base) : f;
  }
  // Les trois lecteurs. Chacun rend une fonction qui prend un nom de boîte :
  // c'est ce que la chaîne, les infobulles et levierRegleDe() attendent.
  function lireTable(nomTable, nom, cle) {
    return function (boite) {
      var t = state[nomTable] && state[nomTable][nom];
      var tb = t && t[boite];
      var v = tb && tb[cle];
      return (typeof v === "number" && isFinite(v)) ? v : undefined;
    };
  }
  function lireCarac(nom, c) { return lireTable("caracsLeviers", nom, c); }
  function lireCap(nom, cle) { return lireTable("capsLeviers", nom, cle); }
  function lireComp(nom, id) { return lireTable("compsLeviers", nom, id); }

  // ---- caractéristiques ----
  function caracCreationAuto(c) { return num(state.caracs[c], 0); }
  function caracBase(c,creationBrute) {
    var v=chaine(lireCarac('creation',c),creationBrute===undefined?caracCreationAuto(c):creationBrute),cr=creation();
    return cr?clamp(v,num(cr.min,0),num(cr.max,Infinity)):v;
  }
  function caracAchat(c) { return Math.max(0, Math.round(num((state.caracsXp || {})[c], 0))); }
  function caracValeur(c,achat) { return Math.max(0,chaine(lireCarac('valeur',c),achat===undefined?caracAchat(c):achat)); }
  function caracVal(c,achat,creationBrute) { return caracBase(c,creationBrute)+caracValeur(c,achat); }
  function caracAuto(c) { return caracVal(c); }
  function prestige() { return Math.max(0,Math.floor(num(state.prestige,0))); }
  function caracMaxAuto() { var r=D().maximumCarac;if(!r||prestige()>=r.illimite)return Infinity;return r.parPrestige*(prestige()+r.decalage); }
  function caracMaximum(c) { return Math.max(0,chaine(lireCarac('max',c),caracMaxAuto())); }
  function caracAvantage(c) { return chaine(lireCarac('avantage',c),0); }

  // ---- création ----
  // Budget et bornes viennent des règles. Sans elles, aucun contrôle : la
  // fiche n'invente pas une répartition que le livre ne donne pas.
  function creation() {
    var cr = D().creation;
    return (cr && typeof cr === "object") ? cr : null;
  }
  // Les POINTS D'AVANTAGE que le livre donne, et ce que coûtent les avantages
  // pris. Sans la page du livre, la fiche ne compte rien : null.
  function avantagePoints() {
    var a = D().avantages;
    return (a && typeof a === "object") ? num(a.points, 0) : null;
  }
  function avantageDepense() {
    var t = 0;
    state.avantages.forEach(function (a) { t += pnum(a.cout); });
    return Math.round(t * 100) / 100;
  }

  // Calendrier OWD : 12 mois de 28 jours, sans années bissextiles.
  // L'horloge du personnage partage l'origine de la chronologie de Monde.
  function dateAgeJours(v) {
    var m=String(v||"").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{1,9})$/);
    if(!m)return null;
    var j=Number(m[1]),mois=Number(m[2]),a=Number(m[3]);
    return j>=1&&j<=28&&mois>=1&&mois<=12&&a>=1?(a-1)*336+(mois-1)*28+j-1:null;
  }
  function dateAgeTexte(j) {
    if(j===null||!Number.isFinite(j)||j<0)return "";
    var a=Math.floor(j/336)+1,r=j%336;
    return String(r%28+1).padStart(2,"0")+"/"+String(Math.floor(r/28)+1).padStart(2,"0")+"/"+a;
  }
  function dateAgeMonde(d) {
    return d?dateAgeTexte((d.annee-1)*336+(d.mois-1)*28+d.jour-1):"";
  }
  function ageTemps(s) {
    var h=(s||state).horloge||{};
    return Math.max(0,(Number(h.jours)||0)*86400+(Number(h.heures)||0)*3600+(Number(h.minutes)||0)*60+(Number(h.secondes)||0));
  }
  function dateAgeCourante(s) {
    s=s||state;var debut=dateAgeJours(s.dateDebutCampagne);
    return debut===null?null:debut+Math.floor(ageTemps(s)/86400);
  }
  function ageRevolu(s) {
    s=s||state;var naissance=dateAgeJours(s.dateNaissance),courant=dateAgeCourante(s);
    if(naissance!==null&&courant!==null)return Math.max(0,Math.floor((courant-naissance)/336));
    // Anciennes fiches : l'âge saisi auparavant reste utilisable jusqu'à la saisie des dates.
    var ancien=String(s.age||"").trim().match(/^(\d+)\s*(?:ans?)?$/i);
    return ancien?Number(ancien[1]):null;
  }
  function ageAffiche(){var a=ageRevolu();return a===null?String(state.age||""):a+" ans";}
  function xpAnnuelBase(){var a=ageRevolu(),cr=creation()||{};return a===null?0:a*num(cr.xpParAn,50);}
  function xpTotalEffectif(){return xpAnnuelBase()+Math.max(0,num(state.xpTotal,0));}
  function reglesVieillissement(){return (D().effondrement||{}).vieillissement||{};}
  function longeviteMax(){var r=reglesVieillissement();return Math.max(1,num(r.base,75)+Math.floor(caracTotal("Vigueur")/Math.max(1,num(r.diviseur,10))));}
  function longeviteRestante(){var a=ageRevolu();return a===null?null:Math.max(0,longeviteMax()-a);}
  function effVieillissement(){
    var a=ageRevolu(),debut=num(reglesVieillissement().ageDebut,25);
    if(a===null||a<=debut)return 0;
    var m=longeviteMax();
    return clamp(Math.floor((a-debut)*100/(Math.max(1,m-debut)*effTranche())),0,effPlafond());
  }
  function prochainAnniversaireSecondes(){
    var n=dateAgeJours(state.dateNaissance),d=dateAgeJours(state.dateDebutCampagne);
    if(n===null||d===null)return Infinity;
    var age=ageTemps(state),t=d*86400+age-n*86400,an=336*86400;
    return (Math.floor(t/an)+1)*an-t;
  }

  function creationPoints() { var cr=creation(),a=ageRevolu();if(!cr)return 0;return a===null?0:Math.min(num(cr.ageMax,25),a)*num(cr.pointsParAn,10); }
  function creationDepense() {
    var t = 0;
    caracsOrdre().forEach(function (c) { t += caracBase(c); });
    return t;
  }

  // Plafond GLOBAL lu dans le livre ; les points d'avantage restent hors investissement.
  // Les points sont comptés même si une baisse de prestige les place hors plafond :
  // conserver l'état et autoriser une diminution, ne jamais effacer les investissements.
  function caracTotalMaximum() {
    var r=D().maximumCarac;
    return !r||!r.totalParPrestige?Infinity:r.totalParPrestige*(prestige()+r.decalage);
  }
  function caracTotalInvesti() {
    return caracsOrdre().reduce(function(t,c){return t+caracVal(c);},0);
  }
  function verifieInvestissementCarac(c,achat,creationBrute) {
    var avant=caracVal(c),apres=caracVal(c,achat,creationBrute);
    if(apres<=avant)return null;
    if(apres>caracMaximum(c))return "individuel";
    if(caracTotalInvesti()-avant+apres>caracTotalMaximum())return "total";
    return null;
  }

  // ---- progression à l'expérience ----
  // Le prix du point qui porte la caractéristique à `v`. La table des règles
  // donne ses tranches ; au-delà, la pente qu'elles annoncent. null quand les
  // règles manquent : un point sans prix connu ne s'achète pas.
  function prixPointCarac(v) {
    var p = D().progressionCarac, tr = p && Array.isArray(p.tranches) ? p.tranches : [];
    if (!tr.length) return null;
    var i, t;
    for (i = 0; i < tr.length; i++) {
      t = tr[i];
      if (v >= num(t.de, 0) && v <= num(t.a, 0)) return num(t.xp, 0);
    }
    if (v < num(tr[0].de, 0)) return num(tr[0].xp, 0);
    var der = tr[tr.length - 1], larg = Math.max(1, num(p.largeur, 1));
    return num(der.xp, 0) + num(p.pas, 0) * Math.ceil((v - num(der.a, 0)) / larg);
  }
  // Somme du tarif par point, sans boucle proportionnelle à la caractéristique.
  // La partie fractionnaire des leviers garde aussi son coût proportionnel.
  function caracCoutCumule(v) {
    var p=D().progressionCarac,tr=p&&Array.isArray(p.tranches)?p.tranches:[];
    if(!tr.length)return 0;v=Math.max(0,v);var total=0;
    tr.forEach(function(t){total+=clamp(v-(t.de-1),0,t.a-t.de+1)*t.xp;});
    var last=tr[tr.length-1],extra=Math.max(0,v-last.a),width=Math.max(1,p.largeur),blocks=Math.floor(extra/width),rest=extra-blocks*width;
    return total+width*(blocks*last.xp+p.pas*blocks*(blocks+1)/2)+rest*(last.xp+p.pas*(blocks+1));
  }
  function caracXpDe(c,achat) { var base=caracBase(c);return Math.round((caracCoutCumule(base+caracValeur(c,achat))-caracCoutCumule(base))*100)/100; }
  function caracXp(c,achat) { return chaine(lireCarac('xp',c),caracXpDe(c,achat)); }
  function caracsXpDepense() {var t=0;caracsOrdre().forEach(function(c){t+=caracXp(c);});return t;}
  // Le plafond reste appliqué avant le bonus final d’avantage.
  function caracTotalBrut(c) { return Math.max(0,Math.min(caracMaximum(c),caracVal(c))); }
  function caracTotal(c) { return pub('caracTotal',caracTotalBrut(c),{carac:c})+caracAvantage(c); }

  // ---- capacités dérivées ----
  // UNE SEULE fonction de calcul pour toutes : la formule vient de
  // owd-creation.json (base + carac × facteur, ou carac ÷ diviseur), et les
  // trois emplacements de modificateurs s'y ajoutent. Une capacité de plus ne
  // demande alors ni ligne de calcul, ni clé racine, ni suffixe d'attribut.
  //
  // Une capacité SANS FORMULE (carac null et base nulle, comme les points de
  // mana aujourd'hui) rend 0, et ce zéro se VOIT sur la fiche : c'est la donnée
  // qui le dit, pas un cas particulier codé ici.
  function capAuto(cle) {
    var d = capDef(cle);
    var v = 0;
    if (d) {
      v = num(d.base, 0);
      if (d.carac) {
        var t = caracTotal(d.carac);
        if (d.diviseur) {
          var q = t / num(d.diviseur, 1);
          v += (d.arrondi === "haut") ? Math.ceil(q) : Math.floor(q);
        } else {
          v += t * (d.facteur === undefined ? 1 : num(d.facteur, 1));
        }
      }
    }
    Object.keys(state.effetsPermanents || {}).forEach(function(id){var e=effetDefinition(id);if(state.effetsPermanents[id] && e && e.ops.permanent)v+=num(e.ops.permanent[cle],0);});
    return v;
  }
  // Le maximum EFFECTIF d'une capacité : le forçage du MJ s'il existe, la
  // valeur calculée sinon. `auto` est passée à part parce que PV et PE portent
  // leur pénalité d’effondrement après cette chaîne.
  function capMax(cle, auto) { return chaine(lireCap("max", cle), auto()); }
  // « réglé » ne veut pas dire « forcé » : un facteur ou un ajout comptent
  // autant. C'est ce que la fiche marque d'un point d'encre appuyée.
  function capForce(cle) { return levierRegleDe(lireCap("max", cle)); }

  // ---- effondrement ----
  // Un niveau par tranche de 10 % PERDUE sur les réserves que les règles
  // nomment (repos, satiété, hydratation) et par tranche d'exposition ; les
  // niveaux s'additionnent, plafonnés. Rien de tout cela n'est écrit ici : la
  // tranche, le plafond, les pourcentages et la LISTE des réserves viennent de
  // owd-creation.json, et la table des dix lignes du livre n'apparaît nulle
  // part dans le DOM.
  function effTranche() { return Math.max(1, num(effDef().tranche, 10)); }
  function effPlafond() { return Math.max(0, num(effDef().plafond, 10)); }
  function effReserves() {
    var r = effDef().reserves;
    return Array.isArray(r) ? r : [];
  }
  // Ce qu'une réserve apporte au niveau. L'exposition est un cas à part, et
  // c'est la DONNÉE qui le dit (« signe: true ») : ce n'est pas une perte mais
  // un ÉCART à zéro, et il compte dans les deux sens — un homme gelé et un
  // homme cuit s'effondrent pareil.
  function effNiveauDe(cle) {
    var d = capDef(cle);
    if (d && d.signe) {
      var max = expoMax();
      if (max <= 0) return 0;
      return Math.floor((Math.abs(state.etat.expo) / max) * 100 / effTranche());
    }
    var m = maxDe(cle);
    if (m <= 0) return 0;
    var perte = (m - courantBrut(cle)) / m * 100;
    if (perte <= 0) return 0;
    var q=perte/effTranche();
    if(typeof recupSensTemps!=="undefined" && recupSensTemps && recupSensTemps[cle]>0 && Math.abs(q-Math.round(q))<1e-9)q-=1e-9;
    return Math.max(0,Math.floor(q+1e-10));
  }
  var EFF_PARTIES = ["pr", "charge", "froid", "chaud", "ps", "contenance", "ph", "alcool", "pi", "age", "autre"];
  function effReglage(cle) {
    return (state.effParties || {})[cle] || { effet: 0, mod: 0 };
  }
  // Premier niveau dès le dépassement, puis chaque tranche complète supplémentaire.
  function effSurcharge(pris, maximum) {
    if (maximum <= 0) return pris > 0 ? effPlafond() : 0;
    if (pris <= maximum) return 0;
    var tranche = Math.max(0.001, num(effDef().surchargeTranche, 5));
    return num(effDef().surchargeDepart, 1) + Math.floor((pris - maximum) * 100 / maximum / tranche + 1e-9);
  }
  function effPhotoPartie(cle) { return state.effPause && state.effPause.parties && state.effPause.parties[cle]; }
  function effBasePartie(cle) {
    var photo = effPhotoPartie(cle); if (photo) return photo.base;
    if (cle === "charge") return effSurcharge(poidsPorte(), charge());
    if (cle === "contenance") return effSurcharge(contenancePrise(), contenance());
    if (cle === "alcool") return Math.max(0, num(state.effAlcool, 0));
    if (cle === "pi") return effNiveauDe("pi");
    if (cle === "froid" || cle === "chaud") return (cle === "froid" ? num(state.etat.expo, 0) < 0 : num(state.etat.expo, 0) > 0) ? effNiveauDe("expo") : 0;
    if (cle === "age") return effVieillissement();
    if (cle === "autre") return 0;
    if (cle === "total") return EFF_PARTIES.reduce(function (t, k) { return t + effBasePartie(k); }, 0);
    return effReserves().indexOf(cle) >= 0 ? effNiveauDe(cle) : 0;
  }
  function effApresEffets(cle) {
    var photo = effPhotoPartie(cle); if (photo) return photo.apres;
    var base = cle === "total" ? EFF_PARTIES.reduce(function (t, k) { return t + effPartie(k); }, 0) : effBasePartie(cle);
    var valeur = Math.floor(pub("effondrementPartie", base + num(effReglage(cle).effet, 0) + effetBonus("effondrement",cle) + (cle === "alcool" ? effetBonus("alcool") : 0), { cle: cle, base: base }));
    return cle === "autre" ? valeur : Math.max(0, valeur);
  }
  function effPartie(cle) {
    var photo = effPhotoPartie(cle); if (photo) return photo.niveau;
    var mod = cle === "autre" ? num(state.effAutre, 0) : num(effReglage(cle).mod, 0);
    var valeur = effApresEffets(cle) + mod;
    if(cle === 'autre')return valeur-Math.min(Math.max(0,valeur),Math.max(0,effetBonus('soulagementTotal')));
    return cle === "autre" ? valeur : Math.max(0, valeur);
  }
  function effondrementAuto() {
    return clamp(effPartie("total"), 0, effPlafond());
  }
  // Le seul levier qui joue sur un NIVEAU et non sur des points : le MJ y pose
  // l'effondrement que les quatre réserves ne savent pas dire.
  function effondrementBrut() {
    return clamp(Math.floor(chaine(lireCap("max", "effondrement"), effondrementAuto())),
                 0, effPlafond());
  }
  function effondrementActif() { return pub("effondrement", effondrementBrut(), {}); }
  function effondrement() {
    if (state.effDesactive) return 0;
    if (state.effPause) return state.effPause.niveau;
    return effondrementActif();
  }
  function effSpecifiques() {
    var d = effDef().specifiques || {}, actif = !state.effDesactive;
    function n(cle) { return actif ? Math.max(0, effPartie(cle)) : 0; }
    var eveille = state.effort !== "sommeil", repos = eveille ? n("pr") : 0;
    return { pe: repos * num(d.reposPE, 0), pm: repos * num(d.reposPM, 0),
      ps: Math.floor(n("froid") / Math.max(1, num(d.froidTranche, 2))) * num(d.froidPS, 0),
      ph: Math.floor(n("chaud") / Math.max(1, num(d.chaudTranche, 2))) * num(d.chaudPH, 0),
      froid: n("ps") * num(d.faimFroid, 0), chaud: n("ph") * num(d.soifChaud, 0),
      pas: n("charge") * num(d.chargePas, 0) + n("contenance") * num(d.contenancePas, 0),
      mana: n("alcool") * num(d.alcoolMana, 0), difficulte: n("alcool") * num(d.alcoolDifficulte, 0) };
  }
  function figeEffondrement() {
    var photo = { niveau: effondrementActif(), parties: {} };
    EFF_PARTIES.forEach(function (cle) {
      var base = effBasePartie(cle);
      photo.parties[cle] = {
        base: base, apres: effApresEffets(cle), niveau: effPartie(cle),
        effet: pub("effondrementPartie", base + num(effReglage(cle).effet, 0) + effetBonus("effondrement",cle) + (cle === "alcool" ? effetBonus("alcool") : 0), { cle: cle, base: base }) - base,
        mod: cle === "autre" ? num(state.effAutre, 0) : num(effReglage(cle).mod, 0)
      };
    });
    return photo;
  }
  // Ce que l'effondrement laisse d'un maximum, en pour cent. À appliquer sur le
  // maximum ENTIER (modificateurs compris) : l'effondrement diminue ce que le
  // corps peut porter, pas seulement ce que la caractéristique lui donnait.
  function tauxMaximumEffondrement(cle) {
    var base = 100;
    var eft = state.effDesactive ? 0 : -clamp(num(effDef()[cle + "ParNiveau"], 0) * effondrement(), 0, 100);
    var atr = state.effDesactive ? 0 : reglageReserveVitale("eff_" + cle);
    return { base: base, eft: eft, total: Math.max(0, base + eft + atr) };
  }
  function pvMaxAuto() {
    return capAuto("pv");
  }
  function peMaxAuto() {
    return capAuto("pe");
  }

  // ---- les treize maximums, un par un ----
  // Chacun existe en trois temps : Auto (avant forçage), Brut (après forçage),
  // public (après filtres). C'est ce qui permet au champ « Forcé » de montrer
  // la valeur calculée en filigrane, et à un mod de changer le résultat sans
  // toucher au forçage du MJ.
  function reglageReserveVitale(cle) {
    var reglages = state.modData && state.modData.reservesVitales;
    return num(reglages && reglages[cle], 0);
  }
  function sacrificeTelluriqueMax() {
    return Math.max(0, Math.floor(Math.min(capMax("pv", pvMaxAuto), capMax("pe", peMaxAuto))));
  }
  function sacrificeTellurique() {
    var demande = Math.max(0, Math.floor(reglageReserveVitale("sacrifice")));
    return demande ? Math.min(demande, sacrificeTelluriqueMax()) : 0;
  }
  function pvMax() {
    return pub("pvMax", Math.floor((capMax("pv", pvMaxAuto) - sacrificeTellurique()) * (tauxMaximumEffondrement("pv").total / 100)), {});
  }
  function peMax() {
    return pub("peMax", Math.floor((capMax("pe", peMaxAuto) - sacrificeTellurique()) * (tauxMaximumEffondrement("pe").total / 100)), {});
  }
  function pmMaxAuto() { return capAuto("pm"); }
  function pmMax() { return pub("pmMax", capMax("pm", pmMaxAuto) + 2 * sacrificeTellurique(), {}); }
  function piMaxAuto() { return capAuto("pi"); }
  function piMax() { return pub("piMax", capMax("pi", piMaxAuto), {}); }
  function prMaxAuto() { return capAuto("pr"); }
  function prMax() { return pub("prMax", capMax("pr", prMaxAuto), {}); }
  function psMaxAuto() { return capAuto("ps"); }
  function psMax() { return pub("psMax", capMax("ps", psMaxAuto), {}); }
  function phMaxAuto() { return capAuto("ph"); }
  function phMax() { return pub("phMax", capMax("ph", phMaxAuto), {}); }
  function pcMaxAuto() { return Math.max(0, capAuto("pc") + effetBonus("pcMax")); }
  function pcMax() { return pub("pcMax", capMax("pc", pcMaxAuto), {}); }
  function chargeAuto() { return Math.max(0, capAuto("charge") + effetBonus("charge")); }
  function charge() { return pub("charge", capMax("charge", chargeAuto), {}); }
  function accesAuto() { return capAuto("acces") + effetBonus("accesRapides"); }
  function accesRapides() { return Math.max(0,Math.floor(pub("accesRapides", capMax("acces", accesAuto), {}))); }
  function memoireAuto() { return Math.max(0, capAuto("memoire") + effetBonus("memoire")); }
  function memoireMax() { return Math.max(0,Math.floor(pub("memoireMax",capMax("memoire",memoireAuto),{}))); }
  // Le rang acquis est l'unité de mémoire, jamais la technique entière.
  // Les diviseurs ne possèdent pas de rang ; une perte d'acquisition ne compte
  // plus mais une sélection antérieure reste conservée.
  function memoirePrise() {
    var total=0;
    (state.techniques||[]).forEach(function(a){(a&&a.techniques||[]).forEach(function(t){
      (t&&t.rangs||[]).forEach(function(r,i){if(r&&i<t.rang&&r.memoire===true)total++;});
    });});
    return total;
  }
  function basculeMemoire(t,r) {
    if(!t||!r||!Array.isArray(t.rangs)||t.rangs.indexOf(r)<0)return false;
    if(r.memoire===true){r.memoire=false;return true;}
    if(t.rangs.indexOf(r)>=t.rang||memoirePrise()>=memoireMax())return false;
    r.memoire=true;return true;
  }
  function contenanceAuto() { return capAuto("contenance"); }
  function contenance() { return pub("contenance", capMax("contenance", contenanceAuto), {}); }
  function expoMaxAuto() { return capAuto("expo"); }
  function expoMax() { return pub("expoMax", capMax("expo", expoMaxAuto), {}); }
  function ruptureMaxAuto() { return rupturePoints(); }
  function ruptureMax() { return pub("ruptureMax", capMax("rupture", ruptureMaxAuto), {}); }
  function desActionAuto() { return desActionBase(); }
  function desAction() { return pub("desAction", capMax("desAction", desActionAuto), {}); }

  // La table des maximums, par clé d'état : un seul endroit où le nom d'une
  // jauge se relie à son calcul. Les blocs, les cartes de tchat et les leviers
  // du MJ la lisent tous — deux tables se seraient contredites.
  var MAX_DE = {
    pv: pvMax, pe: peMax, pm: pmMax, pi: piMax,
    pr: prMax, ps: psMax, ph: phMax, pc: pcMax,
    charge: charge, acces: accesRapides, memoire: memoireMax, contenance: contenance,
    expo: expoMax, rupture: ruptureMax, desAction: desAction,
    effondrement: function () { return effPlafond(); }
  };
  var AUTO_DE = {
    pv: pvMaxAuto, pe: peMaxAuto, pm: pmMaxAuto, pi: piMaxAuto,
    pr: prMaxAuto, ps: psMaxAuto, ph: phMaxAuto, pc: pcMaxAuto,
    charge: chargeAuto, acces: accesAuto, memoire: memoireAuto, contenance: contenanceAuto,
    expo: expoMaxAuto, rupture: ruptureMaxAuto, desAction: desActionAuto,
    effondrement: effondrementAuto
  };
  function maxDe(cle) { return aClef(MAX_DE, cle) ? MAX_DE[cle]() : 0; }
  function autoDe(cle) { return aClef(AUTO_DE, cle) ? AUTO_DE[cle]() : 0; }
  // La valeur COURANTE d'une jauge : null veut dire « au maximum », et la
  // valeur suit alors le maximum quand il bouge — ce qu'un nombre figé ne
  // ferait pas, et le maximum de PV et de PE bouge à chaque niveau
  // d'effondrement.
  function courantBrut(cle) {
    var v = state.etat[cle];
    return v === null || v === undefined ? maxDe(cle) : v;
  }
  function courant(cle) { return courantBrut(cle); }

  // ---- charge, poches, sac, par terre, accès rapides ----
  // Seuls les objets effectivement portés contribuent à la charge.
  // Les objets au sol, et tous les contenus de leurs contenants, sont exclus. Les poches et le sac ont en plus chacun leur capacité, qui vient de
  // ce que le personnage porte : les poches des vêtements dans leur case, et
  // le sac posé dans la case du sac à dos.
  function poidsDe(o) { return window.OwdInventoryData.totalQuantity(state.inv.objets,o) * pnum(o.poids); }
  function poidsOu(test) {
    var t = 0;
    state.inv.objets.forEach(function (o) { if (test(o.ou, o)) t += poidsDe(o); });
    return Math.round(t * 1000) / 1000;
  }
  // Les poches et le sac ne se limitent pas en poids mais en ENCOMBRANCE
  // (eb) : ce qu'ils contiennent se compare, en eb, à ce que valent les poches
  // des vêtements portés et le sac porté.
  function ebOu(ou) {
    var t = 0;
    // Un Contenu déjà rangé dans son Contenant n'occupe pas une seconde fois
    // la capacité du sac ou des poches. Son poids, lui, reste bien porté.
    state.inv.objets.forEach(function (o) {
      if (!o.dans && o.ou === ou) t += pnum(o.qte) * pnum(o.encombre);
    });
    return Math.round(t * 1000) / 1000;
  }
  function ebPoches() { return ebOu("poches"); }
  function ebSac(ref) { var bags=window.OwdInventoryData.bags(state.inv.objets), ids=bags.filter(function(o){return !ref||o.ref===ref;}).map(function(o){return o.ref;}), n=0;
    state.inv.objets.forEach(function(o){if(ids.indexOf(o.dans)>=0&&o.ou==="sac")n+=pnum(o.qte)*pnum(o.encombre);});return n; }
  // LES CASES QU'OCCUPE UN OBJET. D'ordinaire une seule, celle de son
  // emplacement ; mais un vêtement « Haut + Bas » (une robe) tient le haut ET
  // le bas, et une arme à deux mains les deux mains. Son emplacement « ou »
  // est alors la case d'ANCRAGE (haut, main droite), l'autre suit.
  function casesDe(o, ou, forceDeux) {
    var explicite = !!ou;
    ou = ou || o.ou;
    if (!explicite && (o.dans || pnum(o.qte)!==1)) return [];
    var data=window.OwdInventoryData, zones=data.equipmentCases(o);
    if(zones.indexOf(ou)>=0 && data.equipmentMode(o)==="tous")return zones.slice();
    if ((ou === "mainG" || ou === "mainD") &&
        (o.mains === "2 obligatoires" || (forceDeux === undefined ? o.tenueDeuxMains === true : forceDeux === true)))
      return ["mainG", "mainD"];
    return INV_CASES.indexOf(ou) >= 0 ? [ou] : [];
  }
  // Une CASE de Sur soi accepte-t-elle cet objet ? Les mains prennent tout ;
  // la ceinture, une ceinture ; le dos, un sac ; une case de vêtement ou
  // d'accessoire, ce qui s'y porte.
  function casePermise(o, ou) {
    if(pnum(o.qte)<1)return false;
    if (ou === "mainG" || ou === "mainD") return true;
    return window.OwdInventoryData.equipmentCases(o).indexOf(ou)>=0;
  }
  // LES EMPLACEMENTS (ep) : la ceinture portée et le sac porté en offrent
  // chacun un nombre, avec l'encombrance au plus qu'un emplacement accepte.
  // Un emplacement tient UN exemplaire, et ne compte dans aucune capacité.
  function porteurEp(lieu, objets) {
    var out = null, cas = "ceinture";
    if(lieu==="sacep"||String(lieu).indexOf("sacep:")===0)return window.OwdInventoryData.bagFor(objets||state.inv.objets,lieu);
    if(String(lieu).indexOf("attache:")===0)return (objets||state.inv.objets).filter(function(o){return o.ref===lieu.slice(8)&&!o.dans&&pnum(o.qte)===1&&o.ou!=="mainG"&&o.ou!=="mainD"&&window.OwdInventoryData.equipmentCases(o).indexOf(o.ou)>=0;})[0]||null;
    (objets || state.inv.objets).forEach(function (o) {
      if (!out && !o.dans && pnum(o.qte)===1 && o.ou === cas && o.ceint) out = o;
    });
    return out;
  }
  function nbEp(lieu, objets) { var p = porteurEp(lieu, objets); return p ? Math.max(0,Math.floor(Number(p.ep)||0)) : 0; }
  function ebMaxEp(lieu, objets) { var p = porteurEp(lieu, objets); return p ? (p.tailleAccroche || (p.sac ? "Moyenne" : "")) : ""; }
  function objetEp(lieu, k) {
    var out = null, bagSlot=lieu==="sacep"||String(lieu).indexOf("sacep:")===0, bag=bagSlot?porteurEp(lieu):null;
    state.inv.objets.forEach(function (o) {
      var here=bagSlot?!!bag&&o.ou==="sacep"&&o.dans===bag.ref:!o.dans&&o.ou===lieu;
      if (!out && here && o.emp <= k && k < o.emp + invCoutAcc(o,lieu)) out = o;
    });
    return out;
  }
  function epPermis(o, lieu, objets) {
    if(pnum(o.qte)<1 || !porteurEp(lieu,objets))return false;
    var p=porteurEp(lieu,objets);
    if(!invTailleAccepte(o.taille,ebMaxEp(lieu,objets))||o===p)return false;
    if(p.sac&&o.ref&&p.ref&&typeof window!=="undefined"&&window.OwdInventoryData){
      try{if(window.OwdInventoryData.group({objets:objets||state.inv.objets},o.ref).some(function(a){return a.ref===p.ref;}))return false;}catch(e){}
    }
    return true;
  }
  // Ce qui n'a plus d'emplacement valable (ceinture ôtée, rang au-delà du
  // nombre, trop encombrant, deux au même rang, une pile) retourne au sac.
  // Un exemplaire qui retourne au sac y REJOINT sa pile, s'il en a une.
  function rangeEmplacements(objets) {
    window.OwdInventoryData.normalizeSlots(objets);
    var pris = {}, rendus = [];
    objets.forEach(function (o) {
      if (o.dans && o.ou !== "sacep") { o.emp = -1; return; }
      // Les accroches d'un sac non porté restent avec lui, comme son contenu.
      var lieu=o.ou==="sacep"&&o.dans?"sacep:"+o.dans:o.ou;
      if(o.dans&&o.ou==="sacep"&&!porteurEp(lieu,objets))return;
      if (!invEstEp(o.ou)) { o.emp = -1; return; }
      var cle = lieu+":"+o.emp;
      if (o.emp < 0 || o.emp + invCoutAcc(o,lieu) > nbEp(lieu, objets) || pris[cle] || (invCoutAcc(o,lieu)>1 && pris[lieu+":"+(o.emp+1)]) ||
          pnum(o.qte) > 1 || !epPermis(o, lieu, objets)) {
        o.ou = "sac"; o.emp = -1;
        rendus.push(o);
        return;
      }
      for(var j=0;j<invCoutAcc(o,lieu);j++)pris[lieu+":"+(o.emp+j)]=1;
    });

  }
  // la case d'ancrage d'un objet posé en `ou`
  function ancrage(o, ou, forceDeux) {
    var c = casesDe(o, ou, forceDeux);
    return c.length>1 ? ((ou==="mainG"||ou==="mainD")?"mainD":c[0]) : ou;
  }
  function objetEn(cas) {
    var out = null;
    state.inv.objets.forEach(function (o) { if (!out && casesDe(o).indexOf(cas) >= 0) out = o; });
    return out;
  }
  // un vêtement ou un accessoire PORTÉ : dans la case de son type (la robe,
  // en haut). Poches et protection viennent des deux.
  function vetementsPortes() {
    return state.inv.objets.filter(function(o){
      return !o.dans && pnum(o.qte)===1 && o.ou!=="mainG" && o.ou!=="mainD" && window.OwdInventoryData.equipmentCases(o).indexOf(o.ou)>=0;
    });
  }
  function equipementsPortes() {return vetementsPortes();}
  function equipementsBonus() {
    var out=equipementsPortes();
    (state.inv.objets||[]).forEach(function(o){
      if(!o.dans && pnum(o.qte)===1 && (o.ou==="mainG" || o.ou==="mainD") && out.indexOf(o)<0)out.push(o);
    });
    return out.filter(function(o){return invType(o)!=="consommable";});
  }
  function capPoches() {
    var t = 0;
    vetementsPortes().forEach(function (o) { t += pnum(o.poches); });
    return Math.max(0,Math.round(t * 1000) / 1000);
  }
  function capSac(ref) {
    return window.OwdInventoryData.bags(state.inv.objets).filter(function(o){return !ref||o.ref===ref;}).reduce(function(n,o){return n+pnum(o.cap);},0);
  }
  // Le poids porté se calcule ICI et nulle part ailleurs : le module
  // d'inventaire lit les mêmes fonctions.
  function poidsPorteBrut() { var porte = window.OwdInventoryData.carrier(state.inv.objets); return poidsOu(function (ou, o) { return porte(o); }); }
  function poidsPorte() { return pub("poidsPorte", poidsPorteBrut(), {}); }
  // Les objets marqués « prise rapide », comptés à l'unité et non à la
  // quantité : un carquois de vingt flèches occupe UN accès, pas vingt. Qu'ils
  // soient dans les poches ou dans le sac ne change rien.
  function accesPris() {
    var n = 0, porte = window.OwdInventoryData.carrier(state.inv.objets);
    state.inv.objets.forEach(function (o) { if (o.rapide && pnum(o.qte) > 0 && porte(o)) n++; });
    return n;
  }
  // La contenance OCCUPÉE se compte à la main (le pas du bloc Corps) : la fiche
  // ne devine pas ce qu'un personnage a dans le ventre à partir de son sac. Les
  // « places » d'un objet disent ce qu'il occuperait une fois avalé ; c'est une
  // aide à la saisie, pas un calcul automatique.
  function contenancePrise() { return state.etat.contenance; }

