(function () {
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:13px monospace";
  b.textContent = "appels a Math.random au demarrage : " + window.__n +
    String.fromCharCode(10) + "elements : " + document.querySelectorAll("*").length;
  document.body.appendChild(b);
})();
