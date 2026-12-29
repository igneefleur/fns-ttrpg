/* Pose une couleur venue de l'adresse, et l'annonce. */
(function () {
  var m = location.search.match(/[?&]c=([0-9a-fA-F]{6})/);
  if (m) {
    document.getElementById("couleur-de").value = "#" + m[1];
    window.__d6.couleur("#" + m[1]);
  }
  var e = document.createElement("div");
  e.style.cssText = "position:fixed;left:6px;top:6px;z-index:9;padding:2px 8px;" +
    "background:#12100c;color:#ffd479;font:12px monospace";
  e.textContent = m ? "#" + m[1] : "origine";
  document.body.appendChild(e);
})();
