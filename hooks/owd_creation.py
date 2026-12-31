"""Jeu de données de la fiche : extrait des règles ce que la fiche consomme.

Le dépôt tient à ce que **les données viennent des règles, jamais du code**.
Ce hook lit `docs/content/regles/` au build et produit `owd-creation.json`, que
`owd-fiche.js` charge : le barème des rangs, les formules des capacités, les
huit caractéristiques et les armes. Rien de tout cela n'est
recopié à la main dans un fichier JS, et une règle qui change au livre change
la fiche à la construction suivante.

CE QUE CE HOOK NE FAIT PAS, ET C'EST VOULU
  - Il n'invente AUCUNE valeur par défaut. La discipline d'`armes.py` vaut ici :
    une formule dont le membre gauche est inconnu, un rang sans coût, une
    caractéristique manquante, un désaccord entre la table de l'effondrement et
    les pourcentages du texte lèvent `ErreurRegles` et le build s'arrête. Ce que
    ce hook ne sait pas lire ne doit jamais se retrouver écrit en dur dans
    `owd-fiche.js`.
  - Il n'écrit pas dans `docs/` : le fichier est ajouté au site par l'API Files,
    en mémoire, sinon `mkdocs serve` reconstruirait en boucle.
  - Il ne fabrique PAS de liste de compétences. `base/competences.md` définit ce
    qu'est une compétence, ce que donne son rang et ce qu'il coûte, et rien
    d'autre : pas un seul nom de compétence, pas même en exemple. L'épée et
    l'herboristerie sont citées dans la prose comme illustrations, jamais comme
    une liste fermée. En tirer une liste la ferait passer pour une règle du
    livre. La fiche laisse donc le joueur nommer les siennes.

UNE PAGE ABSENTE N'EST PAS UNE PAGE FAUSSE, ET C'EST TOUTE LA DIFFÉRENCE
  Les sept chapitres lus ici ne sont pas tous écrits, et ceux qui le sont ne
  sont pas tous committés : la CI ne voit que l'arbre du dépôt, où un chapitre
  en cours de rédaction n'existe pas. Un chapitre qui MANQUE ne fait donc pas
  tomber le build — sa section est simplement omise du JSON, et `_absents` la
  nomme, avertissement à l'appui dans le journal de la construction. Un
  chapitre PRÉSENT dont un motif ne se lit plus, lui, arrête tout comme avant :
  la règle a changé de forme sans que le hook le sache, et servir un barème
  faux à une table coûte plus cher qu'un build rouge.

  OMETTRE CE QUI N'EXISTE PAS ENCORE N'EST PAS DEVINER ; LIRE DE TRAVERS CE QUI
  EXISTE, SI.

  Deux façons de défaire cela, et il ne faut ni l'une ni l'autre : donner une
  valeur de repli aux sections absentes (le JSON cesserait de dire ce qu'il
  sait de ce qu'il ignore), ou construire la CI avec « --strict », qui rend à
  l'avertissement le pouvoir d'échouer et ramène exactement la panne qu'on
  vient de retirer. Une section omise ne laisse NI clé vide NI valeur par
  défaut : la clé n'existe pas, et son absence se distingue ainsi d'une lecture
  qui n'aurait rien trouvé.

CE QUE LE HOOK TIENT, LUI, ET POURQUOI CE N'EST PAS UNE ENTORSE
  Les tables de correspondance ci-dessous (`CAPACITES`, `HORS_CAPACITE`) ne
  portent AUCUN nombre et AUCUNE règle : elles disent seulement quel libellé du
  livre correspond à quelle clé d'état et à quelle abréviation d'affichage. La
  clé (`pv`, `charge`) est un identifiant de la fiche, l'abréviation est un
  raccourci de mise en page ; ni l'une ni l'autre n'est écrite dans le livre, et
  les y chercher n'aurait pas de sens. Tout ce qui est chiffré, en revanche —
  bases, facteurs, coûts, pourcentages, paliers — est LU.

CE QUE LE LIVRE NE DIT PAS, ET QUE LE JSON DIT DONC AUTREMENT
  - Le maximum de points de mana. Le chapitre nomme la réserve et donne ses
    récupérations naturelles, mais aucune formule ne fixe son maximum. La
    capacité sort donc avec `"formule": null` et une base à zéro, et c'est ce
    `null` qui fait afficher « aucune formule » sous la jauge, plutôt qu'un cas
    particulier codé dans le JS. Le jour où une règle le donnera, ce sera une
    ligne de règles de plus, et rien à changer ailleurs.
  - Les trois types de dégâts n'ont pas d'adjectif dans le livre : il écrit les
    CODES (TRA, PER, CON) et dit ce qui les inflige (« le fil tranche »). Le
    libellé rendu est donc le code lui-même, et la phrase du livre voyage sous
    `dit`, pour l'infobulle. Fabriquer « tranchant » à partir de « tranche »
    marcherait une fois sur trois et inventerait le reste.
"""

import json
import logging
import re
import unicodedata
from pathlib import Path

from mkdocs.structure.files import File

CIBLE = "owd-creation.json"
RACINE = "content/regles"

# Le journal de la construction. MkDocs branche ses gestionnaires sur le logger
# « mkdocs » : un enfant de ce nom paraît dans la sortie de `mkdocs build` sans
# rien avoir à installer, et se compte parmi les avertissements du build.
LOG = logging.getLogger("mkdocs.hooks.owd_creation")

LISEZMOI = (
    "Produit au build par hooks/owd_creation.py depuis docs/content/regles/. "
    "Ne pas editer a la main : la prochaine construction l'ecrase."
)

# Les sept chapitres dont ce hook tire le jeu de données, dans l'ordre du livre.
# Cette liste est la SEULE à les nommer : elle sert à les lire, à dresser
# « _absents » et à nommer les manquants dans le journal. En ajouter un ici sans
# l'assembler dans _jeu() le ferait lire pour rien.
PAGES = (
    "base/caracteristiques.md",
    "base/avantages.md",
    "base/competences.md",
    "base/techniques.md",
    "base/actions.md",
    "base/capacites-physiques.md",
    "combat/armes.md",
    "equipement.md",
)

# Les nombres que le livre ecrit en toutes lettres. Aucune valeur par defaut :
# un mot absent de cette table leve, plutot que de rendre zero en silence.
NOMBRES = {
    "un": 1, "une": 1, "deux": 2, "trois": 3, "quatre": 4, "cinq": 5,
    "six": 6, "sept": 7, "huit": 8, "neuf": 9, "dix": 10, "onze": 11,
    "douze": 12, "treize": 13, "quatorze": 14, "quinze": 15, "seize": 16,
    "vingt": 20,
}

# Les fractions, pour « Elle vaut le tiers de l'achat ».
FRACTIONS = {"moitie": 2, "demi": 2, "tiers": 3, "quart": 4, "cinquieme": 5}

# Libelle du livre -> (cle d'etat, abreviation d'affichage). Aucun nombre ici :
# les bases, les facteurs et les diviseurs sont LUS dans les formules. L'ordre
# de cette table est celui du JSON produit.
CAPACITES = [
    ("Points de vie", "pv", "PV"),
    ("Points d'endurance", "pe", "PE"),
    ("Points d'innocence", "pi", "PI"),
    ("Points de repos", "pr", "PR"),
    ("Points de satiété", "ps", "PS"),
    ("Points d'hydratation", "ph", "PH"),
    ("Charge", "charge", "CHG"),
    ("Accès rapides", "acces", "ACC"),
    ("Mémoire", "memoire", "MEM"),
    ("Points de chance", "pc", "PC"),
    ("Contenance", "contenance", "CTN"),
    ("Exposition", "expo", "EXP"),
    # Nommee par le chapitre, sans formule : voir le docstring.
    ("Points de mana", "pm", "PM"),
]

# Les formules de `capacites-physiques.md` qui ne donnent PAS une capacite. Les
# nommer une par une est le prix a payer pour que toute formule NOUVELLE et
# inconnue fasse echouer le build au lieu de passer inapercue.
HORS_CAPACITE = {
    "Recuperation naturelle eveille",
    "Recuperation naturelle endormi",
    "Le ventre digere 1 de volume toutes les dix minutes",
    "Intensite",
}


class ErreurRegles(Exception):
    """Une regle que le hook n'a pas su lire : le build s'arrete plutot que de
    laisser la fiche tourner sur des nombres devines."""


# ----------------------------------------------------------------------
# Outils
# ----------------------------------------------------------------------

def _plat(txt):
    """Sans accents, sans casse : sert aux COMPARAISONS, jamais a l'affichage."""
    d = unicodedata.normalize("NFD", txt)
    return "".join(c for c in d if unicodedata.category(c) != "Mn")


def _cle(txt):
    """Libelle -> identifiant sans accent (Dexterite, grande-epee)."""
    s = _plat(txt).lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def _lire_opt(docs, rel):
    """Le texte d'un chapitre, ou None s'il n'est pas là.

    C'EST LE SEUL ENDROIT DU FICHIER OÙ UNE ABSENCE EST TOLÉRÉE, et il ne sert
    qu'aux huit chapitres de PAGES, depuis _jeu(). Tout le reste garde sa
    rigueur : dans un chapitre PRÉSENT, un motif introuvable lève toujours
    (_un), parce que la règle a alors changé de forme. Ne pas se servir de ce
    None ailleurs pour « laisser passer » une lecture qui échoue.
    """
    p = Path(docs) / RACINE / rel
    return p.read_text(encoding="utf-8") if p.is_file() else None


def _un(motif, texte, quoi, drapeaux=0):
    """La premiere capture, ou l'echec du build. Jamais None rendu en douce."""
    m = re.search(motif, texte, drapeaux)
    if not m:
        raise ErreurRegles(f"{quoi} : introuvable (motif « {motif} »)")
    return m


def _ecrit(mot, quoi):
    n = NOMBRES.get(_plat(mot).lower())
    if n is None:
        raise ErreurRegles(f"{quoi} : « {mot} » n'est pas un nombre que ce hook sache lire")
    return n


# ----------------------------------------------------------------------
# Caracteristiques
# ----------------------------------------------------------------------

# « La Force ouvre… », « L'Endurance mesure… », « La Chance donne… » : une phrase
# par caracteristique, en tete de paragraphe. Le hook ECHOUE si les huit ne sont
# pas trouvees, quatre par famille.
_CARAC = re.compile(
    r"^(?:La |Le |L')([A-ZÉÈ][A-Za-zéèêîïôûàç]+)\s+(ouvre|mesure|donne)\b(.*)$",
    re.M,
)


def _section(texte, titre, quoi):
    """Le corps d'une section « ### Titre », jusqu'au titre de meme rang suivant."""
    m = re.search(r"^###\s+" + re.escape(titre) + r"\s*(?:\{[^}]*\})?\s*$", texte, re.M)
    if not m:
        raise ErreurRegles(f"{quoi} : section « {titre} » introuvable")
    suite = re.search(r"^#{1,3}\s+", texte[m.end():], re.M)
    return texte[m.end(): m.end() + (suite.start() if suite else len(texte))]


def _caracs(txt):
    out = []
    for titre, famille in (("Les quatre maîtrises", "maitrise"),
                           ("Les quatre réserves", "reserve")):
        corps = _section(txt, titre, "caractéristiques")
        trouvees = _CARAC.findall(corps)
        if len(trouvees) != 4:
            raise ErreurRegles(
                f"caractéristiques : « {titre} » en donne {len(trouvees)} et non quatre "
                f"({', '.join(t[0] for t in trouvees) or 'aucune'})")
        for libelle, verbe, reste in trouvees:
            c = {"cle": _plat(libelle), "libelle": libelle,
                 "abbr": _plat(libelle)[:3].upper(), "famille": famille}
            if verbe == "ouvre":
                # « ouvre les armes de puissance et fixe leurs dégâts » : ce que
                # la caractéristique autorise, tel que le livre l'écrit.
                m = re.match(r"\s+(.+?),?\s+et fixe\b", reste)
                if m:
                    c["ouvre"] = m.group(1)
            out.append(c)

    abbrs = [c["abbr"] for c in out]
    if len(set(abbrs)) != len(abbrs):
        raise ErreurRegles(
            "caractéristiques : deux abréviations identiques (" + ", ".join(abbrs) + ")")
    return out


def _creation(txt):
    """« répartit 250 points au maximum entre les huit caractéristiques. Chacune reçoit de
    0 à 50 points » : le budget de départ et les deux bornes d'une
    caractéristique à la création."""
    corps = _section(txt, "La croissance", "croissance")
    budget = int(_un(r"répartit (\d+) points", corps, "création : le budget").group(1))
    b = _un(r"reçoit de (\d+) à (\d+) points", corps, "création : les bornes")
    mini, maxi = int(b.group(1)), int(b.group(2))
    if mini > maxi:
        raise ErreurRegles(f"création : la borne basse ({mini}) dépasse la haute ({maxi})")
    par_an = int(_un(r"(\d+) points de croissance par année de vie", corps, "croissance annuelle").group(1))
    age_max = int(_un(r"jusqu’à (\d+) ans", corps, "âge maximal").group(1))
    xp_an = int(_un(r"donne également (\d+) XP", corps, "XP annuelle").group(1))
    return {"points": budget, "min": mini, "max": maxi, "pointsParAn": par_an, "ageMax": age_max, "xpParAn": xp_an}


def _maximum_caracs(txt):
    corps = _section(txt, "Maximum et prestige", "maximum des caractéristiques")
    regle = _un(r"vaut (\d+) × \(prestige \+ (\d+)\) jusqu'au prestige (\d+)", corps, "maximum : progression par prestige")
    illimite = int(_un(r"À partir du prestige (\d+), ce maximum est sans limite", corps, "maximum : prestige sans limite").group(1))
    if int(regle.group(3)) != illimite - 1:
        raise ErreurRegles("maximum : les prestiges limités et illimités ne se suivent pas")
    total = _un(r"plafond total des huit caractéristiques vaut (\d+) × \(prestige \+ (\d+)\) à tous les prestiges, sans exception", corps, "maximum : plafond total")
    if int(total.group(2)) != int(regle.group(2)):
        raise ErreurRegles("maximum total : le décalage ne correspond pas au plafond individuel")
    return {"parPrestige": int(regle.group(1)), "totalParPrestige": int(total.group(1)), "decalage": int(regle.group(2)), "illimite": illimite}


# « | 51 à 100 | 6 XP | »
_TRANCHE = re.compile(r"^\|\s*(\d+) à (\d+)\s*\|\s*(\d+) XP\s*\|\s*$", re.M)


def _progression(txt):
    """Le prix d'un point de caractéristique, selon la valeur qu'il fait
    atteindre. La table donne les premières tranches ; la phrase qui la suit
    donne la pente au-delà. Les deux doivent dire la même chose : des tranches
    contiguës, de même largeur, dont le prix monte du même pas que la phrase
    annonce. Sinon la fiche prolongerait une table que le livre ne prolonge
    pas, et le build s'arrête."""
    corps = _section(txt, "Monter une caractéristique", "progression")
    tranches = [{"de": int(a), "a": int(b), "xp": int(x)}
                for a, b, x in _TRANCHE.findall(corps)]
    if not tranches:
        raise ErreurRegles("progression : aucune tranche lisible dans la table")
    suite = _un(r"augmente de (\d+) XP à chaque tranche de (\d+)", corps,
                "progression : la pente au-delà de la table")
    pas, largeur = int(suite.group(1)), int(suite.group(2))
    for i, t in enumerate(tranches):
        if t["a"] - t["de"] + 1 != largeur:
            raise ErreurRegles(
                f"progression : la tranche {t['de']} à {t['a']} n'a pas la largeur "
                f"{largeur} que la phrase annonce")
        if i and (t["de"] != tranches[i - 1]["a"] + 1 or t["xp"] != tranches[i - 1]["xp"] + pas):
            raise ErreurRegles(
                f"progression : la tranche {t['de']} à {t['a']} ne suit pas la précédente")
    return {"tranches": tranches, "pas": pas, "largeur": largeur}


# ----------------------------------------------------------------------
# Rangs de compétence
# ----------------------------------------------------------------------

_PALIER = re.compile(
    r'<p class="palier">\s*<span class="nom">(?P<nom>[^<]+)</span>\s*'
    r'<span class="rg">(?P<rg>[^<]+)</span>\s*'
    r'<span class="cout">(?P<cout>.*?)</span>\s*</p>', re.S)


def _des_et_bonus(bloc, quoi):
    """« engage 2 dés d'action au plus … et ajoute 1 à son résultat »."""
    m = re.search(r"engage (\d+) dés? d'action", bloc)
    if not m:
        raise ErreurRegles(f"{quoi} : le nombre de dés engagés ne se lit pas")
    des = int(m.group(1))
    b = re.search(r"ajoute (\d+) à son résultat", bloc)
    if b:
        return des, int(b.group(1))
    if re.search(r"n'ajoute aucun bonus", bloc):
        return des, 0
    raise ErreurRegles(f"{quoi} : le bonus de rang ne se lit ni en nombre ni en « aucun »")


def _rangs(txt):
    # Le Rang 0 vit dans sa propre section : il n'a ni palier ni prix.
    zero = _section(txt, "Le Rang 0", "rang 0")
    des0, bonus0 = _des_et_bonus(zero, "rang 0")
    nom0 = _un(r"est dit ([a-zéèêà ]+?) dans cette compétence", zero,
               "rang 0 : son nom").group(1).strip()
    out = [{"rang": 0, "nom": nom0[:1].upper() + nom0[1:], "designation": "Rang 0",
            "des": des0, "bonus": bonus0, "xp": 0, "rupture": 0}]

    carte = _un(r'<div class="mcard art rangs" markdown>(.*?)\n</div>', txt,
                "barème des rangs", re.S).group(1)
    paliers = list(_PALIER.finditer(carte))
    if not paliers:
        raise ErreurRegles("barème des rangs : aucun palier lisible")
    for i, m in enumerate(paliers):
        fin = paliers[i + 1].start() if i + 1 < len(paliers) else len(carte)
        bloc = carte[m.end():fin]
        rg = m.group("rg").strip()
        quoi = f"rang « {rg} »"
        des, bonus = _des_et_bonus(bloc, quoi)
        cout = m.group("cout")
        xp = _un(r'<span class="xp">(\d+) XP</span>', cout, f"{quoi} : son coût")
        rup = re.search(r'<span class="rup">(\d+)</span>', cout)
        # « Rang 4 » donne son numéro ; « Rang Max » est le dernier, et son rang
        # est celui qui suit le précédent : le livre ne le numérote pas, il le
        # nomme. Le déduire de la position dans la carte serait le même nombre,
        # mais cesserait d'être vrai le jour où un rang s'insère au milieu.
        n = re.search(r"Rang (\d+)", rg)
        rang = int(n.group(1)) if n else out[-1]["rang"] + 1
        if rang != out[-1]["rang"] + 1:
            raise ErreurRegles(
                f"{quoi} : les rangs sautent de {out[-1]['rang']} à {rang}, "
                f"or ils se prennent dans l'ordre")
        out.append({"rang": rang, "nom": m.group("nom").strip(), "designation": rg,
                    "des": des, "bonus": bonus, "xp": int(xp.group(1)),
                    "rupture": int(rup.group(1)) if rup else 0})

    # L'initiale est ce que porte chaque cran de la barre de rang : six boutons
    # d'une lettre. Deux rangs de même initiale rendraient la barre illisible.
    for r in out:
        r["initiale"] = _plat(r["nom"])[:1].upper()
    lettres = [r["initiale"] for r in out]
    if len(set(lettres)) != len(lettres):
        raise ErreurRegles(
            "rangs : deux initiales identiques (" + " ".join(lettres) +
            ") — la barre de rang ne saurait plus les distinguer")
    return out


# ----------------------------------------------------------------------
# Capacités
# ----------------------------------------------------------------------

_FORMULE = re.compile(r'<p class="formula">(.+?)</p>', re.S)

# « Points de repos = 800 + Vigueur × 8 », « Contenance = 60 »
_SOMME = re.compile(r"^(?P<base>\d+)(?:\s*\+\s*(?P<carac>[^\s×]+)(?:\s*×\s*(?P<f>\d+))?)?$")
# « Dextérité ÷ 4, arrondi à l'inférieur »
_DIVISION = re.compile(r"^(?P<carac>[^\s÷]+)\s*÷\s*(?P<d>\d+)\s*,\s*arrondi à l'(?P<a>inférieur|supérieur)$")
# « de −(100 + Résistance) à +(100 + Résistance) »
_SIGNEE = re.compile(
    r"^de\s*[−-]\(\s*(?P<b1>\d+)\s*\+\s*(?P<c1>[^)]+?)\s*\)\s*à\s*\+\(\s*(?P<b2>\d+)\s*\+\s*(?P<c2>[^)]+?)\s*\)$")

_ARRONDI = {"inférieur": "bas", "supérieur": "haut"}


def _carac_de(nom, caracs, quoi):
    cle = _plat(nom).strip()
    for c in caracs:
        if c["cle"] == cle:
            return c["cle"]
    raise ErreurRegles(
        f"{quoi} : « {nom} » n'est pas une des huit caractéristiques")


def _capacites(txt, caracs):
    par_libelle = {_plat(lib): (lib, cle, abbr) for lib, cle, abbr in CAPACITES}
    lues = {}

    for m in _FORMULE.finditer(txt):
        brut = re.sub(r"\s+", " ", m.group(1)).strip()
        gauche, sep, droite = brut.partition("=")
        gauche, droite = gauche.strip(), droite.strip()
        plat = _plat(gauche)
        if not sep:
            # Une formule sans « = » (« Le ventre digère 1 de volume toutes
            # les dix minutes ») n'énonce pas une capacité, mais elle doit être NOMMÉE
            # ici, sans quoi une formule nouvelle passerait inaperçue.
            if _plat(brut) in HORS_CAPACITE:
                continue
            raise ErreurRegles(
                f"capacités : formule « {brut} » sans membre gauche connu")
        if plat in HORS_CAPACITE:
            continue
        if plat not in par_libelle:
            raise ErreurRegles(
                f"capacités : « {gauche} » n'est ni une capacité connue ni dans "
                f"la liste des formules qui n'en sont pas (formule « {brut} »)")
        if plat in lues:
            raise ErreurRegles(f"capacités : « {gauche} » a deux formules")

        # Le libellé rendu est celui du LIVRE, tel que la formule l'écrit, et
        # non celui de la table ci-dessus : elle ne sert qu'à reconnaître la
        # capacité et à lui donner sa clé.
        _, cle, abbr = par_libelle[plat]
        cap = {"cle": cle, "libelle": gauche, "abbr": abbr,
               "base": 0, "carac": None, "facteur": 0, "formule": brut}
        quoi = f"capacité « {gauche} »"

        s = _SOMME.match(droite)
        d = _DIVISION.match(droite)
        g = _SIGNEE.match(droite)
        if s:
            cap["base"] = int(s.group("base"))
            if s.group("carac"):
                cap["carac"] = _carac_de(s.group("carac"), caracs, quoi)
                cap["facteur"] = int(s.group("f") or 1)
        elif d:
            cap["carac"] = _carac_de(d.group("carac"), caracs, quoi)
            cap["diviseur"] = int(d.group("d"))
            cap["arrondi"] = _ARRONDI[d.group("a")]
            del cap["facteur"]
        elif g:
            if g.group("b1") != g.group("b2") or _plat(g.group("c1")) != _plat(g.group("c2")):
                raise ErreurRegles(
                    f"{quoi} : les deux bornes ne se répondent pas ({brut})")
            cap["base"] = int(g.group("b1"))
            cap["carac"] = _carac_de(g.group("c1"), caracs, quoi)
            cap["facteur"] = 1
            cap["signe"] = True
        elif re.fullmatch(r"[^\s]+", droite):
            # Une caractéristique seule (Charge = Force).
            cap["carac"] = _carac_de(droite, caracs, quoi)
            cap["facteur"] = 1
        else:
            raise ErreurRegles(
                f"{quoi} : membre droit « {droite} » d'une forme que ce hook ne lit pas")
        lues[plat] = cap

    out = []
    for libelle, cle, abbr in CAPACITES:
        plat = _plat(libelle)
        if plat in lues:
            out.append(lues[plat])
            continue
        # Aucune formule. La capacité doit alors au moins être NOMMÉE par le
        # chapitre : c'est le cas des points de mana, dont le livre donne les
        # récupérations sans jamais fixer le maximum. Sans ce contrôle, une
        # capacité effacée des règles continuerait d'apparaître dans la fiche.
        if not re.search(r"^###\s+.*" + re.escape(_plat(libelle).lower()),
                         _plat(txt).lower(), re.M):
            raise ErreurRegles(
                f"capacités : « {libelle} » n'a ni formule ni section dans les règles")
        out.append({"cle": cle, "libelle": libelle, "abbr": abbr,
                    "base": 0, "carac": None, "facteur": 0, "formule": None})
    return out


# ----------------------------------------------------------------------
# Effondrement
# ----------------------------------------------------------------------

def _effondrement(txt, capacites):
    corps = _section(txt, "L'effondrement", "effondrement")
    tranche = int(_un(r"par tranche de (\d+) %", corps,
                      "effondrement : la tranche").group(1))
    plafond = _ecrit(_un(r"sans jamais dépasser (\w+)", corps,
                         "effondrement : le plafond").group(1),
                     "effondrement : le plafond")
    m = _un(r"maximum de points d'endurance de (\d+) % par niveau, et le maximum "
            r"de points de vie de (\d+) %", corps, "effondrement : les deux pertes")
    pe, pv = int(m.group(1)), int(m.group(2))

    # LA TABLE DES DIX LIGNES EST LUE POUR VÉRIFIER, JAMAIS RECOPIÉE : un
    # désaccord entre elle et les pourcentages du texte arrête le build. C'est
    # le seul endroit où les mêmes nombres sont écrits deux fois dans le livre,
    # et c'est précisément là qu'ils peuvent diverger.
    lignes = re.findall(r"^\|\s*(\d+)\s*\|\s*(\d+) %\s*\|\s*(\d+) %\s*\|", corps, re.M)
    if len(lignes) != plafond:
        raise ErreurRegles(
            f"effondrement : la table donne {len(lignes)} niveaux et le texte en "
            f"annonce {plafond}")
    for n, restePe, restePv in lignes:
        n, restePe, restePv = int(n), int(restePe), int(restePv)
        if restePe != 100 - pe * n or restePv != 100 - pv * n:
            raise ErreurRegles(
                f"effondrement : au niveau {n} la table donne {restePe} % / {restePv} % "
                f"quand le texte donne {100 - pe * n} % / {100 - pv * n} %")

    # Quelles réserves comptent : celles que la phrase d'ouverture nomme, dans
    # l'ordre où elle les nomme. Les déduire d'une liste écrite ici les figerait.
    tete = corps.split("Chaque réserve")[0]
    reserves = []
    for cap in capacites:
        pos = _plat(tete).lower().find(_plat(cap["libelle"]).lower())
        if pos >= 0:
            reserves.append((pos, cap["cle"]))
    reserves = [c for _, c in sorted(reserves)]
    if not reserves:
        raise ErreurRegles("effondrement : aucune réserve nommée dans l'ouverture")
    surcharge_regle = _un(r"La surcharge et l’excès de contenance ajoutent chacun (\d+) niveau dès que leur maximum est dépassé, puis 1 niveau supplémentaire par tranche complète de (\d+) %", corps,
                           "effondrement : le premier niveau et la tranche de surcharge")
    surcharge_depart, surcharge = map(int, surcharge_regle.groups())
    if surcharge <= 0 or surcharge_depart <= 0:
        raise ErreurRegles("effondrement : la tranche de surcharge doit être positive")
    def valeurs(cause):
        ligne = _un(r"^\| " + re.escape(cause) + r" \| (.+) \|$", corps, "effondrement : " + cause, re.M).group(1)
        return [int(n) for n in re.findall(r"[−+]?(\d+)", ligne)]
    repos, chaud, froid, alcool = valeurs("Repos"), valeurs("Chaud"), valeurs("Froid"), valeurs("Alcool")
    specifiques = {"reposPE": -repos[0], "reposPM": repos[1],
                   "faimFroid": -valeurs("Faim — Satiété")[0], "soifChaud": -valeurs("Soif — Hydratation")[0],
                   "chaudPH": -chaud[0], "chaudTranche": chaud[1], "froidPS": -froid[0], "froidTranche": froid[1],
                   "chargePas": -valeurs("Charge")[0], "contenancePas": -valeurs("Contenance")[0],
                   "alcoolMana": -alcool[0], "alcoolDifficulte": alcool[1],
                   "alcoolSecondes": int(_un(r"tranche complète de (\d+) heures retire", corps, "alcool : cadence").group(1)) * 3600}
    age = _un(r"La longévité maximale vaut (\d+) \+ la Vigueur divisée par (\d+) \(arrondi inférieur\)", corps, "longévité maximale")
    age_debut = int(_un(r"À partir de (\d+) ans, chaque tranche complète", corps, "début du vieillissement").group(1))
    vieillissement = {"base": int(age.group(1)), "diviseur": int(age.group(2)), "ageDebut": age_debut}
    return {"vieillissement": vieillissement, "surchargeDepart": surcharge_depart, "surchargeTranche": surcharge, "tranche": tranche, "plafond": plafond,
            "peParNiveau": pe, "pvParNiveau": pv, "reserves": reserves, "specifiques": specifiques}


# ----------------------------------------------------------------------
# Armes
# ----------------------------------------------------------------------

# Le chapitre actuel range les armes dans des TABLES. Le premier titre de
# colonne peut être « Arme » ou « Bouclier » ; cette présence suffit à dire que
# le chapitre est assez écrit pour être lu par _armes().
_ARME = re.compile(r"^\|\s*(?:Arme|Bouclier)\s*\|", re.M)


def _cellules(ligne):
    """Une ligne de table Markdown -> cellules, sans les barres extérieures."""
    return [c.strip() for c in ligne.strip().strip("|").split("|")]


def _entier_cellule(v, quoi):
    v = str(v or "").strip()
    if not re.fullmatch(r"-?\d+", v):
        raise ErreurRegles(f"{quoi} : « {v} » n'est pas un entier")
    return int(v)


def _formule_arme(v, abbrs, quoi):
    """« 30 + DEX + FOR » -> base 30 et clés de caractéristiques.

    Le livre écrit les abréviations ; le JSON porte les CLÉS d'état afin que la
    fiche puisse directement les ranger dans ses trois sélecteurs de MOD.
    """
    bouts = [b.strip() for b in str(v or "").split("+") if b.strip()]
    if not bouts:
        return 0, []
    base = _entier_cellule(bouts[0], quoi + " : base")
    mods = []
    for b in bouts[1:]:
        cle = abbrs.get(_plat(b).upper())
        if not cle:
            raise ErreurRegles(f"{quoi} : MOD « {b} » inconnu")
        mods.append(cle)
    if len(mods) > 3:
        raise ErreurRegles(f"{quoi} : {len(mods)} MOD, la fiche en porte au plus trois")
    return base, mods



def _metadonnees_coups(armes_css):
    """Lit dans armes.css le type de dégâts et le multiplicateur de chaque coup.

    Le livre conserve volontairement ces deux informations dans sa feuille de
    style : elles sont affichées par ``.geste-nom::after`` et les 84 sélecteurs
    suivent l'ordre des 14 armes et de leurs six gestes. Le JSON doit transporter
    EXACTEMENT la même donnée vers la fiche ; la relire ici évite une seconde
    table de multiplicateurs qui finirait par diverger.
    """
    if not armes_css:
        return {}
    rx = re.compile(
        r'\.arme:nth-child\((\d+)\).*?'
        r'\.geste:nth-child\((\d+)\).*?'
        r'content:\s*"([A-Z]+)\s*/\s*([A-Z]+)\\A×([0-9.]+)"',
        re.S)
    out = {}
    for ai, gi, touche, passage, mult in rx.findall(armes_css):
        cle = (int(ai), int(gi))
        if cle in out:
            raise ErreurRegles(
                f"attaques : métadonnées du coup {ai}/{gi} présentes deux fois dans armes.css")
        out[cle] = {"types": [touche, passage], "mult": float(mult)}
    return out


def _attaques_armes(armes_md, armes_css=None):
    """Lit les six attaques nommées de chaque arme de corps à corps.

    Le Markdown porte le nom, le trajet et la garde. ``armes.css`` porte les
    types propres au coup et son multiplicateur de dégâts, car c'est là que le
    livre les affiche. Le JSON réunit les deux sans inventer de règle.
    """
    m = re.search(r"^##\s+Attaques\s*$", armes_md, re.M)
    if not m:
        return {}
    suite = re.search(r"^##\s+", armes_md[m.end():], re.M)
    corps = armes_md[m.end(): m.end() + (suite.start() if suite else len(armes_md))]
    debuts = list(re.finditer(r'<div class="arme">', corps))
    meta = _metadonnees_coups(armes_css)
    out = {}
    for i, dm in enumerate(debuts):
        fin = debuts[i + 1].start() if i + 1 < len(debuts) else len(corps)
        bloc = corps[dm.end():fin]
        nm = re.search(r'<p class="arme-nom">\s*(.*?)\s*</p>', bloc, re.S)
        if not nm:
            raise ErreurRegles("attaques : bloc d'arme sans nom")
        nom_arme = re.sub(r'<[^>]+>', '', nm.group(1)).strip()
        coups = []
        for j, gm in enumerate(re.finditer(
                r'<div class="geste"([^\n]*)>\s*<p class="geste-nom">\s*(.*?)\s*</p>',
                bloc, re.S)):
            attrs = dict(re.findall(r'data-([a-z]+)="([^"]*)"', gm.group(1)))
            nom = re.sub(r'<[^>]+>', '', gm.group(2)).strip()
            coup = {"nom": nom, "trajet": attrs.get("trajet", ""),
                    "garde": attrs.get("garde", "")}
            m = meta.get((i + 1, j + 1))
            if m:
                coup.update(m)
            coups.append(coup)
        if len(coups) != 6:
            raise ErreurRegles(
                f"attaques : « {nom_arme} » en donne {len(coups)} et non six")
        if armes_css is not None:
            incomplets = [str(j + 1) for j, c in enumerate(coups)
                          if "mult" not in c or "types" not in c]
            if incomplets:
                raise ErreurRegles(
                    f"attaques : « {nom_arme} » sans type/multiplicateur CSS pour "
                    f"le(s) coup(s) {', '.join(incomplets)}")
        cle = _cle(nom_arme)
        if cle in out:
            raise ErreurRegles(f"attaques : l'arme « {nom_arme} » apparaît deux fois")
        out[cle] = coups
    return out


def _armes(armes_md, caracs, armes_css=None):
    """Lit les tables d'armes du chapitre.

    Chaque TYPE reçoit une clé stable dérivée de son nom. Les valeurs chiffrées
    sont également transportées : l'inventaire ne les applique PAS comme
    préréglage, mais le futur module d'attaque pourra confronter une arme aux
    règles sans relire le Markdown.
    """
    abbrs = {str(c.get("abbr", "")).upper(): c.get("cle") for c in (caracs or [])
             if c and c.get("abbr") and c.get("cle")}
    out, vues = [], {}
    titres = list(re.finditer(r"^##\s+(.+?)\s*$", armes_md, re.M))
    for i, mt in enumerate(titres):
        cat = mt.group(1).strip()
        fin = titres[i + 1].start() if i + 1 < len(titres) else len(armes_md)
        bloc = armes_md[mt.end():fin]
        lignes = bloc.splitlines()
        hi = None
        for j, ligne in enumerate(lignes):
            if re.match(r"^\|\s*(?:Arme|Bouclier)\s*\|", ligne):
                hi = j
                break
        if hi is None:
            continue
        entetes = _cellules(lignes[hi])
        cle_entetes = [_plat(h).lower() for h in entetes]
        try:
            idx_nom = next(k for k, h in enumerate(cle_entetes) if h in ("arme", "bouclier"))
        except StopIteration:
            continue
        # La ligne suivante est le séparateur |---|. Les données commencent
        # ensuite et s'arrêtent au premier non-tableau.
        for ligne in lignes[hi + 2:]:
            if not ligne.lstrip().startswith("|"):
                if ligne.strip():
                    break
                continue
            vals = _cellules(ligne)
            if len(vals) != len(entetes):
                raise ErreurRegles(f"armes : ligne de table irrégulière dans « {cat} »")
            nom = vals[idx_nom].strip()
            if not nom or set(nom) <= {"-", ":"}:
                continue
            cle = _cle(nom)
            if cle in vues:
                raise ErreurRegles(f"arme « {nom} » : la clé « {cle} » sert déjà à « {vues[cle]} »")
            vues[cle] = nom
            ligne_d = {cle_entetes[k]: vals[k] for k in range(len(vals))}
            d = {"cle": cle, "nom": nom, "categorie": cat}

            # Les armes de trois cases sont les grandes armes de corps à corps ;
            # les autres catégories indiquent explicitement une/deux mains.
            plat_cat = _plat(cat).lower()
            d["mains"] = 2 if ("deux mains" in plat_cat or "3 cases" in plat_cat) else 1

            if ligne_d.get("attaque"):
                d["attaque"] = _entier_cellule(ligne_d["attaque"], f"arme « {nom} » : attaque")
            if ligne_d.get("degats"):
                base, mods = _formule_arme(ligne_d["degats"], abbrs, f"arme « {nom} » : dégâts")
                d["degats"] = base
                d["modsDegats"] = mods
            if ligne_d.get("parade"):
                d["parade"] = _entier_cellule(ligne_d["parade"], f"arme « {nom} » : parade")
            if ligne_d.get("reduction"):
                base, mods = _formule_arme(ligne_d["reduction"], abbrs, f"arme « {nom} » : réduction")
                d["reduction"] = base
                d["modsParade"] = mods
            # Les codes de dégâts restent utiles au futur module, sans être
            # confondus avec le TYPE d'arme de l'inventaire.
            brut_types = ligne_d.get("types") or ligne_d.get("type") or ""
            if brut_types:
                d["types"] = [x.strip() for x in brut_types.split("/") if x.strip()]
            # Les munitions ne servent pas qu'aux armes : l'inventaire s'en
            # sert pour proposer les catégories de contenants à munitions. La
            # clé est stable/sans accent ; le nom reste exactement celui du
            # livre pour l'affichage. Une cellule vide signifie qu'aucun
            # consommable n'est requis et ne produit donc aucune catégorie.
            brut_munition = (ligne_d.get("munition") or "").strip()
            if brut_munition:
                d["munition"] = {"cle": _cle(brut_munition), "nom": brut_munition}
            out.append(d)
    if not out:
        raise ErreurRegles("armes : aucune ligne d'arme lisible")

    attaques = _attaques_armes(armes_md, armes_css)
    for d in out:
        if d["cle"] in attaques:
            d["attaques"] = attaques[d["cle"]]
    return out


def _types_degats(armes_md):
    """« TRA tranche, PER perce, CON écrase » : les trois codes du livre."""
    phrase = _un(r"\*\*Les types\s*:\*\*\s*([^\n]+)", armes_md,
                 "types de dégâts : la ligne « Les types »").group(1)
    trouves = re.findall(r"\b(TRA|PER|CON)\s+([^,.;]+)", phrase)
    out = [{"cle": code, "libelle": code, "dit": dit.strip()} for code, dit in trouves]
    codes = [t["cle"] for t in out]
    if sorted(codes) != ["CON", "PER", "TRA"]:
        raise ErreurRegles(
            "types de dégâts : les trois codes ne se lisent pas tous (" +
            " ".join(codes) + ")")
    return out


# ----------------------------------------------------------------------
# Le temps qui passe : effort, récupération, climat
# ----------------------------------------------------------------------

def _niveau(txt):
    """« +7 », « −4 » : un niveau de récupération signé."""
    return int(txt.replace("−", "-").replace("+", ""))


def _table_effort(corps, efforts, quoi):
    """Une table « | Effort | Niveau | » : le niveau de chaque effort. Chacun des
    efforts du chapitre doit y paraître, et rien d'autre."""
    lignes = re.findall(r"^\|\s*([^|]+?)\s*\|\s*([+−-]?\d+)\s*\|\s*$", corps, re.M)
    out = {}
    for nom, niv in lignes:
        cle = _cle(nom)
        if cle not in efforts:
            raise ErreurRegles(f"{quoi} : « {nom} » n'est pas un effort du chapitre")
        out[cle] = _niveau(niv)
    manque = [e for e in efforts if e not in out]
    if manque:
        raise ErreurRegles(f"{quoi} : aucun niveau pour {', '.join(manque)}")
    return out


# « 5 toutes les 8 heures », « 10 par heure », « 15 toutes les 10 minutes »,
# « 5 par minute », « 5 par round », « aucune »
def _cadence(txt, quoi):
    t = txt.strip()
    if t == "aucune":
        return {"points": 0, "minutes": 1}
    m = re.fullmatch(r"(\d+) toutes les (\d+) (heures|minutes)", t)
    if m:
        return {"points": int(m.group(1)),
                "minutes": int(m.group(2)) * (60 if m.group(3) == "heures" else 1)}
    m = re.fullmatch(r"(\d+) par (heure|minute)", t)
    if m:
        return {"points": int(m.group(1)), "minutes": 60 if m.group(2) == "heure" else 1}
    m = re.fullmatch(r"(\d+) par round", t)
    if m:
        # le livre ne dit pas ici combien dure un round en minutes : la cadence
        # sort sans durée, et la fiche ne s'en sert pas pour faire passer le temps
        return {"points": int(m.group(1)), "minutes": None}
    raise ErreurRegles(f"{quoi} : « {t} » n'est pas une cadence que ce hook sache lire")


def _effets_expo(txt, titre):
    """Les réserves qu'un niveau de froid ou de chaud fait se dépenser plus
    vite : « la satiété se dépense deux fois plus vite »."""
    m = _un(r"^####\s+" + re.escape(titre) + r"\s*$", txt, f"exposition : « {titre} »", re.M)
    suite = re.search(r"^#{3,4}\s+", txt[m.end():], re.M)
    corps = txt[m.end(): m.end() + (suite.start() if suite else len(txt))]
    out = []
    for niv, effet in re.findall(r"^\|\s*(\d+)\s*\|[^|\n]*\|[^|\n]*\|\s*([^|\n]*?)\s*\|\s*$", corps, re.M):
        e = re.search(r"(la satiété|l'hydratation) se dépense (\w+) fois plus vite", effet)
        if e:
            out.append({"niveau": int(niv),
                        "reserve": "ps" if e.group(1) == "la satiété" else "ph",
                        "facteur": _ecrit(e.group(2), f"exposition, {titre}, niveau {niv}")})
    return out


def _effets_recup_expo(txt, titre):
    """Les niveaux d'exposition qui ralentissent ou coupent une récupération.

    Le livre exprime ces effets comme une CADENCE ("les PV ne reviennent plus
    que toutes les 2 heures") et non comme un niveau de récupération différent.
    On garde donc la cadence séparée : si le joueur règle le niveau de la
    récupération dans la fiche, l'exposition continue de ne modifier que son
    rythme, exactement comme le texte le dit.
    """
    m = _un(r"^####\s+" + re.escape(titre) + r"\s*$", txt, f"exposition : « {titre} »", re.M)
    suite = re.search(r"^#{3,4}\s+", txt[m.end():], re.M)
    corps = txt[m.end(): m.end() + (suite.start() if suite else len(txt))]
    out = []
    for niv, effet in re.findall(r"^\|\s*(\d+)\s*\|[^|\n]*\|[^|\n]*\|\s*([^|\n]*?)\s*\|\s*$", corps, re.M):
        e = re.search(r"les (PV|PE) ne reviennent plus(?: que toutes les (.+?))?$", effet.strip())
        if not e:
            continue
        item = {"niveau": int(niv), "reserve": "pv" if e.group(1) == "PV" else "pe"}
        cadence = e.group(2)
        if cadence is None:
            item["aucune"] = True
        else:
            c = cadence.strip()
            h = re.fullmatch(r"(?:(\d+) )?heures?(?: de sommeil)?", c)
            mn = re.fullmatch(r"(?:(\d+) )?minutes?", c)
            if h:
                item["minutes"] = int(h.group(1) or 1) * 60
            elif mn:
                item["minutes"] = int(mn.group(1) or 1)
            else:
                raise ErreurRegles(
                    f"exposition, {titre}, niveau {niv} : cadence de récupération illisible « {c} »")
        out.append(item)
    return out


def _mouvement(txt):
    """Les allures de « ### Mouvement » : pour chacune, sa carte « **Allure X** »
    et les lignes de sa table, « | 2 DÉ et 5 PE | 12 pas | … ». Une allure sans
    crans (repos, légère, intermédiaire) n'a qu'une ligne, au coût vide ;
    l'allure lourde en a une par cran."""
    corps = _section(txt, "Mouvement", "mouvement")
    allures = []
    for nom, carte in re.findall(r"\*\*Allure ([^*]+)\*\*(.*?)</div>", corps, re.S):
        crans = []
        for cout, pas, minute, heure in re.findall(
                r"^\|\s*([^|\n]*?)\s*\|\s*(\d+) pas\s*\|\s*([\d.]+) m\s*\|\s*([\d.]+) km\s*\|", carte, re.M):
            m = re.fullmatch(r"(?:(\d+) DÉ(?: et (\d+) PE)?)?", cout)
            if not m:
                raise ErreurRegles(f"mouvement : coût illisible « {cout} » (allure {nom})")
            crans.append({"pas": int(pas), "des": int(m.group(1) or 0), "pe": int(m.group(2) or 0),
                          "minute": float(minute), "heure": float(heure)})
        if not crans:
            raise ErreurRegles(f"mouvement : l'allure {nom} n'a aucune ligne lisible")
        nom = re.sub(r"^de\s+", "", nom.strip())   # « Allure de repos » : le repos
        allures.append({"cle": _plat(nom).lower(), "nom": nom, "crans": crans})
    if not allures:
        raise ErreurRegles("mouvement : aucune allure lisible")
    return allures


def _temps(txt):
    """Ce qu'il faut pour faire passer le temps : les cinq efforts, ce que
    chacun coûte en repos, en satiété et en hydratation, les degrés qu'il
    ajoute, la cadence de chaque niveau de récupération, les paliers du climat,
    le retour de l'exposition, et les niveaux qui accélèrent la dépense."""
    sec = _section(txt, "L'effort", "effort")
    noms = re.findall(r'<div class="mcard" markdown>\s*\*\*([^*]+)\*\*', sec)
    annonce = _ecrit(_un(r"se range en (\w+) intensités", sec, "effort : leur nombre").group(1),
                     "effort : leur nombre")
    if len(noms) != annonce:
        raise ErreurRegles(f"effort : {len(noms)} cartes pour {annonce} intensités annoncées")
    tranche = _ecrit(_un(r"L'intensité se fixe par tranche de (\w+) minutes", sec,
                         "effort : la tranche").group(1), "effort : la tranche")
    cles = [_cle(n) for n in noms]

    repos = _table_effort(_section(txt, "Les points de repos", "repos"), cles, "repos")
    survie = _table_effort(_section(txt, "La satiété et l'hydratation", "satiété"), cles, "satiété")

    # QUALITÉ DU SOMMEIL : cinq paliers, chacun décalant les récupérations
    # positives du sommeil d'un certain nombre de niveaux.
    qsec = _section(txt, "La qualité du sommeil", "qualité du sommeil")
    qualites_sommeil = []
    for nom, mod in re.findall(r"^\|\s*([^|]+?)\s*\|\s*([+−-]?\d+)\s*\|\s*$", qsec, re.M):
        qualites_sommeil.append({"cle": _plat(nom).lower(), "nom": nom.strip(), "mod": _niveau(mod)})
    if len(qualites_sommeil) != 5 or not any(q["cle"] == "confortable" and q["mod"] == 0 for q in qualites_sommeil):
        raise ErreurRegles("qualité du sommeil : cinq paliers sont attendus, avec Confortable à 0")

    clim = _section(txt, "Le climat", "climat")
    degres = {}
    for nom, aucun, n in re.findall(r"\*\*([^*:]+?) :\*\* (aucun degré|(\d+) degrés) de plus", clim):
        degres[_cle(nom)] = 0 if aucun.startswith("aucun") else int(n)
    manque = [c for c in cles if c not in degres]
    if manque:
        raise ErreurRegles(f"climat : aucun degré pour {', '.join(manque)}")
    pal = _un(r"Intensité = écart ÷ (\d+), arrondi au (supérieur|inférieur)", clim, "climat : l'intensité")
    int_max = int(_un(r"L'intensité ne dépasse jamais (\d+)", clim, "climat : l'intensité maximale").group(1))

    regen = []
    for niv, cad in re.findall(r"^\|\s*(\d+)\s*\|\s*([^|\n]+?)\s*\|\s*$",
                               _section(txt, "La récupération naturelle", "récupération"), re.M):
        c = _cadence(cad, f"récupération, niveau {niv}")
        c["niveau"] = int(niv)
        regen.append(c)
    if not regen:
        raise ErreurRegles("récupération : aucune ligne lisible")

    expo = _section(txt, "L'exposition", "exposition")
    bouge = _ecrit(_un(r"Toutes les (\w+) minutes, elle bouge d'autant de points que l'\[?intensité",
                       expo, "exposition : sa cadence").group(1), "exposition : sa cadence")
    if bouge != tranche:
        raise ErreurRegles("exposition : sa cadence n'est pas la tranche de l'effort")
    depart = int(_un(r"La première tranche résorbe (\d+) point", expo, "résorption : départ").group(1))
    increment = int(_un(r"Chaque tranche favorable suivante ajoute (\d+) point", expo, "résorption : progression").group(1))
    res_max = int(_un(r"maximum de (\d+) points par tranche", expo, "résorption : maximum").group(1))
    # LE PLAFOND de chaque intensité (« | 3 | 30 % | »), lu dans la table qui
    # suit sa phrase d'annonce ; les paramètres de résorption sont lus séparément
    tab = expo[_un(r"donne le plafond de l'exposition selon l'intensité", expo,
                   "exposition : la table des plafonds").end():]
    plafonds = {}
    for k, pct in re.findall(r"^\|\s*(\d+)\s*\|\s*(\d+) %\s*\|\s*$", tab.split("</div>")[0], re.M):
        plafonds[str(int(k))] = int(pct)
    if sorted(int(k) for k in plafonds) != list(range(1, int_max + 1)):
        raise ErreurRegles(f"exposition : la table des plafonds ne va pas de 1 à {int_max}")
    # « Le ventre digère 1 de volume toutes les dix minutes » : la digestion.
    dig = _un(r"digère (\d+) de volume toutes les (\w+) minutes", _section(txt, "La contenance", "contenance"),
              "contenance : la digestion")
    digestion = {"volume": int(dig.group(1)),
                 "minutes": _ecrit(dig.group(2), "contenance : la cadence")}

    # Une table de règles : 35 conditions de récupération naturelle.
    recups = []
    reserves = ["pv", "pe", "pm", "pr", "ps", "ph", "pi"]
    recsec = _section(txt, "La récupération naturelle", "récupération")
    niveaux = {}
    for row in re.findall(r"^\|([^\n]+)\|\s*$", recsec, re.M):
        cells = [c.strip() for c in row.split("|")]
        if len(cells) == 8 and _cle(cells[0]) in cles:
            niveaux[_cle(cells[0])] = [_niveau(v) for v in cells[1:]]
    if set(niveaux) != set(cles):
        raise ErreurRegles("récupération : table des cinq activités incomplète")
    for i, reserve in enumerate(reserves):
        for c, n in zip(cles, noms):
            r = {"id": f"{reserve}:{c}", "reserve": reserve, "contexte": n,
                 "condition": "effort", "valeur": c, "niveau": niveaux[c][i], "categorie": "naturelle"}
            # Garder les bonus des anciennes fiches sans réintroduire leurs anciennes bases.
            if reserve in ("pv", "pe", "pm", "pi"):
                r["ancienId"] = f"{reserve}:" + ("endormi" if c == "sommeil" else "eveille")
                r["ancienNiveau"] = {"pv": 5 if c == "sommeil" else 0, "pe": 10,
                                     "pm": -5 if c == "sommeil" else 0, "pi": 0}[reserve]
            recups.append(r)
    if any(niveaux[c][3] != repos[c] or niveaux[c][4] != survie[c] or niveaux[c][5] != survie[c] for c in cles):
        raise ErreurRegles("récupération : tables d'activité PR/PS/PH contradictoires")

    soleil_niveau = int(_un(r"rayons du soleil, il possède une récupération naturelle de niveau (\d+)",
                            _section(txt, "Les points de chance", "points de chance"), "récupération solaire des PC").group(1))
    recups.append({"id": "pc:soleil", "reserve": "pc", "contexte": "Rayons du soleil",
                   "condition": "soleil", "niveau": soleil_niveau, "categorie": "naturelle"})

    return {
        "tranche": tranche,
        "digestion": digestion,
        "efforts": [{"cle": c, "nom": n, "repos": repos[c], "survie": survie[c], "degres": degres[c]}
                    for c, n in zip(cles, noms)],
        "regen": regen,
        "qualitesSommeil": qualites_sommeil,
        "recuperations": recups,
        "recupBloques": [],
        "paliers": {"diviseur": int(pal.group(1)), "arrondi": _ARRONDI[pal.group(2)]},
        "resorption": {"depart": depart, "increment": increment, "max": res_max},
        # l'intensité maximale, le plafond d'exposition de chaque intensité
        # (en %), et le retour d'une exposition qui dépasse son plafond
        "intensite": {"max": int_max, "plafonds": plafonds},
        "accelere": {"froid": [], "chaud": []},
    }


# ----------------------------------------------------------------------
# Assemblage
# ----------------------------------------------------------------------

def _jeu(docs):
    """Le jeu de données, assemblé section par section — chacune sous condition.

    L'ORDRE DES AFFECTATIONS EST L'ORDRE DU JSON, et il se lit comme le livre :
    caractéristiques, compétences, dés, rupture, capacités, effondrement,
    climat, pas, monnaie, armes. Insérer une section ailleurs déplacerait une
    clé dans le fichier produit sans que rien ne le signale.

    Chaque `if` en dit un peu plus que « le fichier est là » : il dit de QUOI
    la section a besoin. Deux sections tiennent de deux chapitres à la fois, et
    ce sont celles-là qui piègent — voir leurs commentaires.
    """
    src = {rel: _lire_opt(docs, rel) for rel in PAGES}
    # Le chapitre des armes se réécrit depuis zéro : présent mais sans une
    # seule ligne d'arme, il est en chantier, et il compte comme absent — la
    # fiche sort sans armes et l'avertissement le dit, au lieu que _armes lève.
    if src["combat/armes.md"] is not None and not _ARME.search(src["combat/armes.md"]):
        src["combat/armes.md"] = None
    absents = [rel for rel in PAGES if src[rel] is None]

    carac_md = src["base/caracteristiques.md"]
    av_md = src["base/avantages.md"]
    comp_md = src["base/competences.md"]
    tech_md = src["base/techniques.md"]
    act_md = src["base/actions.md"]
    cap_md = src["base/capacites-physiques.md"]
    # La page des portées a été retirée du livre : le pas et les paliers
    # ne se lisent plus nulle part, et leurs sections sortent du jeu.
    portees_md = None
    armes_md = src["combat/armes.md"]
    # Les multiplicateurs et types propres aux 84 gestes sont volontairement
    # affichés par la feuille du chapitre plutôt que recopiés dans armes.md.
    # Depuis que la fiche les consomme, cette feuille est une partie de la règle
    # d'attaque : si elle manque, construire 84 coups à ×1 par défaut mentirait.
    armes_css = None
    if armes_md is not None:
        p_armes_css = Path(docs) / "stylesheets/armes.css"
        if not p_armes_css.is_file():
            raise ErreurRegles("attaques : stylesheets/armes.css est absent")
        armes_css = p_armes_css.read_text(encoding="utf-8")
    equip_md = src["equipement.md"]

    jeu = {"_lisezmoi": LISEZMOI}
    # En TÊTE du fichier, et seulement s'il y a quelque chose à dire : c'est la
    # première chose qu'on veut lire en ouvrant un JSON qu'on trouve court. Un
    # jeu complet ne porte donc PAS cette clé, et sa présence est à elle seule
    # la réponse à « pourquoi la fiche n'a-t-elle pas ses armes ? ».
    if absents:
        jeu["_absents"] = absents

    # Les formules des capacités NOMMENT des caractéristiques (« 800 + Vigueur
    # × 8 »), et `_carac_de` refuse tout ce qui n'est pas l'une des huit : sans
    # le chapitre des caractéristiques, ce contrôle n'aurait plus rien contre
    # quoi se faire et les capacités sortiraient sur parole. Les deux se lisent
    # donc ensemble, ou pas du tout.
    caracs = _caracs(carac_md) if carac_md is not None else None
    capacites = (_capacites(cap_md, caracs)
                 if cap_md is not None and caracs is not None else None)

    if caracs is not None:
        # Ce que chaque caractéristique DONNE : l'inverse de ce que les
        # capacités déclarent. Le relire dans la prose des caractéristiques
        # donnerait un autre compte (elle ne cite ni la satiété ni
        # l'hydratation), et deux réponses à la même question finiraient par se
        # contredire. Sans les capacités, la clé n'est pas écrite du tout : une
        # liste vide se lirait « cette caractéristique ne donne rien », et c'est
        # une affirmation, pas une absence.
        if capacites is not None:
            for c in caracs:
                c["donne"] = [k["cle"] for k in capacites if k["carac"] == c["cle"]]
        jeu["caracs"] = caracs
        jeu["moyenneHumaine"] = int(_un(r"(\d+) est la moyenne humaine", carac_md,
                                        "la moyenne humaine").group(1))
        jeu["creation"] = _creation(carac_md)
        jeu["progressionCarac"] = _progression(carac_md)
        jeu["maximumCarac"] = _maximum_caracs(carac_md)

    # « le joueur reçoit 4 points d'avantage » : le budget des avantages
    if av_md is not None:
        jeu["avantages"] = {"points": int(_un(r"reçoit (\d+) points d'avantage", av_md,
                                              "avantages : les points").group(1))}

    if comp_md is not None:
        jeu["rangs"] = _rangs(comp_md)

    # Les dés tiennent de DEUX chapitres : les faces, la dotation du tour et le
    # plafond d'une compétence viennent des actions ; le plafond d'une technique
    # vient des techniques. Chaque sous-clé suit donc son propre chapitre, et
    # l'absence de l'un ne prive pas l'autre. Le bloc entier disparaît s'il n'y
    # a rien dedans, plutôt que de sortir un « des » vide.
    des = {}
    if act_md is not None:
        des["faces"] = _ecrit(
            _un(r"dés à (\w+) faces", act_md, "dés : les faces").group(1),
            "dés : les faces")
        des["actionParTour"] = int(_un(r"reçoit (\d+) dés d'action", act_md,
                                       "dés : la dotation du tour").group(1))
        des["compMax"] = int(
            _un(r"engage 0 à (\d+) dés d'action pour employer une compétence",
                act_md, "dés : le plafond d'une compétence").group(1))
    if tech_md is not None:
        des["techniqueMax"] = int(
            _un(r"engage jusqu'à (\d+) dés d'action pour employer une technique",
                tech_md, "dés : le plafond d'une technique").group(1))
    if des:
        jeu["des"] = des

    if tech_md is not None:
        jeu["rupture"] = {"points": _ecrit(
            _un(r"possède (\w+) points de rupture", tech_md,
                "points de rupture").group(1),
            "points de rupture")}

    if capacites is not None:
        jeu["capacites"] = capacites
        # L'effondrement lit sa table et ses pourcentages dans le chapitre des
        # capacités, mais sa liste de réserves dans les capacités DÉJÀ LUES : il
        # ne survit pas à leur absence, et le confronter à une liste vide ferait
        # lever « aucune réserve nommée » pour une raison qui n'est pas la
        # bonne.
        jeu["effondrement"] = _effondrement(cap_md, capacites)

    if cap_md is not None:
        nu = _un(r"corps nu est à l'aise de (\d+) à (\d+) °C", cap_md,
                 "climat : la zone du corps nu")
        jeu["climat"] = {"nuBas": int(nu.group(1)), "nuHaut": int(nu.group(2))}
        jeu["temps"] = _temps(cap_md)
        jeu["mouvement"] = _mouvement(cap_md)

    if portees_md is not None:
        jeu["pas"] = float(
            _un(r"case vaut un pas.{0,200}?vaut ([\d.,]+) m", portees_md,
                "le pas", re.S).group(1).replace(",", "."))

    if equip_md is not None:
        # Les prix de vente sont propres à chaque équipement ; valeur par défaut des objets libres.
        jeu["monnaie"] = {"nom": "pièce d'argent", "pluriel": "pièces d'argent", "venteSurAchat": 1 / 3}

    # Les types d'arme, dégâts et équipements sont définis par la Boutique.
    # Le livre documente ces définitions ; il ne peut plus les remplacer.

    return jeu


def _runtime_catalogue(rows):
    # Seulement des valeurs primitives présentes sur TOUS les objets :
    # aucune confusion entre champ absent, null, faux et zéro.
    if not rows:
        return {"defauts": {}, "lignes": []}
    from collections import Counter
    common = set(rows[0]).intersection(*(set(row) for row in rows[1:]))
    defaults = {}
    for key in sorted(common):
        values = [row[key] for row in rows]
        if not all(value is None or isinstance(value, (str, int, float, bool)) for value in values):
            continue
        counts = Counter(json.dumps(value, ensure_ascii=False) for value in values)
        raw, count = counts.most_common(1)[0]
        if count > 1 and count >= len(rows) * .6:
            defaults[key] = json.loads(raw)
    lines = [{key: value for key, value in row.items()
              if key not in defaults or json.dumps(value, ensure_ascii=False) != json.dumps(defaults[key], ensure_ascii=False)}
             for row in rows]
    return {"defauts": defaults, "lignes": lines}


def runtime_data(jeu):
    return {"format": "owd-runtime-1",
            "data": {key: value for key, value in jeu.items() if key not in ("equipements", "consommables")},
            "catalogue": {key: _runtime_catalogue(jeu.get(key, [])) for key in ("equipements", "consommables")}}


def on_files(files, config, **kwargs):
    jeu = _jeu(config["docs_dir"])
    # La Boutique définit tous les objets et effets ; le livre ne les redéfinit pas.
    # MkDocs charge les hooks hors package ; fonctionner aussi via le binaire `mkdocs`.
    from importlib.util import spec_from_file_location, module_from_spec
    spec = spec_from_file_location('owd_boutique_reference', Path(__file__).with_name('boutique.py'))
    boutique = module_from_spec(spec)
    spec.loader.exec_module(boutique)
    donnees = boutique.reference(Path(config["docs_dir"]))
    jeu["effets"] = donnees["effets"]
    jeu["impregnations"] = donnees.get("impregnations", [])
    jeu["consommables"] = [o for o in donnees["equipements"] if o["typeObjet"] == "consommable"]
    jeu["equipements"] = [o for o in donnees["equipements"] if o["typeObjet"] != "consommable"]
    jeu["catalogueVersion"] = donnees["version"]
    jeu["armes"] = donnees["typesArmes"]
    jeu["typesDegats"] = donnees["typesDegats"]
    jeu["monnaie"] = donnees["monnaie"]
    absents = jeu.get("_absents")
    if absents:
        # AVERTISSEMENT, et surtout pas erreur : un chapitre pas encore écrit —
        # ou écrit mais pas encore committé, ce que la CI ne distingue pas — ne
        # doit pas emporter le déploiement du site entier. Le dire fort reste
        # nécessaire : un JSON silencieusement court se remarque le jour où la
        # fiche s'ouvre sans ses armes.
        LOG.warning(
            "%s : %d chapitre(s) de règles absent(s) — leurs sections sont "
            "omises du jeu de données (clé « _absents ») : %s",
            CIBLE, len(absents), ", ".join(absents))
    contenu = json.dumps(jeu, ensure_ascii=False, indent=1)
    files.append(File.generated(config, CIBLE, content=contenu))
    compact = json.dumps(runtime_data(jeu), ensure_ascii=False, separators=(",", ":"))
    files.append(File.generated(config, "owd-creation-runtime.json", content=compact))
    return files
