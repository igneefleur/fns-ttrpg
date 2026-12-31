  // ---------- les modules natifs ----------
  // L'ordre de cette table EST l'ordre par défaut de la fiche : chaque module
  // tombe dans sa colonne, à la suite de ceux déjà déclarés pour elle.
  // buildTop, buildHead et buildEnvoi n'y sont pas : la barre d'outils,
  // l'en-tête et la barre d'envoi ne sont pas des modules, ils encadrent les
  // onglets et ne se déplacent pas.
  //
  // CETTE TABLE NE SE REMANIE JAMAIS : chaque mount() en repart
  // (modules = MODULES_NATIFS.slice()). Sans cette copie intacte, un mod qui
  // remplace un module natif le remplacerait pour toujours — même désinstallé,
  // la fiche n'aurait plus l'original à remettre.
  var MODULES_NATIFS = [
    // ---- onglet Fiche ----
    { id: "caracs",       titre: "CARACTÉRISTIQUES", onglet: "fiche", colonne: "gauche", build: buildCaracs },
    { id: "effort",       titre: "EFFORT / TEMPS / ÉCOULEMENT", onglet: "fiche", colonne: "gauche", build: buildEffort },
    { id: "exposition",   titre: "EXPOSITION",       onglet: "fiche", colonne: "gauche", build: buildExposition },
    { id: "survie",       titre: "SURVIE",           onglet: "fiche", colonne: "gauche", build: buildSurvie },
    { id: "pi",           titre: "INNOCENCE",        onglet: "fiche", colonne: "gauche", build: buildPi },
    // TROIS RÉSERVES, TROIS MODULES : même forme, mais on ne les lit pas au
    // même moment, et elles se déplacent — ou se coupent — l'une sans l'autre.
    { id: "pv",           titre: "PV",               onglet: "fiche", colonne: "milieu", build: buildPv },
    { id: "pe",           titre: "PE",               onglet: "fiche", colonne: "milieu", build: buildPe },
    { id: "pm",           titre: "PM",               onglet: "fiche", colonne: "milieu", build: buildPm },
    { id: "mouvement",    titre: "MOUVEMENT",        onglet: "fiche", colonne: "milieu", build: buildMouvement },
    { id: "pc",           titre: "PC",               onglet: "fiche", colonne: "milieu", build: buildPc },
    { id: "contenance",   titre: "CONTENANCE",       onglet: "fiche", colonne: "milieu", build: buildContenance },
    { id: "effondrement", titre: "EFFONDREMENT",     onglet: "fiche", colonne: "milieu", build: buildEffondrement },
    { id: "desaction",    titre: "ACTIONS",          onglet: "fiche", colonne: "droite", build: buildDesAction },
    { id: "attaque",      titre: "ATTAQUES",          onglet: "fiche", colonne: "droite", build: buildAttaque },
    { id: "defense",      titre: "DÉFENSES",         onglet: "fiche", colonne: "droite", build: buildDefense },
    { id: "comps",        titre: "COMPÉTENCES",      onglet: "fiche", colonne: "droite", build: buildComps },
    { id: "recuperation", titre: "RÉCUPÉRATION",     onglet: "fiche", colonne: "droite", build: buildRecuperation },
    { id: "effets", titre: "EFFETS", onglet: "fiche", colonne: "droite", build: buildEffets },
    // ---- onglet Recettes ----
    // Trois colonnes comme les Arts : Catégories, Recettes, Entrées.
    { id: "recettes", titre: "RECETTES", onglet: "recettes", colonne: "milieu", build: buildRecettes },
    // ---- onglet Arts ----
    // Pleine largeur, seul de son onglet : les trois colonnes sont portées par
    // le module lui-même, comme dans l'architecture des listes organisées.
    { id: "techniques", titre: "TECHNIQUES", onglet: "art", colonne: "milieu", build: buildTechniques },
    // ---- onglet Équipement ----
    { id: "inv",          titre: "INVENTAIRE",       onglet: "equipement", colonne: "milieu",    build: buildInv },
    // ---- onglet Bio ----
    // La prose, dans son propre onglet : ce qui se lit ne se met pas devant ce
    // qui se joue, et ces deux zones sont les seules de la fiche qu'on ne
    // consulte pas en combat. « bg » porte le nom de son champ d'état.
    { id: "age",          titre: "ÂGE",             onglet: "bio", colonne: "gauche", build: buildAge },
    { id: "xp",           titre: "XP",              onglet: "bio", colonne: "gauche", build: buildXpAge },
    { id: "bg",           titre: "BIO",              onglet: "bio", colonne: "gauche", build: buildBio },
    { id: "avantages",    titre: "AVANTAGES",        onglet: "bio", colonne: "gauche", build: buildAvantages },
    { id: "notes",        titre: "JOURNAL",          onglet: "bio", colonne: "droite", build: buildNotes },
    // ---- onglet Notes ----
    // Un espace de classement indépendant du journal chronologique de Bio.
    { id: "notesOrganisees", titre: "NOTES", onglet: "notes", colonne: "milieu", build: buildNotesOrganisees },
    // ---- onglet Options ----
    // Deux colonnes qui se répondent : à gauche ce qui touche aux valeurs et au
    // dispositif, à droite ce qui touche à la fiche et aux longues listes.
    { id: "actions",      titre: "FICHE",            onglet: "options", colonne: "droite", build: buildActions },
    { id: "modcaracs",    titre: "RÉGLAGES DES CARACTÉRISTIQUES", onglet: "options", colonne: "gauche", build: buildModCaracs },
    { id: "optcaps",      titre: "RÉGLAGES DES CAPACITÉS", onglet: "options", colonne: "droite", build: buildOptCaps },
    // les points de rupture DISPONIBLES, à forcer : un réglage, pas un geste de jeu
    // « Affichage » n'existe que dans Roll20 ; son absence sur le site laisse
    // les deux colonnes à égalité.
    { id: "affichage",    titre: "AFFICHAGE",        onglet: "options", colonne: "gauche", build: buildAffichage, pour: affichagePresent },
    { id: "filtres",      titre: "OUTILS DE FILTRE", onglet: "options", colonne: "droite", build: buildFiltres },
    { id: "mods",         titre: "MODS",             onglet: "options", colonne: "gauche", build: buildMods },
    { id: "modules",      titre: "MODULES",          onglet: "options", colonne: "gauche", build: buildModules },
    { id: "journal",      titre: "JOURNAL",          onglet: "options", colonne: "gauche", build: buildJournal },
    // le titre dit ce que le bloc AFFICHE : « Compétences » le confondrait avec
    // celui de l'onglet Fiche, dans le plan comme partout où les modules se
    // nomment
    { id: "optcomps",     titre: "RÉGLAGES DES COMPÉTENCES", onglet: "options", colonne: "droite", build: buildOptComps }
  ];
  modules = MODULES_NATIFS.slice();

