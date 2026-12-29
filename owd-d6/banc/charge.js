(function () {
  var b = document.createElement("pre");
  b.style.cssText = "position:fixed;inset:0;z-index:99999;margin:0;padding:9px;" +
    "background:#12100c;color:#ffd479;font:13px/1.4 monospace";
  var t = window.__t0 !== undefined ? (window.__tPeint - window.__t0) : -1;
  b.textContent = "script synchrone jusqu'a la premiere image : " + t.toFixed(1) + " ms";
  document.body.appendChild(b);
})();
