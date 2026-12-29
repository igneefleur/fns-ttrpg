# Nouvelles règles

Règles en cours de définition, à compléter avant leur intégration dans le système de jeu.

## Fabrication — modificateurs des propriétés

Les 56 propriétés de fabrication reçoivent un modificateur global de difficulté compris entre 0 % et −120 %. Le physique sert de référence (0 %), et −120 % constitue le malus global maximal.

Ces modificateurs portent sur les points attribués, et non sur la valeur finale de la propriété.

### Propriétés élémentaires (28)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="elemental" markdown>

| Type | Protection | Résistance | Puissance | Amplification |
| --- | :---: | :---: | :---: | :---: |
| Physique | 0 % | 0 % | 0 % | 0 % |
| Feu | −20 % | −20 % | −20 % | −20 % |
| Froid | −20 % | −20 % | −20 % | −20 % |
| Éclair | −40 % | −40 % | −40 % | −40 % |
| Décomposition | −40 % | −40 % | −40 % | −40 % |
| Éthéré | −60 % | −60 % | −60 % | −60 % |
| Brut | −120 % | −120 % | −120 % | −120 % |

</div>

### Propriétés de réserves (14)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="reserves" markdown>

| Réserve | Perte | Gain |
| --- | :---: | :---: |
| PV | −120 % | −80 % |
| PE | −20 % | −20 % |
| PM | −20 % | −20 % |
| PI | −80 % | −120 % |
| PS | −60 % | −120 % |
| PH | −40 % | −120 % |
| PR | −120 % | −20 % |

</div>

La propriété Perte réduit une perte existante ; la propriété Gain amplifie un gain existant, sans créer de régénération spontanée.

### Autres propriétés (14)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="other" markdown>

| Propriété | Modificateur |
| --- | :---: |
| Défense au chaud | 0 % |
| Défense au froid | 0 % |
| Vitesse de marche | −60 % |
| Vitesse de nage | −40 % |
| Vitesse d'escalade | −40 % |
| Récupération d'action | −120 % |
| Poches | 0 % |
| Accès rapides | −40 % |
| Accroches | −20 % |
| Charge | −60 % |
| PC maximum | −80 % |
| Mémoire | −80 % |
| Résistance aux altérations | −120 % |
| Amplification des altérations | −120 % |

</div>

Les trois couches disposent des mêmes 13 emplacements anatomiques. Leurs modificateurs d'emplacement et de catégorie figurent dans les tableaux ci-dessous.

La propriété Vitesse est remplacée par trois propriétés distinctes : vitesse de marche, vitesse de nage et vitesse d'escalade (1 pas par niveau chacune).

La résistance aux altérations soustrait des points à chaque apport de cumul reçu, avec un minimum de zéro ; l'amplification ajoute des points à chaque apport de cumul émis. Leur modificateur de difficulté n'est pas un pourcentage appliqué au cumul.

## Fabrication — modificateurs par emplacement

Les modificateurs anatomiques des **56 propriétés** sont définis ci-dessous. Ils sont distincts des modificateurs globaux de difficulté de fabrication et portent sur les points attribués, non sur la valeur finale de la propriété.

Les vêtements, sous-vêtements et survêtements disposent des mêmes 13 emplacements : crâne, visage, cou, torse, bassin, bras gauche et droit, main gauche et droite, jambe gauche et droite, pied gauche et droit. Les modificateurs par catégorie sont définis séparément.

Chaque colonne regroupée applique le même modificateur anatomique à chacune des propriétés qu'elle contient. Dans les tableaux, toutes les valeurs sont en pourcentage. Le total est la somme sur les 13 emplacements, avec une quantité de deux pour les zones bilatérales ; il sert à comparer les répartitions et ne constitue pas un modificateur supplémentaire.

### Échelle d'adéquation

<div class="sepia-table table-armes owd-rules-table" data-rules-table="scale" markdown>

| Modificateur | Adéquation de l'emplacement |
| :---: | --- |
| +40 % | Extrêmement adapté |
| +20 % | Adapté |
| 0 % | Neutre |
| −20 % | Peu adapté |
| −40 % | Pas du tout adapté |

</div>

Le cou possède exceptionnellement un modificateur de −30 % pour la charge. L'emploi de tous les paliers dans une propriété n'est pas obligatoire.

### Combat, altérations, déplacement et rangement (38 propriétés)

- Prot. / Rés. / Rés. alt. : protection et résistance de tous les types élémentaires, et résistance aux altérations.
- Pui. / Amp. / Amp. alt. : puissance et amplification de tous les types élémentaires, et amplification des altérations.
- Déf. chaud / froid : défense au chaud et défense au froid, deux propriétés distinctes.
- Esc. / Nage : vitesse d'escalade et vitesse de nage, deux propriétés distinctes.
- Poches / Accès / Accr. : poches, accès rapides et accroches, trois propriétés distinctes.

<div class="sepia-table table-armes owd-rules-table" data-rules-table="combat" markdown>

| Emplacement | Qté | Prot. / Rés. / Rés. alt. | Pui. / Amp. / Amp. alt. | Déf. chaud | Déf. froid | Marche | Esc. / Nage | Poches / Accès / Accr. |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Crâne | 1 | +40 | −20 | +40 | +40 | −40 | −40 | −40 |
| Visage | 1 | 0 | −40 | 0 | 0 | −40 | −40 | −40 |
| Cou | 1 | +20 | −40 | +20 | +20 | −40 | −40 | −40 |
| Torse | 1 | +40 | 0 | +40 | +40 | −20 | 0 | +40 |
| Bassin | 1 | +20 | +40 | 0 | +20 | 0 | 0 | +40 |
| Bras | 2 | +20 | +20 | +20 | +20 | −40 | +20 | +20 |
| Mains | 2 | +20 | +40 | −20 | +20 | −40 | +40 | −20 |
| Jambes | 2 | +20 | +20 | +20 | +20 | +20 | +20 | +20 |
| Pieds | 2 | +20 | +20 | 0 | +20 | +40 | +40 | −20 |
| **Total** | **13** | **+280 %** | **+140 %** | **+140 %** | **+280 %** | **−180 %** | **+120 %** | **−40 %** |

</div>

### Réserves - perte et gain (14 propriétés)

Pour une même réserve, la perte et le gain partagent le même modificateur anatomique, sans fusionner leurs effets ni leurs modificateurs globaux de difficulté. Un gain amplifie un apport existant ; il ne crée pas de régénération spontanée.

- PV : vie ; PE : endurance ; PM : mana ; PI : innocence ; PS : satiété ; PH : hydratation ; PR : repos.

<div class="sepia-table table-armes owd-rules-table" data-rules-table="reserve-sites" markdown>

| Emplacement | Qté | PV | PE | PM | PI | PS | PH | PR |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Crâne | 1 | 0 | −20 | +40 | +20 | −40 | 0 | +40 |
| Visage | 1 | 0 | −20 | +40 | +40 | −40 | 0 | +40 |
| Cou | 1 | 0 | 0 | 0 | −20 | −40 | −20 | 0 |
| Torse | 1 | +20 | +40 | +40 | 0 | −20 | 0 | +40 |
| Bassin | 1 | 0 | +40 | +40 | +40 | −20 | −20 | +40 |
| Bras | 2 | +20 | +20 | +20 | −40 | −20 | 0 | +20 |
| Mains | 2 | 0 | 0 | +20 | −40 | −40 | −40 | −20 |
| Jambes | 2 | +20 | +20 | 0 | −40 | −20 | 0 | +20 |
| Pieds | 2 | 0 | +40 | −20 | −40 | −40 | −40 | +20 |
| **Total** | **13** | **+100 %** | **+200 %** | **+200 %** | **−240 %** | **−400 %** | **−200 %** | **+240 %** |

</div>

### Capacités et récupération d'action (4 propriétés)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="capacities" markdown>

| Emplacement | Qté | PC maximum | Mémoire | Récup. action | Charge |
| --- | :---: | :---: | :---: | :---: | :---: |
| Crâne | 1 | 0 | +40 | −40 | −40 |
| Visage | 1 | 0 | +20 | −40 | −40 |
| Cou | 1 | +20 | −20 | −40 | −30 |
| Torse | 1 | 0 | −40 | 0 | +40 |
| Bassin | 1 | +20 | −40 | 0 | +40 |
| Bras | 2 | +20 | −40 | +20 | +20 |
| Mains | 2 | +40 | −40 | +40 | 0 |
| Jambes | 2 | 0 | −40 | +20 | +40 |
| Pieds | 2 | +40 | −40 | +40 | +40 |
| **Total** | **13** | **+240 %** | **−360 %** | **+120 %** | **+170 %** |

</div>

Les 56 propriétés disposent ainsi d'un modificateur pour chacun des 13 emplacements.

## Fabrication - modificateurs par catégorie de vêtement

Chaque catégorie applique un modificateur d'adéquation propre à la propriété : **+20 %** (adaptée), **0 %** (neutre), **-20 %** (peu adaptée). Les trois catégories conservent les mêmes 13 emplacements.

<div class="sepia-table table-armes owd-rules-table" data-rules-table="categories" markdown>

| Propriété | Qté | Sous-vêtements | Vêtements | Survêtements |
| --- | :---: | :---: | :---: | :---: |
| Protection (7 types) | 7 | −20 % | +20 % | +20 % |
| Résistance (7 types) | 7 | −20 % | +20 % | +20 % |
| Puissance (7 types) | 7 | +20 % | +20 % | −20 % |
| Amplification (7 types) | 7 | +20 % | +20 % | −20 % |
| Pertes des réserves (PV, PE, PM, PI, PS, PH, PR) | 7 | 0 % | +20 % | 0 % |
| Gains des réserves (PV, PE, PM, PI, PS, PH, PR) | 7 | +20 % | 0 % | −20 % |
| Défense au chaud | 1 | +20 % | +20 % | +20 % |
| Défense au froid | 1 | +20 % | +20 % | +20 % |
| Vitesse de marche | 1 | −20 % | +20 % | 0 % |
| Vitesse d’escalade | 1 | −20 % | +20 % | +20 % |
| Vitesse de nage | 1 | −20 % | +20 % | +20 % |
| Récupération d’action | 1 | −20 % | +20 % | +20 % |
| Poches | 1 | −20 % | +20 % | +20 % |
| Accès rapides | 1 | −20 % | 0 % | +20 % |
| Accroches | 1 | −20 % | 0 % | +20 % |
| Charge | 1 | −20 % | 0 % | +20 % |
| PC maximum | 1 | +20 % | 0 % | +20 % |
| Mémoire | 1 | +20 % | 0 % | 0 % |
| Résistance aux altérations | 1 | −20 % | 0 % | +20 % |
| Amplification des altérations | 1 | +20 % | 0 % | −20 % |
| **Total** | **56** | **+60 %** | **+840 %** | **+60 %** |

</div>

Le total est la somme des modificateurs des 56 propriétés, en comptant chaque type élémentaire et chaque réserve séparément. Il sert à comparer les catégories ; il ne constitue pas un bonus supplémentaire.

## Comparaison anatomique des catégories

<div id="owd-rules-anatomy">
  <div class="owd-ra-controls">
    <label for="owd-ra-property">Propriété</label>
    <select id="owd-ra-property" aria-label="Propriété de fabrication"></select>
  </div>
  <p class="owd-ra-explain">Difficulté globale + modificateur d'emplacement + modificateur de catégorie, hors affinités des matériaux.</p>
  <div class="owd-ra-legend" aria-label="Échelle de moins cent quatre-vingts à plus soixante pour cent"></div>
  <div class="owd-ra-scroll" tabindex="0" aria-label="Comparaison des trois catégories de vêtement">
    <div class="owd-ra-grid"></div>
  </div>
  <p class="owd-ra-note">Les membres dédoublés de l'homme de Vitruve représentent les mêmes emplacements. Le total indicatif ne compte que les 13 emplacements réels.</p>
  <p class="owd-ra-credit">Silhouette adaptée de <a href="https://commons.wikimedia.org/wiki/File:Vitruvian_Man_icon_30259.svg">Vitruvian Man icon 30259</a> (x0n0x, The Noun Project), <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</p>
  <noscript>Activez JavaScript pour afficher la comparaison anatomique.</noscript>
</div>

## Calcul des modificateurs

Les modificateurs globaux de difficulté, les modificateurs anatomiques et les modificateurs par catégorie de vêtement sont définis.

Pour une propriété, le modificateur total est la somme de la difficulté globale, du modificateur anatomique et du modificateur de catégorie. Le facteur appliqué aux points attribués est **max(0, 100 + modificateur total) / 100**.

Les points effectifs sont calculés en multipliant la valeur absolue des points attribués par ce facteur, en arrondissant le résultat à l'inférieur, puis en rétablissant son signe. Les allocations restent effectuées par tranches de 10 points. Un total de −120 % est affiché comme tel, mais donne un facteur nul : 10 points attribués produisent 0 point effectif.

Les affinités des matériaux, ajustées par leur qualité, continuent de réduire le coût marginal de chaque niveau. Le niveau obtenu est déterminé avec les points effectifs et ce coût réduit. Les désavantages utilisent le même facteur ; seuls les points négatifs effectifs sont récupérés dans le budget, arrondis à l'inférieur par tranches de 10. Un facteur nul ne donne ni effet ni point récupéré.

Chaque zone couverte par un vêtement dispose de son propre budget et de ses propres modificateurs. Les niveaux obtenus sur ces zones sont additionnés dans les propriétés du vêtement ; un objet multi-emplacements applique ensuite son effet global une seule fois.

Les trois familles de modificateurs sont appliquées dans l'atelier et dans la comparaison anatomique. La fiche de personnage n'est pas modifiée : elle reçoit les propriétés finales du vêtement.
