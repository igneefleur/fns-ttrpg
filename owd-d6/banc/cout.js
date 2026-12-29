/* CE QUE COÛTE L'ÉCLAIRAGE COMPLET DES SIX DÉS, par image, et ce que le
   diviseur fait rater. Sonde synchrone : la capture headless arrive avant
   toute minuterie. */
(function () {
  var lignes = [];
  function dire(t) { lignes.push(t); }
  function afficher(fond) {
    var pre = document.createElement("pre");
    pre.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:16px;" +
      "background:" + fond + ";color:#e7e2d6;font:13px monospace;white-space:pre-wrap";
    pre.textContent = lignes.join("\n");
    document.body.appendChild(pre);
  }

  try {
    var H = window.__d6;
    var P = H.pistes(), N = 90, i, k, d;

    function preparer() {
      for (k = 0; k < P.length; k++) {
        P[k].qCourant = H.poseFinale(P[k].solide, 1);
        P[k].params = H.preparerLancer(P[k].solide, P[k].qCourant, false, true, 1, 1);
        P[k].dernierTon = [];
        P[k].mDe = P[k].mVol = P[k].mLarge = P[k].mNette = null;
      }
    }

    function courir(diviseur) {
      H.setDiviseur(diviseur);
      preparer();
      var tRendre = 0, ecritures = 0, perimees = 0, examinees = 0;
      var duree = P[0].params.T.tFin, faces = [];
      for (d = 0; d < P.length; d++) {
        for (i = 0; i < P[d].solide.n; i++) faces.push(P[d].faces[i]);
      }
      var vrais = faces.map(function (el) {
        var v = el.style.setProperty.bind(el.style);
        el.style.setProperty = function (a, b) {
          if (a === "--ton") ecritures++;
          return v(a, b);
        };
        return v;
      });

      for (i = 0; i < N; i++) {
        var t = duree * i / (N - 1);
        for (d = 0; d < P.length; d++) {
          var e = H.evaluer(P[d].params, t);
          var a0 = performance.now();
          H.rendre(P[d], e);
          tRendre += performance.now() - a0;
          var R = H.qMatrice(e.q), s = P[d].solide, j, nz;
          for (j = 0; j < s.n; j++) {
            nz = R[2][0] * s.faces[j].n[0] + R[2][1] * s.faces[j].n[1] +
                 R[2][2] * s.faces[j].n[2];
            if (nz <= 0) continue;
            examinees++;
            if (P[d].faces[j].style.getPropertyValue("--ton") !==
                H.TONS()[H.tonIndex(H.clarteDe(nz))]) perimees++;
          }
        }
      }
      faces.forEach(function (el, q) { el.style.setProperty = vrais[q]; });
      return { us: tRendre / N * 1000, ecritures: ecritures,
               perimees: perimees, examinees: examinees };
    }

    var a = courir(1);
    var b = courir(3);
    H.setDiviseur(1);

    dire("SIX DÉS, " + N + " IMAGES D'UN MÊME LANCER EN ROTATION SEULE");
    dire("");
    dire("DIVISEUR 1 — l'éclairage suit chaque image");
    dire("   rendre() des six réunis : " + a.us.toFixed(0) + " µs par image");
    dire("   écritures de --ton      : " + a.ecritures);
    dire("   faces visibles périmées : " + a.perimees + " sur " + a.examinees);
    dire("");
    dire("DIVISEUR 3 — celui où la page se met dès qu'elle croit peiner");
    dire("   rendre() des six réunis : " + b.us.toFixed(0) + " µs par image");
    dire("   écritures de --ton      : " + b.ecritures);
    dire("   faces visibles périmées : " + b.perimees + " sur " + b.examinees +
         "   (" + (100 * b.perimees / b.examinees).toFixed(1) + " %)");
    dire("");
    dire("CE QUE LE DIVISEUR ÉPARGNE : " + (a.us - b.us).toFixed(0) + " µs par image,");
    dire("sur un budget de 16 700 µs, soit " +
         (100 * (a.us - b.us) / 16700).toFixed(2) + " % d'une image.");
    dire("");
    /* quels dés sont servis, et lesquels sont oubliés */
    H.setDiviseur(3);
    preparer();
    var vus = [];
    for (d = 0; d < P.length; d++) vus.push(0);
    var compteur = {};
    for (i = 0; i < 30; i++) {
      for (d = 0; d < P.length; d++) {
        var av = P[d].faces[0].style.getPropertyValue("--ton");
        H.rendre(P[d], H.evaluer(P[d].params, P[d].params.T.tFin * i / 29));
        if (P[d].faces[0].style.getPropertyValue("--ton") !== av) vus[d]++;
      }
    }
    H.setDiviseur(1);
    dire("QUELS DÉS SONT SERVIS, sur 30 images à diviseur 3 :");
    for (d = 0; d < P.length; d++) {
      dire("   " + P[d].solide.nom + " : " + vus[d] + " mises à jour de sa face 1");
    }
    afficher("#101014");
  } catch (e) {
    lignes = ["ERREUR : " + e.message, "", String(e.stack)];
    afficher("#5a1420");
  }
})();
