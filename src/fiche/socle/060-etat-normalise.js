  // LES LIEUX DE L'INVENTAIRE. Les dix-neuf cases de Sur soi (les mains, la
  // ceinture, le sac à dos, les vêtements, les accessoires), les emplacements
  // (ep) de la ceinture et du sac à dos, puis Poches, Sac et Par terre.
  // Le SOUS-VÊTEMENT est un ACCESSOIRE et non un vêtement : il ne fait pas
  // partie du set de cinq pièces (tête, haut, mains, bas, pieds) dont se
  // comptent la réduction et le tier, il se porte EN PLUS.
  var INV_VETEMENTS = ["tete", "haut", "mains", "bas", "pieds"];
  var INV_ACCESSOIRES = ["oreilles", "collier", "sousvet", "poignetG", "poignetD",
                         "bagueG", "bagueD", "chevilleG", "chevilleD", "cape"];
  // Le TYPE d'un accessoire ne dit pas le côté : une bague va à gauche comme
  // à droite. Chaque type, et les cases qu'il accepte.
  var INV_ACC_TYPES = {
    oreilles: ["oreilles"], collier: ["collier"], sousvet: ["sousvet"],
    poignet: ["poignetG", "poignetD"],
    bague: ["bagueG", "bagueD"], cheville: ["chevilleG", "chevilleD"], cape: ["cape"]
  };
  var INV_CASES = window.OwdInventoryData.equipSlots.slice();
  var INV_EP = ["ceint", "sacep"];
  function invEstEp(ou){return INV_EP.indexOf(ou)>=0||/^(attache|sacep):/.test(String(ou||""));}
  var INV_LIEUX = INV_CASES.concat(INV_EP, ["poches", "sac", "terre"]);
  function accType(v) {
    if (aClef(INV_ACC_TYPES, v)) return v;
    var t = "";
    Object.keys(INV_ACC_TYPES).forEach(function (k) { if (INV_ACC_TYPES[k].indexOf(v) >= 0) t = k; });
    return t;
  }
  function normGestes(liste) {
    return (Array.isArray(liste) ? liste : []).filter(function (g) { return g && typeof g === "object"; })
      .map(function (g) {
        return {
          id: String(g.id || "") || uid("g"),
          nom: String(g.nom == null ? "" : g.nom),
          seuil: String(g.seuil == null ? "" : g.seuil),
          portee: String(g.portee == null ? "" : g.portee),
          degats: String(g.degats == null ? "" : g.degats),
          type: String(g.type == null ? "" : g.type),
          degatsDemi: String(g.degatsDemi == null ? "" : g.degatsDemi),
          typeDemi: String(g.typeDemi == null ? "" : g.typeDemi)
        };
      });
  }

  function normModsArme(liste) {
    if (!Array.isArray(liste)) liste = [];
    var out = ["", "", ""];
    for (var i = 0; i < 3; i++) out[i] = liste[i] == null ? "" : String(liste[i]);
    return out;
  }
  function normCombatLibre(a, comps) {
    if (!a || typeof a !== "object" || Array.isArray(a)) return null;
    var out = {};
    ["attaque", "degats", "parade", "reduction", "type", "mult", "trajet", "garde", "touche", "passage"].forEach(function (k) {
      out[k] = String(a[k] == null ? "" : a[k]);
    });
    if (a.degatsParType && typeof a.degatsParType === "object" && !Array.isArray(a.degatsParType))
      actualiseDegatsArme(out, baseDegatsArme(a));
    else if (a.repartition && typeof a.repartition === "object")
      out.repartition = JSON.parse(JSON.stringify(a.repartition));
    out.modsDegats = normModsArme(a.modsDegats); out.modsParade = normModsArme(a.modsParade);
    out.comp = a.comp && comps[a.comp] ? String(a.comp) : "";
    out.mains = 1;
    return out;
  }
  function normAttaquePersonnalisee(a, comps) {
    var out = normCombatLibre(a, comps);
    if (!out) return null;
    out.sousType = ["arme", "distance"].indexOf(a.sousType) >= 0 ? a.sousType : "contact";
    ["coutPv", "coutPe", "coutPm", "primaire", "secondaire", "mult"].forEach(function (k) {
      var valeur = typeof a[k] === "number" ? a[k] : litNombreSigne(a[k]);
      if (isFinite(valeur)) out[k] = /^coutP[evm]$/.test(k) ? Math.max(0, valeur) : valeur;
      else delete out[k];
    });
    ["primaires", "multiplicateurs", "secondaires"].forEach(function (k) {
      out[k] = {};
      combatTypes().forEach(function (t) {
        var v = a[k] && a[k][t], valeur = typeof v === "number" ? v : litNombreSigne(v);
        if (isFinite(valeur)) out[k][t] = valeur;
      });
    });
    return out;
  }
  // Les diviseurs organisent une liste de références : jamais de faux rangs,
  // de coûts ou de compétences fictives dans les calculs et les armes.
  function rangeDispositionComps(s) {
    var comps=s.comps||[],parId={},vus={},ordre=[],resultat=[],groupe="";
    comps.forEach(function(c){parId[c.id]=c;});
    var source=s.compsDisposition;
    if(!Array.isArray(source)){
      source=[];var groupes=[];
      comps.forEach(function(c){var g=c.groupe||"";if(groupes.indexOf(g)<0)groupes.push(g);});
      groupes.forEach(function(g){
        if(g)source.push({id:uid("cd"),type:"divider",nom:g,replie:false});
        else if(source.length)source.push({id:uid("cd"),type:"divider",nom:"Sans groupe",replie:false});
        comps.forEach(function(c){if((c.groupe||"")===g)source.push({id:c.id,type:"comp"});});
      });
    }
    source.forEach(function(x){
      if(!x||typeof x!=="object")return;
      var id=String(x.id||"");
      if(x.type==="divider"){
        if(!id||vus[id]||parId[id])id=uid("cd");
        vus[id]=true;ordre.push({id:id,type:"divider",nom:String(x.nom||"").trim(),replie:x.replie===true});
      }else if(parId[id]&&!vus[id]){vus[id]=true;ordre.push({id:id,type:"comp"});}
    });
    comps.forEach(function(c){if(!vus[c.id]){vus[c.id]=true;ordre.push({id:c.id,type:"comp"});}});
    ordre.forEach(function(x){
      if(x.type==="divider")groupe=x.nom;
      else {var c=parId[x.id];c.groupe=groupe;resultat.push(c);}
    });
    s.compsDisposition=ordre;s.comps=resultat;
    return ordre;
  }

  function normalize(s) {
    var b = blank();
    if (!s || typeof s !== "object") return b;
    s = migre(s);
    Object.keys(b).forEach(function (k) { if (s[k] === undefined) s[k] = b[k]; });
    // La release suit toujours le code qui vient d'écrire : c'est lui qui fait
    // foi. Sur la beta cela tamponne le suffixe sur un personnage seulement
    // ouvert puis réenregistré ; sans danger tant que le suffixe ne change pas
    // le rang.
    if (parseInt(s.v, 10) === SCHEMA) s.rel = RELEASE;

    // ---- identité et textes ----
    ["name", "portrait", "espece", "taille", "age", "sexe", "genre", "background", "de"]
      .forEach(function (k) { s[k] = s[k] == null ? "" : String(s[k]); });
    // Le sexe est un choix fermé depuis le schéma 26 ; pas de valeur libre.
    if (s.sexe === "Homme") s.sexe = "Masculin";
    if (s.sexe === "Femme") s.sexe = "Féminin";
    if (SEXES_PERSONNAGE.indexOf(s.sexe) < 0) s.sexe = "Masculin";
    s.notes = normaliseNotes(s.notes);
    if (!s.de) s.de = DE_DEFAUT;
    s.xpTotal = Math.max(0, num(s.xpTotal, 0));
    ["dateNaissance","dateDebutCampagne"].forEach(function(k){s[k]=dateAgeTexte(dateAgeJours(s[k]));});
    s.prestige = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(num(s.prestige, 0))));
    s.effort = String(s.effort == null ? "" : s.effort) || b.effort;
    s.qualiteSommeil = String(s.qualiteSommeil == null ? "" : s.qualiteSommeil) || b.qualiteSommeil;
    var qualitesSommeil = D().temps && Array.isArray(D().temps.qualitesSommeil) ? D().temps.qualitesSommeil : [];
    if (qualitesSommeil.length && !qualitesSommeil.some(function (q) { return q.cle === s.qualiteSommeil; }))
      s.qualiteSommeil = b.qualiteSommeil;
    s.allure = String(s.allure == null ? "" : s.allure) || b.allure;
    s.allureCran = clamp(num(s.allureCran, 1), 1, 99);
    s.effAutre = clamp(Math.round(num(s.effAutre, 0)), -999, 999);
    s.effAlcool = clamp(Math.round(num(s.effAlcool, 0)), 0, 999);
    // Ancien compteur conservé à la lecture seulement, sans écran de migration.
    if (!s.horlogeAlcool || (num(s.effAlcoolSecondes, 0) > 0 && !Object.values(s.horlogeAlcool).some(Number)))
      s.horlogeAlcool = {secondes: num(s.effAlcoolSecondes, 0)};
    delete s.effAlcoolSecondes;
    if (!s.effParties || typeof s.effParties !== "object" || Array.isArray(s.effParties)) s.effParties = {};
    // Les anciens ajustements d’exposition suivent le côté actuellement actif.
    if (!s.effParties.froid && !s.effParties.chaud && s.effParties.expo) {
      var coteExpo = num((s.etat || {}).expo, 0) < 0 ? "froid" : "chaud";
      s.effParties[coteExpo] = { effet: num(s.effParties.expo.effet, 0), mod: num(s.effParties.expo.mod, 0) };
    }
    ["pr", "charge", "expo", "froid", "chaud", "ps", "contenance", "ph", "pi", "alcool", "age", "autre", "total"].forEach(function (k) {
      var d = s.effParties[k];
      if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
      s.effParties[k] = { effet: clamp(num(d.effet, 0), -999, 999), mod: clamp(num(d.mod, 0), -999, 999) };
      if (k === "pi") s.effParties[k].base = clamp(Math.round(num(d.base, 0)), 0, 999);
    });
    s.effDesactive = s.effDesactive === true;
    var pause = s.effPause;
    if(pause&&pause.parties&&!pause.parties.age)pause.parties.age={base:0,apres:0,niveau:0,effet:0,mod:0};
    if (pause && typeof pause === "object" && !Array.isArray(pause) &&
        isFinite(pause.niveau) && pause.parties && EFF_PARTIES.every(function (cle) {
          var photo = pause.parties[cle];
          return photo && ["base", "apres", "niveau", "effet", "mod"].every(function (champ) {
            return typeof photo[champ] === "number" && isFinite(photo[champ]);
          });
        })) {
      s.effPause = { niveau: clamp(num(pause.niveau, 0), 0, 999), parties: {} };
      EFF_PARTIES.forEach(function (cle) {
        var photo = pause.parties[cle], copie = {};
        ["base", "apres", "niveau", "effet", "mod"].forEach(function (champ) { copie[champ] = clamp(photo[champ], -999, 999); });
        s.effPause.parties[cle] = copie;
      });
    } else s.effPause = null;
    var desUtilises = s.desUtilises;
    s.desUtilises = {};
    if (desUtilises && typeof desUtilises === "object") Object.keys(desUtilises).forEach(function (k) {
      if (/^(?:0|[1-9]\d?)$/.test(k) && Number(k) < 99 && desUtilises[k] === true) s.desUtilises[k] = true;
    });
    s.desTailles = Array.isArray(s.desTailles)
      ? s.desTailles.slice(0, 99).map(function (t) {
          t = num(t, 0);
          return [4, 6, 8, 10, 12].indexOf(t) >= 0 ? t : null;
        })
      : [];
    s.temperature = clamp(Math.round(num(s.temperature, b.temperature) * 10) / 10, -999, 999);
    s.temperatureMonde = s.temperatureMonde === true;
    s.rayonsSoleil = s.rayonsSoleil === true;
    // Les horloges sont stockées en J/H/M/S, jamais en total de secondes. Une
    // valeur débordante est reportée vers l'unité supérieure. Digestion et
    // Exposition utilisent exactement la même forme que l'horloge du monde.
    function normaliseHorloge(v, gardeRegime) {
      var h = (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
      // Le solveur peut atteindre une frontière à une fraction de seconde.
      // Relire l'état ne doit pas modifier les valeurs gardées par l'historique.
      var hs = Math.max(0, Number(h.secondes) || 0);
      var hm = Math.max(0, Math.floor(Number(h.minutes) || 0)) + Math.floor(hs / 60); hs %= 60;
      var hh = Math.max(0, Math.floor(Number(h.heures) || 0)) + Math.floor(hm / 60); hm %= 60;
      var hj = Math.max(0, Math.floor(Number(h.jours) || 0)) + Math.floor(hh / 24); hh %= 24;
      var out = { jours: hj, heures: hh, minutes: hm, secondes: hs };
      if (gardeRegime) out.regime = String(h.regime == null ? "" : h.regime);
      return out;
    }
    s.horloge = normaliseHorloge(s.horloge, false);
    s.horlogeDigestion = normaliseHorloge(s.horlogeDigestion, false);
    s.horlogeExposition = normaliseHorloge(s.horlogeExposition, true);
    s.horlogeAlcool = normaliseHorloge(s.effAlcool > 0 ? s.horlogeAlcool : null, false);
    s.argent = pnum(s.argent);

    // ---- caractéristiques ----
    // Les huit du socle, plus toute caractéristique que les règles déclarent
    // aujourd'hui : une caractéristique ajoutée demain arrive à zéro
    // sans modifier les valeurs existantes.
    if (!s.caracs || typeof s.caracs !== "object" || Array.isArray(s.caracs)) s.caracs = b.caracs;
    var departCarac = 0;
    var listeCaracs = CARACS.slice();
    caracsData().forEach(function (c) {
      if (c && c.cle && listeCaracs.indexOf(c.cle) < 0) listeCaracs.push(c.cle);
    });
    Object.keys(s.caracs).forEach(function (k) { if (listeCaracs.indexOf(k) < 0) listeCaracs.push(k); });
    listeCaracs.forEach(function (c) {
      s.caracs[c] = clamp(num(s.caracs[c], departCarac), -9999, 9999);
    });
    // Les points achetés : entiers positifs, et un zéro ne s'écrit pas. Une
    // clé qui n'est plus une caractéristique connue est GARDÉE, comme dans
    // `caracs` : on ne jette pas ce que le joueur a payé.
    var achats = (s.caracsXp && typeof s.caracsXp === "object" && !Array.isArray(s.caracsXp))
      ? s.caracsXp : {};
    s.caracsXp = {};
    Object.keys(achats).forEach(function (c) {
      var n = clamp(Math.round(num(achats[c], 0)), 0, Number.MAX_SAFE_INTEGER);
      if (n > 0) s.caracsXp[c] = n;
    });
    // LES LEVIERS. Le rangement boucle sur le CATALOGUE, jamais sur l'état : un
    // levier dont le nom n'est pas au catalogue disparaît au premier
    // enregistrement, sans un mot. C'est le prix d'un état qui ne grossit pas
    // tout seul, et c'est pourquoi le catalogue se tient à jour AVANT d'écrire
    // le module qui pose le levier.
    s.caracsLeviers = tableLeviers(s.caracsLeviers, Object.assign({total:9999}, CARAC_LEVIERS));
    reprendValeursCaracs(s);

    // ---- valeurs courantes ----
    if (!s.etat || typeof s.etat !== "object" || Array.isArray(s.etat)) s.etat = b.etat;
    ["pv", "pe", "pm", "pi", "pr", "ps", "ph", "pc", "rupture"].forEach(function (k) {
      var v = s.etat[k];
      if (v === null || v === undefined || v === "") { s.etat[k] = null; return; }
      var n = parseFloat(v);
      // Même précision que le calcul et la sauvegarde du passage du temps.
      s.etat[k] = isFinite(n) ? clamp(Math.round(n * 1e6) / 1e6, -99999, 99999) : null;
    });
    // expo et contenance ne sont PAS nullables : 0 y est une vraie valeur
    s.etat.expo = clamp(snum(s.etat.expo), -99999, 99999);
    s.etat.contenance = clamp(pnum(s.etat.contenance), 0, 99999);
    if (!(s.etat.contenance > 0))
      s.horlogeDigestion = { jours: 0, heures: 0, minutes: 0, secondes: 0 };

    // ---- les leviers des capacités ----
    // Aucune liste de clés n'est imposée : une capacité ajoutée demain dans les
    // règles reçoit ses neuf boîtes sans qu'on rouvre ce fichier.
    s.capsLeviers = tableLeviers(s.capsLeviers, CAP_LEVIERS);

    // ---- compétences ----
    if (!Array.isArray(s.comps)) s.comps = [];
    var vusComps = {};
    s.comps = s.comps.filter(function (c) { return c && typeof c === "object"; }).map(function (c) {
      var id = String(c.id == null ? "" : c.id);
      if (!id || vusComps[id]) id = uid("c");   // deux entrées de même id se confondraient
      vusComps[id] = 1;
      return {
        id: id,
        nom: capFirst(String(c.nom == null ? "" : c.nom).trim()),
        groupe: String(c.groupe == null ? "" : c.groupe).trim(),
        rang: clamp(num(c.rang, 0), 0, rangs().length ? rangMax() : 5)
      };
    });
    // Les leviers ne parlent que de compétences qui existent : une clé orpheline
    // (compétence supprimée par une version qui l'ignorait) voyagerait pour rien.
    rangeDispositionComps(s);
    s.compsLeviers = tableLeviers(s.compsLeviers, COMP_LEVIERS, vusComps);

    if (s.taille === "enorme") s.taille = "tres-grande";
    if (!TAILLES_PERSONNAGE.some(function (taille) { return taille[0] === s.taille; })) s.taille = "moyenne";
    var options = s.combatOptions || {}, attaqueOptions = options.attaques || {}, defenseOptions = options.defenses || {};
    s.combatOptions = { attaques: { utiliseRessources: attaqueOptions.utiliseRessources == null ? !!(attaqueOptions.utiliseEndurance || attaqueOptions.utiliseMana) : !!attaqueOptions.utiliseRessources, utiliseMunition: !!attaqueOptions.utiliseMunition, lente: !!attaqueOptions.lente, impregnation: typeof attaqueOptions.impregnation === "string" ? attaqueOptions.impregnation : "" },
      defenses: { utiliseRessources: defenseOptions.utiliseRessources == null ? !!defenseOptions.utiliseEndurance : !!defenseOptions.utiliseRessources, lente: !!defenseOptions.lente, degatsAuto: !!defenseOptions.degatsAuto } };
    var combatAffichage = s.combatAffichage || {};
    s.combatAffichage = {
      modificateursAttaque: combatAffichage.modificateursAttaque !== false,
      defenseSans: combatAffichage.defenseSans !== false,
      defenseEsquive: combatAffichage.defenseEsquive !== false,
      modificateursDefense: combatAffichage.modificateursDefense !== false
    };
    var cm = s.combatModifiers || {};
    s.combatModifiers = { attaques: {}, attaquesPrimaires: {}, attaquesMultiplicateurs: {}, tauxDegats: {}, protections: {}, resistances: {} };
    var legacyPhysique=cm.legacyPhysique && typeof cm.legacyPhysique==="object" ? JSON.parse(JSON.stringify(cm.legacyPhysique)) : {};
    ["attaques","protections","resistances"].forEach(function(k){
      if(cm[k] && ["contondant","perforant","tranchant"].some(function(t){return snum(cm[k][t])!==0;}))legacyPhysique[k]={contondant:snum(cm[k].contondant),perforant:snum(cm[k].perforant),tranchant:snum(cm[k].tranchant)};
    });
    if(Object.keys(legacyPhysique).length)s.combatModifiers.legacyPhysique=legacyPhysique;
    ["attaques", "protections", "resistances"].forEach(function (k) {
      ["physique", "feu", "froid", "eclair", "decomposition", "ethere", "brut"].forEach(function (t) {
        var ancienne = cm[k] || {};
        var n = Number(t === "physique" && ancienne.physique === undefined ? Math.max(snum(ancienne.contondant),snum(ancienne.perforant),snum(ancienne.tranchant)) : ancienne[t]); s.combatModifiers[k][t] = isFinite(n) ? n : 0;
      });
      // Archives uniquement : conserver les anciennes clés sans les réutiliser
      // dans les calculs Physique ni dans les champs visibles.
      ["contondant","perforant","tranchant"].forEach(function(t){var v=cm[k]&&cm[k][t];if(v===undefined && legacyPhysique[k])v=legacyPhysique[k][t];if(v!==undefined && isFinite(Number(v)))s.combatModifiers[k][t]=Number(v);});
    });
    ["attaquesPrimaires", "attaquesMultiplicateurs", "tauxDegats"].forEach(function (k) {
      combatTypes().forEach(function (t) {
        var v = cm[k] && cm[k][t], n = Number(v);
        if (v != null && isFinite(n)) s.combatModifiers[k][t] = n;
      });
    });
    // ---- attaques ----
    // La référence d'arme est validée APRÈS l'inventaire, parce que les anciens
    // objets ne portent pas encore nécessairement leur `ref`. Ici on ne fait
    // qu'assainir la forme et garantir l'identité de chaque raccourci.
    if (!Array.isArray(s.attaques)) s.attaques = [];
    s.attaques = s.attaques.filter(function (a) { return a && typeof a === "object"; })
      .map(function (a) {
        return {
          id: String(a.id || "") || uid("atk"),
          arme: String(a.arme || ""),
          nom: String(a.nom || ""),
          personnalisee: normAttaquePersonnalisee(a.personnalisee, vusComps),
          utiliseEndurance: !!a.utiliseEndurance,
          utiliseMunition: !!a.utiliseMunition,
          munition: String(a.munition || ""),
          miroir: !!a.miroir
        };
      });

    if (!s.defenses || typeof s.defenses !== "object" || Array.isArray(s.defenses)) s.defenses = {};
    var esquive = s.defenses.esquive || {};
    s.defenses.esquive = { comp: vusComps[esquive.comp] ? String(esquive.comp) : "", utiliseEndurance: !!esquive.utiliseEndurance };
    s.defenses.entrees = (Array.isArray(s.defenses.entrees) ? s.defenses.entrees : []).filter(function (a) { return a && typeof a === "object"; }).map(function (a) {
      return { id: String(a.id || "") || uid("def"), nom: String(a.nom || ""), arme: String(a.arme || ""),
        personnalisee: normCombatLibre(a.personnalisee, vusComps), utiliseEndurance: !!a.utiliseEndurance };
    });

    // ---- avantages ----
    if (!Array.isArray(s.avantages)) s.avantages = [];
    s.avantages = s.avantages.filter(function (a) { return a && typeof a === "object"; }).map(function (a, index) {
      return {
        id: String(a.id || ("av-legacy-" + index)),
        nom: String(a.nom == null ? "" : a.nom),
        cout: pnum(a.cout),
        desc: String(a.desc == null ? "" : a.desc)
      };
    });

    // ---- arts, techniques et rangs ----
    // La migration 19 crée les arts ; le schéma 20 conserve les diviseurs dans les listes.
    // Cette lecture tolère aussi une fiche partiellement migrée : aucune entrée
    // plate ne disparaît si elle arrive sans être passée par OwdMigr.
    function normRangTechnique(r) {
      r = r && typeof r === "object" ? r : {};
      return {
        id: String(r.id || "") || uid("tr"),
        nom: String(r.nom == null ? "" : r.nom),
        xp: Math.max(0, num(r.xp, 0)),
        rupture: clamp(num(r.rupture, 0), 0, 999),
        desc: String(r.desc == null ? "" : r.desc),
        mode: r.mode === "markdown" ? "markdown" : "plain",
        memoire: r.memoire === true
      };
    }
    function normDiviseurTechnique(d) {
      d = d && typeof d === "object" ? d : {};
      return {
        id: String(d.id || "") || uid("td"),
        type: "divider",
        nom: String(d.nom == null ? "" : d.nom),
        replie: d.replie === true
      };
    }
    function normTechnique(t) {
      t = t && typeof t === "object" ? t : {};
      // Une technique à structure ancienne peut être trouvée dans un art après
      // un import incomplet : on la garde en conservant son coût global.
      var ancien = !Array.isArray(t.rangs), listeRangs;
      if (ancien) {
        var nbAncien = clamp(num(t.rangs, 1), 1, 20);
        listeRangs = [];
        for (var ar = 0; ar < nbAncien; ar++) listeRangs.push(normRangTechnique({ nom: "Rang " + (ar + 1) }));
      } else {
        listeRangs = t.rangs.filter(function (r) { return r && typeof r === "object"; })
          .slice(0, 20).map(normRangTechnique);
      }
      if (!listeRangs.length) listeRangs.push(normRangTechnique({ nom: "Rang 1" }));
      var acquis = clamp(num(t.rang, 0), 0, listeRangs.length);
      return {
        id: String(t.id || "") || uid("t"),
        nom: String(t.nom == null ? "" : t.nom),
        rang: acquis,
        rangs: listeRangs,
        affichage: ["tout", "acquis", "meilleur"].indexOf(t.affichage) >= 0 ? t.affichage : "tout",
        legacyXp: Math.max(0, num(t.legacyXp, ancien ? num(t.xp, 0) : 0)),
        legacyRupture: clamp(num(t.legacyRupture, ancien ? num(t.rupture, 0) : 0), 0, 999),
        legacyDesc: String(t.legacyDesc == null ? (ancien ? (t.desc || "") : "") : t.legacyDesc),
        offert: clamp(num(t.offert, 0), 0, listeRangs.length)
      };
    }
    if (!Array.isArray(s.techniques)) s.techniques = [];
    function normEntreeTechnique(t) {
      return t && t.type === "divider" ? normDiviseurTechnique(t) : normTechnique(t);
    }
    var artsNormalises = [], techniquesAnciennes = [];
    s.techniques.filter(function (a) { return a && typeof a === "object"; }).forEach(function (a) {
      if (a.type === "divider") { artsNormalises.push(normDiviseurTechnique(a)); return; }
      if (!Array.isArray(a.techniques)) { techniquesAnciennes.push(a); return; }
      artsNormalises.push({
        id: String(a.id || "") || uid("art"),
        nom: String(a.nom == null ? "" : a.nom),
        techniques: a.techniques.filter(function (t) { return t && typeof t === "object"; }).map(normEntreeTechnique)
      });
    });
    if (techniquesAnciennes.length) {
      var aClasser = artsNormalises.filter(function (a) { return a.id === "art-a-classer"; })[0];
      if (!aClasser) {
        aClasser = artsNormalises.filter(function (a) { return a.nom.toLocaleLowerCase() === "à classer"; })[0];
      }
      if (!aClasser) { aClasser = { id: "art-a-classer", nom: "À classer", techniques: [] }; artsNormalises.unshift(aClasser); }
      techniquesAnciennes.forEach(function (t) { aClasser.techniques.push(normTechnique(t)); });
    }
    s.techniques = artsNormalises;

    // ---- classements Recettes et Notes : groupes / éléments / entrées ----
    // Les deux modules partagent la même forme. Les diviseurs ne sont permis
    // que dans les deux premières listes ; une entrée finale ne porte que son
    // nom, son texte et le format Brut / Markdown.
    function normaliseListeOrganisee(liste, prefixe) {
      if (!Array.isArray(liste)) return [];
      function normaliseDiviseur(d, prefix) {
        return { id: String(d.id || "") || uid(prefix), type: "divider",
          nom: String(d.nom == null ? "" : d.nom), replie: d.replie === true };
      }
      function normaliseEntrees(listeEntrees) {
        if (!Array.isArray(listeEntrees)) return [];
        var vus = {};
        return listeEntrees.filter(function (e) { return e && typeof e === "object"; }).map(function (e) {
          var id = String(e.id || ""); if (!id || vus[id]) id = uid("li"); vus[id] = 1;
          return { id: id, nom: String(e.nom == null ? "" : e.nom),
            desc: String(e.desc == null ? "" : e.desc), mode: e.mode === "markdown" ? "markdown" : "plain" };
        });
      }
      function normaliseElements(listeElements) {
        if (!Array.isArray(listeElements)) return [];
        var vus = {};
        return listeElements.filter(function (e) { return e && typeof e === "object"; }).map(function (e) {
          if (e.type === "divider") return normaliseDiviseur(e, "ld");
          var id = String(e.id || ""); if (!id || vus[id]) id = uid("le"); vus[id] = 1;
          return { id: id, nom: String(e.nom == null ? "" : e.nom),
            entrees: normaliseEntrees(e.entrees) };
        });
      }
      var vusGroupes = {};
      return liste.filter(function (g) { return g && typeof g === "object"; }).map(function (g) {
        if (g.type === "divider") return normaliseDiviseur(g, "ld");
        var id = String(g.id || ""); if (!id || vusGroupes[id]) id = uid(prefixe); vusGroupes[id] = 1;
        return { id: id, nom: String(g.nom == null ? "" : g.nom), elements: normaliseElements(g.elements) };
      });
    }
    s.recettes = normaliseListeOrganisee(s.recettes, "lg");
    s.notesOrganisees = normaliseListeOrganisee(s.notesOrganisees, "lg");

    // ---- armes et leurs gestes ----
    if (!Array.isArray(s.armes)) s.armes = [];
    s.armes = s.armes.filter(function (a) { return a && typeof a === "object"; }).map(function (a) {
      var gestes = Array.isArray(a.gestes) ? a.gestes : [];
      return {
        id: String(a.id || "") || uid("a"),
        nom: String(a.nom == null ? "" : a.nom),
        prise: String(a.prise == null ? "" : a.prise),
        parade: String(a.parade == null ? "" : a.parade),
        reduction: String(a.reduction == null ? "" : a.reduction),
        // l'ID d'une compétence, jamais son nom : le nom se renomme
        comp: String(a.comp == null ? "" : a.comp),
        note: String(a.note == null ? "" : a.note),
        gestes: normGestes(gestes)
      };
    });
    // une arme qui pointe sur une compétence disparue perd son lien plutôt que
    // de lancer un jet au nom de rien
    s.armes.forEach(function (a) { if (a.comp && !vusComps[a.comp]) a.comp = ""; });

    // ---- vêtements ----
    if (!Array.isArray(s.vetements)) s.vetements = [];
    var types = ["physique", "feu", "froid", "eclair", "decomposition", "ethere", "brut"];
    s.vetements = s.vetements.filter(function (v) { return v && typeof v === "object"; }).map(function (v) {
      var res = {
        id: String(v.id || "") || uid("v"),
        nom: String(v.nom == null ? "" : v.nom),
        froid: snum(v.froid), chaud: snum(v.chaud), poids: pnum(v.poids),
        porte: v.porte !== false,
        note: String(v.note == null ? "" : v.note)
      };
      types.forEach(function(t) {
        res["res_" + t] = snum(v["res_" + t]);
        res["prot_" + t] = snum(v["prot_" + t]);
      });
      return res;
    });

    // ---- inventaire illustré ----
    if (!s.inv || typeof s.inv !== "object" || Array.isArray(s.inv)) s.inv = b.inv;
    if (!s.inv.opts || typeof s.inv.opts !== "object" || Array.isArray(s.inv.opts)) s.inv.opts = b.inv.opts;
    s.inv.opts.cols = clamp(num(s.inv.opts.cols, b.inv.opts.cols), 1, 5);
    // chaque réglage garde SON défaut quand il manque (un opts partiel ne doit
    // pas allumer un affichage éteint par défaut)
    ["nom", "qte", "poids", "total", "vign"].forEach(function (k) {
      s.inv.opts[k] = s.inv.opts[k] === undefined ? b.inv.opts[k] : !!s.inv.opts[k];
    });
    var coinsDefaut=b.inv.opts.coins;
    if(!s.inv.opts.coins||typeof s.inv.opts.coins!=="object"||Array.isArray(s.inv.opts.coins))s.inv.opts.coins={};
    Object.keys(coinsDefaut).forEach(function(k){if(["aucun","nom","qte","poids","poidsTotal","volume","volumeTotal","da"].indexOf(s.inv.opts.coins[k])<0)s.inv.opts.coins[k]=coinsDefaut[k];});
    // Les anciens groupes libres ne survivent pas : le schéma 3 les a remis au
    // grenier, et l'emplacement « ou » les remplace.
    delete s.inv.groupes;
    delete s.inv.comptes;
    if (!Array.isArray(s.inv.objets)) s.inv.objets = [];
    // LE PRIX DE VENTE AUTOMATIQUE (null) n'existait pas : un champ laissé vide
    // s'enregistrait 0. Tout 0 d'avant veut donc dire « non rempli », et passe
    // une fois pour toutes en automatique ; venteAuto marque ce passage fait.
    if (!s.inv.venteAuto) {
      s.inv.objets.forEach(function (o) { if (o && typeof o === "object" && pnum(o.vente) === 0) o.vente = null; });
      s.inv.venteAuto = 1;
    }
    effetsNormalise(s);
    s.inv.objets = s.inv.objets.filter(function (o) { return o && typeof o === "object"; }).map(function (o) {
      window.OwdInventoryData.migrateEquipment(o);
      var a = o.arme && typeof o.arme === "object" && !Array.isArray(o.arme) ? o.arme : null;
      return enrichitObjet({
        id: String(o.id == null ? "" : o.id),   // LIBRE et facultatif : c'est le joueur qui le pose
        // ref ne se donne pas et ne s'affiche pas : il identifie CET objet dans
        // CETTE fiche pour qu'un module survive à un renommage.
        ref: String(o.ref == null ? "" : o.ref) || uid("o"),
        nom: o.nom == null ? "" : String(o.nom),
        img: o.img == null ? "" : String(o.img),
        qte: pnum(o.qte === undefined ? 1 : o.qte),
        poids: o.poids === null ? null : pnum(o.poids),
        encombre: o.encombre===null?null:pnum(o.encombre),
        // « places » est le nom de CLÉ du volume d'un aliment : le livre dit
        // « volume », la clé garde son nom, qui voyage dans les Attributes
        places: o.places===null?null:pnum(o.places),
        emplacements: Math.max(0,Math.floor(num(o.emplacements,1))),
        tenueDeuxMains: o.tenueDeuxMains === true,
        prerequis: o.prerequis && typeof o.prerequis === "object" ? o.prerequis : {},
        nourri: !!o.nourri,
        // Types « contenant » et « contenu » : la chaîne porte leur catégorie.
        // Une valeur inconnue est conservée plutôt qu'effacée : une archive ou
        // un mod peut connaître une catégorie que les règles du jour n'ont plus.
        // Vide = l'objet n'est pas de ce type. `dans` référence le contenant
        // interne qui reçoit un Contenu ; ce lien est validé après la passe.
        contenant: o.contenant == null ? "" : String(o.contenant),
        contenu: o.contenu == null ? "" : String(o.contenu),
        dans: o.dans == null ? "" : String(o.dans),
        achat: venteNum(o.achat), vente: venteNum(o.vente),
        desc: o.desc == null ? "" : String(o.desc),
        ou: INV_LIEUX.indexOf(o.ou) >= 0 || invEstEp(o.ou) ? o.ou : "terre",
        // le rang de l'EMPLACEMENT qu'il tient, dans la ceinture ou sur le sac
        emp: Math.max(-1, Math.floor(num(o.emp, -1))),
        rapide: !!o.rapide,
        vet: INV_VETEMENTS.indexOf(o.vet) >= 0 || o.vet === "hautbas" ? o.vet : "",
        poches: snum(o.poches),
        froid: snum(o.froid), chaud: snum(o.chaud),
        res_contondant: snum(o.res_contondant), prot_contondant: snum(o.prot_contondant),
        res_perforant: snum(o.res_perforant), prot_perforant: snum(o.prot_perforant),
        res_tranchant: snum(o.res_tranchant), prot_tranchant: snum(o.prot_tranchant),
        res_feu: snum(o.res_feu), prot_feu: snum(o.prot_feu),
        res_froid: snum(o.res_froid), prot_froid: snum(o.prot_froid),
        res_eclair: snum(o.res_eclair), prot_eclair: snum(o.prot_eclair),
        res_decomposition: snum(o.res_decomposition), prot_decomposition: snum(o.prot_decomposition),
        res_ethere: snum(o.res_ethere), prot_ethere: snum(o.prot_ethere),
        res_brut: snum(o.res_brut), prot_brut: snum(o.prot_brut),
        // un type (bague) ; une case d'avant (bagueG) redevient son type
        acc: accType(o.acc),
        sac: !!o.sac,
        cap: pnum(o.cap),
        ceint: !!o.ceint,
        // ce qu'une ceinture ou un sac offre d'EMPLACEMENTS, et l'encombrance
        // au plus qu'un emplacement accepte
        ep: Math.floor(snum(o.ep)),
        ebMax: pnum(o.ebMax),
        arme: a ? {
          attaque: String(a.attaque == null ? "" : a.attaque),
          degats: String(a.degats == null ? "" : a.degats),
          modsDegats: normModsArme(a.modsDegats),
          parade: String(a.parade == null ? "" : a.parade),
          reduction: String(a.reduction == null ? "" : a.reduction),
          modsParade: normModsArme(a.modsParade),
          // l'ID d'une compétence, jamais son nom : le nom se renomme
          comp: a.comp && vusComps[a.comp] ? String(a.comp) : "",
          // clé stable d'un type d'arme lu dans armes.md ; une valeur inconnue
          // est conservée pour qu'une archive ou un mod ne perde rien.
          type: String(a.type == null ? "" : a.type),
          // Prérequis : garder les huit entrées au round-trip et au transfert.
          for: pnum(a.for), dex: pnum(a.dex), vig: pnum(a.vig), end: pnum(a.end),
          res: pnum(a.res), fer: pnum(a.fer), int: pnum(a.int), cha: pnum(a.cha),
          // donnée technique de placement : la carte ne l'affiche plus.
          mains: num(a.mains, 1) === 2 ? 2 : 1
        } : null
      }, o);
    });
    // Un Contenu imbriqué n'occupe PAS une case normale : son lien `dans`
    // désigne le `ref` d'un Contenant de même catégorie. Une sauvegarde cassée,
    // un contenant supprimé ou deux contenus visant le même slot ne doivent pas
    // rendre l'objet invisible : le lien invalide est simplement libéré au sac.
    var contenantsParRef = Object.create(null);
    s.inv.objets.forEach(function (o) {
      if (o && o.ref && (o.contenant || o.sac)) contenantsParRef[o.ref] = o;
    });
    s.inv.objets.forEach(function (o) {
      if (!o || !o.dans) return;
      var p = contenantsParRef[o.dans];
      var cycle = p === o, walk = p, seen = {};
      while(walk && walk.dans && !cycle){if(seen[walk.ref]||walk.dans===o.ref){cycle=true;break;}seen[walk.ref]=true;walk=contenantsParRef[walk.dans];}
      if (!p || cycle || (!p.sac && (!o.contenu || String(o.contenu) !== String(p.contenant)))) {
        o.dans = "";
        o.ou = "terre";
        o.emp = -1;
        return;
      }
      if(p.sac) { if(o.ou!=="sacep") {o.ou="sac";o.emp=-1;} return; }
      // Plusieurs objets peuvent viser ce même contenant ; sa limite n'est qu'indicative.
      // `ou` reste un repli compatible avec les anciens schémas ; pendant que
      // `dans` est posé, l'interface et les calculs d'encombrement l'ignorent.
      o.ou = "sac";
      o.emp = -1;
    });

    // Un ancien objet d'arme ne portait pas de type. Quand son nom correspond
    // exactement à une arme du livre, on peut poser la clé sans inventer : le
    // nom vient du joueur, la clé et le nombre de mains viennent des règles.
    s.inv.objets.forEach(function (o) {
      if (!o.arme) return;
      var d = null;
      armesData().forEach(function (x) {
        if (!d && x && x.cle && ((o.arme.type && x.cle === o.arme.type) ||
            (!o.arme.type && pli(x.nom) === pli(o.nom)))) d = x;
      });
      if (!d) return;
      if (!o.arme.type) o.arme.type = String(d.cle);
      if (o.mains == null && (d.mains === 1 || d.mains === 2)) o.mains = d.mains;
      o.arme.mains = o.mains;
    });
    // UNE CASE, UN OBJET, ET LE BON : une case de vêtement ne prend que son
    // type de vêtement, la case du sac à dos qu'un sac. Ce qui n'y a pas sa
    // place, ou arrive second, retourne au sac plutôt que de disparaître.
    // Un objet à DEUX cases (robe, arme à deux mains) les prend toutes deux,
    // ancré sur la sienne ; qu'une seule soit déjà prise, et il retourne au sac.
    window.OwdInventoryData.normalizeSlots(s.inv.objets);
    var prises = {};
    s.inv.objets.forEach(function (o) {
      if (INV_CASES.indexOf(o.ou) < 0) return;
      if (!casePermise(o, o.ou)) { o.ou = "sac"; return; }
      o.ou = ancrage(o, o.ou);
      var cases = casesDe(o);
      if (cases.some(function (c) { return prises[c]; })) { o.ou = "sac"; return; }
      cases.forEach(function (c) { prises[c] = 1; });
    });
    rangeEmplacements(s.inv.objets);
    // Une ancienne poche contenant un objet trop grand est vidée sur le sol,
    // sans supprimer l’objet ni lui faire consommer artificiellement la charge.
    window.OwdInventoryData.bind(s.inv.objets);

    // Une attaque dont l'objet a disparu garde sa référence : en édition le
    // joueur peut lui choisir une nouvelle arme. On ne la supprime surtout pas
    // en silence, parce que l'objet peut aussi revenir lors d'un import.

    // ---- coffres, interrupteurs, disposition, mods ----
    if (!s.modData || typeof s.modData !== "object" || Array.isArray(s.modData)) s.modData = {};
    Object.keys(s.modData).forEach(function (k) {
      var d = s.modData[k];
      if (!d || typeof d !== "object") delete s.modData[k];
    });
    // interrupteurs : seuls les modules COUPÉS y figurent (false). Tout le
    // reste s'efface, pour qu'un module retiré un jour ne laisse pas de trace.
    if (!s.modActifs || typeof s.modActifs !== "object" || Array.isArray(s.modActifs)) s.modActifs = {};
    Object.keys(s.modActifs).forEach(function (k) { if (s.modActifs[k] !== false) delete s.modActifs[k]; });
    // Disposition ÉPARSE : on valide ce qui est là sans rien matérialiser.
    // Écrire un « ordre » vide chez tout le monde ferait voyager une liste
    // inutile jusque dans les Attributes Roll20, et un module ajouté demain
    // n'apparaîtrait pas chez un personnage rangé avant lui.
    if (!s.modules || typeof s.modules !== "object" || Array.isArray(s.modules)) s.modules = {};
    if (s.modules.ordre !== undefined) {
      var vusOrdre = {};
      s.modules.ordre = (Array.isArray(s.modules.ordre) ? s.modules.ordre : [])
        .map(function (id) { return String(id == null ? "" : id); })
        .filter(function (id) {
          if (!id || vusOrdre[id]) return false;   // un id en double décalerait le rangement
          vusOrdre[id] = 1;
          return true;
        });
      // « Récupération » vit désormais dans la grande colonne de droite,
      // juste APRÈS Compétences. Une fiche qui ne lui a PAS donné de place
      // explicite suit ce nouveau rangement natif, même si une version
      // précédente l'avait injectée automatiquement dans la colonne du milieu.
      // Une place explicite reste souveraine : un joueur qui a déplacé le
      // module volontairement ne voit jamais son choix écrasé.
      var placeRecup = s.modules.place && typeof s.modules.place === "object" &&
                       !Array.isArray(s.modules.place) && s.modules.place.recuperation;
      if (!placeRecup) {
        var iRecup = s.modules.ordre.indexOf("recuperation");
        if (iRecup >= 0) s.modules.ordre.splice(iRecup, 1);
        var iComps = s.modules.ordre.indexOf("comps");
        if (iComps >= 0) s.modules.ordre.splice(iComps + 1, 0, "recuperation");
      }
    }
    if (Array.isArray(s.modules.ordre) && !(s.modules.place && s.modules.place.effets)) {
      s.modules.ordre = s.modules.ordre.filter(function(id){return id!=="effets";});
      var ir=s.modules.ordre.indexOf("recuperation");if(ir>=0)s.modules.ordre.splice(ir+1,0,"effets");
    }
    if (s.modules.place !== undefined) {
      var src = s.modules.place, place = {};
      if (src && typeof src === "object" && !Array.isArray(src)) {
        Object.keys(src).forEach(function (id) {
          var p = src[id];
          if (!id || !p || typeof p !== "object" || Array.isArray(p)) return;
          var q = {};
          if (typeof p.onglet === "string" && p.onglet) q.onglet = p.onglet;
          if (typeof p.colonne === "string" && p.colonne) q.colonne = p.colonne;
          // une entrée qui ne dit ni onglet ni colonne ne déplace rien : elle
          // ne ferait qu'occuper la place et voyager pour rien
          if (q.onglet || q.colonne) place[id] = q;
        });
      }
      s.modules.place = place;
    }
    // Mods du personnage. Le moteur (owd-mods.js) fait foi quand il est là :
    // c'est lui qui connaît la forme d'un mod. Sans lui, la fiche s'en tient au
    // strict nécessaire, mais elle ne s'en dispense JAMAIS : un état venu
    // d'ailleurs (import, Attributes d'un autre joueur) ne doit pas entrer sans
    // contrôle, et un mod sans id ni code ne pourrait ni tourner ni se nommer.
    if (!Array.isArray(s.mods)) s.mods = [];
    if (window.OwdMods && typeof window.OwdMods.normalise === "function") {
      try {
        var normes = window.OwdMods.normalise(s.mods);
        if (Array.isArray(normes)) s.mods = normes;
      } catch (e) {}
    }
    var vusMods = {};
    s.mods = s.mods.filter(function (m) { return m && typeof m === "object"; }).filter(function (m) {
      // L'id impose son alphabet : il sert de clé partout (avis du navigateur,
      // journal « [mod:<id>] », coffre du module qu'il remplacerait). MÊME
      // règle que le moteur (idPropre) et que le formulaire : les trois chemins
      // doivent donner le MÊME id, sans quoi l'empreinte changerait selon le
      // chemin pris et le joueur réautoriserait un mod qu'il connaît déjà.
      m.id = idMod(m.id);
      m.nom = String(m.nom == null ? "" : m.nom);
      m.actif = m.actif !== false;
      if (typeof m.pour !== "string" || !m.pour) delete m.pour;
      if (typeof m.notes !== "string" || !m.notes) delete m.notes;
      var api = parseInt(m.apiMin, 10);
      if (isFinite(api)) m.apiMin = clamp(api, 0, 999); else delete m.apiMin;
      if (!m.id || typeof m.src !== "string" || vusMods[m.id]) return false;
      vusMods[m.id] = 1;
      return true;
    });
    return s;
  }
  // un modificateur : décimal borné, jamais nul par accident
  function modNombre(v) {
    var n = parseFloat(v);
    return isFinite(n) ? clamp(Math.round(n * 100) / 100, -9999, 9999) : 0;
  }
  // L'ancien levier Total rejoint Valeur, sans couche de calcul supplémentaire.
  // La création n'est comptée qu'une fois ; les avantages restent indépendants.
  function reprendValeursCaracs(s) {
    var tables=s.caracsLeviers, total=tables.total;
    if(!total)return;
    var valeur=tables.valeur||{},cles={};
    Object.keys(total).forEach(function(b){Object.keys(total[b]).forEach(function(c){cles[c]=true;});});
    function lire(t,c){return function(b){return t&&t[b]?t[b][c]:undefined;};}
    function affine(l){
      if(l('force')!==undefined)return {a:0,b:l('force'),force:true};
      var p=chaineMul(l('m1'))*chaineMul(l('m2')),q=chaineMul(l('m3'))*chaineMul(l('m4'));
      return {a:p*q,b:((chaineAdd(l('a1'))+chaineAdd(l('a2')))*p+chaineAdd(l('a3'))+chaineAdd(l('a4')))*q};
    }
    Object.keys(cles).forEach(function(c){
      var cr=creation(),base=chaine(lire(tables.creation,c),num(s.caracs[c],0));
      if(cr)base=clamp(base,num(cr.min,0),num(cr.max,Infinity));
      var lv=lire(valeur,c),lt=lire(total,c),v=affine(lv),t=affine(lt);
      var regleValeur=Object.keys(valeur).some(function(k){return valeur[k][c]!==undefined;});
      var a=t.a*v.a,b=t.a*(base+v.b)+t.b-base;
      var achat=num(s.caracsXp[c],0),effectif=Math.max(0,chaine(lire(valeur,c),achat));
      var cible=Math.max(0,chaine(lire(total,c),base+effectif)-base);
      Object.keys(valeur).forEach(function(k){delete valeur[k][c];});
      function pose(k,n){if(!valeur[k])valeur[k]={};valeur[k][c]=n;}
      // Les cas constants et les bornes non linéaires gardent leur résultat exact.
      if(v.force||t.force||!isFinite(a)||!isFinite(b)||Math.abs(a)>MULT_BORNE||
         Math.abs(Math.round(Math.max(0,a*achat+b)*100)/100-cible)>.005){pose('force',cible);}
      else if(!regleValeur){
        // Conserver les cases existantes lorsque seule la base change.
        var p=chaineMul(lt('m1'))*chaineMul(lt('m2')),q=chaineMul(lt('m3'))*chaineMul(lt('m4'));
        if(q){
          Object.keys(total).forEach(function(k){if(total[k][c]!==undefined)pose(k,total[k][c]);});
          var ajout=chaineAdd(lt('a3'))+base*p-base/q;
          if(ajout!==0)pose('a3',ajout);
        }else pose('force',cible);
      }else {if(a!==1)pose('m1',a);if(b!==0)pose('a3',b);}
      var range=tableLeviers({valeur:valeur},CARAC_LEVIERS).valeur;
      if(Math.abs(Math.max(0,chaine(lire(range,c),achat))-cible)>.005){
        Object.keys(valeur).forEach(function(k){delete valeur[k][c];});pose('force',cible);
      }
    });
    tables.valeur=valeur;delete tables.total;
    s.caracsLeviers=tableLeviers(tables,CARAC_LEVIERS);
  }

  // ---------- LES TROIS CATALOGUES DE LEVIERS ----------
  // UN LEVIER ABSENT D'ICI EST JETÉ EN SILENCE au premier rangement : le
  // rangement boucle sur ces tables, jamais sur l'état. Écrire le module avant
  // le catalogue, c'est écrire un réglage qui disparaît au rechargement sans
  // qu'aucune erreur ne paraisse. La valeur est la BORNE des ajouts de ce
  // levier — l'échelle de ce qu'il règle, pas un plafond de jeu.
  var CARAC_LEVIERS = { creation: 50, valeur: Number.MAX_SAFE_INTEGER, xp: Number.MAX_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER, avantage: Number.MAX_SAFE_INTEGER };
  var CAP_LEVIERS = { max: 99999 };
  var COMP_LEVIERS = { bonus: 999, des: 99, xp: 9999, rupture: 99, offerts: 99 };

  var BOITES_AJOUT = ["a1", "a2", "a3", "a4"];
  var BOITES_FACTEUR = ["m1", "m2", "m3", "m4"];

  // Une table de leviers : levier -> boîte -> clé. Trois niveaux, tous ÉPARS.
  //
  // LES NEUTRES NE SE RANGENT PAS, et ils ne sont pas les mêmes : un ajout de
  // zéro et un facteur de un ne changent rien, donc ils s'effacent ; un FORÇAGE
  // à zéro, lui, se range — c'est le seul moyen d'obtenir zéro à coup sûr, et
  // le confondre avec « pas de forçage » perdrait le réglage.
  //
  // `cles`, s'il est donné, est la table des clés encore vivantes : tout ce qui
  // ne s'y trouve plus s'en va.
  function tableLeviers(src, bornes, cles) {
    var out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) src = {};
    Object.keys(bornes).forEach(function (nom) {
      var t = src[nom];
      if (!t || typeof t !== "object" || Array.isArray(t)) return;
      var borne = bornes[nom];
      var boites = {};
      var pose = function (boite, cle, v) {
        if (!boites[boite]) boites[boite] = {};
        boites[boite][cle] = v;
      };
      var force = t.force;
      if (force && typeof force === "object" && !Array.isArray(force)) {
        Object.keys(force).forEach(function (cle) {
          if (cles && !cles[cle]) return;
          var v = parseFloat(force[cle]);
          if (!isFinite(v)) return;          // vide = pas de forçage
          pose("force", cle, clamp(Math.round(v * 100) / 100, -Math.max(99999, borne), Math.max(99999, borne)));
        });
      }
      BOITES_AJOUT.forEach(function (boite) {
        var m = t[boite];
        if (!m || typeof m !== "object" || Array.isArray(m)) return;
        Object.keys(m).forEach(function (cle) {
          if (cles && !cles[cle]) return;
          var v = parseFloat(m[cle]);
          if (!isFinite(v) || v === 0) return;   // un ajout de zéro n'est pas un réglage
          pose(boite, cle, clamp(Math.round(v * 100) / 100, -borne, borne));
        });
      });
      BOITES_FACTEUR.forEach(function (boite) {
        var m = t[boite];
        if (!m || typeof m !== "object" || Array.isArray(m)) return;
        Object.keys(m).forEach(function (cle) {
          if (cles && !cles[cle]) return;
          var v = parseFloat(m[cle]);
          if (!isFinite(v) || v === 1) return;   // un facteur de un n'est pas un réglage
          pose(boite, cle, clamp(Math.round(v * 100) / 100, -MULT_BORNE, MULT_BORNE));
        });
      });
      if (Object.keys(boites).length) out[nom] = boites;
    });
    return out;
  }

  // Carte de forçages : zéro est une valeur explicite, le vide efface la clé.
  function carteForcages(src) {
    var out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v === null || v === undefined || v === "") return;
      var n = parseFloat(v);
      if (isFinite(n)) out[k] = clamp(Math.round(n * 100) / 100, -99999, 99999);
    });
    return out;
  }
  // Carte de MODIFICATEURS : zéro = pas d'entrée, la clé s'efface. L'inverse
  // exact de la précédente, et c'est voulu — un zéro n'est pas un réglage.
  function carteNombres(src) {
    var out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    Object.keys(src).forEach(function (k) {
      var n = modNombre(src[k]);
      if (n) out[k] = n;
    });
    return out;
  }
