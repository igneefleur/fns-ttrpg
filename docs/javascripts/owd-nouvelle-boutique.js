/* Catalogue indépendant de la Boutique historique. Les données sont dans
   data/owd-nouvelle-boutique.json ; changer le fond d'un item ne touche pas
   à son PNG transparent. Compatible avec la navigation instantanée MkDocs. */
(function () {
  "use strict";
  const base = new URL("../", document.currentScript.src);
  const catalogueURL = new URL("data/owd-nouvelle-boutique.json", base);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function image(path, className) {
    if (typeof path !== "string" || !path.startsWith("assets/") ||
        path.split("/").includes("..")) throw Error("Image invalide.");
    const node = el("img", className);
    node.src = new URL(path, base).href;
    node.width = 84;
    node.height = 128;
    node.alt = "";
    node.draggable = false;
    node.decoding = "async";
    return node;
  }

  function itemTile(item, fonds) {
    const fondo = fonds[item.fond];
    if (!fondo || !item.nom || !item.id) throw Error("Objet incomplet.");
    const slot = el("li", "nb-item");
    slot.dataset.id = item.id;
    const naturalLabels={defense_chaud:"Défense chaud",defense_froid:"Défense froid",perte_pe:"Perte PE",perte_pm:"Perte PM"};
    if(item.sousCategorieBoutique==="Tissus"){
      const property=naturalLabels[item.proprieteNaturelle];
      slot.title=property?`${item.nom} — +10 points en ${property}`:item.pointsSpecifiques===0?`${item.nom} — neutre`:`${item.nom} — propriété naturelle à définir`;
      slot.setAttribute("aria-label",slot.title);
    }
    const figure = el("figure", "nb-figure");
    const portrait = el("div", "nb-portrait");
    // Deux fichiers superposés à la même dimension. Jamais de fusion.
    portrait.append(image(fondo.img, "nb-background"), image(item.img, "nb-foreground"));
    figure.append(portrait, el("figcaption", "nb-name", item.nom));
    slot.append(figure);
    return slot;
  }

  function render(mount, data) {
    if (!data || !Array.isArray(data.equipements) || !data.fonds)
      throw Error("Catalogue invalide.");
    // Les Map conservent l'ordre défini dans le JSON. Aucun tri automatique.
    const categories = new Map(), ids = new Set();
    for (const item of data.equipements) {
      if (!item.categorieBoutique || !item.sousCategorieBoutique || ids.has(item.id))
        throw Error("Catégorie ou identifiant invalide.");
      ids.add(item.id);
      if (!categories.has(item.categorieBoutique)) categories.set(item.categorieBoutique, new Map());
      const sub = categories.get(item.categorieBoutique);
      if (!sub.has(item.sousCategorieBoutique)) sub.set(item.sousCategorieBoutique, []);
      sub.get(item.sousCategorieBoutique).push(item);
    }
    const fragment = document.createDocumentFragment();
    for (const [category, subcategories] of categories) {
      const section = el("section", "nb-category");
      section.append(el("h2", "nb-category-title", category));
      for (const [subcategory, items] of subcategories) {
        const group = el("section", "nb-subcategory");
        group.append(el("h3", "nb-subcategory-title", subcategory));
        const list = el("ul", "nb-gallery");
        for (const item of items) list.append(itemTile(item, data.fonds));
        group.append(list);
        section.append(group);
      }
      fragment.append(section);
    }
    mount.replaceChildren(fragment);
  }

  async function init() {
    const mount = document.getElementById("owd-nouvelle-boutique");
    if (!mount || mount.dataset.nbMounted) return;
    mount.dataset.nbMounted = "1";
    try {
      const response = await fetch(catalogueURL, { cache: "no-cache" });
      if (!response.ok) throw Error("HTTP " + response.status);
      const data = await response.json();
      if (mount.isConnected) render(mount, data);
    } catch (error) {
      if (mount.isConnected) {
        delete mount.dataset.nbMounted;
        mount.replaceChildren(el("p", "nb-error", "Impossible de charger la Nouvelle Boutique."));
        console.error("[Nouvelle Boutique]", error);
      }
    }
  }

  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
