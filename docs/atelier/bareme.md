# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements, sous-vêtements et survêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Rang

- Le rang d'obtention d'une matière première repose sur sa rareté. Son minimum est 0.
- Le rang d'un objet fabriqué correspond au rang maximal de ses composants +1, indépendamment de leur quantité. Les alternatives de recyclage ne rehaussent pas le rang de la chaîne de production.
- Pour l'instant, le charbon est de rang 2 (bois de rang 1) et les débris métalliques ont le rang du lingot correspondant −1. Ces valeurs sont provisoires. Les rangs des articles dont l'origine reste indéfinie ne sont pas inventés.
- Chaque rang apporte **2 points d'affinité naturelle**. Cette règle est appliquée aux cinq chaînes textiles de base (fibres, fils, étoffes) et aux métaux transformés (lingots, plaques, anneaux et clous). Les autres matériaux restent provisoires. Les affinités naturelles et les allocations de points de fabrication sont positives ou nulles.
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
| Acier | — | 3 | 4 | 2 |
| Cuivre | 3 | 4 | 5 | 3 |
| Zinc | 3 | 4 | 5 | 3 |
| Laiton | — | 5 | 6 | 4 |
| Plomb | 4 | 5 | 6 | 4 |
| Étain | 6 | 7 | 8 | 6 |
| Bronze | — | 8 | 9 | 7 |
| Argent | 8 | 9 | 10 | 8 |
| Or | 9 | 10 | 11 | 9 |
| Palladium | 9 | 10 | 11 | 9 |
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

### Affinités naturelles des lingots et des plaques

Les lingots et plaques métalliques possèdent **un point d’affinité naturelle par rang**. Les autres familles de matériaux conservent leurs budgets actuels en attendant leur révision.

| Métal | Rang du lingot | Affinités naturelles du lingot | Total |
| --- | ---: | --- | ---: |
| Fer | 2 | Résistance physique +2 | 2 |
| Acier | 3 | Résistance physique +3 | 3 |
| Zinc | 4 | Résistance physique +1 ; Résistance éclair +2 ; Amplification décomposition +1 | 4 |
| Cuivre | 4 | Résistance physique +2 ; Résistance éclair +2 | 4 |
| Plomb | 5 | Résistance physique +1 ; Résistance éclair +3 ; Résistance éther +1 | 5 |
| Laiton | 5 | Résistance physique +2 ; Résistance froid +3 | 5 |
| Étain | 7 | Résistance physique +1 ; Résistance décomposition +4 ; Puissance éclair +1 ; Amplification éclair +1 | 7 |
| Bronze | 8 | Résistance physique +2 ; Résistance décomposition +4 ; Puissance éclair +1 ; Amplification éclair +1 | 8 |
| Argent | 9 | Résistance physique +1 ; Résistance feu +5 ; Puissance froid +1 ; Amplification froid +2 | 9 |
| Or | 10 | Résistance physique +1 ; Résistance froid +5 ; Résistance éther +2 ; Puissance feu +1 ; Amplification feu +1 | 10 |
| Palladium | 10 | Résistance physique +1 ; Résistance décomposition +5 ; Résistance éther +1 ; Puissance éclair +1 ; Amplification éclair +2 | 10 |
| Électrum | 11 | Résistance physique +2 ; Résistance feu +1 ; Résistance froid +1 ; Résistance éther +2 ; Pierre liée +5 | 11 |

**Plaques :** rang du lingot +1, mêmes affinités que le lingot et **+1 Protection physique**. Les anneaux et les clous conservent provisoirement leurs anciennes affinités, sans recalcul à partir de ces nouveaux lingots.

#### Adjacence métallique

En structure : si un autre lingot ou une autre plaque lui est adjacent, ses affinités de résistance s’appliquent aussi aux protections correspondantes. Chaque paire adjacente : −1 aux trois vitesses, +1 % aux pertes de PE et PM, −1 % au gain de PR.

La structure principale de chaque emplacement suit une grille à deux colonnes : une unité ne forme aucune paire ; deux unités peuvent former une paire ; trois peuvent en former deux ; quatre peuvent en former quatre. Les diagonales, les cases des techniques et les garnitures ne créent pas de paires. Chaque unité participante transmet une seule fois ses affinités de résistance (à sa qualité effective), quel que soit le nombre de voisins. Chaque paire est comptée une seule fois. Les malus sont des effets directs, cumulés avec les propriétés achetées, indépendants du budget, de la qualité et des modificateurs anatomiques ou catégoriels.

**Électrum :** 5 points d’affinité naturelle reproduisent uniquement la première affinité de la garniture de même emplacement et même indice que l’unité de structure en électrum, si et seulement si cette garniture est une pierre précieuse. La valeur de la pierre n’est pas reproduite, mais ses propres affinités s’ajoutent normalement. Le bonus suit la qualité de l’électrum (Q0 = 50 points effectifs), pas celle de la garniture. Si l’affinité copiée est une résistance élémentaire, elle est également transmissible à la protection correspondante lorsque l’électrum est adjacent. Les anneaux et clous d’électrum conservent temporairement leur ancienne copie de 6 points ; aucune copie n’est possible hors structure principale ou sans pierre liée.

Les minerais, débris et autres matériaux non révisés conservent provisoirement leurs anciennes valeurs. La rareté de référence des alliages est celle du métal le plus rare +1, plafonnée à 10. Les rangs de fabrication ne sont pas plafonnés à 10. L’électrum est fixé à rareté 10.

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
