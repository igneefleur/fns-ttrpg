# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements, sous-vêtements et survêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Rang

- Le rang d'obtention d'une matière première repose sur sa rareté. Son minimum est 0.
- Le rang d'un objet fabriqué correspond au rang maximal de ses composants +1, indépendamment de leur quantité. Les alternatives de recyclage ne rehaussent pas le rang de la chaîne de production.
- Pour l'instant, le charbon est de rang 2 (bois de rang 1) et les débris métalliques ont le rang du lingot correspondant −1. Ces valeurs sont provisoires. Les rangs des articles dont l'origine reste indéfinie ne sont pas inventés.
- Chaque rang apporte **2 points d'affinité naturelle**. Cette règle est appliquée aux cinq chaînes textiles de base (fibres, fils, étoffes) et aux métaux transformés (lingots, plaques, anneaux et clous). Les autres matériaux restent provisoires. Les propriétés uniques sont décrites séparément. Les affinités naturelles et les allocations de points de fabrication sont positives ou nulles.
- Le rang et la qualité sont indépendants. L'équipement fabriqué affiche son rang lorsque tous ses ingrédients ont un rang connu ; les semelles non définies, composants manquants ou matériaux non classés rendent ce rang indéterminé.

| Textile | Brut | Fibre | Fil | Étoffe |
| --- | ---: | ---: | ---: | ---: |
| Chanvre | 0 | 1 | 2 | 3 |
| Lin | 1 | 2 | 3 | 4 |
| Laine | 1 | 2 | 3 | 4 |
| Coton | 2 | 3 | 4 | 5 |
| Soie | 2 | 3 | 4 | 5 |

| Métal | Minerai | Lingot | Plaque, anneaux, clous | Débris |
| --- | ---: | ---: | ---: | ---: |
| Fer | 1 | 2 | 3 | 1 |
| Aluminium | 1 | 2 | 3 | 1 |
| Acier | - | 3 | 4 | 2 |
| Zinc | 3 | 4 | 5 | 3 |
| Cuivre | 3 | 4 | 5 | 3 |
| Plomb | 4 | 5 | 6 | 4 |
| Laiton | - | 5 | 6 | 4 |
| Étain | 6 | 7 | 8 | 6 |
| Tungstène | 6 | 7 | 8 | 6 |
| Bronze | - | 8 | 9 | 7 |
| Acier au tungstène | - | 8 | 9 | 7 |
| Argent | 8 | 9 | 10 | 8 |
| Or | 9 | 10 | 11 | 9 |
| Palladium | 9 | 10 | 11 | 9 |
| Platine | 9 | 10 | 11 | 9 |
| Rhodium | 9 | 10 | 11 | 9 |
| Électrum | 10 | 11 | 12 | 10 |

Le feutre est de rang 3 (fibre de laine), le lacet de coton de rang 5 et le lacet de lin de rang 4. Leurs quantités de fabrication ne sont pas encore définies.

## Propriétés

- **Seuls les deux jets de fabrication** (technique et matériau) fournissent les points de base : points = (jet TEC + jet MAT) ×10. Les unités de structure ne donnent plus de points génériques.
- Les affinités ne donnent aucun bonus de propriété automatique. Elles réduisent le coût marginal de chaque niveau choisi, avec un minimum de zéro point : un niveau N coûte au passage max(0, coût du niveau 1 × N - affinité cumulée). Le coût du niveau 1 dépend de la propriété (200 à 1 700 points) ; voir les [Nouvelles règles](../nouvelles-regles/index.md).
- La qualité va de −10 à +10 ; Q0 est la qualité standard. L'affinité effective d'une unité est **affinité naturelle × (10 + qualité)**. Le facteur 10 évite les décimales ; chaque niveau de qualité vaut 10 % de la valeur naturelle, sans capitalisation.
- Les affinités effectives de toutes les matières remplies s’additionnent, propriété par propriété et emplacement par emplacement : structures principales et supplémentaires, composants secondaires de la technique active, cases de technique et garnitures. Les outils réutilisables ne contribuent pas aux affinités. L’électrum peut en plus reprendre la première affinité naturelle d’une pierre précieuse liée (voir ci-dessous).
- Une propriété possède une seule allocation, toujours **positive ou nulle**. Aucun désavantage ne peut être acheté pour récupérer des points.
- Les points sont attribués ou retirés exclusivement par tranches de **10**. Avant de calculer le niveau, la somme des deux modificateurs (emplacement et catégorie) détermine le facteur **max(0, 100 + somme) / 100** ; consulter les [Nouvelles règles](../nouvelles-regles/index.md) pour les tableaux complets. L’allocation est multipliée par ce facteur, puis arrondie à l’inférieur.
- Le niveau obtenu est le plus haut niveau dont le coût cumulé, réduit par les affinités, est inférieur ou égal aux points effectifs investis. Les points attribués restent investis, même lorsque le facteur est nul. Le niveau acheté ne peut pas être négatif ; les effets automatiques de structure peuvent cependant réduire le résultat final sous zéro.
- Les points ne sont pas transférables entre emplacements. Les niveaux sont additionnés sur l'objet, puis convertis en valeur réelle. Perte signifie réduction de la perte ; Gain signifie augmentation du gain. Les poches ajoutent 1 L par niveau ; la protection et la puissance restent à 5 points par niveau.

### Affinités naturelles des étoffes

| Textile | Rang | Affinités naturelles | Total |
| --- | ---: | --- | ---: |
| Chanvre | 3 | Résistance physique +2 ; Défense chaud +1 ; Défense froid +1 ; Poches +2 | 6 |
| Lin | 4 | Résistance physique +2 ; Résistance feu +1 ; Défense chaud +3 ; Poches +2 | 8 |
| Laine | 4 | Résistance physique +2 ; Résistance froid +1 ; Défense froid +3 ; Poches +2 | 8 |
| Coton | 5 | Résistance physique +1 ; Résistance froid +1 ; Défense froid +2 ; Réduction perte PM +3 ; Gain PR +1 ; Poches +2 | 10 |
| Soie | 5 | Résistance physique +1 ; Résistance feu +1 ; Défense chaud +2 ; Réduction perte PE +3 ; Gain PR +1 ; Poches +2 | 10 |

### Affinités naturelles des fils et des fibres

**Fils**

| Matériau | Rang | Affinités naturelles | Total |
| --- | ---: | --- | ---: |
| Fil de chanvre | 2 | Résistance physique +1 ; Défense chaud +1 ; Défense froid +1 ; Poches +1 | 4 |
| Fil de lin | 3 | Résistance physique +1 ; Résistance feu +1 ; Défense chaud +3 ; Poches +1 | 6 |
| Fil de laine | 3 | Résistance physique +1 ; Résistance froid +1 ; Défense froid +3 ; Poches +1 | 6 |
| Fil de coton | 4 | Résistance froid +1 ; Défense froid +2 ; Réduction perte PM +3 ; Gain PR +1 ; Poches +1 | 8 |
| Fil de soie | 4 | Résistance feu +1 ; Défense chaud +2 ; Réduction perte PE +3 ; Gain PR +1 ; Poches +1 | 8 |

**Fibres**

| Matériau | Rang | Affinités naturelles | Total |
| --- | ---: | --- | ---: |
| Fibre de chanvre | 1 | Défense chaud +1 ; Défense froid +1 | 2 |
| Fibre de lin | 2 | Résistance feu +1 ; Défense chaud +3 | 4 |
| Fibre de laine | 2 | Résistance froid +1 ; Défense froid +3 | 4 |
| Fibre de coton | 3 | Défense froid +2 ; Réduction perte PM +3 ; Gain PR +1 | 6 |
| Fibre de soie | 3 | Défense chaud +2 ; Réduction perte PE +3 ; Gain PR +1 | 6 |

### Affinités naturelles des métaux

Le budget réel d’un lingot est le double de son rang : chaque point de Protection et chaque point de Résistance compte séparément. Les affinités naturelles sont multipliées par 10 à Q0. La rareté reste celle du métal, soit rang du lingot − 1.

| Métal | Rang du lingot | Affinités naturelles (Protection / Résistance) | Budget réel |
| --- | ---: | --- | ---: |
| Fer | 2 | Physique +2 / +2 | 4 |
| Aluminium | 2 | Physique +1 / +1 ; Résistance aux altérations +2 | 4 |
| Acier | 3 | Physique +3 / +3 | 6 |
| Zinc | 4 | Physique +1 / +1 ; Éclair +2 / +2 ; Gain PI +2 | 8 |
| Cuivre | 4 | Physique +2 / +2 ; Éclair +2 / +2 | 8 |
| Plomb | 5 | Physique +1 / +1 ; Éclair +2 / +2 ; Éther +1 / +1 ; Résistance aux altérations +2 | 10 |
| Laiton | 5 | Physique +2 / +2 ; Froid +2 / +2 ; Résistance aux altérations +2 | 10 |
| Étain | 7 | Physique +1 / +1 ; Décomposition +3 / +3 ; Réduction perte PI +4 ; Chance (PC maximum) +2 | 14 |
| Tungstène | 7 | Physique +2 / +2 ; Feu +2 / +2 ; Éther +2 / +2 ; Puissance physique +1 ; Amplification physique +1 | 14 |
| Bronze | 8 | Physique +2 / +2 ; Décomposition +4 / +4 ; Puissance éclair +2 ; Amplification éclair +2 | 16 |
| Acier au tungstène | 8 | Physique +5 / +5 ; Feu +2 / +2 ; Puissance physique +1 ; Amplification physique +1 | 16 |
| Argent | 9 | Physique +2 / +2 ; Feu +4 / +4 ; Résistance aux altérations +2 ; Puissance froid +1 ; Amplification froid +1 ; Immunité au Maléfice +2 | 18 |
| Or | 10 | Physique +1 / +1 ; Froid +5 / +5 ; Éther +2 / +2 ; Résistance aux altérations +2 ; Immunité à l’Affaiblissement +2 | 20 |
| Palladium | 10 | Physique +2 / +2 ; Décomposition +5 / +5 ; Éther +1 / +1 ; Bannissement de la Corruption +4 | 20 |
| Platine | 10 | Physique +1 / +1 ; Éther +3 / +3 ; Résistance aux altérations +2 ; Défense chaud +2 ; Défense froid +2 ; Adaptation environnementale +6 | 20 |
| Rhodium | 10 | Physique +2 / +2 ; Feu +1 / +1 ; Froid +1 / +1 ; Éclair +1 / +1 ; Décomposition +1 / +1 ; Éther +1 / +1 ; Réflexion élémentaire +6 | 20 |
| Électrum | 11 | Physique +1 / +1 ; Feu +2 / +2 ; Froid +2 / +2 ; Éther +1 / +1 ; Résistance aux altérations +2 ; Chance (PC maximum) +2 ; Première affinité de la pierre liée +6 | 22 |

**Plaques, anneaux et clous :** rang du lingot +1 ; mêmes affinités que le lingot, avec +1 en Protection physique et +1 en Résistance physique. Les minerais et débris n’ont pas encore d’affinités naturelles validées ; ils servent à la production et au recyclage.

**Affinités élémentaires :** ⌊(Rareté + 1) / 2⌋. Le tungstène et l’acier au tungstène ne sont pas des métaux élémentaires : leur résistance et protection au feu utilisent respectivement cette valeur −1 et −2. Pour l’éther, une densité d’au moins 11 g/cm³ donne +1 en protection et résistance ; chaque tranche suivante de 5 g/cm³ augmente ces deux valeurs de +1 (16, 21, 26…). Les affinités physiques de référence sont celles du tableau.

#### Adjacence métallique

Les lingots et plaques possèdent déjà leurs propres affinités de Protection et de Résistance ; aucune conversion ni duplication n’est réalisée par adjacence. Chaque paire adjacente en structure principale entraîne −1 aux trois vitesses, +1 % aux pertes de PE et PM et −1 % au gain de PR. Les paires sont orthogonales dans la grille à deux colonnes, comptées une seule fois ; ni les diagonales, ni les composants de technique, ni les garnitures ne créent de paires. Les malus sont des effets directs, indépendants du budget, de la qualité et des modificateurs anatomiques ou catégoriels.

**Électrum :** 6 points d’affinité naturelle reproduisent uniquement le type de la première affinité de la pierre précieuse de garniture liée (même emplacement et même indice dans la structure principale). Cette valeur est fixe (+60 à Q0), suit la qualité de l’électrum et non celle de la pierre ; celle-ci conserve ses propres affinités. Sans pierre précieuse liée, aucune copie. Une seule affinité est reproduite, sans copie automatique vers la Protection. Ce fonctionnement ne constitue pas une propriété unique.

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

### Poids et recettes des métaux

Le poids du lingot est la densité de référence du métal divisée par 7,87, arrondie au dixième de kg (fer = 1 kg). Le minerai pèse deux fois le lingot ; plaques, anneaux, clous et débris conservent le poids du lingot. Les volumes OWD sont inchangés : minerai 0,5 L ; lingot et plaque 0,1 L ; anneaux, clous et débris 0,2 L.

| Métal | Rareté | Minerai (kg) | Lingot, plaque, anneaux, clous et débris (kg) |
| --- | ---: | ---: | ---: |
| Fer | 1 | 2 | 1 |
| Aluminium | 1 | 0,6 | 0,3 |
| Acier | 2 | - | 1 |
| Zinc | 3 | 1,8 | 0,9 |
| Cuivre | 3 | 2,2 | 1,1 |
| Plomb | 4 | 2,8 | 1,4 |
| Laiton | 4 | - | 1,1 |
| Étain | 6 | 1,8 | 0,9 |
| Tungstène | 6 | 4,8 | 2,4 |
| Bronze | 7 | - | 1,1 |
| Acier au tungstène | 7 | - | 1,1 |
| Argent | 8 | 2,6 | 1,3 |
| Or | 9 | 5 | 2,5 |
| Palladium | 9 | 3 | 1,5 |
| Platine | 9 | 5,4 | 2,7 |
| Rhodium | 9 | 3,2 | 1,6 |
| Électrum | 10 | 3,4 | 1,7 |

| Alliage | Ingrédients | Résultat |
| --- | --- | ---: |
| Acier | 1 lingot de fer + 1 charbon | 1 acier |
| Bronze | 9 lingots de cuivre + 1 lingot d’étain | 10 bronzes |
| Laiton | 3 lingots de cuivre + 1 lingot de zinc | 4 laitons |
| Acier au tungstène | 9 lingots d’acier + 1 lingot de tungstène | 10 aciers au tungstène |
| Électrum | 1 lingot d’argent + 1 lingot d’or | 2 électrums |

Un minerai donne un lingot du même métal (y compris l’électrum naturel). Le recyclage de 1 débris donne 1 lingot. Un lingot permet de fabriquer 1 plaque, 1 lot d’anneaux ou 1 lot de clous. Le rang de fabrication reste le maximum des composants +1, sans augmentation par les recettes alternatives de recyclage. Les poids arrondis et les rendements de ces recettes sont des conventions de jeu.

### Propriétés disponibles

| Propriété | Unité | Valeur par niveau |
| --- | --- | ---: |
| Protection physique | pt | 5 |
| Protection feu | pt | 5 |
| Protection froid | pt | 5 |
| Protection éclair | pt | 5 |
| Protection décomposition | pt | 5 |
| Protection éthéré | pt | 5 |
| Protection brut | pt | 5 |
| Résistance physique | % | 1 |
| Résistance feu | % | 1 |
| Résistance froid | % | 1 |
| Résistance éclair | % | 1 |
| Résistance décomposition | % | 1 |
| Résistance éthéré | % | 1 |
| Résistance brut | % | 1 |
| Puissance physique | pt | 5 |
| Puissance feu | pt | 5 |
| Puissance froid | pt | 5 |
| Puissance éclair | pt | 5 |
| Puissance décomposition | pt | 5 |
| Puissance éthéré | pt | 5 |
| Puissance brut | pt | 5 |
| Amplification physique | % | 1 |
| Amplification feu | % | 1 |
| Amplification froid | % | 1 |
| Amplification éclair | % | 1 |
| Amplification décomposition | % | 1 |
| Amplification éthéré | % | 1 |
| Amplification brut | % | 1 |
| Perte PV | % | 1 |
| Perte PE | % | 1 |
| Perte PM | % | 1 |
| Perte PI | % | 1 |
| Perte PS | % | 1 |
| Perte PH | % | 1 |
| Perte PR | % | 1 |
| Gain PV | % | 1 |
| Gain PE | % | 1 |
| Gain PM | % | 1 |
| Gain PI | % | 1 |
| Gain PS | % | 1 |
| Gain PH | % | 1 |
| Gain PR | % | 1 |
| Défense chaud | °C | 1 |
| Défense froid | °C | 1 |
| Vitesse de marche | pas | 1 |
| Vitesse d’escalade | pas | 1 |
| Vitesse de nage | pas | 1 |
| Récupération d'action | DA | 1 |
| Poches | L | 5 |
| Accès rapides | emplacement | 1 |
| Accroches | emplacement | 1 |
| Charge | kg | 1 |
| PC maximum | pt | 1 |
| Mémoire | pt | 1 |
| Résistance aux altérations | pt | 1 |
| Amplification des altérations | pt | 1 |

La résistance aux altérations retire des points de chaque apport de cumul ; l'amplification en ajoute à l'apport émis. Le cumul reçu est borné à zéro. Un effet est appliqué lorsque son propre seuil est atteint. Aucun de ces deux modificateurs ne s'applique en pourcentage.

## Fabrication

Le vêtement comporte une seule structure. Le nombre de slots de structure est la somme des unités des emplacements couverts (20 pour le corps entier). Chaque emplacement dispose de ses propres cases de structure. Chaque case de structure accepte les matériaux compatibles avec la technique choisie. On peut mélanger les catégories compatibles et différentes qualités. En tricotage, la structure utilise les mêmes fils que la couture. Les quantités de structure du tableau restent identiques à titre provisoire.

### Quantités de structure

| Emplacement | Unités |
| --- | ---: |
| Crâne | 1 |
| Visage | 1 |
| Cou | 1 |
| Torse | 4 |
| Bras | 2 |
| Main | 1 |
| Bassin | 1 |
| Jambe | 2 |
| Pied | 1 |

Les sous-vêtements reprennent exactement les quantités anatomiques ci-dessus, sans semelle.

Les trois couches partagent les mêmes treize emplacements anatomiques. Le torse comprend aussi le dos ; le bassin remplace la taille. Chaque emplacement dispose de ses deux jets, de deux cases de technique et de garnitures. Le manteau occupe le torse, les deux bras, le bassin et les deux jambes.

| Emplacement de survêtement | Unités |
| --- | ---: |
| Crâne | 1 |
| Visage | 1 |
| Cou | 1 |
| Torse | 4 |
| Bras | 2 |
| Main | 1 |
| Bassin | 1 |
| Jambe | 2 |
| Pied | 1 |

Une unité de textile de référence pèse 0,1 kg. Les quantités sont abstraites et ne représentent pas une épaisseur réelle. Les masses des peaux restent à définir ; le fil pèse 0,1 kg par unité.

### Rigidité

**Souple** : facilement pliable ; **Ferme** : pliable avec une certaine résistance.

### Techniques de fabrication

| Technique | Structure | Composant secondaire | Emplacement 1 | Emplacement 2 | Outil | Lieu |
| --- | --- | --- | --- | --- | --- | --- |
| Couture | Tissus, Peaux | Fils | Fils | Structure | Aiguille |  |
| Laçage | Tissus, Peaux, Plaques | Lacets | Lacets | Anneaux | Passe-lacet |  |
| Tricotage | Fils |  | Structure | Structure | Broches |  |
| Feutrage | Fibres |  | Structure | Structure | Natte |  |
| Tressage | Tiges, Lacets, Fils |  | Structure | Structure |  |  |
| Rivetage | Peaux, Plaques | Clous | Clous | Anneaux | Bouterolle |  |
| Maillage | Anneaux |  | Structure | Structure | Pince |  |
| Sculpture | Blocs, Os, Cornes |  | Structure | Garnitures | Ciseau |  |
| Forgeage | Plaques |  | Structure | Structure | Marteau | Forge |
| Coulage | Lingots | Moules | Moules | Garnitures | Creuset | Fonderie |
| Moulage | Argiles, Résines, Peaux | Matrices | Matrices | Structure | Spatule |  |
| Collage | Tissus, Peaux, Plaques | Colles | Colles | Structure |  |  |

Douze techniques, dont six nécessitent un composant secondaire, dix un outil et deux un lieu spécialisé. Les outils sont distincts des composants secondaires et réutilisables. Le forgeage utilise uniquement les plaques en métal (catégorie Plaques). Le crochet reste une variante du tricotage. Les deux emplacements de technique comprennent les composants secondaires requis et, selon la technique, des emplacements supplémentaires de structure, d’anneaux ou de garniture. Aucun bonus multiplicatif propre à une technique n’est appliqué.

Les cases de chaque emplacement sont organisées en **Structure**, **Technique** et **Garnitures**. Au nombre de cases de structure de base s'ajoutent exactement deux cases de technique spécifiques. Chaque unité de structure de base donne une case de garniture. Les composants secondaires requis restent nécessaires ; les autres cases de technique et de garniture sont facultatives. Les matériaux de structure supplémentaires occupés ajoutent leur masse et leurs affinités ; les garnitures et autres composants occupés ajoutent eux aussi leurs affinités propres (ainsi que la copie conditionnelle de l’électrum, le cas échéant). Aucun emplacement « Poche » n'existe.

Les douze techniques sont sélectionnables. Les outils nommés sont référencés dans la boutique ; leurs caractéristiques, leur fabrication et leurs visuels restent à définir lorsqu'ils ne sont pas encore validés. Les familles de structure et de composants secondaires sans article restent accessibles mais vides.

Uniquement pour les vêtements (pas les sous-vêtements), chaque pied couvert peut recevoir une semelle facultative, ferme ou rigide, avec toutes les techniques. Sans semelle, un vêtement de pied peut rester souple. Le poids final comprend les matériaux, composants et semelles effectivement utilisés. La rigidité finale est celle de la structure ou de la semelle utilisée la plus rigide.

### Durée de fabrication

| Technique | Heures de travail par unité | Heures d’attente |
| --- | ---: | ---: |
| Couture | 2 | 0 |
| Laçage | 2 | 0 |
| Tricotage | 6 | 0 |
| Feutrage | 4 | 24 |
| Tressage | 6 | 0 |
| Rivetage | 4 | 0 |
| Maillage | 6 | 0 |
| Sculpture | 12 | 0 |
| Forgeage | 12 | 0 |
| Coulage | 4 | 4 |
| Moulage | 4 | 24 |
| Collage | 2 | 24 |

Le travail (TRA) d'un emplacement correspond au nombre d'unités de structure de base exigées, multiplié par le temps unitaire de la technique. L'attente (ATT) est fixe, non multipliée par les unités. Les pièces peuvent attendre simultanément : le récapitulatif additionne le travail des emplacements et retient l'attente maximale. Les composants secondaires, les cases supplémentaires, les garnitures et les semelles ne rajoutent pas de temps. Le moulage a une attente standard de 24 heures ; une cuisson de céramique distincte n'est pas encore définie. Les temps sont exprimés en HR dans l'atelier.

### Jets de fabrication

Chaque emplacement requiert deux jets distincts : **TEC** pour la compétence portant le nom de la technique et **MAT** pour la compétence de la matière dominante. Le budget initial de l'emplacement vaut **(TEC + MAT) × 10**. Le matériau dominant est déterminé par le nombre d'unités de structure de base relevant de chaque compétence de matière ; les cases supplémentaires de technique, les composants secondaires, les garnitures et les semelles ne sont pas prises en compte. En cas d'égalité, choisir l'une des compétences de matière ex æquo. Une référence peut préciser sa compétence de matière lorsqu'elle diffère de sa famille de boutique ; les familles encore sans articles utilisent un classement provisoire.

| Famille de matériaux | Compétence de matière |
| --- | --- |
| Tissus, fils, fibres, lacets textiles | Travail du tissu |
| Peaux | Travail du cuir |
| Plaques métalliques, anneaux métalliques, lingots | Travail du métal |
| Tiges végétales, blocs de bois | Travail du bois |
| Blocs de pierre | Travail de la pierre |
| Os | Travail de l’os |
| Cornes | Travail de la corne |
| Argiles | Travail de l’argile |
| Résines | Travail de la résine |

Les outils et lieux spécialisés sont réutilisables et n'altèrent ni la durée, ni le poids, ni les propriétés. La disponibilité du lieu n'est pas encore validée automatiquement.

Les fils et les fibres de base possèdent les affinités définies ci-dessus. Les composants secondaires ne donnent pas de points génériques, mais ajoutent leurs affinités naturelles. Les autres textiles et les caractéristiques manquantes des peaux restent à définir.
