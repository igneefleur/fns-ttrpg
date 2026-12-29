(function () {
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;left:0;top:0;right:0;z-index:99999;margin:0;padding:8px;" +
    "background:#12100c;color:#ffd479;font:12px monospace;white-space:pre-wrap";
  document.body.appendChild(b);
  b.textContent = "erreurs : " + (window.__err || "aucune") +
    "\npistes : " + document.querySelectorAll(".piste").length +
    "\nfaces : " + document.querySelectorAll(".face").length;
})();
