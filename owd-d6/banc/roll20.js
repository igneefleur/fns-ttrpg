/* LE PILOTE DE L'EXTENSION OUTWARD — le vrai Roll20, conduit depuis la ligne
 * de commande.
 *
 * POURQUOI CE FICHIER EXISTE. Une journée entière a été perdue à corriger, à
 * l'aveugle, une sélection de dés qui ne répondait pas. Trois hypothèses, trois
 * corrections justes, aucun effet : la cible du clic, l'anneau de sélection, la
 * structure du bouton. Toutes portaient sur l'INTÉRIEUR d'une carte dont rien
 * ne prouvait qu'elle existait. Un banc en local ne pouvait pas le dire — il
 * monte le tchat qu'on lui décrit, donc il confirme ce qu'on croit déjà.
 *
 * LA MÉTHODE VIENT DE VTTINKER, l'autre dépôt, qui la tenait pour la même
 * raison : Roll20 n'est documenté nulle part, et tout ce qu'on en sait a été
 * relevé en direct. Firefox se lance seul, avec l'extension dedans, va sur la
 * partie, écrit une macro dans le tchat et rend ce qu'il voit.
 *
 * CE QU'IL NE TOUCHE PAS. Ni le Firefox de tous les jours, ni son profil : il
 * emprunte celui de vttinker, qui est déjà connecté à Roll20 et vit hors du
 * suivi git. « -no-remote » est impératif — sans lui, lancer firefox.exe pendant
 * qu'un Firefox tourne déjà transmet simplement l'adresse à celui-ci, et le
 * quit() final fermerait le navigateur de l'utilisateur, onglets compris.
 *
 *     node owd-d6/banc/roll20.js            pose l'extension, lance la macro,
 *                                           et décrit ce qui arrive
 *     node owd-d6/banc/roll20.js --visible  la même chose, fenêtre ouverte
 */
"use strict";

const fs = require("fs");
const path = require("path");

/* Les modules vivent chez vttinker : on n'en installe pas un second jeu, et
 * l'on ne salit pas ce dépôt-ci avec des dépendances d'outillage. */
const VTT = "C:/Users/IgneeFleur/Documents/Github/vttinker";
const { Builder } = require(VTT + "/node_modules/selenium-webdriver");
const firefox = require(VTT + "/node_modules/selenium-webdriver/firefox");

const EXT = "C:/Users/IgneeFleur/Documents/Github/fns-owd-beta/extension/firefox";
const PROFIL = VTT + "/outils/.profil";
const PILOTE = VTT + "/outils/.bin/geckodriver.exe";
const RELEVES = path.join(__dirname, "releves");
const PARTIE = "https://app.roll20.net/editor/";

const FIREFOX = [
  "C:\\Program Files\\Mozilla Firefox\\firefox.exe",
  "C:\\Program Files (x86)\\Mozilla Firefox\\firefox.exe"
].find(fs.existsSync);

const VISIBLE = process.argv.indexOf("--visible") >= 0;
const MACRO = "&{template:default}{{name=OWD Action Dice}}{{rolls=[[1d8]][[1d8]][[1d6]]}}";

function dors(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function dit(s) { console.log(s); }

function releve(nom, contenu) {
  fs.mkdirSync(RELEVES, { recursive: true });
  const p = path.join(RELEVES, nom);
  fs.writeFileSync(p, typeof contenu === "string" ? contenu :
                      JSON.stringify(contenu, null, 2), "utf8");
  dit("  → " + p);
}

/* LE VERROU DU PROFIL, LEVÉ AVANT DE COMMENCER. Quand une exécution s'arrête en
 * chemin — une exception avant le `finally`, un Ctrl-C —, le Firefox piloté
 * reste vivant et garde le profil. Le lancement suivant échoue alors sur un
 * « Process unexpectedly closed with status 0 », qui ne dit rien de sa cause.
 *
 * ON NE TUE QUE LE NÔTRE, et on le reconnaît au CHEMIN DU PROFIL dans sa ligne
 * de commande. Le Firefox de tous les jours n'a pas ce chemin : il ne peut pas
 * être confondu, et c'est la seule garantie qui vaille — fermer les onglets de
 * quelqu'un pour faire tourner un essai serait indéfendable. */
function leveLeVerrou() {
  const { execFileSync } = require("child_process");
  const ps =
    "Get-CimInstance Win32_Process -Filter \"Name='firefox.exe'\" | " +
    "Where-Object { $_.CommandLine -match 'vttinker\\\\outils\\\\.profil' } | " +
    "ForEach-Object { Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }";
  try {
    const r = String(execFileSync("powershell", ["-NoProfile", "-Command", ps],
                                  { stdio: "pipe" })).trim();
    if (r) dit("  Firefox piloté résiduel arrêté (" + r.replace(/\s+/g, ", ") + ")");
  } catch (e) { /* rien à arrêter, c'est le cas ordinaire */ }
}

async function ouvre() {
  if (!FIREFOX) { throw new Error("Firefox introuvable"); }
  leveLeVerrou();
  const opts = new firefox.Options()
    .setBinary(FIREFOX)
    // -profile et non setProfile() : setProfile RECOPIE le profil ailleurs, et
    // la connexion à Roll20 serait perdue à chaque lancement.
    .addArguments("-profile", PROFIL)
    .addArguments("-no-remote");
  if (!VISIBLE) { opts.addArguments("-headless"); }
  const service = new firefox.ServiceBuilder(PILOTE);
  return await new Builder().forBrowser("firefox")
    .setFirefoxOptions(opts).setFirefoxService(service).build();
}

/* LE JOURNAL DE L'EXTENSION, CAPTURÉ AVANT QU'ELLE NE PARLE. `console.info`
 * d'un script de contenu s'écrit dans la console de la page, que WebDriver ne
 * sait pas relire sous Firefox. On détourne donc console.info dès le document
 * vierge, par un script qui s'exécute à chaque nouveau document — c'est la
 * seule façon d'attraper ce que l'extension dit AU DÉMARRAGE, et c'est
 * précisément ce qui manquait. */
const ESPION =
  "(function(){if(window.__owdEspion)return;window.__owdEspion=[];" +
  "['info','log','warn','error'].forEach(function(n){var o=console[n];" +
  "console[n]=function(){try{var t=Array.prototype.map.call(arguments,String).join(' ');" +
  "if(t.indexOf('[OWD')>=0)window.__owdEspion.push(t);}catch(e){}" +
  "return o.apply(console,arguments);};});})();";

async function main() {
  dit("Firefox s'ouvre" + (VISIBLE ? " (fenêtre visible)" : " (sans fenêtre)") + "…");
  const driver = await ouvre();
  try {
    await driver.installAddon(EXT, true);
    dit("  extension Outward posée (dossier, module temporaire)");

    await driver.get(PARTIE);
    dit("  " + PARTIE + " — on attend le tchat…");

    /* ON ATTEND LA PARTIE, PAS LA PRÉSENCE D'UN SÉLECTEUR. Le premier essai
     * trouvait « #textchat .content » en zéro seconde et concluait que le tchat
     * était prêt : le nœud existe dans le squelette de la page bien avant que
     * Roll20 n'ait monté quoi que ce soit, et le relevé se faisait alors sur un
     * tchat vide. On attend donc le canevas de la table ET des messages, comme
     * le fait vttinker — c'est le même piège, déjà payé une fois là-bas. */
    let pret = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 150000) {
      pret = await driver.executeScript(
        "var b = document.getElementById('babylonCanvas');" +
        "var c = document.querySelector('#textchat .content');" +
        "return !!(b && c && c.children.length);").catch(() => false);
      if (pret) break;
      await dors(2000);
    }
    if (!pret) {
      const etat = await driver.executeScript(
        "return { url: location.href, titre: document.title," +
        " canevas: !!document.getElementById('babylonCanvas')," +
        " tchat: !!document.querySelector('#textchat .content')," +
        " messages: (document.querySelector('#textchat .content')||{children:[]}).children.length };");
      dit("  la partie ne s'est pas montée : " + JSON.stringify(etat));
      releve("page.html", (await driver.executeScript(
        "return document.documentElement.outerHTML.slice(0, 6000);")) || "");
      return 1;
    }
    dit("  partie chargée en " + Math.round((Date.now() - t0) / 1000) + " s");
    await driver.executeScript(ESPION);

    const av = await driver.executeScript(
      "return { campagne: (window.campaign_id || (window.Campaign && Campaign.id) || '?')," +
      " moteur: (document.documentElement.outerHTML.indexOf('jumpgate') >= 0 ? 'jumpgate ?' : '?')," +
      " messages: document.querySelectorAll('#textchat .content > *').length," +
      " gabarits: document.querySelectorAll('.sheet-rolltemplate-default').length," +
      " cartes: document.querySelectorAll('.owd-des').length };");
    dit("  avant la macro : " + JSON.stringify(av));

    // ---- on écrit la macro comme un joueur : dans la zone, puis Entrée
    dit("\nOn envoie : " + MACRO);
    const envoye = await driver.executeScript(
      "var ta = document.querySelector('#textchat-input textarea')" +
      "      || document.querySelector(\"[id*='textchat'] textarea\");" +
      "if (!ta) return 'zone de saisie introuvable';" +
      "ta.focus();" +
      "var d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');" +
      "d.set.call(ta, arguments[0]);" +
      "ta.dispatchEvent(new Event('input', {bubbles:true}));" +
      "['keydown','keypress','keyup'].forEach(function(t){" +
      "  ta.dispatchEvent(new KeyboardEvent(t, {bubbles:true, cancelable:true," +
      "    key:'Enter', code:'Enter', keyCode:13, which:13}));});" +
      "return 'ok';", MACRO);
    dit("  " + envoye);

    /* ON ATTEND QUE LE MESSAGE ARRIVE, et non quatre secondes : Roll20 fait un
     * aller-retour par son serveur, dont la durée ne se devine pas. */
    const n0 = av.messages;
    const t1 = Date.now();
    let venu = false;
    while (Date.now() - t1 < 30000) {
      venu = await driver.executeScript(
        "return document.querySelectorAll('#textchat .content > *').length > arguments[0];",
        n0).catch(() => false);
      if (venu) break;
      await dors(1000);
    }
    dit(venu ? "  message revenu en " + Math.round((Date.now() - t1) / 1000) + " s"
             : "  AUCUN message n'est revenu en 30 s");
    await dors(1500);

    // ---- CE QU'ON VOIT VRAIMENT, et c'est tout l'objet du fichier
    const bilan = await driver.executeScript(
      "function cl(n){return n && n.getAttribute ? (n.getAttribute('class')||'') : '';}" +
      "var boite = document.querySelector('#textchat .content');" +
      "var msgs = [].slice.call(boite ? boite.children : []).slice(-3);" +
      "return {" +
      " journal: (window.__owdEspion || []).slice()," +
      " gabaritsClassiques: document.querySelectorAll('.sheet-rolltemplate-default').length," +
      " gabaritsQuelconques: document.querySelectorAll(\"[class*='rolltemplate']\").length," +
      " jetsClassiques: document.querySelectorAll('.inlinerollresult').length," +
      " jetsQuelconques: document.querySelectorAll(\"[class*='inlineroll'],[class*='inline-roll']\").length," +
      " cartes: document.querySelectorAll('.owd-des').length," +
      " boutonsDe: document.querySelectorAll('.owd-de-choix').length," +
      " derniers: msgs.map(function(m){return {" +
      "   classe: cl(m), texte: (m.textContent||'').replace(/\\s+/g,' ').trim().slice(0,90)," +
      "   html: m.outerHTML.slice(0, 1500) };})," +
      /* L'INFOBULLE, MOT POUR MOT. C'est d'elle que tout dépend : la taille du
         dé pour le dessiner, et la formule pour le relancer. Elle n'a jamais
         été lue en vrai — seulement supposée, « Rolling 1d8 = 4 », d'après la
         documentation d'un Roll20 d'une autre année. */
      " titres: [].slice.call(document.querySelectorAll('.inlinerollresult'))" +
      "   .slice(-6).map(function(n){ return { titre: n.getAttribute('title')," +
      "     texte: (n.textContent||'').trim() }; })" +
      "};");

    dit("\n================ CE QUE ROLL20 REND VRAIMENT ================");
    dit("  gabarits « sheet-rolltemplate-default » : " + bilan.gabaritsClassiques);
    dit("  gabarits quelconques (…rolltemplate…)   : " + bilan.gabaritsQuelconques);
    dit("  jets « inlinerollresult »               : " + bilan.jetsClassiques);
    dit("  jets quelconques (…inlineroll…)         : " + bilan.jetsQuelconques);
    dit("  CARTES POSÉES par l'extension           : " + bilan.cartes);
    dit("  boutons de dé                           : " + bilan.boutonsDe);
    dit("\n  ce que l'extension a dit :");
    if (!bilan.journal.length) dit("    (rien — elle n'a pas parlé)");
    bilan.journal.forEach(function (l) { dit("    " + l); });
    dit("\n  LES INFOBULLES, MOT POUR MOT :");
    (bilan.titres || []).forEach(function (t) {
      dit("    « " + t.titre + " »   →  texte « " + t.texte + " »");
    });
    dit("\n  les trois derniers messages :");
    bilan.derniers.forEach(function (m, i) {
      dit("    " + (i + 1) + ". <" + (m.classe || "(sans classe)") + ">  « " + m.texte + " »");
    });
    releve("roll20.json", bilan);

    /* ---- ET MAINTENANT UNE VRAIE SOURIS, SUR LE DERNIER MESSAGE.
     * `element.click()` en JavaScript ne prouve pas grand-chose : il appelle la
     * méthode, il ne vise pas un point de l'écran. WebDriver, lui, déplace le
     * pointeur et clique là où il est — c'est le hit-test du navigateur qui
     * décide ce qui est touché, exactement comme pour un joueur. C'est la seule
     * épreuve qui vaille après une journée de bancs verts et de dés inertes. */
    if (!bilan.boutonsDe) { dit("\n  AUCUN BOUTON DE DÉ — rien à cliquer."); return 1; }

    const place = await driver.executeScript(
      "var cs = document.querySelectorAll('.owd-des');" +
      "var c = cs[cs.length - 1];" +
      "c.scrollIntoView({block:'center'});" +
      "var b = c.querySelector('.owd-de-choix');" +
      "if (!b) return null;" +
      "b.setAttribute('data-owd-vise', '1');" +
      /* ON MARQUE AUSSI « relancer ». « .owd-des:last-of-type » ne veut PAS dire
         « la derniere carte » : last-of-type porte sur le nom de balise, pas sur
         la classe, et le selecteur ne trouvait rien — silencieusement. */
      "var rl = c.querySelector('.owd-des-relancer');" +
      "if (rl) rl.setAttribute('data-owd-vise-rel', '1');" +
      "var r = b.getBoundingClientRect();" +
      "var cible = document.elementFromPoint(Math.round(r.left+r.width/2), Math.round(r.top+r.height/2));" +
      "return { taille: Math.round(r.width)+'x'+Math.round(r.height)," +
      "         auCentre: cible ? (cible.getAttribute('class')||cible.tagName) : '(hors écran)' };");
    dit("\n  dernier dé visé : " + JSON.stringify(place));

    const { By } = require(VTT + "/node_modules/selenium-webdriver");
    const de = await driver.findElement(By.css("[data-owd-vise]"));
    await driver.actions({ bridge: true }).move({ origin: de }).click().perform();
    await dors(600);

    const apres = await driver.executeScript(
      "var b = document.querySelector('[data-owd-vise]');" +
      "var c = b.closest('.owd-des');" +
      "return { coche: b.getAttribute('aria-pressed')," +
      /* L'ANNEAU SE LIT SUR LE HALO, pas sur le bouton : le decor est descendu
         SOUS le de pour ne plus le ronger, et le bouton ne montre plus rien. */
      "         anneau: getComputedStyle(b.parentNode.querySelector('.owd-de-halo')).boxShadow.slice(0, 60)," +
      "         relancer: (c.querySelector('.owd-des-relancer')||{}).textContent," +
      "         eteint: !!(c.querySelector('.owd-des-relancer')||{}).disabled };");
    dit("  APRÈS UN VRAI CLIC DE SOURIS : " + JSON.stringify(apres));

    /* ---- et la relance, jusqu'au message qui revient */
    const n1 = await driver.executeScript(
      "return document.querySelectorAll('#textchat .content > *').length;");
    const rel = await driver.findElement(By.css("[data-owd-vise-rel]")).catch(() => null);
    if (rel) {
      await driver.actions({ bridge: true }).move({ origin: rel }).click().perform();
      const t2 = Date.now();
      let revenu = false;
      while (Date.now() - t2 < 20000) {
        revenu = await driver.executeScript(
          "return document.querySelectorAll('#textchat .content > *').length > arguments[0];",
          n1).catch(() => false);
        if (revenu) break;
        await dors(1000);
      }
      /* ET LA CARTE D'OU L'ON VIENT NE DOIT PLUS RIEN ATTENDRE : la commande
         est partie, le jet suivant arrive dans une carte NEUVE, et un anneau
         reste allume ici laisserait croire qu'un choix y patiente encore. */
      const decoche = await driver.executeScript(
        "var b = document.querySelector('[data-owd-vise]');" +
        "var c = b.closest('.owd-des');" +
        "return { cochesRestants: c.querySelectorAll('.owd-de-choix[aria-pressed=\"true\"]').length," +
        "         etuisRestants: c.querySelectorAll('.owd-de-case.owd-choisi').length," +
        "         relancerEteint: !!(c.querySelector('.owd-des-relancer')||{}).disabled };");
      dit("  APRES LA RELANCE, la carte d'origine : " + JSON.stringify(decoche));
      dit("  RELANCE : " + (revenu ? "un nouveau message est revenu en " +
          Math.round((Date.now() - t2) / 1000) + " s" : "aucun message revenu"));
      if (revenu) {
        const dern = await driver.executeScript(
          "var b = document.querySelector('#textchat .content');" +
          "var m = b.children[b.children.length - 1];" +
          "return (m.textContent||'').replace(/\\s+/g,' ').trim().slice(0, 120);");
        dit("    « " + dern + " »");
      }
    }
    return 0;
  } finally {
    await driver.quit().catch(() => {});
  }
}

main().then(function (c) { process.exit(c || 0); },
            function (e) { console.error("ÉCHEC : " + (e && e.message)); process.exit(1); });
