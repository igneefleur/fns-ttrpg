(function () {
  var msg = [];
  try { document.getElementById("lancer").click(); msg.push("clic : rien jeté"); }
  catch (e) { msg.push("CLIC JETÉ : " + e.message); }
  var p = window.__d6.pistes();
  msg.push("params posés : " + p.filter(function (d) { return d.params; }).length + " / " + p.length);
  msg.push("valeurs : " + p.map(function (d) { return d.params ? d.params.valeur : "-"; }).join(" "));
  msg.push("durées : " + p.map(function (d) { return d.params ? Math.round(d.params.T.tFin) : "-"; }).join(" "));
  msg.push("erreurs : " + (window.__err || "aucune"));
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;left:0;top:0;right:0;z-index:99999;margin:0;padding:8px;" +
    "background:#12100c;color:#ffd479;font:12px monospace";
  b.textContent = msg.join(String.fromCharCode(10));
  document.body.appendChild(b);
})();
