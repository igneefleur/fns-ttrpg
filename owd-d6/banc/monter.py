# -*- coding: utf-8 -*-
"""Monte une page de banc : d6.html + une sonde, controles neutralises."""
import io, sys, os
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(ICI), "d6.html")
PIEGE = """<script>
window.addEventListener("error", function (e) {
  var p = document.createElement("pre");
  p.style.cssText = "position:fixed;left:0;bottom:0;right:0;z-index:99999;margin:0;padding:10px;background:#7a2030;color:#fff;font:12px monospace;white-space:pre-wrap";
  p.textContent = "ERREUR AU CHARGEMENT : " + e.message + "\n" + (e.filename||"") + ":" + e.lineno + ":" + e.colno;
  (document.body || document.documentElement).appendChild(p);
});
</script>
"""
EXPOSE = """
window.__d6 = {
  pistes: function () { return pistes; }, rendre: rendre, evaluer: evaluer,
  preparerLancer: preparerLancer, poseFinale: poseFinale, etatStatique: etatStatique,
  qMatrice: qMatrice, qAxe: qAxe, qProduit: qProduit, vectoriel: vectoriel,
  tonIndex: tonIndex, clarteDe: clarteDe,
  controles: jouerLesControles, solides: function () { return SOLIDES; },
  ordre: function () { return ORDRE_SOLIDES; }
};"""

def monter(sonde):
    h = io.open(SRC, encoding="utf-8").read()
    h = h.replace(
        "if (window.requestIdleCallback) requestIdleCallback(jouerLesControles, "
        "{ timeout: 2000 });\nelse setTimeout(jouerLesControles, 0);", "/* banc */")
    j = h.rindex("\n})();")
    h = h[:j] + "\n" + EXPOSE + "\n})();" + h[j + len("\n})();"):]
    h = h.replace("<body>", "<body>" + PIEGE, 1)
    h = h.replace("</body>", '<script src="%s"></script>\n</body>' % sonde, 1)
    out = os.path.join(ICI, os.path.splitext(sonde)[0] + ".html")
    io.open(out, "w", encoding="utf-8").write(h)
    return out

if __name__ == "__main__":
    for s in sys.argv[1:]:
        print("  " + monter(s))
