# Nouvelles règles

Règles en cours de définition, à compléter avant leur intégration dans le système de jeu.

## Fabrication - coût des propriétés

Les 56 propriétés de fabrication ordinaires ont chacune un coût de niveau 1, exprimé en points effectifs. Les niveaux suivants coûtent respectivement deux fois, trois fois, quatre fois ce coût, et ainsi de suite. La puissance coûte 500 points de plus que la protection du même type ; l’amplification coûte 500 points de plus que la résistance correspondante.

### Propriétés élémentaires (28)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="elemental" markdown>

| Type | Protection | Résistance | Puissance | Amplification |
| --- | :---: | :---: | :---: | :---: |
| Physique | 500 | 300 | 1000 | 800 |
| Feu | 600 | 400 | 1100 | 900 |
| Froid | 600 | 400 | 1100 | 900 |
| Éclair | 700 | 500 | 1200 | 1000 |
| Décomposition | 700 | 500 | 1200 | 1000 |
| Éthéré | 800 | 600 | 1300 | 1100 |
| Brut | 1200 | 1000 | 1700 | 1500 |

</div>

### Propriétés de réserves (14)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="reserves" markdown>

| Réserve | Perte | Gain |
| --- | :---: | :---: |
| PV | 800 | 600 |
| PE | 300 | 300 |
| PM | 300 | 300 |
| PI | 600 | 800 |
| PS | 500 | 800 |
| PH | 400 | 800 |
| PR | 800 | 300 |

</div>

La propriété Perte réduit une perte existante ; la propriété Gain amplifie un gain existant, sans créer de régénération spontanée.

### Autres propriétés (14)

<div class="sepia-table table-armes owd-rules-table" data-rules-table="other" markdown>

| Propriété | Coût du niveau 1 |
| --- | :---: |
| Défense au chaud | 200 |
| Défense au froid | 200 |
| Vitesse de marche | 500 |
| Vitesse de nage | 400 |
| Vitesse d’escalade | 400 |
| Récupération d’action | 1000 |
| Poches | 200 |
| Accès rapides | 500 |
| Accroches | 200 |
| Charge | 500 |
| PC maximum | 500 |
| Mémoire | 500 |
| Résistance aux altérations | 800 |
| Amplification des altérations | 800 |

</div>

Les trois couches disposent des mêmes 13 emplacements anatomiques. Leurs modificateurs d'emplacement et de catégorie figurent dans les tableaux ci-dessous.

La propriété Vitesse est remplacée par trois propriétés distinctes : vitesse de marche, vitesse de nage et vitesse d'escalade (1 pas par niveau chacune). Les poches augmentent la capacité de rangement de 1 L par niveau.

La résistance aux altérations soustrait des points à chaque apport de cumul reçu, avec un minimum de zéro ; l'amplification ajoute des points à chaque apport de cumul émis. Leur coût de fabrication ne change pas directement le cumul appliqué.

### Propriétés uniques

Une propriété unique possède une puissance de 1 à 5. Son coût fixe est de 200 × puissance points effectifs ; son affinité naturelle vaut 2 × puissance (soit +20 × puissance à Q0). L’effet possède un seul palier, ne se cumule pas avec lui-même et n’est pas automatique : il faut l’acheter dans l’Atelier avec un matériau qui possède cette affinité. Les modificateurs anatomiques et de catégorie des propriétés uniques sont neutres.

| Puissance | Coût | Affinité Q0 |
| ---: | ---: | ---: |
| 1 | 200 | +20 |
| 2 | 400 | +40 |
| 3 | 600 | +60 |
| 4 | 800 | +80 |
| 5 | 1000 | +100 |

| Propriété unique | Métal | Puissance | Coût | Affinité Q0 |
| --- | --- | ---: | ---: | ---: |
| Immunité au Maléfice | Argent | 1 | 200 | +20 |
| Immunité à l’Affaiblissement | Or | 1 | 200 | +20 |
| Bannissement de la Corruption | Palladium | 2 | 400 | +40 |
| Adaptation environnementale | Platine | 3 | 600 | +60 |
| Réflexion élémentaire | Rhodium | 3 | 600 | +60 |

**Immunité au Maléfice :** La pièce d’armure confère à son porteur une immunité au Maléfice.

**Immunité à l’Affaiblissement :** La pièce d’armure confère à son porteur une immunité à l’Affaiblissement.

**Bannissement de la Corruption :** Dans une zone fortement concentrée en décomposition, la protection et la résistance à la décomposition de la pièce d’armure sont doublées.

**Adaptation environnementale :** Les protections élémentaires (feu, froid, éclair, décomposition et éther) de la pièce d’armure se cumulent en une seule protection, correspondant à l’élément dominant de l’environnement. Ses résistances élémentaires (feu, froid, éclair, décomposition et éther) se cumulent indépendamment de la même façon en une seule résistance du même élément.

**Réflexion élémentaire :** Les dégâts élémentaires (feu, froid, éclair, décomposition et éther) annulés par la protection ou la résistance de la pièce d’armure sont renvoyés à l’attaquant sous la forme d’une attaque automatique du même élément.

Pour les affinités, poids et recettes des 17 métaux, consulter le [barème des métaux](../atelier/bareme.md#affinites-naturelles-des-metaux).

## Fabrication — modificateurs par emplacement

Les modificateurs anatomiques des **56 propriétés** sont définis ci-dessous. Ils sont distincts du coût des propriétés et portent sur les points attribués, non sur la valeur finale de la propriété.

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

Pour une même réserve, la perte et le gain partagent le même modificateur anatomique, sans fusionner leurs effets ni leurs coûts de fabrication. Un gain amplifie un apport existant ; il ne crée pas de régénération spontanée.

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
    <div class="owd-ra-toggles" role="group" aria-label="Modificateurs affichés">
      <button class="owd-ra-toggle" type="button" data-modifier="anatomical" aria-pressed="true"><span>Emplacement</span><strong>ACTIF</strong></button>
      <button class="owd-ra-toggle" type="button" data-modifier="category" aria-pressed="true"><span>Catégorie</span><strong>ACTIF</strong></button>
    </div>
  </div>
  <p class="owd-ra-explain">Modificateur d'emplacement + modificateur de catégorie, hors affinités des matériaux.</p>
  <div class="owd-ra-legend" aria-label="Échelle de moins soixante à plus soixante pour cent"></div>
  <div class="owd-ra-scroll" tabindex="0" aria-label="Comparaison des trois catégories de vêtement">
    <div class="owd-ra-grid"></div>
  </div>
  <p class="owd-ra-note">Les membres dédoublés de l'homme de Vitruve représentent les mêmes emplacements. Le total indicatif ne compte que les 13 emplacements réels.</p>
  <p class="owd-ra-credit">Silhouette adaptée de <a href="https://commons.wikimedia.org/wiki/File:Vitruvian_Man_icon_30259.svg">Vitruvian Man icon 30259</a> (x0n0x, The Noun Project), <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</p>
  <noscript>Activez JavaScript pour afficher la comparaison anatomique.</noscript>
</div>

## Calcul des modificateurs

Le coût du niveau 1 de chaque propriété est indépendant des modificateurs anatomiques et de catégorie.

Pour une propriété, le modificateur total est la somme du modificateur anatomique et du modificateur de catégorie. Le facteur appliqué aux points attribués est **max(0, 100 + modificateur total) / 100**.

Les points effectifs sont calculés en multipliant les points attribués par ce facteur et en arrondissant le résultat à l’inférieur. Les allocations sont effectuées par tranches de 10 points, avec un minimum de zéro.

Les affinités des matériaux, ajustées par leur qualité, réduisent le coût marginal du niveau N : max(0, N × coût du niveau 1 - affinité cumulée). Le niveau obtenu est déterminé avec les points effectifs et la somme de ces coûts réduits. Aucun investissement négatif ni point récupéré par un désavantage ne sont autorisés. Un facteur nul ne donne aucun effet.

Chaque zone couverte par un vêtement dispose de son propre budget et de ses propres modificateurs. Les niveaux obtenus sur ces zones sont additionnés dans les propriétés du vêtement ; un objet multi-emplacements applique ensuite son effet global une seule fois.

Les coûts et les deux familles de modificateurs sont appliqués dans l'atelier ; la comparaison anatomique affiche le coût et représente uniquement les deux modificateurs. La fiche de personnage n'est pas modifiée : elle reçoit les propriétés finales du vêtement.
