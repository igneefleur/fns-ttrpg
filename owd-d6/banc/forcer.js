(function () {
  try { window.__d6.controles(); } catch (e) { window.__err = (window.__err||"") + "CONTROLES: " + e.message; }
  var d = document.querySelector("details"); if (d) d.open = true;
  if (window.__err) {
    var b = document.createElement("pre");
    b.style.cssText = "position:fixed;left:0;top:0;right:0;z-index:99999;margin:0;padding:8px;background:#5a1420;color:#fff;font:12px monospace;white-space:pre-wrap";
    b.textContent = window.__err;
    document.body.appendChild(b);
  }
})();
