  // ---------- boîte de dialogue ----------
  // Dans Roll20 la fiche est une iframe d'une AUTRE ORIGINE : prompt() et
  // confirm() y sont muets sous Chrome — ils rendent false sans rien afficher,
  // et un retrait y était annulé en silence. TOUT formulaire, TOUTE
  // confirmation passe donc par cette couche, posée dans le document de la
  // fiche. Il n'y a pas une seule exception dans ce fichier.
  function dialogue(titre, corps, valider, libelleValider, options) {
    var lecture=!!corps.closest('[data-consultation]');
    var over = el("div", "pc-modal-over");
    if(lecture)over.setAttribute('data-consultation','1');
    var box = el("div", "pc-modal");
    box.appendChild(el("div", "pc-modal-title", titre));
    box.appendChild(corps);
    var pied = el("div", "pc-modal-actions");
    var unlock=function(){};
    function fermer() { if (over.parentNode) over.parentNode.removeChild(over);unlock(); }
    var annuler=miniBtn("Annuler", null, fermer);annuler.setAttribute('data-consultation','1');pied.appendChild(annuler);
    // valider() qui rend explicitement false LAISSE le dialogue ouvert ; toute
    // autre valeur ferme.
    var validation=miniBtn(libelleValider || "Valider", null, function () {
      if(!over.isConnected||!lecture&&!ficheModifiable()){fermer();return;}
      if (valider() !== false) fermer();
    }, "primary");pied.appendChild(validation);
    box.appendChild(pied);
    over.appendChild(box);
    over.addEventListener("mousedown", function (e) { if (e.target === over && !(options&&options.strict)) fermer(); });
    // DANS .perso-fiche : c'est lui qui porte les jetons de couleur (jour et
    // nuit) ; accroché plus haut, le dialogue perdrait tout son habillage.
    (appEl || rootEl || document.body).appendChild(over);
    if(options&&options.strict){
      var active=document.activeElement,html=document.documentElement,body=document.body,ho=html.style.overflow,bo=body.style.overflow,blocked=[],node=over;
      // Toutes les branches soeurs de la modale sont inertes, y compris les autres modules.
      while(node&&node.parentElement){Array.from(node.parentElement.children).forEach(function(n){if(n!==node&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'){blocked.push([n,n.inert]);n.inert=true;}});node=node.parentElement;if(node===body)break;}
      html.style.overflow='hidden';body.style.overflow='hidden';over.classList.add('pc-modal-strict');over.addEventListener('keydown',function(e){e.stopPropagation();});box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.tabIndex=-1;
      function key(e){
        if(!box.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();box.focus();return;}
        if(e.key==='Tab'){var focusables=Array.from(box.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(function(n){return n.getClientRects().length;});if(!focusables.length){e.preventDefault();box.focus();return;}if(e.shiftKey&&document.activeElement===focusables[0]){e.preventDefault();focusables[focusables.length-1].focus();}else if(!e.shiftKey&&document.activeElement===focusables[focusables.length-1]){e.preventDefault();focusables[0].focus();}}
        if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}
      }
      function scroll(e){if(!box.contains(e.target))e.preventDefault();}
      document.addEventListener('keydown',key,true);document.addEventListener('wheel',scroll,{capture:true,passive:false});document.addEventListener('touchmove',scroll,{capture:true,passive:false});
      var unlocked=false;unlock=function(){if(unlocked)return;unlocked=true;blocked.forEach(function(a){a[0].inert=a[1];});html.style.overflow=ho;body.style.overflow=bo;document.removeEventListener('keydown',key,true);document.removeEventListener('wheel',scroll,true);document.removeEventListener('touchmove',scroll,true);if(active&&active.isConnected&&active.focus)active.focus({preventScroll:true});};
      box.focus({preventScroll:true});
    }
    setTimeout(function () {
      var f = box.querySelector("input, textarea, select");
      if (f) { f.focus(); if (f.select) f.select(); }
    }, 0);
    return { fermer: fermer, deverrouiller: unlock, element: box, actions: pied, valider: validation, annuler: annuler };
  }
  function confirmer(titre, texte, libelle, fn) {
    var corps = el("div", "pc-modal-body");
    corps.appendChild(el("div", "pc-modal-note", texte));
    dialogue(titre, corps, fn, libelle);
  }

