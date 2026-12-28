  // ---- 14. Inventaire (pleine largeur) ----
  // QUATRE GROUPES FIXES, et rien d'autre dans l'onglet Équipement :
  //
  //   SUR SOI     [main gauche] [main droite]  ·  [ceinture] [sac à dos]
  //               [tête] [haut] [mains] [bas] [pieds]        ← les cinq VÊTEMENTS
  //               [boucles d'oreilles] [collier] [sous-vêtement] [poignet G] [poignet D]
  //               [bague G] [bague D] [cheville G] [cheville D] [cape]
  //   CEINTURE    les emplacements (ep) de la ceinture portée
  //   POCHES      ce que les vêtements et accessoires portés laissent emporter (en L)
  //   SAC À DOS   les emplacements du sac porté, PUIS ce qu'il contient (en L)
  //
  // Les cases de Sur soi sont TOUJOURS là, vides ou pleines ; chacune ne prend
  // que ce qui s'y porte. Un EMPLACEMENT tient un seul exemplaire, jusqu'à
  // l'encombrance au plus de sa ceinture ou de son sac, et ne compte dans
  // aucune capacité ; ils se montrent tous, même vides, avant tout le reste et
  // sur leurs propres lignes. Poches et sac se remplissent de tuiles, cinq par
  // ligne au plus.
  // Le détail de l'objet choisi occupe la colonne de droite : c'est là qu'on
  // dit ce qu'est un objet (vêtement, sac à dos, arme) et où il se trouve.
  //
  // Les images importées d'un fichier sont réduites en vignette pour tenir dans
  // la fiche (et dans les Attributes Roll20) ; préférer une URL quand c'est
  // possible.
  function invVignetteObjet(it){
    if(!it.img)return el('div','pc-obj-ph','?');
    var img=el('img');img.alt='';img.draggable=false;img.src=it.img;return img;
  }
  var INV_NOMS = {
    mainG: "Main gauche", mainD: "Main droite", deuxMains: "2 Mains", ceinture: "Ceinture", dos: "Sac à dos",
    tete: "Tête", mains: "Mains", haut: "Haut", bas: "Bas", pieds: "Pieds",
    sousvet: "Sous-vêtement", hautbas: "Robe",
    oreilles: "Boucles d'oreilles", collier: "Collier",
    poignetG: "Poignet gauche", poignetD: "Poignet droit",
    bagueG: "Bague gauche", bagueD: "Bague droite",
    chevilleG: "Cheville gauche", chevilleD: "Cheville droite", cape: "Cape",
    poignet: "Poignet", bague: "Bague", cheville: "Cheville",
    ceint: "Ceinture", sacep: "Sac à dos", poches: "Poches", sac: "Sac à dos", terre: "Par terre"
  };
  Object.assign(INV_NOMS,{"ceinture":"Bassin","dos":"Dos","ventre":"Ventre","flancD":"Flanc droit","flancG":"Flanc gauche","svTete":"Crâne","svVisage":"Visage","svCou":"Cou","svTaille":"Bassin","svTorse":"Torse","svBrasD":"Bras droit","svBrasG":"Bras gauche","svMainD":"Main droite","svMainG":"Main gauche","svJambeD":"Jambe droite","svJambeG":"Jambe gauche","svPiedD":"Pied droit","svPiedG":"Pied gauche","vTete":"Crâne","vVisage":"Visage","vCou":"Cou","vTaille":"Bassin","vTorse":"Torse","vBrasD":"Bras droit","vBrasG":"Bras gauche","vMainD":"Main droite","vMainG":"Main gauche","vJambeD":"Jambe droite","vJambeG":"Jambe gauche","vPiedD":"Pied droit","vPiedG":"Pied gauche","surCou":"Cou","surTorse":"Torse","surBrasD":"Bras droit","surBrasG":"Bras gauche","surJambeD":"Jambe droite","surJambeG":"Jambe gauche","aCheveux":"Cheveux","aFront":"Front","aOeilD":"Œil droit","aOeilG":"Œil gauche","aOreilleD":"Oreille droite","aOreilleG":"Oreille gauche","aCou":"Cou","aPoitrine":"Poitrine","aBrasD":"Bras droit","aBrasG":"Bras gauche","aPoignetD":"Poignet droit","aPoignetG":"Poignet gauche","aMainD1":"Main droite","aMainG1":"Main gauche","aJambeD":"Jambe droite","aJambeG":"Jambe gauche","aChevilleD":"Cheville droite","aChevilleG":"Cheville gauche","surTete":"Crâne","surVisage":"Visage","surMainD":"Main droite","surMainG":"Main gauche","surPiedD":"Pied droit","surPiedG":"Pied gauche"});
  var invEquipTab="vetement";
  var INV_EQUIP_POINTS={"mainD":[103,198],"mainG":[426,198],"dos":[290,220],"ceinture":[265,271],"svTete":[265,141],"svVisage":[265,161],"svCou":[265,181],"svTaille":[265,271],"svTorse":[265,220],"svBrasD":[193,195],"svBrasG":[335,195],"svMainD":[103,198],"svMainG":[426,198],"svJambeD":[225,350],"svJambeG":[304,350],"svPiedD":[240,450],"svPiedG":[290,450],"vTete":[265,141],"vVisage":[265,161],"vCou":[265,181],"vTaille":[265,271],"vTorse":[265,220],"vBrasD":[193,195],"vBrasG":[335,195],"vMainD":[103,198],"vMainG":[426,198],"vJambeD":[225,350],"vJambeG":[304,350],"vPiedD":[240,450],"vPiedG":[290,450],"surCou":[265,181],"surTorse":[265,220],"surBrasD":[193,195],"surBrasG":[335,195],"surJambeD":[225,350],"surJambeG":[304,350],"aCheveux":[265,140],"aFront":[265,150],"aOeilD":[258,154],"aOeilG":[272,154],"aOreilleD":[251,161],"aOreilleG":[279,161],"aCou":[265,181],"aPoitrine":[265,218],"aBrasD":[193,195],"aBrasG":[335,195],"aPoignetD":[124,199],"aPoignetG":[405,199],"aMainD1":[103,198],"aMainG1":[426,198],"aJambeD":[225,350],"aJambeG":[304,350],"aChevilleD":[239,450],"aChevilleG":[290,450],"surTete":[265,141],"surVisage":[265,161],"surMainD":[103,198],"surMainG":[426,198],"surPiedD":[240,450],"surPiedG":[290,450]};
  var INV_EQUIP_LAYOUT={"sousvetement":[[2,0],[1,0],[3,0],[2,1],[0,1],[4,1],[0,2],[4,2],[2,2],[1,3],[3,3],[1,4],[3,4]],"vetement":[[2,0],[1,0],[3,0],[2,1],[0,1],[4,1],[0,2],[4,2],[2,2],[1,3],[3,3],[1,4],[3,4]],"survetement":[[2,0],[1,0],[3,0],[2,1],[0,1],[4,1],[0,2],[4,2],[2,2],[1,3],[3,3],[1,4],[3,4]],"accessoire":[[1,0],[3,0],[0,1],[4,1],[0,0],[4,0],[2,1],[2,2],[1,1],[3,1],[0,2],[4,2],[0,3],[4,3],[1,4],[3,4],[1,5],[3,5]]};
  var INV_VITRUVE="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100%\" height=\"100%\" viewBox=\"83.136 119.951 363.432 363.431\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\r\n  <title>Homme de Vitruve — contour blanc</title>\r\n  <desc># Adaptation monochrome en contour blanc de 1 px non redimensionnable; fond et intérieur transparents. Original : Vitruvian Man icon 30259, x0n0x (The Noun Project), CC BY 3.0. Source : https://commons.wikimedia.org/wiki/File:Vitruvian_Man_icon_30259.svg ; Licence : https://creativecommons.org/licenses/by/3.0/ . Modification : remplissage supprimé, contours blancs uniformisés.</desc>\r\n  <circle cx=\"264.852\" cy=\"264.851\" r=\"212.663\" vector-effect=\"non-scaling-stroke\" />\r\n  <path d=\"M250.023,165.131c0.19,0.845,0.652,1.357,1.117,1.357c0.231,0,0.462-0.125,0.664-0.396c0.07,0.693,0.143,1.339,0.213,1.903  c0.508,4.061,0.987,6.118,3.263,8.483c3.661,3.807,6.382,5.221,9.645,5.221s5.837-1.414,9.498-5.221  c2.274-2.366,2.756-4.423,3.264-8.483c0.07-0.564,0.145-1.21,0.213-1.903c0.202,0.272,0.435,0.396,0.663,0.396  c0.467,0,0.929-0.512,1.118-1.357c0.326-1.45,0.436-2.284,1.342-5.329c0.905-3.046,0.326-3.843-0.183-4.279  c-0.16-0.138-0.395-0.201-0.656-0.201c-0.517,0-1.149,0.242-1.598,0.641c0.115-2.819,0.188-5.941,0.188-9.358  c0-9.789-11.311-11.312-13.921-11.312c-2.609,0-13.922,1.522-13.922,11.312c0,3.417,0.072,6.539,0.188,9.358  c-0.446-0.399-1.081-0.641-1.599-0.641c-0.263,0-0.496,0.062-0.657,0.201c-0.508,0.436-1.088,1.233-0.182,4.279  C249.588,162.848,249.697,163.682,250.023,165.131z M297.263,459.235c-3.771-2.418-5.365-4.108-7.251-5.849  c-1.885-1.74-0.289-5.222-0.87-9.137c-0.58-3.915-0.725-5.076,2.031-17.257c2.755-12.182,4.205-21.607,4.06-31.904  c-0.145-10.296-3.335-14.646-3.479-18.707c-0.146-4.06,0.146-8.846-0.146-15.227s0.047-9.328,1.207-16.869  c1.161-7.541,2.514-17.982,3.285-31.711c0.773-13.729,0.437-23.105-1.159-30.355c-1.595-7.25-4.061-11.793-1.838-19.43  c2.224-7.636-0.192-13.537-0.481-19.723c-0.29-6.185,0.193-5.802,2.997-9.765c2.804-3.963,6.479-22.623,8.604-29.971  c2.125-7.349,2.707-7.443,2.707-7.443c17.112-1.933,22.815-6.091,26.296-8.411s3.094-1.933,9.281-2.803  c6.188-0.87,12.374-2.32,23.3-8.411c10.927-6.09,24.751-16.531,24.751-16.531c0.613,0.018,1.223,0.029,1.823,0.029  c5.626,0,10.503-0.861,12.771-3.22c2.514-2.61,3.868-2.708,5.126-2.708c1.257,0,2.61,0,5.123,0s4.448-1.353,3.48-3.383  c-0.702-1.471-6.382-1.675-9.453-1.675c-1.165,0-1.955,0.029-1.955,0.029s2.515-1.835,5.8-4.638  c3.285-2.802,4.062-1.547,8.701-4.255c4.641-2.708,3.385-4.543,3.385-4.543c-5.896,1.933-11.021,3.288-17.69,4.543  c-6.671,1.255-10.347,5.028-20.302,9.088c-9.956,4.06-20.11,4.931-36.836,9.764c-16.724,4.833-28.326,13.244-28.326,13.244  c-3.357-0.512-6.418-0.734-9.205-0.734c-18.17,0-24.783,9.438-26.827,9.438c-0.01,0-0.02,0-0.028,0  c-1.72-0.07-5.628-2.955-8.132-5.155c-0.49,0.848-1.1,1.68-1.917,2.532c-4.104,4.269-7.237,5.932-11.171,5.932  c-3.983,0-7.263-1.72-11.316-5.932c-0.814-0.848-1.422-1.677-1.911-2.52c-2.454,2.171-6.388,5.071-8.138,5.144  c-0.009,0-0.018,0-0.025,0c-2.042,0-8.661-9.438-26.829-9.438c-2.789,0-5.847,0.222-9.203,0.734c0,0-11.604-8.411-28.328-13.244  s-26.878-5.703-36.834-9.764c-9.957-4.061-13.632-7.833-20.303-9.088s-11.797-2.61-17.692-4.543c0,0-1.255,1.835,3.386,4.543  c4.642,2.708,5.415,1.453,8.701,4.255c3.285,2.803,5.8,4.638,5.8,4.638s-0.79-0.029-1.955-0.029c-3.071,0-8.751,0.202-9.452,1.675  c-0.969,2.03,0.968,3.383,3.479,3.383s3.865,0,5.123,0s2.612,0.098,5.125,2.708c2.271,2.359,7.146,3.22,12.772,3.22  c0.601,0,1.211-0.011,1.824-0.029c0,0,13.823,10.441,24.75,16.531c10.927,6.091,17.111,7.541,23.301,8.411  c6.188,0.87,5.801,0.483,9.28,2.803c3.48,2.32,9.185,6.478,26.295,8.411c0,0,0.583,0.095,2.708,7.443  c2.126,7.348,5.802,26.008,8.604,29.971c2.803,3.963,3.288,3.58,2.998,9.765c-0.29,6.186-2.705,12.086-0.482,19.723  c2.224,7.636-0.242,12.179-1.838,19.429c-1.595,7.252-1.933,16.627-1.16,30.356c0.772,13.729,2.125,24.17,3.285,31.711  s1.498,10.488,1.208,16.869s0,11.167-0.146,15.227c-0.146,4.062-3.335,8.411-3.479,18.707c-0.146,10.297,1.305,19.724,4.062,31.904  c2.755,12.181,2.608,13.342,2.028,17.257c-0.579,3.915,1.017,7.396-0.87,9.137c-1.885,1.739-3.479,3.431-7.25,5.849  c-3.771,2.417-5.801,3.188-5.221,4.641c0.58,1.45,3.771,2.707,7.733,3.868c1.228,0.359,2.501,0.515,3.75,0.515  c2.781,0,5.438-0.771,7.174-1.771c2.516-1.45,3.578-1.838,6.479-1.838c2.899,0,3.865-0.87,3.962-3.094  c0.099-2.223-1.352-4.157-2.802-6.478c-1.451-2.321-1.737-3.674-1.062-5.704c0.676-2.029,0.386-2.513,0.192-5.511  c-0.192-2.998,0.096-15.952,0.192-22.042c0.097-6.091,2.225-10.438,3.577-15.854c1.354-5.415,1.45-11.794,0.87-17.015  c-0.579-5.221-0.29-5.413,0.291-10.539c0.579-5.125,2.028-12.376,3.479-20.689c1.45-8.312,2.128-13.339,2.03-21.944  s0.786-18.853,1.874-18.853s1.754,10.246,1.656,18.853c-0.099,8.605,0.581,13.632,2.029,21.944c1.45,8.313,2.9,15.564,3.48,20.689  c0.58,5.126,0.87,5.318,0.29,10.539s-0.482,11.6,0.87,17.015c1.354,5.416,3.479,9.765,3.578,15.854  c0.098,6.09,0.385,19.044,0.192,22.042s-0.482,3.48,0.191,5.511c0.676,2.03,0.388,3.383-1.062,5.704  c-1.45,2.319-2.899,4.255-2.803,6.478c0.097,2.224,1.062,3.094,3.964,3.094c2.899,0,3.963,0.388,6.479,1.838  c1.735,1.002,4.392,1.771,7.174,1.771c1.249,0,2.521-0.154,3.75-0.515c3.963-1.161,7.152-2.418,7.732-3.868  C303.062,462.425,301.033,461.652,297.263,459.235z M186.803,207.219c6.104-1.334,5.606-1.562,9.676-0.601  c3.292,0.782,8.442,2.595,19.04,0.494c3.748-0.743,6.015-1.892,8.461-0.421c-0.258-1.006-0.506-1.949-0.728-2.714  c-0.981-3.395-1.593-5.096-1.932-5.923c-16.188-1.984-22.165-5.991-25.77-8.406l-0.36-0.24c-2.499-1.666-2.499-1.666-5.88-2.107  c-0.682-0.091-1.481-0.195-2.438-0.329c-2.262-0.317-4.665-0.729-7.441-1.491c-2.896-0.054-5.973,0.007-9.172,0.245  c-17.361,1.287-27.179,4.004-37.929,3.667c-10.744-0.344-15.505-2.602-22.194-1.457c-6.69,1.144-11.971,1.661-18.17,1.898  c0,0-0.537,2.16,4.756,3.08c5.293,0.925,5.584-0.521,9.637,0.963c4.06,1.482,7.058,2.33,7.058,2.33s-9.925,3.272-10.127,5.51  c-0.201,2.241,2.085,2.837,4.44,1.962c2.354-0.875,3.623-1.346,4.803-1.783c1.181-0.437,2.482-0.818,5.747,0.755  c3.264,1.572,8.881,0.315,14.795-2.09c0,0,16.596,4.979,28.955,6.886C174.395,209.353,180.698,208.559,186.803,207.219z   M437.736,189.833c-6.2-0.237-11.479-0.754-18.17-1.898c-6.688-1.145-11.449,1.113-22.194,1.457  c-10.749,0.337-20.566-2.379-37.929-3.667c-3.198-0.238-6.275-0.299-9.173-0.245c-2.774,0.761-5.18,1.174-7.439,1.491  c-0.957,0.134-1.757,0.238-2.438,0.329c-3.381,0.441-3.381,0.441-5.88,2.107l-0.36,0.24c-3.611,2.422-9.606,6.438-25.768,8.404  c-0.34,0.827-0.952,2.529-1.934,5.925c-0.223,0.766-0.47,1.708-0.728,2.714c2.447-1.471,4.714-0.322,8.46,0.421  c10.598,2.101,15.749,0.288,19.041-0.494c4.069-0.962,3.57-0.734,9.676,0.601c6.104,1.339,12.407,2.132,24.772,0.228  c12.359-1.908,28.955-6.886,28.955-6.886c5.915,2.405,11.53,3.662,14.795,2.09c3.265-1.573,4.567-1.192,5.747-0.755  c1.179,0.438,2.447,0.909,4.802,1.783c2.356,0.875,4.644,0.279,4.441-1.962c-0.201-2.238-10.127-5.51-10.127-5.51  s2.997-0.848,7.058-2.33c4.054-1.484,4.344-0.038,9.637-0.963C438.273,191.994,437.736,189.833,437.736,189.833z M231.287,312.708  c-0.638-11.294-0.507-19.657,0.415-26.357c-0.814,1.767-1.899,3.815-3.469,6.648c-4.495,8.121-9.86,18.127-13.485,30.888  c-3.625,12.764-5.512,17.257-9.716,24.653c-4.205,7.396-4.062,7.396-8.848,12.036c-4.785,4.642-12.761,16.968-17.11,34.225  c-4.351,17.257-4.786,18.707-6.962,22.188c-2.176,3.479-2.755,5.22-5.364,5.801c-2.61,0.58-5.222,1.159-9.861,1.015  c-4.641-0.146-6.091-0.146-8.556-1.015c-2.467-0.87-3.988-1.306-4.568-0.363c-0.58,0.943-0.87,3.916,1.668,5.075  c2.537,1.161,2.319,0.943,3.335,2.611c1.017,1.668,2.538,3.263,5.729,5.146c3.189,1.887,4.494,2.177,6.671,2.394  c2.175,0.218,1.957,0.218,2.973,1.958c1.015,1.739,1.74,3.189,4.713,5.221c2.974,2.031,4.858,2.32,6.381,0.87  c1.523-1.45,2.684-3.771,2.827-7.831c0.146-4.062,0.218-6.018,1.596-8.048c1.378-2.031,4.495-9.209,7.613-15.88  c3.117-6.671,4.932-10.441,9.861-15.951c4.931-5.511,9.788-8.629,12.833-16.75c3.046-8.121,3.048-9.791,5.754-13.076  c2.705-3.285,3.285-4.641,4.445-6.961c1.159-2.319,2.029-2.995,5.801-7.153c2.427-2.676,5.724-6.669,8.47-10.567  C232.923,333.44,231.885,323.361,231.287,312.708z M381.373,422.789c-2.467,0.869-3.916,0.869-8.558,1.015  c-4.641,0.146-7.251-0.435-9.86-1.015c-2.61-0.581-3.19-2.321-5.365-5.801c-2.176-3.48-2.61-4.932-6.962-22.188  c-4.351-17.257-12.326-29.583-17.111-34.225s-4.64-4.642-8.846-12.036c-4.205-7.396-6.091-11.891-9.716-24.653  c-3.626-12.761-8.991-22.767-13.486-30.888c-1.568-2.833-2.653-4.883-3.468-6.647c0.921,6.699,1.052,15.062,0.415,26.356  c-0.6,10.653-1.636,20.732-3.146,30.774c2.746,3.898,6.043,7.893,8.47,10.567c3.771,4.158,4.642,4.834,5.802,7.153  c1.159,2.32,1.74,3.676,4.444,6.961c2.705,3.285,2.707,4.955,5.754,13.076c3.045,8.121,7.902,11.238,12.834,16.75  c4.931,5.51,6.742,9.279,9.86,15.951c3.118,6.671,6.235,13.849,7.613,15.88c1.378,2.029,1.45,3.986,1.595,8.048  c0.146,4.061,1.307,6.381,2.828,7.831c1.523,1.45,3.408,1.16,6.38-0.87c2.975-2.03,3.699-3.48,4.714-5.221  c1.017-1.74,0.798-1.74,2.974-1.958c2.175-0.218,3.479-0.508,6.671-2.394c3.189-1.885,4.714-3.479,5.728-5.146  c1.017-1.668,0.799-1.45,3.336-2.611c2.538-1.159,2.248-4.132,1.668-5.075C385.36,421.483,383.838,421.919,381.373,422.789z\" vector-effect=\"non-scaling-stroke\" />\r\n  <rect x=\"93.136\" y=\"129.951\" width=\"343.432\" height=\"343.431\" vector-effect=\"non-scaling-stroke\" />\r\n</svg>";
  // le nom d'une case vide coupé à la main : les deux côtés d'une paire se
  // coupent au même endroit, jamais l'un seul parce que l'autre tient
  var CASE_LIGNES = {
    poignetG: "Poignet\ngauche", poignetD: "Poignet\ndroit",
    chevilleG: "Cheville\ngauche", chevilleD: "Cheville\ndroite"
  };
  // Les poches n'acceptent que Minuscule / Très petite. Le sol n'a aucune limite.
  function lieuPermis(o, ou) {
    if (ou === "terre" || ou === "sac" || /^sac:/.test(ou)) return true;
    if (ou === "poches") return window.OwdInventoryData.pocketFits(o);
    return casePermise(o, ou);
  }
  function champsObjet(it, q) {
    var bagWeight = it.sac ? window.OwdInventoryData.weight(state.inv.objets,it) * (pnum(it.qte)>0 ? pnum(q)/pnum(it.qte) : 0) : null;
    var fields = [["Quantité", fmtP(q)], ["Poids", it.poids===null ? "Non renseigné" : fmtP(it.poids || 0) + (q > 1 ? " (total " + fmtP(q * (it.poids || 0)) + ")" : "")],
      ["Volume", it.encombre===null?"Non renseigné":fmtP(it.encombre || 0) + " L"],
      ["Achat", prixObjetTexte(it,false)], ["Vente", prixObjetTexte(it,true)]];
    function add(k,v){if(v!=null && String(v).trim()!=="")fields.push([k,String(v)]);}
    if(it.arme){var a=it.arme;add("Type",a.type || "Arme");add("Attaque",a.attaque);var bases = baseDegatsArme(a);
      add("Dégâts", fmtP(totalDegatsBase(bases)));
      Object.keys(bases).forEach(function (t) { add("Dégâts — " + combatLibType(t), fmtP(bases[t])); });
      add("Mods dégâts",(a.modsDegats||[]).filter(Boolean).join(" · "));add("Parade",a.parade);add("Réduction",a.reduction);
      add("Mods parade",(a.modsParade||[]).filter(Boolean).join(" · "));
      var comp=(state.comps||[]).filter(function(c){return c.id===a.comp;})[0];if(comp)add("Compétence",comp.nom);
    } else if(window.OwdInventoryData.equipmentCases(it).length)add("Zones",window.OwdInventoryData.equipmentCases(it).map(function(k){return INV_NOMS[k];}).join(it.equipMode==="un"?" / ":" + "));
    else if(it.sac)add("Type","Sac à dos");else if(it.ceint)add("Type","Ceinture");
    if(it.contenant)add("Contenant",it.contenant);if(it.contenu)add("Contenu",it.contenu);
    add("Type",INV_TYPES_OBJETS[invType(it)]);add("Sous-type",window.OwdInventoryData.equipmentTypes(invType(it))?((window.OwdInventoryData.equipmentTypes(invType(it))[it.sousType]||{label:"Personnalisé"}).label):invType(it)==="sac"?"":it.sousType);add("Taille",it.taille);add("Mains",it.mains || it.arme&&it.arme.mains || 1);
    if(it.nourri){add("Contenance",it.places===null?"Non renseignée":fmtP(it.places || 0));add("PS",it.ps===null?"Non renseigné":fmtP(it.ps||0));add("PH",it.ph===null?"Non renseigné":fmtP(it.ph||0));}
    (it.effets||[]).filter(Boolean).forEach(function(id,i){var d=typeof effetDefinition==='function'?effetDefinition(id):null;add("Effet "+(i+1),d?d.nom+' — '+d.description:id);});
    if(it.nourri && typeof effetNutrition==='function')['ps','ph'].forEach(function(k){var d=effetNutrition(it,k,num(it[k],0));if(d)add('Assimilation '+k.toUpperCase(),d.nom+' — '+d.description);});
    Object.keys(it.restaurations||{}).forEach(function(k){if(it.restaurations[k])add("Restauration "+k.toUpperCase(),fmtP(it.restaurations[k])+" "+(it.unitesRestauration[k]||"points"));});
    if(it.cap)add("Capacité",fmtP(it.cap)+" L");if(it.ep)add("Accroches",fmtP(it.ep)+" acc (max. "+(it.tailleAccroche || "non renseignée")+")");
    if(it.poches)add("Poches",fmtP(it.poches)+" L");if(it.froid)add("Protection froid",fmtP(it.froid));if(it.chaud)add("Protection chaleur",fmtP(it.chaud));
    ["physique","tranchant","contondant","perforant","feu","froid","eclair","decomposition","ethere","brut"].forEach(function(t){
      var labels={eclair:"éclair",decomposition:"décomposition",ethere:"éthéré"},label=labels[t]||t;
      if(it["res_"+t])add("Résistance "+label,fmtP(it["res_"+t])+" %");if(it["prot_"+t])add("Protection "+label,fmtP(it["prot_"+t]));
    });
    var stats=it.stats||{};
    ["degats","puissance","protections","resistances"].forEach(function(k){Object.keys(stats[k]||{}).forEach(function(t){if(stats[k][t])add(({degats:"Amplification ",puissance:"Puissance ",protections:"Protection passive ",resistances:"Résistance passive "})[k]+combatLibType(t),fmtP(stats[k][t])+(k==="protections"||k==="puissance"?" pts":" %"));});});
    Object.keys(stats.couts||{}).forEach(function(k){if(stats.couts[k])add("Perte "+k.toUpperCase(),fmtP(stats.couts[k])+" %");});
    Object.keys(stats.gains||{}).forEach(function(k){if(stats.gains[k])add("Gain "+k.toUpperCase(),fmtP(stats.gains[k])+" %");});
    if(stats.innocence)add("Perte PI",fmtP(-stats.innocence)+" %");
    [["pasMarche","Vitesse de marche"," pas"],["pasEscalade","Vitesse d’escalade"," pas"],["pasNage","Vitesse de nage"," pas"],["charge","Charge"," kg"],["pcMax","PC maximum"," pts"],["memoire","Mémoire",""],["pas","Vitesse (générale historique)"," pas"],["vitesse","Vitesse (ancien barème)",""],["alterations","Résistance aux altérations"," pts"],["amplificationAlterations","Amplification des altérations"," pts"],["accesRapides","Accès rapides",""],["recuperationActionDA","Récupération d’action"," DA"]].forEach(function(x){if(stats[x[0]])add(x[1],fmtP(stats[x[0]])+x[2]);});
    [["barriere","Barrière"],["recuperationAction","Récupération d’Action"],["wolfMedic","Wolf Medic Regeneration (niveau)"],["impact","Bonus d’impact (%)"]].forEach(function(x){if(stats[x[0]])add(x[1],fmtP(stats[x[0]]));});
    if(it.sac||it.ceint||invType(it)==="survetement"){add("Accroches",it.ep);add("Taille maximale aux accroches",it.tailleAccroche);}
    if(it.sac||it.contenant)add("Capacité (L)",it.cap);
    (it.reglesManuelles||[]).forEach(function(rule){add("Propriété — gestion manuelle",rule);});
    if(bagWeight!==null)add("Poids avec contenu",fmtP(bagWeight)+" kg");
    if(it.rapide)add("Accès rapide","Oui");add("",it.desc);return fields;
  }
  function montreObjet(ref, qte) {
    var it = state && state.inv && state.inv.objets.filter(function (o) { return o.ref === ref; })[0];
    if (it) {var q=qte==null?it.qte:Math.min(pnum(qte),it.qte);if(!q)return;
      sayChat("OWD Item Show", [["Objet",it.nom || "objet"]].concat(champsObjet(it,q),
        [["Montrer","[Montrer](/owd_item_show "+packObjet(it,q)+")"]]));}
  }
  function actionObjet(ref, action) {
    function objet() { return state.inv.objets.filter(function (o) { return o.ref === ref; })[0]; }
    var it = objet(); if (!it) return;
    if (action === "montrer") { montreObjet(ref); return; }
    if (action === "donner") { donnerDialogue(it, it.qte); return; }
    if (action !== "supprimer") return;
    confirmer("Détruire un objet", "Détruire « " + (it.nom || "cet objet") + " » de l'inventaire" + (it.sac ? " avec tout son contenu" : "") + " ?", "Détruire", function () {
      var actuel = objet(); if (!actuel) return;
      window.OwdInventoryData.isolateAncestors(state.inv.objets,actuel);
      if(actuel.sac){var refs=window.OwdInventoryData.group(state.inv,actuel.ref).map(function(o){return o.ref;});
        for(var z=state.inv.objets.length-1;z>=0;z--)if(state.inv.objets[z]!==actuel&&refs.indexOf(state.inv.objets[z].ref)>=0)state.inv.objets.splice(z,1);}
      if (actuel.contenant) state.inv.objets.forEach(function (o) {
        if (String(o.dans || "") === String(ref)) { o.qte=Math.round(pnum(o.qte)*pnum(actuel.qte)*100)/100; o.dans = ""; o.ou = actuel.ou === "terre" ? "terre" : "sac"; o.emp = -1; }
      });
      state.inv.objets.splice(state.inv.objets.indexOf(actuel), 1);
      refresh(); if (invRender) invRender();
    });
  }
  var invSelectionLocale = "", invEditionObjetLocale = "";
  function invObjets(container, renderRef) {
    var items = state.inv.objets;
    var O = state.inv.opts;
    var sel = items.filter(function (o) { return o.ref === invSelectionLocale; })[0] || null;          // l'OBJET affiché au panneau
    var drag = null;         // l'objet qu'on glisse
    var panelHooks = [];     // ce que le panneau rafraîchit, vidé à chaque rendu

    // Le rouage du module ne règle que l’affichage commun aux tuiles.
    var optRow = el("div", "pc-obj-opts pc-edit-only");
    var choixCoins=[["aucun","Aucun"],["nom","Nom"],["qte","Quantité"],["poids","Poids unitaire"],["poidsTotal","Poids total"],["volume","Volume unitaire"],["volumeTotal","Volume total"],["da","Prise en main (DA)"]];
    [["hautGauche","En haut à gauche"],["hautDroite","En haut à droite"],["basGauche","En bas à gauche"],["basDroite","En bas à droite"]].forEach(function(c){
      var select=el("select","pc-select pc-edit-field");select.setAttribute("aria-label",c[1]);select.dataset.invCorner=c[0];
      choixCoins.forEach(function(v){var option=el("option",null,v[1]);option.value=v[0];option.selected=O.coins[c[0]]===v[0];select.appendChild(option);});
      select.addEventListener("change",function(){O.coins[c[0]]=select.value;render();refresh();});
      optRow.appendChild(fld(c[1],select));
    });
    var totalToggle=el("button","pc-chip"+(O.total?" on":""),"Total porté");totalToggle.type="button";totalToggle.setAttribute("aria-pressed",String(!!O.total));
    totalToggle.addEventListener("click",function(){O.total=!O.total;totalToggle.classList.toggle("on",O.total);totalToggle.setAttribute("aria-pressed",String(O.total));refresh();});optRow.appendChild(totalToggle);
    container.appendChild(optRow);

    var wrap = el("div", "pc-obj-wrap");
    var leftBox = el("div", "pc-obj-left");
    var panel = el("div", "pc-obj-panel");
    wrap.appendChild(leftBox);
    wrap.appendChild(panel);
    var tot = el("div", "pc-inv-total");
    var objetsAvecContenu=Object.create(null);
    function indexContenus(){objetsAvecContenu=Object.create(null);items.forEach(function(o){if(o.dans)objetsAvecContenu[o.dans]=true;});}
    var majGroupes = [];     // les poids des bandeaux, rafraîchis sans re-rendu

    function updateTotal() {
      indexContenus();
      tot.style.display = O.total ? "" : "none";
      majGroupes.forEach(function (f) { f(); });
      tot.textContent = "Poids porté : " + fmtP(poidsPorte()) + " / " + fmtP(charge()) + " kg";
    }

    // ---- Contenants / Contenus -------------------------------------------------
    // Un Contenant offre une case pour un contenu identique. Un Contenu est un objet complet dont
    // la catégorie doit être exactement celle du Contenant qui le reçoit. Le
    // lien voyage par `ref`, jamais par le nom affiché : renommer une gourde ne
    // fait donc pas tomber son eau.
    function assureRef(o) {
      if (o && !o.ref) o.ref = uid("o");
      return o && o.ref ? String(o.ref) : "";
    }
    function contenusDans(porteur) {
      var ref=assureRef(porteur);
      return ref?items.filter(function(o){return o!==porteur && String(o.dans||"")===ref;}):[];
    }
    function contenuDans(porteur) {return contenusDans(porteur)[0] || null;}
    function nomCategorie(cle) {
      var noms = { liquide: "Liquide", poudre: "Poudre", pate: "Pâte" }, trouve = noms[cle] || "";
      if (trouve) return trouve;
      armesData().forEach(function (a) {
        var m = a && a.munition;
        if (!trouve && m && typeof m === "object" && String(m.cle || "") === String(cle || ""))
          trouve = String(m.nom || m.cle);
      });
      return trouve || String(cle || "");
    }
    function compatibleContenu(o, porteur) {
      return !!(o && o.contenu && porteur && porteur.contenant &&
                String(o.contenu) === String(porteur.contenant));
    }
    function libereContenu(porteur, silencieux) {
      if(!silencieux)window.OwdInventoryData.isolate(items,porteur);
      var ref = porteur && porteur.ref ? String(porteur.ref) : "", n = 0;
      if (!ref) return 0;
      items.forEach(function (o) {
        if (String(o.dans || "") !== ref) return;
        if(silencieux)o.qte=Math.round(pnum(o.qte)*pnum(porteur.qte)*100)/100;
        o.dans = ""; o.ou = porteur.ou === "terre" ? "terre" : "sac"; o.emp = -1; n++;
      });
      if (n && !silencieux) flash("Le contenu a été sorti du contenant.");
      return n;
    }
    function poseContenu(o, porteur) {
      if(window.__owdCanEdit&&!window.__owdCanEdit())return false;
      if (!o || !porteur || o === porteur) return false;
      if (!o.contenu) { flash("Seul un objet de type Contenu peut être placé ici."); return false; }
      if (!porteur.contenant) { flash("Cet objet n'est pas un contenant."); return false; }
      if (!compatibleContenu(o, porteur)) {
        flash("Ce contenant accepte « " + nomCategorie(porteur.contenant) + " », pas « " +
              nomCategorie(o.contenu) + " ».");
        return false;
      }
      if(window.OwdInventoryData.group({objets:items},o.ref).some(function(x){return x.ref===porteur.ref;}))return false;
      if(!window.OwdInventoryData.canContain(items,o,porteur)){
        flash("Ce contenant contient déjà un contenu différent.");return false;
      }
      window.OwdInventoryData.isolate(items,porteur);
      window.OwdInventoryData.isolateAncestors(items,o);
      var avant=contenusDans(porteur);
      assureRef(o); assureRef(porteur);
      o.dans = porteur.ref;
      // `ou` reste un repli lisible par les anciens schémas. Tant que `dans`
      // est posé, le contenu n'apparaît pas dans le sac et n'en consomme pas
      // l'encombrement une seconde fois.
      o.ou = "sac"; o.emp = -1;
      var cible=avant.filter(function(child){return child!==o;})[0]||o;
      avant.concat([o]).forEach(function(child){
        if(child!==cible&&items.indexOf(child)>=0&&window.OwdInventoryData.canMerge(items,cible,child))window.OwdInventoryData.merge(items,cible,child);
      });
      return cible;
    }

    function vignette(file, cb) {
      var r = new FileReader();
      r.onerror = function () { flash("Image illisible."); };
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          if (!img.width || !img.height) { flash("Image illisible."); return; }   // ex. SVG sans dimensions
          // le PORTRAIT des images du livre, 84 × 128
          var W = 84, H = 128, c = document.createElement("canvas");
          c.width = W; c.height = H;
          var k = Math.max(W / img.width, H / img.height);
          var w = img.width * k, h = img.height * k;
          c.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
          cb(c.toDataURL("image/jpeg", 0.7));
        };
        img.onerror = function () { flash("Image illisible."); };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    }

    // DÉPLACER un objet vers `ou`, juste avant `cible` (null : à la fin). Une
    // case déjà prise ÉCHANGE : ce qu'elle tenait part là d'où l'objet vient,
    // ou au sac s'il n'y a pas sa place. Un objet à deux cases (robe, arme à
    // deux mains) libère les DEUX, et ce qui les tenait part au sac.
    function deplace(o, ou, cible) {
      if(window.__owdCanEdit&&!window.__owdCanEdit())return false;
      if((INV_CASES.indexOf(ou)>=0 || ou==="deuxMains") && pnum(o.qte)<1){flash("Un emplacement exige un exemplaire entier.");return false;}
      var deuxMains=ou==="deuxMains" || o.mains==="2 obligatoires" && (ou==="mainG" || ou==="mainD");
      if(ou==="deuxMains")ou="mainD";
      if (!lieuPermis(o, ou)) {
        flash(ou === "poches" ? "Les poches acceptent uniquement les objets de taille Très petite ou Minuscule (renseignez la taille de l'objet)." : "« " + INV_NOMS[ou] + " » ne prend pas cet objet.");
        return false;
      }
      var data=window.OwdInventoryData,stock=ou==="sac"||/^sac:/.test(ou), bagCible=stock?data.bagFor(items,ou):null;
      if(stock&&(/^sac:/.test(ou)&&!bagCible||bagCible&&!data.bagAccepts(items,o,bagCible))){flash("Ce contenant ne peut pas recevoir cet objet.");return false;}
      if(stock)ou="sac";
      window.OwdInventoryData.isolateAncestors(items,o);
      if(INV_CASES.indexOf(ou)>=0)window.OwdInventoryData.isolate(items,o);
      var dest = ancrage(o, ou, deuxMains), cases = casesDe(o, dest, deuxMains), vient = o.ou, sourceBag=o.ou==="sac"&&o.dans?data.bagFor(items,"sac:"+o.dans):null;
      // Tirer un Contenu hors de son petit slot le redevient un objet libre.
      window.OwdInventoryData.bind(items);
      o.dans = "";
      var chasses = [];
      cases.forEach(function (c) {
        var occ = objetEn(c);
        if (occ && occ !== o && chasses.indexOf(occ) < 0) chasses.push(occ);
      });
      o.ou = dest;
      o.tenueDeuxMains = deuxMains;
      o.emp = -1;
      chasses.forEach(function (occ) {
        // l'échange simple : un seul occupant, qui tient là d'où l'objet vient
        var retour = chasses.length === 1 && lieuPermis(occ, vient) &&
                     casesDe(occ, vient).every(function (c) { return casesDe(o).indexOf(c) < 0; });
        occ.ou = retour ? ancrage(occ, vient, false) : "sac";
        occ.dans=retour&&sourceBag&&data.bagAccepts(items,occ,sourceBag)?sourceBag.ref:"";
        occ.tenueDeuxMains = occ.mains === "2 obligatoires" && (occ.ou === "mainD" || occ.ou === "mainG");
      });
      if (cible !== undefined) {
        items.splice(items.indexOf(o), 1);
        var at = cible ? items.indexOf(cible) : -1;
        if (at < 0) items.push(o);
        else items.splice(at, 0, o);
      }
      if(dest === "sac" && bagCible && bagCible!==o) o.dans=bagCible.ref;
      window.OwdInventoryData.bind(items);
      rangeEmplacements(items);   // une ceinture ôtée rend ses emplacements
      return true;
    }

    // POSER dans l'emplacement k de la ceinture (« ceint ») ou du sac
    // (« sacep ») : UN exemplaire, qu'on détache d'une pile, et pas plus
    // encombrant que l'emplacement ne l'accepte. Ce qui l'occupait retourne
    // d'où l'objet vient s'il y tient, au sac sinon.
    function poseEp(o, lieu, k) {
      if(window.__owdCanEdit&&!window.__owdCanEdit())return null;
      if(k<0 || k+invCoutAcc(o,lieu)>nbEp(lieu)){flash("Pas assez d’accroches contiguës.");return null;}
      if (!epPermis(o, lieu)) {
        flash(o === porteurEp(lieu) ? "Un contenant ne s'accroche pas à lui-même."
          : "Cet objet dépasse la taille maximale des accroches (" + ebMaxEp(lieu) + ").");
        return null;
      }
      var vient = o.ou, vientK = o.emp, vientDans=o.dans, vientLieu=window.OwdInventoryData.storageLieu(o);
      var pose = o;
      window.OwdInventoryData.isolateAncestors(items,o);
      if (pnum(o.qte)>1) { pose=window.OwdInventoryData.split(items,o,1,uid("o")); vient=null; }
      var occ = objetEp(lieu, k);
      for(var slot=1;slot<invCoutAcc(pose,lieu);slot++){var autre=objetEp(lieu,k+slot);if(autre && autre!==pose && autre!==occ){autre.ou="sac";autre.emp=-1;autre.dans="";}}
      var bagSlot=/^sacep(?::|$)/.test(lieu)?porteurEp(lieu):null;
      pose.dans = bagSlot?bagSlot.ref:"";
      pose.ou = bagSlot?"sacep":lieu;
      pose.emp = k;
      if (occ && occ !== pose) {
        if (vient && (INV_EP.indexOf(vient) >= 0 || String(vient).indexOf("attache:")===0) && epPermis(occ, vientLieu)) { occ.ou = vient; occ.emp = vientK;occ.dans=vientDans||""; }
        else if (vient === "terre" || vient === "sac" || (vient === "poches" && lieuPermis(occ, "poches"))) { occ.ou = vient; occ.emp = -1;occ.dans=vient==="sac"&&vientDans? vientDans:""; }
        else { occ.ou = "sac"; occ.emp = -1;occ.dans=""; }
      }
      window.OwdInventoryData.bind(items);
      rangeEmplacements(items);
      return pose;
    }

    // Petit slot visible DANS la tuile d'un Contenant. Il est lui-même
    // draggable quand il est plein : on peut donc sortir son Contenu vers le
    // sac/les poches ou le déposer dans un autre Contenant compatible.
    function slotContenant(porteur) {
      var contenus=contenusDans(porteur);
      var groupe=el("div","pc-obj-content-group");
      groupe.title="Contenu";
      // Les anciens contenus restent accessibles, sans créer une case vide à côté.
      var visibles=contenus.length?contenus:[null];
      visibles.forEach(function(occ){
        var s=el("div","pc-obj-content-slot"+(occ?" plein":" vide")+(sel===occ?" sel":""));
        s.title=occ?(occ.nom||"Contenu"):"Déposer un contenu "+nomCategorie(porteur.contenant);
        if(occ){
          if(occ.img){var im=el("img");im.alt="";im.draggable=false;im.src=occ.img;s.appendChild(im);}
          else s.appendChild(el("span","pc-obj-content-ph",(nomCategorie(occ.contenu)||"?").slice(0,1).toUpperCase()));
          s.appendChild(el("span","pc-obj-content-qte","x "+fmtP(pnum(occ.qte))));
          s.draggable=ficheModifiable();
          s.addEventListener("click",function(e){e.stopPropagation();sel=occ;render();});
          s.addEventListener("dragstart",function(e){e.stopPropagation();drag=occ;s.classList.add("drag");try{e.dataTransfer.setData("text/plain","");e.dataTransfer.effectAllowed="move";if(window.__owdObjetDrag)window.__owdObjetDrag(drag.ref,e.dataTransfer);}catch(err){}});
          s.addEventListener("dragend",function(e){e.stopPropagation();drag=null;if(window.__owdObjetDragFin)window.__owdObjetDragFin();render();});
        }else s.appendChild(el("span","pc-obj-content-ph","+"));
        s.addEventListener("dragover",function(e){if(!drag||drag===porteur)return;e.preventDefault();e.stopPropagation();s.classList.toggle("over",window.OwdInventoryData.canContain(items,drag,porteur));});
        s.addEventListener("dragleave",function(e){e.stopPropagation();s.classList.remove("over");});
        s.addEventListener("drop",function(e){if(!drag)return;e.preventDefault();e.stopPropagation();var d=drag;drag=null;var contenu=poseContenu(d,porteur);if(contenu){sel=contenu;save();refresh();}render();});
        groupe.appendChild(s);
      });
      return groupe;
    }

    // Menu local aux objets : mêmes opérations que le panneau et le drag.
    var menuObjet = null, menuRef = "";
    function fermeMenu(retour) {
      var ref = menuRef;
      if (menuObjet && menuObjet.parentNode) menuObjet.parentNode.removeChild(menuObjet);
      menuObjet = null; menuRef = "";
      if (retour) Array.prototype.some.call(container.querySelectorAll(".pc-obj-tile"), function (t) {
        if (t.dataset.objectRef !== ref) return false;
        t.focus(); return true;
      });
    }
    function objetActuel(ref) {
      return items.filter(function (o) { return o.ref === ref; })[0] || null;
    }
    function avecQuantite(ref, titre, action) {
      var it = objetActuel(ref); if (!it) return;
      var body = el("div", "pc-modal-body"), q = el("input", "n");
      q.type = "number"; q.min = "0.01"; q.max = fmtP(it.qte); q.step = "any";
      q.value = fmtP(Math.min(1, it.qte / 2));
      body.appendChild(el("div", "pc-modal-note", "Indiquez une quantité inférieure à la pile (" + fmtP(it.qte) + ")."));
      body.appendChild(fld("Quantité", q));
      dialogue(titre + " — " + (it.nom || "objet"), body, function () {
        var actuel = objetActuel(ref), n = Math.round(pnum(q.value) * 100) / 100;
        if (!actuel) { flash("Cet objet n'est plus dans l'inventaire."); return; }
        if (!(n > 0 && n < actuel.qte)) { flash("Indiquez une quantité supérieure à zéro et inférieure à la pile."); q.focus(); return false; }
        try { action(actuel, n); } catch (e) { flash(e.message); return false; }
      }, titre);
    }
    function emplacementsEquipement(it) {
      if(it.arme)return ["mainD","mainG"];
      return window.OwdInventoryData.equipmentCases(it).slice();
    }
    function rangeRemplace(it) {
      var data=window.OwdInventoryData,bag=data.bags(items).find(function(b){return b!==it&&data.bagAccepts(items,it,b);});
      deplace(it,bag?"sac:"+bag.ref:"terre");
    }
    function equipeObjet(it) {
      var lieux = emplacementsEquipement(it).filter(function (ou) { return casePermise(it, ou); });
      if (!lieux.length) return;
      var libre = lieux.filter(function (ou) { return casesDe(it, ou).every(function (c) { return !objetEn(c); }); });
      var ou = libre[0] || lieux[0], remplaces = [];
      casesDe(it, ou).forEach(function (c) { var o = objetEn(c); if (o && o !== it && remplaces.indexOf(o) < 0) remplaces.push(o); });
      var pose = it;
      if(pnum(it.qte)>1)pose=window.OwdInventoryData.split(items,it,1,uid("o"));
      if (deplace(pose, ou)) { remplaces.forEach(rangeRemplace); sel = pose; Object.keys(window.OwdInventoryData.equipGroups).forEach(function(k){if(window.OwdInventoryData.equipGroups[k].indexOf(ou)>=0)invEquipTab=k;}); render(); refresh(); }
    }
    function accrocheObjet(it, lieu) {
      if (!nbEp(lieu) || !epPermis(it, lieu)) return;
      var k = 0;
      for (var i = 0; i < nbEp(lieu); i++) if (!objetEp(lieu, i)) { k = i; break; }
      var occ = objetEp(lieu, k), pose = poseEp(it, lieu, k);
      if (pose) { if (occ && occ !== pose) rangeRemplace(occ); sel = pose; render(); refresh(); }
    }
    function ouvreMenu(it, e) {
      if(!ficheModifiable()){e.preventDefault();return;}
      e.preventDefault(); e.stopPropagation(); fermeMenu();
      if (!objetActuel(it.ref)) return;
      var r = e.currentTarget.getBoundingClientRect();
      menuRef = it.ref; menuObjet = el("div", "pc-inv-context");
      menuObjet.setAttribute("role", "menu");
      menuObjet.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
      menuObjet.setAttribute("aria-label", "Actions — " + (it.nom || "objet"));
      var groupes = [], part = pnum(it.qte) > 1;
      function entree(label, fn, danger) { return { label: label, fn: fn, danger: danger }; }
      groupes.push([entree("Montrer", function (o) { montreObjet(o.ref); })].concat(part ? [entree("Montrer une partie", function (o) {
        avecQuantite(o.ref, "Montrer une partie", function (a, q) { montreObjet(a.ref, q); });
      })] : []));
      groupes.push([entree("Donner", function (o) { donnerDialogue(o, o.qte, "all"); })].concat(part ? [entree("Donner une partie", function (o) {
        donnerDialogue(o, Math.min(1, o.qte / 2), "part");
      })] : []));
      if (part) groupes.push([entree("Séparer une partie", function (o) {
        avecQuantite(o.ref, "Séparer une partie", function (a, q) { window.OwdInventoryData.split(items, a, q, uid("o")); render(); refresh(); });
      })]);
      groupes.push([entree("Détruire", function (o) { actionObjet(o.ref, "supprimer"); }, true)].concat(part ? [entree("Détruire une partie", function (o) {
        avecQuantite(o.ref, "Détruire une partie", function (a, q) { window.OwdInventoryData.isolateAncestors(items,a); a.qte = Math.round((a.qte - q) * 100) / 100; render(); refresh(); });
      }, true)] : []));
      if (it.sac) groupes.push([entree("Voir son contenu", function (o) {
        sel = o; render(); var contenu = panel.querySelector(".pc-obj-tiles");
        if (contenu) contenu.scrollIntoView({ block: "nearest" });
      })]);
      var deplacements = [], bags=window.OwdInventoryData.bags(items);
      bags.forEach(function(bag){
        if(bag!==it&&!(it.ou==="sac"&&it.dans===bag.ref)&&window.OwdInventoryData.bagAccepts(items,it,bag))deplacements.push(entree(bags.length===1&&bag.ou==="dos"?"Déplacer dans le sac à dos":"Déplacer dans : "+nomPortage(bag),function(o){
          if(deplace(o,"sac:"+bag.ref)){sel=o;render();refresh();}
        }));
      });
      if (lieuPermis(it, "poches") && (it.ou !== "poches" || it.dans)) deplacements.push(entree("Déplacer dans les poches", function (o) {
        if (deplace(o, "poches")) { sel = o; render(); refresh(); }
      }));
      if (it.ou !== "terre" || it.dans) deplacements.push(entree("Déplacer par terre", function (o) {
        if (deplace(o, "terre")) { sel = o; render(); refresh(); }
      }));
      if (deplacements.length) groupes.push(deplacements);
      var equipements = [], lieux = emplacementsEquipement(it);
      if (lieux.length && (!casesDe(it).length || lieux.indexOf(it.ou) < 0)) equipements.push(entree("Équiper", equipeObjet));
      [["ceint", "Accrocher à la ceinture"]].concat(bags.map(function(bag){return ["sacep:"+bag.ref,bags.length===1&&bag.ou==="dos"?"Accrocher au sac à dos":"Accrocher : "+nomPortage(bag)];}),accrochesSupplementaires().map(function(p){return ["attache:"+p.ref,"Accrocher : "+p.nom];})).forEach(function (opt) {
        if (nbEp(opt[0]) > 0 && epPermis(it, opt[0]) && window.OwdInventoryData.storageLieu(it) !== opt[0]) equipements.push(entree(opt[1], function (o) { accrocheObjet(o, opt[0]); }));
      });
      if (equipements.length) groupes.push(equipements);
      groupes.forEach(function (g, i) {
        if (i) { var sep = el("div", "pc-inv-context-separator"); sep.setAttribute("role", "separator"); menuObjet.appendChild(sep); }
        g.forEach(function (a) {
          var b = el("button", a.danger ? "danger" : "", a.label); b.type = "button"; b.setAttribute("role", "menuitem");
          b.addEventListener("click", function () {
            var o = objetActuel(it.ref); fermeMenu(); if (!o) return;
            try { a.fn(o); } catch (err) { flash(err.message); }
          }); menuObjet.appendChild(b);
        });
      });
      (appEl || rootEl || document.body).appendChild(menuObjet);
      var x = e.clientX || r.left + 8, y = e.clientY || r.top + 8, box = menuObjet.getBoundingClientRect();
      menuObjet.style.left = Math.max(8, Math.min(x, window.innerWidth - box.width - 8)) + "px";
      menuObjet.style.top = Math.max(8, Math.min(y, window.innerHeight - box.height - 8)) + "px";
      menuObjet.querySelector("button").focus();
    }
    function menuExterieur(e) { if (menuObjet && !menuObjet.contains(e.target)) fermeMenu(); }
    function menuClavier(e) {
      if (!menuObjet) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermeMenu(true); return; }
      if (e.key === "Tab") { fermeMenu(); return; }
      var bs = Array.prototype.slice.call(menuObjet.querySelectorAll("button")), at = bs.indexOf(document.activeElement), next;
      if (e.key === "ArrowDown") next = (at + 1) % bs.length;
      else if (e.key === "ArrowUp") next = (at + bs.length - 1) % bs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = bs.length - 1;
      if (next !== undefined) { e.preventDefault(); bs[next].focus(); }
    }
    function menuScroll(e) { if (!menuObjet || menuObjet.contains(e.target)) return; fermeMenu(); }
    document.addEventListener("pointerdown", menuExterieur, true);
    document.addEventListener("keydown", menuClavier, true);
    document.addEventListener("scroll", menuScroll, true);
    function menuRedimensionne() { fermeMenu(); }
    window.addEventListener("resize", menuRedimensionne);
    window.addEventListener("blur", menuRedimensionne);
    remontageNettoyage.push(function () {
      fermeMenu(); document.removeEventListener("pointerdown", menuExterieur, true);
      document.removeEventListener("keydown", menuClavier, true); document.removeEventListener("scroll", menuScroll, true);
      window.removeEventListener("resize", menuRedimensionne);
      window.removeEventListener("blur", menuRedimensionne);
    });

    function tile(it) {
      var t = el("div", "pc-obj-tile" + (it.contenant ? " pc-obj-contenant" : "") + (sel === it ? " sel" : ""));
      t.dataset.objectRef = assureRef(it); t.tabIndex = 0;
      t.addEventListener("contextmenu", function (e) { ouvreMenu(it, e); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) ouvreMenu(it, e);
      });
      t.appendChild(invVignetteObjet(it));
      ["hautGauche","hautDroite","basGauche","basDroite"].forEach(function(position){
        var key=O.coins[position];if(key==="aucun")return;
        var badge=el("span","pc-obj-corner "+position);badge.dataset.corner=position;badge.dataset.value=key;t.appendChild(badge);
        function update(){
          var q=pnum(it.qte),value="",label="";
          if(key==="nom"){value=it.nom||"Objet";label="Nom";}
          if(key==="qte"){value="x "+fmtP(q);label="Quantité";}
          if(key==="da"){value=window.OwdInventoryData.takeCost(it)+" DA";label="Prise en main";}
          if(key==="poids"||key==="poidsTotal"){value=it.poids==null?"—":fmtP(key==="poidsTotal"?(objetsAvecContenu[it.ref]?window.OwdInventoryData.weight(items,it):pnum(it.poids)*q):pnum(it.poids))+" kg";label=key==="poidsTotal"?"Poids total, contenu inclus":"Poids unitaire";}
          if(key==="volume"||key==="volumeTotal"){value=it.encombre==null?"—":fmtP(pnum(it.encombre)*(key==="volumeTotal"?q:1))+" L";label=key==="volumeTotal"?"Volume total":"Volume unitaire";}
          if(badge.textContent!==value)badge.textContent=value;
          badge.title=label+" : "+value;
        }
        majGroupes.push(update);update();
      });
      if (it.contenant) t.appendChild(slotContenant(it));
      t.title = (it.nom || "Objet") + (it.rapide ? " — accès rapide" : "");
      majGroupes.push(function(){var titre=(it.nom||"Objet")+(it.rapide?" — accès rapide":"");if(t.title!==titre)t.title=titre;});
      if (it.rapide) t.classList.add("rapide");

      t.addEventListener("click", function (e) { e.stopPropagation(); sel = it; render(); });
      t.draggable = ficheModifiable();
      // RANGER SE JOUE : on passe l'épée d'une main à l'autre, on range une
      // fiole dans les poches en pleine partie. Le glisser-déposer marche donc
      // hors du mode édition comme dedans.
      t.addEventListener("dragstart", function (e) {
        drag = it;
        t.classList.add("drag");
        try { e.dataTransfer.setData("text/plain", ""); e.dataTransfer.effectAllowed = "move"; if (window.__owdObjetDrag) window.__owdObjetDrag(drag.ref, e.dataTransfer); } catch (err) {}
      });
      t.addEventListener("dragend", function () { drag = null; if (window.__owdObjetDragFin) window.__owdObjetDragFin(); render(); });
      // dans les poches et le sac, déposer SUR une tuile range avant ou après
      // elle ; dans une case, c'est la case qui reçoit
      if (it.ou === "poches" || it.ou === "sac" || it.ou === "terre") {
        t.addEventListener("dragover", function (e) {
          if (!drag || drag === it) return;
          e.preventDefault();
          e.stopPropagation();
          var r = t.getBoundingClientRect();
          var avant = e.clientX < r.left + r.width / 2;
          t.classList.toggle("over-l", avant);
          t.classList.toggle("over-r", !avant);
        });
        t.addEventListener("dragleave", function () { t.classList.remove("over-l", "over-r"); });
        t.addEventListener("drop", function (e) {
          if (!drag || drag === it) return;
          e.preventDefault();
          e.stopPropagation();
          var r = t.getBoundingClientRect();
          var avant = e.clientX < r.left + r.width / 2;
          var o = drag; drag = null;
          var cible = it;
          if (!avant) {
            var suivants = items.filter(function (x) { return (x.dans||"")===(it.dans||"") && x.ou === it.ou && x !== o; });
            var k = suivants.indexOf(it);
            cible = k >= 0 && k + 1 < suivants.length ? suivants[k + 1] : null;
          }
          if (deplace(o, window.OwdInventoryData.storageLieu(it), cible)) { sel = o; refresh(); }
          render();
        });
      }
      return t;
    }

    // une CASE de Sur soi : l'objet qu'elle tient, ou son nom en creux
    function caseSurSoi(ou) {
      var c = el("div", "pc-inv-case");
      c.dataset.ou = ou;
      var o = objetEn(ou);
      if (o) {
        c.appendChild(tile(o));
        // la SECONDE case d'un objet qui en tient deux : le même objet, en écho
        if (o.ou !== ou) c.classList.add("echo");
      } else c.appendChild(el("div", "pc-inv-vide", CASE_LIGNES[ou] || INV_NOMS[ou]));
      c.title = INV_NOMS[ou];
      c.addEventListener("dragover", function (e) {
        if (!drag || !lieuPermis(drag, ou)) return;
        e.preventDefault();
        c.classList.add("over");
      });
      c.addEventListener("dragleave", function () { c.classList.remove("over"); });
      c.addEventListener("drop", function (e) {
        if (!drag) return;
        e.preventDefault();
        var d = drag; drag = null;
        if (deplace(d, ou)) { sel = d; refresh(); }
        render();
      });
      return c;
    }

    // un EMPLACEMENT : l'objet qu'il tient, ou l'encombrance qu'il accepte en creux
    function caseEp(lieu, k) {
      var c = el("div", "pc-inv-case pc-inv-ep");
      var o = objetEp(lieu, k);
      if (o) c.appendChild(tile(o));
      else c.appendChild(el("div", "pc-inv-vide", "≤ " + (ebMaxEp(lieu) || "Taille libre")));
      c.title = "Emplacement " + (k + 1) + " — " + (ebMaxEp(lieu) || "Taille libre") + " au plus, un exemplaire";
      c.addEventListener("dragover", function (e) {
        if (!drag || !epPermis(drag, lieu)) return;
        e.preventDefault();
        e.stopPropagation();
        c.classList.add("over");
      });
      c.addEventListener("dragleave", function () { c.classList.remove("over"); });
      c.addEventListener("drop", function (e) {
        if (!drag) return;
        e.preventDefault();
        e.stopPropagation();
        var d = drag; drag = null;
        var pose = poseEp(d, lieu, k);
        if (pose) { sel = pose; refresh(); }
        render();
      });
      return c;
    }
    // les emplacements d'un lieu, cinq par ligne, sur leurs PROPRES lignes :
    // la dernière se complète de blancs, aucun objet libre ne s'y glisse
    function lignesEp(lieu) {
      var n = nbEp(lieu), box = el("div", "pc-inv-eps");
      for (var i = 0; i < n; i += 5) {
        var l = el("div", "pc-inv-cases");
        for (var k = i; k < i + 5; k++)
          l.appendChild(k < n ? caseEp(lieu, k) : el("div", "pc-inv-case pc-inv-rien"));
        box.appendChild(l);
      }
      return box;
    }

    function bandeau(titre, pds) {
      var head = el("div", "pc-obj-ghead");
      head.appendChild(el("span", "nm", titre));
      if (pds) head.appendChild(pds);
      return head;
    }

    function caseDeuxMains() {
      var c=el("div","pc-inv-case pc-inv-rien pc-inv-twohand-cell");
      var zone=el("div","pc-obj-content-slot pc-inv-twohand-target","2 Mains");
      zone.title="Tenir cet objet à deux mains : disponible même si une seule main suffit";
      zone.setAttribute("role","group");zone.setAttribute("aria-label","Déposer pour tenir à deux mains");
      var occ=objetEn("mainG"),autre=objetEn("mainD");
      if(occ && occ===autre){zone.classList.add("plein");zone.title="Tenue à deux mains : "+(occ.nom||"Objet");}
      zone.addEventListener("dragover",function(e){if(!drag)return;e.preventDefault();e.stopPropagation();zone.classList.add("over");});
      zone.addEventListener("dragleave",function(e){e.stopPropagation();zone.classList.remove("over");});
      zone.addEventListener("drop",function(e){if(!drag)return;e.preventDefault();e.stopPropagation();var d=drag;drag=null;if(deplace(d,"deuxMains")){sel=d;refresh();}render();});
      c.appendChild(zone);return c;
    }
    function groupeSurSoi() {
      var g=el("div","pc-obj-group");
      g.appendChild(bandeau("Sur soi"));
      var tabs=el("div","pc-tabs mini pc-equip-tabs");
      tabs.setAttribute("role","tablist");
      Object.keys(window.OwdInventoryData.equipGroups).forEach(function(k){
        var b=el("button","pc-tab"+(invEquipTab===k?" on":""),INV_TYPES_OBJETS[k]);
        b.type="button";b.setAttribute("role","tab");b.setAttribute("aria-selected",String(invEquipTab===k));
        b.addEventListener("click",function(){invEquipTab=k;render();});
        // Survoler un onglet pendant un glisser-déposer change uniquement la carte.
        b.addEventListener("dragover",function(e){if(!drag)return;e.preventDefault();if(invEquipTab!==k){invEquipTab=k;render();}});
        tabs.appendChild(b);
      });
      g.appendChild(tabs);
      var stage=el("div","pc-equip-stage");
      var fig=el("div","pc-equip-figure");fig.innerHTML=INV_VITRUVE;fig.setAttribute("aria-hidden","true");stage.appendChild(fig);
      var leader=document.createElementNS("http://www.w3.org/2000/svg","svg");leader.setAttribute("class","pc-equip-leader");leader.setAttribute("aria-hidden","true");stage.appendChild(leader);
      function link(k,cell){
        leader.innerHTML="";
        var p=INV_EQUIP_POINTS[k],f=fig.querySelector("svg");if(!p||!f)return;
        var b=stage.getBoundingClientRect(),r=f.getBoundingClientRect(),c=cell.getBoundingClientRect();
        var vb=f.viewBox.baseVal,scale=Math.min(r.width/vb.width,r.height/vb.height),x=r.left-b.left+(r.width-vb.width*scale)/2+(p[0]-vb.x)*scale,y=r.top-b.top+(r.height-vb.height*scale)/2+(p[1]-vb.y)*scale;
        var sx=Math.max(c.left-b.left,Math.min(c.right-b.left,x)),sy=Math.max(c.top-b.top,Math.min(c.bottom-b.top,y));
        if(Math.hypot(sx-x,sy-y)<6)return;
        leader.setAttribute("viewBox","0 0 "+b.width+" "+b.height);
        var path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d","M"+sx+" "+sy+" L"+x+" "+y);path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","1");leader.appendChild(path);
      }
      window.OwdInventoryData.equipGroups[invEquipTab].forEach(function(k,i){
        var pos=INV_EQUIP_LAYOUT[invEquipTab][i],c=caseSurSoi(k);
        c.style.gridColumn=String(pos[0]+1);c.style.gridRow=String(pos[1]+1);stage.appendChild(c);c.addEventListener("mouseenter",function(){link(k,c);});c.addEventListener("mouseleave",function(){leader.innerHTML="";});
      });
      g.appendChild(stage);return g;
    }

    function groupeIndependant(){
      var g=el("div","pc-obj-group");g.appendChild(bandeau("Mains"));
      var row=el("div","pc-inv-cases pc-equip-independent");
      row.appendChild(caseSurSoi("mainD"));row.appendChild(caseDeuxMains());row.appendChild(caseSurSoi("mainG"));
      for(var i=0;i<2;i++)row.appendChild(el("div","pc-inv-case pc-inv-rien"));
      g.appendChild(row);return g;
    }
    function groupePortage(){
      var g=el("div","pc-obj-group");g.appendChild(bandeau("Portage"));
      var row=el("div","pc-inv-cases pc-equip-portage");
      ["dos","ventre","flancD","flancG"].forEach(function(k){row.appendChild(caseSurSoi(k));});
      row.appendChild(el("div","pc-inv-case pc-inv-rien"));g.appendChild(row);return g;
    }
    function nomPortage(bag){return (bag.nom||INV_TYPES_OBJETS[invType(bag)])+" ("+INV_NOMS[bag.ou]+")";}
    // le compte des emplacements tenus, pour un bandeau
    function compteEp(lieu) {
      var pds = el("span", "pds");
      pds.title = "Emplacements tenus contre emplacements";
      function maj() {
        var n = nbEp(lieu), pris = items.filter(function (o) { return window.OwdInventoryData.storageLieu(o) === lieu; }).reduce(function(t,o){return t+invCoutAcc(o,lieu);},0);
        pds.textContent = pris + " / " + n + " acc";
      }
      maj();
      majGroupes.push(maj);
      return pds;
    }
    function accrochesSupplementaires(){return items.filter(function(p){return p.ep>0&&p.ou!=="mainG"&&p.ou!=="mainD"&&!(p.ceint&&p.ou==="ceinture")&&!(p.sac&&p.ou==="dos")&&porteurEp("attache:"+p.ref,items);});}
    function groupeAccroches(p){var g=el("div","pc-obj-group"),lieu="attache:"+p.ref;g.appendChild(bandeau(p.nom||INV_NOMS[p.ou],compteEp(lieu)));g.appendChild(lignesEp(lieu));return g;}
    // CEINTURE : ses emplacements seuls, une ligne en pointillé sans ceinture
    function groupeCeinture() {
      var g = el("div", "pc-obj-group");
      g.appendChild(bandeau("Ceinture", compteEp("ceint")));
      if (nbEp("ceint")) g.appendChild(lignesEp("ceint"));
      else {
        var l = el("div", "pc-obj-tiles");
        l.style.setProperty("--obj-cols", 5);
        for (var k = 0; k < 5; k++) l.appendChild(el("div", "pc-obj-tile pc-inv-trou"));
        g.appendChild(l);
      }
      return g;
    }

    // POCHES et SAC À DOS : capacité affichée. PAR TERRE : illimité et hors charge.
    // Le sac montre D'ABORD ses emplacements, sur leurs propres lignes.
    function groupeLibre(ou, titre, poids, cap, bag) {
      var lieuEp=bag?"sacep:"+bag.ref:"";
      function visible(it){return bag?it.ou==="sac"&&it.dans===bag.ref:it.ou===ou&&!it.dans;}
      var g = el("div", "pc-obj-group");if(bag)g.dataset.bagRef=bag.ref;
      var pds = el("span", "pds");
      pds.title = ou === "terre" ? "Sans limite : hors du poids porté" : "Volume contre capacité";
      function maj() {
        if (ou === "terre") {
          pds.textContent = items.filter(visible).length + " objets · illimité";
          pds.classList.remove("over");
          return;
        }
        var p = poids(), c = cap();
        pds.textContent = fmtP(p) + " / " + fmtP(c) + " L";
        pds.classList.toggle("over", p > c);
      }
      maj();
      majGroupes.push(maj);
      var head = bandeau(titre, pds);
      if (bag && nbEp(lieuEp)) head.insertBefore(compteEp(lieuEp), pds);
      g.appendChild(head);
      if (bag && nbEp(lieuEp)) g.appendChild(lignesEp(lieuEp));
      var tiles = el("div", "pc-obj-tiles");
      tiles.style.setProperty("--obj-cols", 5);
      items.forEach(function (it) { if (visible(it)) tiles.appendChild(tile(it)); });
      if (ou === "terre") {
      var add = el("button", "pc-obj-addtile", "+");add.type="button";add.setAttribute("aria-label","Ajouter un objet");
      add.title = "Ajouter un objet dans « " + titre + " »";
      add.addEventListener("click", function () {
        if(window.__owdCanEdit&&!window.__owdCanEdit())return;
        var o = { id: "", ref: uid("o"), nom: "", img: "", qte: 1, poids: 0, encombre: 0, places: 0, nourri: false, achat: 0, vente: null,
                  desc: "", ou: ou, emp: -1, rapide: false, vet: "", acc: "", poches: 0, froid: 0, chaud: 0,
                  sac: false, cap: 0, ceint: false, ep: 0, ebMax: 0, contenant: "", contenu: "", dans: "", arme: null };
        if(bag) o.dans=bag.ref;
        items.push(o);
        invEditionObjetLocale=o.ref;
        sel = o;
        render();
        refresh();
      });
      tiles.appendChild(add);
      }
      // LA LIGNE SE COMPLÈTE de cases vides en pointillé, et un groupe vide en
      // garde une entière : on voit la place qui reste. La case « + » de
      // l'édition compte dans la ligne.
      var n = items.filter(function (x) { return visible(x); }).length + (ou === "terre" ? 1 : 0);
      var trous = Math.max(5, Math.ceil(n / 5) * 5) - n;
      for (var k = 0; k < trous; k++) tiles.appendChild(el("div", "pc-obj-tile pc-inv-trou"));
      tiles.addEventListener("dragover", function (e) {
        if (!drag) return;
        e.preventDefault();
        tiles.classList.add("over");
      });
      tiles.addEventListener("dragleave", function () { tiles.classList.remove("over"); });
      tiles.addEventListener("drop", function (e) {
        if (!drag) return;
        e.preventDefault();
        var o = drag; drag = null;
        if (deplace(o, ou, null)) { sel = o; refresh(); }
        render();
      });
      g.appendChild(tiles);
      return g;
    }

    // ---- le détail de l'objet ----
    function champNombre(libelle, lire, ecrire, titre) {
      var i = el("input", "pc-edit-field");
      i.type = "text"; i.inputMode = "decimal";
      i.value = lire() ? fmtP(lire()) : "";
      i.placeholder = libelle==="Prix d'achat" || (libelle==="Poids" && lire()===null) ? "Non renseigné" : "0";
      if (titre) i.title = titre;
      i.addEventListener("input", function () { ecrire(i.value); save(); updateTotal(); refresh(); });
      i.addEventListener("blur", function () { i.value = lire() ? fmtP(lire()) : ""; });
      return fld(libelle, i);
    }

    // Les sous-champs propres à un type vivent tous dans la même carte.
    // L'arme avait déjà cette lecture visuelle ; vêtements, accessoires,
    // nourriture, sacs, ceintures, contenants et contenus suivent la même règle.
    function carteNature() { return el("div", "pc-obj-subcard"); }

    function selCategorieStockage(it, cle) {
      var s = el("select", "pc-select pc-edit-field");
      var valeur = String(it[cle] || ""), trouve = false;
      var groupes = [
        { nom: "Matières", choix: [
          { cle: "liquide", nom: "Liquide" },
          { cle: "poudre", nom: "Poudre" },
          { cle: "pate", nom: "Pâte" }
        ] },
        { nom: "Munitions", choix: [] }
      ];
      var vus = Object.create(null);
      armesData().forEach(function (a) {
        var m = a && a.munition;
        if (!m || typeof m !== "object" || !m.cle || vus[m.cle]) return;
        vus[m.cle] = 1;
        groupes[1].choix.push({ cle: String(m.cle), nom: String(m.nom || m.cle) });
      });
      groupes[1].choix.sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr"); });

      groupes.forEach(function (g) {
        if (!g.choix.length) return;
        var og = document.createElement("optgroup");
        og.label = g.nom;
        g.choix.forEach(function (c) {
          var o = el("option", null, c.nom);
          o.value = c.cle;
          if (c.cle === valeur) { o.selected = true; trouve = true; }
          og.appendChild(o);
        });
        s.appendChild(og);
      });
      // Même politique que le type d'arme : ne jamais faire disparaître une
      // ancienne valeur simplement parce que les règles actuelles l'ignorent.
      if (valeur && !trouve) {
        var ancien = el("option", null, valeur + " (inconnu)");
        ancien.value = valeur; ancien.selected = true;
        s.appendChild(ancien);
      }
      s.addEventListener("change", function () {
        it[cle] = s.value;
        if (cle === "contenant") {
          it.sousType=s.value;
          var occ = contenuDans(it);
          if (occ && !compatibleContenu(occ, it)) libereContenu(it);
        } else if (cle === "contenu" && it.dans) {
          var porteur = null;
          items.forEach(function (x) { if (!porteur && x.ref === it.dans) porteur = x; });
          if (!porteur || !compatibleContenu(it, porteur)) {
            it.dans = ""; it.ou = "sac"; it.emp = -1;
            flash("Le contenu ne correspond plus à son contenant : il retourne au sac à dos.");
          }
        }
        save();
        render();
        refresh();
      });
      return s;
    }
    function renderPanel() {
      panel.innerHTML = "";
      // SANS OBJET CHOISI, le panneau montre un objet FANTÔME : la même fiche,
      // vide et inerte. Le panneau garde ainsi sa forme et sa taille, et l'on
      // voit d'avance ce qu'un objet porte.
      if (sel && items.indexOf(sel) < 0) sel = null;
      invSelectionLocale = sel ? sel.ref : "";
      if(invEditionObjetLocale!==invSelectionLocale)invEditionObjetLocale="";
      panel.dataset.syncEntity = invSelectionLocale;
      var fantome = !sel;
      panel.classList.toggle("fantome", fantome);
      var types = ["physique", "feu", "froid", "eclair", "decomposition", "ethere", "brut"];
      var it = sel || { id: "", ref: "", nom: "", img: "", qte: 0, poids: 0, encombre: 0, places: 0, achat: 0, vente: null,
                        desc: "", ou: "sac", emp: -1, rapide: false, vet: "", acc: "", poches: 0, froid: 0, chaud: 0,
                        sac: false, cap: 0, ceint: false, ep: 0, ebMax: 0, contenant: "", contenu: "", dans: "", arme: null };
      types.forEach(function(t) {
        it["res_" + t] = it["res_" + t] || 0;
        it["prot_" + t] = it["prot_" + t] || 0;
      });

      // AUCUNE IMAGE AU PANNEAU, consigne de l'auteur : l'image se voit sur la
      // tuile, le panneau ne porte que le détail.

      var body = el("div", "pc-obj-body");

      // Champs communs d’abord, puis propriétés propres au type et quantité.
      var nm = el("input", "nm pc-edit-field");
      nm.type = "text"; nm.placeholder = fantome ? "Aucun objet" : "Nom de l'objet";
      nm.value = it.nom;
      nm.addEventListener("input", function () { it.nom = nm.value; save(); });
      nm.addEventListener("change", function () { updateTotal();refresh(); });
      var nameRow=el("div","pc-obj-name-row"),itemGear=el("button","pc-item-gear","⚙");itemGear.type="button";
      itemGear.addEventListener("click",function(){
        if(!sel||window.__owdCanEdit&&!window.__owdCanEdit())return;
        invEditionObjetLocale=invEditionObjetLocale===sel.ref?"":sel.ref;applyItemEdit();
      });nameRow.appendChild(nm);nameRow.appendChild(itemGear);body.appendChild(nameRow);

      // TYPE : une seule nature fonctionnelle à la fois. « Contenant » offre
      // un slot interne ; « Contenu » est ce qui peut y entrer. Changer de type
      // ne détruit jamais le contenu : un slot qui disparaît est vidé au sac.
      var ligneNat = el("div", "pc-obj-pair");
      var nat = el("select", "pc-edit-field");
      var natureDe = invType(it);
      Object.keys(INV_TYPES_OBJETS).forEach(function(k){var o=el("option",null,INV_TYPES_OBJETS[k]);o.value=k;o.selected=k===natureDe;nat.appendChild(o);});
      nat.addEventListener("change", function () {
        var type=nat.value, v={arme:"arme",vetement:"vet",accessoire:"acc",contenant:"contenant"}[type] || "";
        var sub=invSousTypes(type);it.typeObjet=type;it.sousType=sub.length?sub[0][0]:"";
        if(type==="sac"||type==="besace")v="sac";
        if(it.contenant && v!=="contenant" || it.sac && v!=="sac")libereContenu(it,true);
        it.nourri=invEstIngerable(it);it.sac=v==="sac";it.ceint=v==="ceint";
        it.vet="";it.acc="";
        var zones=window.OwdInventoryData.equipmentGroup(type);it.equipCases=zones?[zones[0]]:[];it.equipMode="tous";
        if(window.OwdInventoryData.equipmentTypes(type))window.OwdInventoryData.applyClothingType(it,it.sousType);
        if(type==="sac"||type==="besace"){it.sousType=type;it.equipCases=zones;it.equipMode="un";}
        it.contenant=v==="contenant"?(it.contenant||"liquide"):"";
        if(type==="contenant")it.sousType=it.contenant;
        it.contenu=type==="munition"?it.sousType:type==="consommable"?"":"";
        it.arme=v==="arme"?(it.arme||{attaque:"",degats:"",parade:"",reduction:"",modsDegats:normModsArme(),modsParade:normModsArme(),comp:"",type:"",mains:1,repartition:{physique:100}}):null;
        if (!invEstEp(it.ou) && !lieuPermis(it, it.ou)) it.ou = "sac";
        rangeEmplacements(items);
        save();
        render();
        refresh();
      });
      ligneNat.appendChild(fld("Type", nat));
      var rapideBoite = el("div", "pc-f pc-obj-quick");
      rapideBoite.appendChild(el("label", null, "Accès rapide"));
      var rapide = miniBtn("Activer", "Activer ou désactiver l'accès rapide", function () {
        window.OwdInventoryData.isolate(items,it);
        it.rapide = !it.rapide;
        save(); render(); refresh();
      }, "pc-obj-quick-toggle" + (it.rapide ? " on" : ""));
      rapide.setAttribute("aria-pressed", String(!!it.rapide));
      rapideBoite.appendChild(rapide);
      ligneNat.appendChild(rapideBoite);
      body.appendChild(ligneNat);

      // Le type possède son bloc, puis le sous-type sa ligne indépendante et
      // son propre cadre. Les propriétés communes ne sont montrées qu'après.
      var specifiquesType = el("div", "pc-obj-specifics pc-obj-type-properties");
      var specifiquesSous = el("div", "pc-obj-specifics pc-obj-subtype-card");
      var sousLigne = el("div", "pc-obj-subtype-row");
      var sous = invSousTypes(invType(it));
      function rezone(){if(INV_CASES.indexOf(it.ou)>=0&&it.ou!=="mainD"&&it.ou!=="mainG"){var dest=casePermise(it,it.ou)?it.ou:window.OwdInventoryData.equipmentCases(it)[0];if(dest){it.ou="terre";deplace(it,dest);}else rangeRemplace(it);}save();render();refresh();}
      if(invType(it)==="consommable") {
        // Les familles sont des en-têtes natifs en gras, non sélectionnables,
        // comme dans la liste des types d'armes.
        var choixConso=el("select","pc-select pc-edit-field");
        [["Solide",sous.slice(0,2)],["Pâte",sous.slice(2,4)],["Liquide",sous.slice(4,6)]].forEach(function(gr){
          var optgroup=document.createElement("optgroup");optgroup.label=gr[0];
          gr[1].forEach(function(e){var opt=el("option",null,e[1]);opt.value=e[0];opt.selected=e[0]===it.sousType;optgroup.appendChild(opt);});
          choixConso.appendChild(optgroup);
        });
        choixConso.addEventListener("change",function(){
          it.sousType=choixConso.value;it.nourri=invEstIngerable(it);
          var forme=invFormeConsommable(it);
          // Conserver la compatibilité avec les Contenants : liquide/pâte
          // restent des catégories de contenu indépendantes du sous-type.
          if(["liquide","pate",""].indexOf(it.contenu||"")>=0)it.contenu=forme==="solide"?"":forme;
          if(it.dans){var porteur=items.find(function(o){return o.ref===it.dans;});
            if(porteur&&porteur.contenant&&it.contenu!==porteur.contenant){
              it.dans="";it.ou=porteur.ou==="terre"?"terre":"sac";it.emp=-1;
              flash("La matière ne correspond plus au contenant : l’objet en est sorti.");
            }
          }
          save();render();refresh();
        });
        sousLigne.appendChild(fld("Sous-type",choixConso));
      } else if(sous.length) sousLigne.appendChild(invChoix("Sous-type", sous,
        it.sousType || (it.ceint ? "ceint" : it.sac ? "sac" : "autre"), function (v) {
          if(window.OwdInventoryData.equipmentTypes(invType(it))){
            var wasBelt=!!it.ceint&&it.ou==="ceinture"&&!it.dans;
            window.OwdInventoryData.applyClothingType(it,v,window.OwdInventoryData.clothingSide(it));
            if(invType(it)==="survetement"&&(wasBelt||it.ceint&&window.OwdInventoryData.equipmentCases(it).indexOf("ceinture")>=0&&INV_CASES.indexOf(it.ou)>=0&&it.ou!=="mainD"&&it.ou!=="mainG"))window.OwdInventoryData.remapAttachments(items,it,wasBelt);
            rezone();return;
          }
          it.sousType=v;it.nourri=invEstIngerable(it);
          if(invType(it)==="munition")it.contenu=v;
          if(!invEstEp(it.ou) && !lieuPermis(it,it.ou)){
            it.ou="poches";it.dans="";
          }
          rangeEmplacements(items);render();
        }));


      // ce que le type demande, juste sous lui. Tous les types utilisent le
      // même cadre visuel que la carte d'arme : un seul bloc contient leurs
      // sous-champs, au lieu de lignes flottantes.
      var equipZones=window.OwdInventoryData.equipGroups[invType(it)];
      if(equipZones){
        var card=carteNature(), current=window.OwdInventoryData.equipmentCases(it);
        var preset=(window.OwdInventoryData.equipmentTypes(invType(it))||{})[it.sousType];
        if(preset&&preset.side){var sides=[["D","Droite"],["G","Gauche"]];if(!preset.single)sides.push(["DG","Les deux"]);card.appendChild(invChoix("Côté",sides,window.OwdInventoryData.clothingSide(it),function(v){window.OwdInventoryData.applyClothingType(it,it.sousType,v);rezone();}));}
        var mode=el("select","pc-edit-field");
        [["tous","Toutes les zones"],["un","Une zone au choix"]].forEach(function(pair){var opt=el("option",null,pair[1]);opt.value=pair[0];opt.selected=it.equipMode===pair[0];mode.appendChild(opt);});
        mode.addEventListener("change",function(){it.equipMode=mode.value;rezone();});
        if(!preset)card.appendChild(fld("Occupation",mode));
        var zoneList=el("div","pc-equip-zone-list");
        equipZones.filter(function(k){return k!=="mainG"&&k!=="mainD";}).forEach(function(k){
          var label=el("label","pc-equip-zone"),input=el("input","pc-item-edit-field");input.type="checkbox";input.checked=current.indexOf(k)>=0;if(preset){if(!input.checked)return;input.disabled=true;}
          input.addEventListener("change",function(){var list=window.OwdInventoryData.equipmentCases(it).slice();if(input.checked)list.push(k);else list=list.filter(function(x){return x!==k;});it.equipCases=Array.from(new Set(list));rezone();});
          label.appendChild(input);label.appendChild(el("span",null,INV_NOMS[k]));zoneList.appendChild(label);
        });
        card.appendChild(el("div","pc-equip-zone-heading","Zones d’équipement"));card.appendChild(zoneList);invChampsVetement(card,it);invChampsPrerequis(card,it);specifiquesSous.appendChild(card);
      }

      // les EMPLACEMENTS d'une ceinture ou d'un sac : leur nombre, et
      // l'encombrance au plus de chacun. Les changer redessine les groupes.
      function champsEp() {
        var pe = el("div", "pc-obj-pair");
        pe.appendChild(champNombre("Accroches", function () { return it.ep; },
          function (v) { it.ep = Math.floor(snum(v)); rangeEmplacements(items); }, "Nombre de points d'accroche"));
        pe.appendChild(invChoix(it.sac?"Taille ACC. max":"Taille maximale",[["","Non renseignée"]].concat(INV_TAILLES.map(function(t){return [t,t];})),it.tailleAccroche || (it.sac?"Moyenne":""),function(v){it.tailleAccroche=v;rangeEmplacements(items);render();}));
        Array.prototype.forEach.call(pe.querySelectorAll("input"), function (i) {
          i.addEventListener("change", function () { render(); });
        });
        return pe;
      }
      if (it.ceint || (!it.sac && (invType(it)==="survetement" || it.ep>0))) {
        var cc = carteNature();
        cc.appendChild(champsEp());
        specifiquesSous.appendChild(cc);
      }

      // la nourriture porte son VOLUME : ce qu'une dose ou une part occupe de
      // contenance une fois avalée
      if (invAvecEffets(it)) {
        var cn = carteNature();
        var pn = el("div", "pc-obj-pair");
        pn.appendChild(champNombre("Contenance", function () { return it.places; },
          function (v) { it.places = pnum(v); }, "Ce qu'une dose ou une part occupe de contenance"));
        pn.appendChild(champNombre("Temps (DA)",function(){return num(it.tempsConsommation,0);},function(v){it.tempsConsommation=pnum(v);}));
        cn.appendChild(pn);
        if(it.nourri){
          var nutrition=el("div","pc-obj-pair");
          ["ps","ph"].forEach(function(k){nutrition.appendChild(champNombre(k.toUpperCase(),function(){return num(it[k],0);},function(v){it[k]=snum(v);}));});
          cn.appendChild(nutrition);
        }
        specifiquesSous.appendChild(cn);
      }

      if (it.sac) {
        var cs = carteNature();
        var ps = el("div", "pc-obj-pair");
        ps.appendChild(champNombre("Capacité", function () { return it.cap; },
          function (v) { it.cap = pnum(v); }, "Capacité intérieure du sac, en L"));
        ps.appendChild(invChoix("Taille INT. max",[["","Non renseignée"]].concat(INV_TAILLES.map(function(t){return [t,t];})),invTailleMaxSac(it),function(v){it.tailleInterieure=v;rangeEmplacements(items);render();}));
        cs.appendChild(ps);
        cs.appendChild(champsEp());
        specifiquesSous.appendChild(cs);
      }

      // CONTENANT et CONTENU partagent exactement les mêmes catégories. Le
      // premier expose une case sur sa tuile ; le second doit correspondre à
      // sa catégorie et au contenu déjà présent.
      if (it.contenant) {
        var ct = carteNature();
        sousLigne.appendChild(fld("Sous-type",selCategorieStockage(it,"contenant")));
        var dedans=contenusDans(it);
        if(dedans.length){
          var liste=el("div","pc-obj-container-contents");
          liste.appendChild(el("small","","Contenu"));
          dedans.forEach(function(child){var b=miniBtn(child.nom||"Contenu","Sélectionner ce contenu",function(){sel=child;render();});liste.appendChild(b);});
          ct.appendChild(liste);
          specifiquesType.appendChild(ct);
        }
      }
      if (it.contenu && invType(it)==="autre") {
        var ctu = carteNature();
        var pctu = el("div", "pc-obj-pair");
        pctu.appendChild(fld("Catégorie", selCategorieStockage(it, "contenu")));
        ctu.appendChild(pctu);
        specifiquesType.appendChild(ctu);
      }

      // L'ARME : cinq lignes de données, sans gestes ni boutons. Ses
      // rafraîchissements vont au registre du PANNEAU, vidé à chaque rendu :
      // sinon chaque clic sur une tuile laisserait des fonctions pointer sur un
      // détail disparu.
      if (it.arme && !fantome) {
        var ancien = hooks;
        hooks = panelHooks;
        try { specifiquesType.appendChild(carteArme(it, false, sousLigne)); }
        finally { hooks = ancien; }
      }

      var pair = el("div", "pc-obj-pair");
      pair.appendChild(champNombre("Poids", function () { return it.poids; },
        function (v) { it.poids = !String(v).trim() && (it.donneesACompleter||[]).indexOf("poids")>=0 ? null : pnum(v); }));
      pair.appendChild(champNombre("Volume", function () { return it.encombre; },
        function (v) { it.volume = it.encombre = pnum(v); }, "En L"));
      body.appendChild(pair);
      var tailleMains=el("div","pc-obj-pair");
      tailleMains.appendChild(invChoix("Taille",[["","Non renseignée"]].concat(INV_TAILLES.map(function(t){return [t,t];})),it.taille||"",function(v){it.taille=v;rangeEmplacements(items);render();}));
      tailleMains.appendChild(invChoix("Mains",[[1,"1"],[2,"2"],["2 obligatoires","2 obligatoires"]],it.mains||1,function(v){
        var nouvellesMains=v==="2 obligatoires"?v:Number(v);
        // Occuper les deux mains AVANT de modifier le nombre requis : sinon
        // l'objet masquerait l'occupant de l'autre main durant l'échange.
        if(nouvellesMains==="2 obligatoires" && (it.ou==="mainG"||it.ou==="mainD"))deplace(it,"deuxMains");
        it.mains=nouvellesMains;if(it.arme)it.arme.mains=it.mains;
        rangeEmplacements(items);render();}));
      body.appendChild(tailleMains);

      // achat / vente, en pièces d'argent : la monnaie du livre est NOMMÉE
      var prix = el("div", "pc-obj-pair");
      prix.appendChild(champNombre("Prix d'achat", function () { return it.achat; },
        function (v) { it.achat = venteNum(v); majVente(); }, "Prix d'achat en " + monnaie(true)));
      // le prix de vente laissé vide est AUTOMATIQUE ; un nombre saisi, 0
      // compris, s'affiche tel quel
      var vIn = el("input", "pc-edit-field");
      vIn.type = "text"; vIn.inputMode = "decimal";
      vIn.placeholder = it.achat==null ? "Non renseigné" : "automatique";
      function majVente() {
        if (document.activeElement !== vIn) vIn.value = it.vente == null ? "" : fmtP(it.vente);
        vIn.title = "Prix de vente en " + monnaie(true) + (it.vente == null ? " : " + prixObjetTexte(it,true) : "");
      }
      majVente();
      vIn.addEventListener("input", function () { it.vente = venteNum(vIn.value); save(); refresh(); majVente(); });
      vIn.addEventListener("blur", majVente);
      prix.appendChild(fld("Prix de vente", vIn));
      body.appendChild(prix);

      // Identifiant visible ; image et fichier uniquement en édition.
      // L'identifiant reconnaît le même objet d'une fiche à l'autre quand on
      // le donne.
      var pairE = el("div", "pc-obj-pair pc-obj-media pc-edit-only");
      var idIn = el("input", "pc-edit-field");
      idIn.type = "text"; idIn.placeholder = "ex. iron_sword";
      idIn.value = it.id || "";
      idIn.addEventListener("input", function () { it.id = idIn.value; save(); });
      body.appendChild(fld("Identifiant", idIn));
      var url = el("input", "pc-edit-field");
      url.type = "text"; url.placeholder = "https://…";
      url.value = /^data:/.test(it.img) ? "" : it.img;
      url.addEventListener("change", function () { it.img = url.value.trim(); render(); refresh(); });
      var urlFld = fld("Image", url);
      var file = el("input");
      file.type = "file"; file.accept = "image/*"; file.style.display = "none";
      file.addEventListener("change", function () {
        var f = file.files && file.files[0];
        file.value = "";
        if (!f) return;
        vignette(f, function (data) { if(!ficheModifiable()||!file.isConnected)return; window.OwdInventoryData.isolate(items,it); it.img = data; render(); refresh(); });
      });
      urlFld.appendChild(file);
      pairE.appendChild(fld("Fichier",miniBtn("Choisir", "Importer une image (réduite en vignette 84 × 128)",
        function () { file.click(); })));
      pairE.insertBefore(urlFld,pairE.firstChild);
      body.appendChild(pairE);

      var desc = el("textarea", "pc-notes pc-edit-field");
      desc.rows = 3;
      desc.placeholder = "Description, effets, notes…";
      desc.value = it.desc;
      desc.addEventListener("input", function () { it.desc = desc.value; save(); });
      body.appendChild(fld("Description", desc, "w"));
      if(it.reglesManuelles && it.reglesManuelles.length){
        var rules=el("div","pc-obj-regles");rules.appendChild(el("div","lbl","Propriétés — gestion manuelle"));
        it.reglesManuelles.forEach(function(rule){rules.appendChild(el("div","pc-notes",rule));});body.appendChild(rules);
      }

      invChampsCommuns(specifiquesSous,it,render);
      if (specifiquesType.childNodes.length) body.insertBefore(specifiquesType, pair);
      if (sousLigne.childNodes.length) body.insertBefore(sousLigne, pair);
      if (specifiquesSous.childNodes.length) body.insertBefore(specifiquesSous, pair);
      // quantité : curseur à l'unité + champ, décimal (une demi-ration)
      var qRow = el("div", "pc-obj-qrow");
      var slider = el("input");
      slider.type = "range"; slider.min = "0";
      slider.max = String(Math.max(10, it.qte));
      slider.value = it.qte;
      slider.step = "1";   // à l'UNITÉ : on ne prend pas 3,27 fioles au curseur
      var qIn = el("input", "n");
      qIn.type = "number"; qIn.min = "0"; qIn.step = "any";
      qIn.value = it.qte;
      function setQte(v) {
        if(window.OwdInventoryData.equipped(it))return;
        if(window.__owdInventorySet)window.__owdInventorySet(it.ref);
        window.OwdInventoryData.isolateAncestors(items,it);
        it.qte = isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : 0;
        if (+slider.max < it.qte) slider.max = String(it.qte);
        if (document.activeElement !== slider) slider.value = it.qte;
        if (document.activeElement !== qIn) qIn.value = it.qte;
        majAct();
        var etaitEquipe=window.OwdInventoryData.equipped(it);
        save(); updateTotal();
        if(etaitEquipe)render();
        refresh();   // le poids porté vient de bouger : la charge suit
      }
      slider.addEventListener("input", function () { setQte(Math.round(parseFloat(slider.value))); });
      qIn.addEventListener("input", function () { setQte(parseFloat(qIn.value)); });

      qRow.appendChild(slider);
      qRow.appendChild(qIn);
      if(!window.OwdInventoryData.equipped(it))body.insertBefore(fld("Quantité", qRow), ligneNat.nextSibling);


      if (fantome) {
        Array.prototype.forEach.call(body.querySelectorAll("input, select, textarea, button"),
          function (x) { x.disabled = true; });
        panel.appendChild(body);
        prepareItemFields();applyItemEdit();
        return;
      }

      // quantité d'ACTION : combien d'exemplaires les boutons traitent. Elle
      // ne touche pas la pile tant qu'on n'agit pas.
      var actQte = el("input", "n");
      actQte.type = "number"; actQte.min = "0"; actQte.step = "any";
      actQte.title = "Quantité traitée par les boutons";
      function bornerAct() {
        var v = pnum(actQte.value);
        if (!v || v > it.qte) v = it.qte;
        return Math.round(v * 100) / 100;
      }
      function majAct() {
        actQte.max = String(it.qte);
        if (document.activeElement !== actQte)
          actQte.value = fmtP(Math.min(pnum(actQte.value) || it.qte, it.qte));
      }
      actQte.value = fmtP(it.qte);
      actQte.addEventListener("blur", function () { actQte.value = fmtP(bornerAct()); });

      var actions = el("div", "pc-obj-actions");
      if(!window.OwdInventoryData.equipped(it))actions.appendChild(fld("Quantité", actQte, "qact"));
      var montrer = miniBtn("Montrer", "Montrer cet objet dans le tchat", function () {
        montreObjet(it.ref, bornerAct());
      });
      actions.appendChild(montrer);
      if(invAvecEffets(it))actions.appendChild(miniBtn("Consommer",null,function(){invConsommerDialogue(it,bornerAct());}));
      actions.appendChild(miniBtn("Donner", "Donner cette quantité à un autre joueur", function () {
        donnerDialogue(it, bornerAct());
      }));
      function retireQte(q, tout) {
        window.OwdInventoryData.isolateAncestors(items,it);
        if (tout) {
          if(it.sac){var refs=window.OwdInventoryData.group(state.inv,it.ref).map(function(o){return o.ref;});
            for(var z=items.length-1;z>=0;z--)if(items[z]!==it&&refs.indexOf(items[z].ref)>=0)items.splice(z,1);}
          if (it.contenant) libereContenu(it, true);
          items.splice(items.indexOf(it), 1); sel = null;
        } else it.qte = Math.round((it.qte - q) * 100) / 100;
        render();
        refresh();
      }
      actions.appendChild(miniBtn("Séparer", "Créer une pile avec la quantité indiquée", function(){
        try{window.OwdInventoryData.split(items,it,bornerAct(),uid("o"));render();refresh();}catch(e){flash(e.message);}
      }));
      if(it.sac){var contents=el("div","pc-obj-tiles");
        var deposit=el("div","pc-obj-addtile","Ranger dans le sac");deposit.title="Déposer un objet dans ce sac, même retiré";contents.appendChild(deposit);
        deposit.addEventListener("dragover",function(e){if(drag&&drag!==it){e.preventDefault();e.stopPropagation();}});
        deposit.addEventListener("drop",function(e){if(!drag)return;e.preventDefault();e.stopPropagation();var d=drag;drag=null;
          if(window.OwdInventoryData.group(state.inv,d.ref).some(function(o){return o.ref===it.ref;})){flash("Un sac ne peut pas contenir lui-même.");return;}
          if(!invTailleAccepte(d.taille,invTailleMaxSac(it))){flash("Cet objet dépasse la taille intérieure du sac.");return;}
          window.OwdInventoryData.isolate(items,it);
          if(deplace(d,"sac")){d.dans=it.ref;d.emp=-1;render();refresh();}});
        items.forEach(function(o){if(o.dans===it.ref)contents.appendChild(tile(o));});
        body.appendChild(el("div","lbl","Contenu du sac"));body.appendChild(contents);
        body.appendChild(el("div","pc-modal-note","Glissez un objet vers les poches ou une case pour le sortir du sac. Poids total : "+fmtP(window.OwdInventoryData.weight(items,it))+" kg"));}
      actions.appendChild(miniBtn("Détruire", "Détruire cette quantité (tout : l'objet disparaît)", function () {
        var q = bornerAct();
        var tout = q >= it.qte;
        if (tout && (it.nom || it.desc)) {
          confirmer("Détruire un objet",
                    "Détruire « " + (it.nom || "cet objet") + " » de l'inventaire" + (it.sac ? " avec tout son contenu" : "") + " ?",
                    "Détruire", function () { retireQte(q, true); });
          return;
        }
        retireQte(q, tout);
      }, "danger"));
      actions.appendChild(miniBtn("Empiler", "Réunir les objets et contenus strictement identiques au même endroit", function(){
        var target=items.filter(function(o){return window.OwdInventoryData.canMerge(items,o,it);})[0];
        if(!target){flash("Aucune pile strictement identique à cet emplacement.");return;}
        sel=window.OwdInventoryData.merge(items,target,it);render();refresh();
      }));
      function avantEdition(e){if(qRow.contains(e.target)||actions.contains(e.target))return;
        if(e.target.matches && e.target.matches('input,select,textarea'))window.OwdInventoryData.isolate(items,it);}
      body.addEventListener("input",avantEdition,true);body.addEventListener("change",avantEdition,true);
      body.addEventListener("change",function(e){if(!actions.contains(e.target)&&body.isConnected){if(e.target.tagName==="SELECT")render();refresh();}});
      body.appendChild(actions);
      panel.appendChild(body);
      prepareItemFields();applyItemEdit();
    }

    function prepareItemFields(){
      panel.querySelectorAll(".pc-edit-field").forEach(function(n){n.classList.replace("pc-edit-field","pc-item-edit-field");});
      panel.querySelectorAll(".pc-edit-only").forEach(function(n){n.classList.replace("pc-edit-only","pc-item-edit-only");});
    }
    function applyItemEdit(){
      var allowed=!window.__owdCanEdit||window.__owdCanEdit();
      if(!allowed||!sel||items.indexOf(sel)<0)invEditionObjetLocale="";
      var editing=!!sel&&allowed&&invEditionObjetLocale===sel.ref;
      panel.classList.toggle("pc-item-editing",editing);
      panel.querySelectorAll(".pc-item-edit-field").forEach(function(n){n.disabled=!editing;});
      var button=panel.querySelector(".pc-item-gear");if(button){button.disabled=!sel||!allowed;button.title=editing?"Terminer les modifications de cet objet":"Modifier cet objet";button.setAttribute("aria-label",button.title);button.setAttribute("aria-pressed",String(editing));}
      majTextesLecture(panel);
    }

    // TOUTE LA HAUTEUR DE LA FENÊTRE (la page du site, ou l'iframe de Roll20),
    // moins le titre du module et son pied : défilé jusqu'à lui, le module
    // occupe l'écran entier, et ses deux colonnes défilent chacune dans cette
    // hauteur. Une fenêtre trop basse garde un plancher ; le module invisible
    // (onglet fermé) ne se mesure pas.
    function ajusteHauteur() {
      if (window.__owdVueInventaire) { wrap.style.removeProperty("--inv-h"); return; }
      if (!wrap.isConnected || !wrap.offsetParent) return;
      // l'en-tête FIXE du site (absent dans Roll20) couvre le haut de l'écran
      var fixe = document.querySelector(".md-header");
      var autour = (wrap.getBoundingClientRect().top - container.getBoundingClientRect().top) +
                   tot.offsetHeight + 28 + (fixe ? fixe.offsetHeight : 0);
      var h = Math.max(420, Math.floor(window.innerHeight - autour));
      wrap.style.setProperty("--inv-h", h + "px");
    }
    window.addEventListener("resize", ajusteHauteur);
    remontageNettoyage.push(function () { window.removeEventListener("resize", ajusteHauteur); });
    if (window.IntersectionObserver) {
      var observateurInventaire = new IntersectionObserver(function (e) { if (e[0] && e[0].isIntersecting) ajusteHauteur(); });
      observateurInventaire.observe(wrap);
      remontageNettoyage.push(function () { observateurInventaire.disconnect(); });
    }
    function render() {
      fermeMenu();
      window.OwdInventoryData.bind(items);
      if(sel && items.indexOf(sel)<0) sel=null;
      majGroupes = [];
      indexContenus();
      panelHooks.length = 0;
      leftBox.innerHTML = "";
      leftBox.appendChild(groupeSurSoi());
      leftBox.appendChild(groupeIndependant());
      leftBox.appendChild(groupePortage());
      leftBox.appendChild(groupeCeinture());
      accrochesSupplementaires().forEach(function(p){leftBox.appendChild(groupeAccroches(p));});
      leftBox.appendChild(groupeLibre("poches", "Poches", ebPoches, capPoches));
      window.OwdInventoryData.bags(items).forEach(function(bag){leftBox.appendChild(groupeLibre("sac:"+bag.ref,nomPortage(bag),function(){return ebSac(bag.ref);},function(){return capSac(bag.ref);},bag));});
      leftBox.appendChild(groupeLibre("terre", "PAR TERRE"));
      renderPanel();
      updateTotal();
      applyEdit(container, "inv");
      panelHooks.forEach(function (f) { try { f(); } catch (e) {} });
    }
    hooks.push(function () {
      ajusteHauteur();
      updateTotal();
      panelHooks.forEach(function (f) { try { f(); } catch (e) {} });
      applyItemEdit();
    });
    if (renderRef) renderRef.fn = render;
    invRender = render;   // un objet reçu du tchat redessine l'inventaire
    render();
    container.appendChild(wrap);
    container.appendChild(tot);
  }
