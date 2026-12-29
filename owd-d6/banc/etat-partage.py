# -*- coding: utf-8 -*-
"""Quelles variables de module le moteur ECRIT-il depuis l'interieur d'une
fonction ? Ce sont les seules qui peuvent se degrader d'un lancer a l'autre."""
import io
import re

F = r"C:\Users\IgneeFleur\Documents\Github\fns-owd-beta\extension\firefox\des3d.js"
src = io.open(F, encoding="utf-8").read()


def masquer(m):
    return re.sub(r"[^\n]", " ", m.group(0))


code = re.sub(r"/\*.*?\*/", masquer, src, flags=re.S)
code = re.sub(r"(?m)//.*$", masquer, code)
code = re.sub(r'"(?:[^"\\\n]|\\.)*"', masquer, code)
code = re.sub(r"'(?:[^'\\\n]|\\.)*'", masquer, code)

lignes = code.split("\n")
brut = src.split("\n")

# 1. les declarations de module : « var X » a deux espaces d'indentation
module = {}
for i, l in enumerate(lignes):
    m = re.match(r"^  var ([A-Za-z_$][\w$]*)", l)
    if m:
        module[m.group(1)] = i + 1
    m = re.match(r"^  function ([A-Za-z_$][\w$]*)", l)
    if m:
        module.setdefault("fn:" + m.group(1), i + 1)

noms = [n for n in module if not n.startswith("fn:")]
print("  %d variables de module" % len(noms))

# 2. ou sont-elles ECRITES depuis l'interieur d'une fonction (indentation > 2) ?
suspects = {}
for i, l in enumerate(lignes):
    if re.match(r"^ {0,3}\S", l):          # peu ou pas indente : niveau module
        continue
    for n in noms:
        # affectation simple, composee, ou increment
        if re.search(r"(?<![\w$.])" + re.escape(n) +
                     r"\s*(=[^=]|\+=|-=|\*=|/=|\+\+|--|\.push\(|\.splice\(|\.sort\(|\.pop\()", l):
            suspects.setdefault(n, []).append(i + 1)

print("  ecrites depuis l'interieur d'une fonction :")
for n in sorted(suspects, key=lambda x: -len(suspects[x])):
    ou = suspects[n]
    print("    %-16s declaree l.%-5d  %2d ecriture(s)  l.%s"
          % (n, module[n], len(ou), ",".join(str(x) for x in ou[:8])))
    for x in ou[:8]:
        print("        %5d : %s" % (x, brut[x - 1].strip()[:100]))
