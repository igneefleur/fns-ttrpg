# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Rang

- Le rang d'obtention d'une matière première repose sur sa rareté. Son minimum est 0.
- Le rang d'un objet fabriqué correspond au rang maximal de ses composants +1, indépendamment de leur quantité. Les alternatives de recyclage ne rehaussent pas le rang de la chaîne de production.
- Pour l'instant, le charbon est de rang 2 (bois de rang 1) et les débris métalliques ont le rang du lingot correspondant −1. Ces valeurs sont provisoires. Les rangs des articles dont l'origine reste indéfinie ne sont pas inventés.
- Chaque rang apporte **1 point d'affinité naturelle**. Cette répartition est actuellement appliquée aux cinq étoffes de base ; les autres matériaux conservent leurs anciennes affinités naturelles en attendant leur révision.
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

- **Seul le jet de fabrication** fournit des points de base : points = valeur du jet ×10. Les unités de structure ne donnent plus de points génériques.
- Les affinités ne donnent aucun bonus de propriété automatique. Elles réduisent le coût marginal de chaque niveau choisi, avec un minimum de zéro point : un niveau N coûte au passage max(0, 100 × N − affinité cumulée).
- La qualité va de −10 à +10 ; Q0 est la qualité standard. L'affinité effective d'une unité est **affinité naturelle × (10 + qualité)**. Le facteur 10 évite les décimales ; chaque niveau de qualité vaut 10 % de la valeur naturelle, sans capitalisation.
- Les affinités effectives des unités de structure s'additionnent, propriété par propriété et emplacement par emplacement. Les composants secondaires n'ajoutent pas de points ni d'affinités.
- Chaque niveau négatif d'une propriété apporte provisoirement **100 points**, sans réduction liée aux affinités ni augmentation par palier. Remonter d'un niveau négatif vers zéro coûte 100 points. Une même propriété utilise une valeur signée unique.
- Les points ne sont pas transférables entre emplacements. Les valeurs des propriétés sont additionnées sur l'objet. Perte signifie réduction de la perte ; Gain signifie augmentation du gain.

### Affinités naturelles des étoffes

| Textile | Rang | Affinités naturelles |
| --- | ---: | --- |
| Chanvre | 3 | Résistance physique +1 ; Défense chaud +1 ; Défense froid +1 |
| Lin | 4 | Résistance physique +1 ; Résistance feu +1 ; Défense chaud +2 |
| Laine | 4 | Résistance physique +1 ; Résistance froid +1 ; Défense froid +2 |
| Coton | 5 | Réduction perte PM +2 ; Résistance physique +1 ; Résistance froid +1 ; Défense froid +1 |
| Soie | 5 | Réduction perte PE +2 ; Résistance physique +1 ; Résistance feu +1 ; Défense chaud +1 |

Exemple pour une étoffe de laine : les affinités effectives sont respectivement 10, 10 et 20 en Q0 ; 12, 12 et 24 en Q+2 ; 5, 5 et 10 en Q−5 ; 0 en Q−10.

### Affinités des autres matériaux (provisoires)

Les anciennes valeurs naturelles des métaux et des autres matériaux sont conservées. Elles bénéficient du même calcul de qualité et du passage à l'échelle ×10 ; leur répartition par rang reste à faire.

| Métal | Rareté | Affinités |
| --- | ---: | --- |
| Fer | 1 | Résistance physique +10 |
| Acier | 2 | Résistance physique +10 |
| Zinc | 3 | Résistance physique +10 ; Résistance décomposition +5 |
| Cuivre | 3 | Résistance décomposition +10 ; Résistance physique +5 |
| Plomb | 4 | Résistance décomposition +10 ; Résistance physique +5 ; Résistance éthéré +5 |
| Laiton | 4 | Résistance feu +10 ; Résistance physique +5 |
| Étain | 6 | Résistance éclair +10 ; Résistance physique +5 |
| Bronze | 7 | Résistance éclair +10 ; Résistance physique +5 |
| Argent | 8 | Résistance froid +10 ; Résistance physique +5 |
| Or | 9 | Résistance feu +10 ; Résistance physique +5 ; Résistance éthéré +5 |
| Palladium | 9 | Résistance éclair +10 ; Résistance physique +5 ; Résistance éthéré +5 |
| Électrum | 10 | Pierre incrustée +10 ; Résistance physique +5 ; Résistance éthéré +5 |

La rareté de référence des alliages est celle du métal le plus rare +1, avec un plafond de 10. Le rang de fabrication est distinct de cette rareté et n'est pas plafonné à 10. L'électrum est fixé à 10. Les effets Sommeil, Sapped, la protection physique des métaux et leurs malus restent à définir. Le mécanisme de la pierre incrustée n'est pas encore actif.

Les cuirs suivants sont prévus ; leurs caractéristiques, images et disponibilités restent à finaliser avant ajout à la boutique.

| Cuir | Affinités prévues | Rigidité |
| --- | --- | --- |
| Tanné | Résistance physique +10 ; animal +5 | Ferme |
| Bouilli | Protection physique +10 ; animal +5 | Rigide |
| Chamoisé | Réduction perte PM +10 ; animal +5 | Souple |
| Mégissé | Réduction perte PE +10 ; animal +5 | Souple |
| Cru | Animal +10 ; Protection physique +5 | Rigide |
| Fourrure | Animal +10 ; Défense froid +5 | Souple |

| Niveau positif | Coût marginal de base | Coût total de base |
| ---: | ---: | ---: |
| 1 | 100 | 100 |
| 2 | 200 | 300 |
| 3 | 300 | 600 |
| 4 | 400 | 1 000 |
| 5 | 500 | 1 500 |
| N | 100 × N | 50 × N × (N + 1) |

### Propriétés disponibles

| Propriété | Unité |
| --- | --- |
| Protection physique | pt |
| Protection feu | pt |
| Protection froid | pt |
| Protection éclair | pt |
| Protection décomposition | pt |
| Protection éthéré | pt |
| Protection brut | pt |
| Résistance physique | % |
| Résistance feu | % |
| Résistance froid | % |
| Résistance éclair | % |
| Résistance décomposition | % |
| Résistance éthéré | % |
| Résistance brut | % |
| Puissance physique | pt |
| Puissance feu | pt |
| Puissance froid | pt |
| Puissance éclair | pt |
| Puissance décomposition | pt |
| Puissance éthéré | pt |
| Puissance brut | pt |
| Amplification physique | % |
| Amplification feu | % |
| Amplification froid | % |
| Amplification éclair | % |
| Amplification décomposition | % |
| Amplification éthéré | % |
| Amplification brut | % |
| Perte PV | % |
| Perte PE | % |
| Perte PM | % |
| Perte PI | % |
| Perte PS | % |
| Perte PH | % |
| Perte PR | % |
| Gain PV | % |
| Gain PE | % |
| Gain PM | % |
| Gain PI | % |
| Gain PS | % |
| Gain PH | % |
| Gain PR | % |
| Défense chaud | °C |
| Défense froid | °C |
| Vitesse | pas |
| Récupération d'action | DA |
| Poches | L |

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

Une unité de textile de référence pèse 0,1 kg. Les quantités sont abstraites et ne représentent pas une épaisseur réelle. Les masses des peaux restent à définir ; le fil pèse 0,1 kg par unité.

### Rigidité

**Souple** : facilement pliable ; **Ferme** : pliable avec une certaine résistance.

### Techniques de fabrication

| Technique | Structure | Composant secondaire | Outil | Lieu |
| --- | --- | --- | --- | --- |
| Couture | Tissus, Peaux | Fils | Aiguille |  |
| Laçage | Tissus, Peaux, Plaques | Lacets | Passe-lacet |  |
| Tricotage | Fils |  | Broches |  |
| Feutrage | Fibres |  | Natte |  |
| Tressage | Tiges, Lacets, Fils |  |  |  |
| Rivetage | Peaux, Plaques | Clous | Bouterolle |  |
| Maillage | Anneaux |  | Pince |  |
| Sculpture | Blocs, Os, Cornes |  | Ciseau |  |
| Forgeage | Plaques |  | Marteau | Forge |
| Coulage | Lingots | Moules | Creuset | Fonderie |
| Moulage | Argiles, Résines, Peaux | Matrices | Spatule |  |
| Collage | Tissus, Peaux, Plaques | Colles |  |  |

Douze techniques, dont six nécessitent un composant secondaire, dix un outil et deux un lieu spécialisé. Les outils sont distincts des composants secondaires et réutilisables. Le forgeage utilise uniquement les plaques en métal (catégorie Plaques). Le crochet reste une variante du tricotage. Une case de technique par emplacement est réservée à chaque type de composant secondaire requis.

Les cases de chaque emplacement sont organisées en **Structure**, **Technique** et **Accessoires**. Le nombre de cases de technique est celui des types de composants secondaires requis (0 ou 1). Le nombre de cases d'accessoires est **structure - technique + 1**, au minimum zéro. Les accessoires sont facultatifs et leurs objets et effets restent à définir ; les cases vides ne comptent ni dans le poids ni dans l'état de fabrication.

Les douze techniques sont sélectionnables. Les outils nommés sont référencés dans la boutique ; leurs caractéristiques, leur fabrication et leurs visuels restent à définir lorsqu'ils ne sont pas encore validés. Les familles de structure et de composants secondaires sans article restent accessibles mais vides.

Chaque pied couvert nécessite exactement une semelle ferme ou rigide. Le poids final est la somme des masses de tous les matériaux, fils et autres composants, semelles comprises. La rigidité finale est celle de la structure ou de la semelle la plus rigide. Aucun vêtement de pied ne peut donc être entièrement souple.

### Durée de fabrication

| Technique | Heures par unité |
| --- | ---: |
| Couture | 2 |
| Laçage | 2 |
| Tricotage | 6 |

La durée d'un emplacement correspond au nombre d'unités de structure exigées pour cet emplacement, multiplié par le temps unitaire de la technique. Les composants secondaires et semelles ne rajoutent pas de temps à ce barème provisoire. Le temps total du vêtement est la somme des durées de ses emplacements, y compris si le patron n'est pas encore rempli. Les durées des neuf autres techniques ne sont pas définies. Les outils indiqués dans le tableau des techniques sont réutilisables et n'altèrent ni la durée, ni le poids du vêtement, ni ses propriétés. Les lieux spécialisés sont indiqués comme exigences de la technique ; aucune validation de disponibilité du lieu n'est encore définie.

Les fils de base utilisés comme structure en tricotage conservent provisoirement leurs anciennes affinités naturelles, qui seront redéfinies ultérieurement. Les composants secondaires ne donnent pas de points ni d'affinités. Les autres textiles et les caractéristiques manquantes des peaux restent à définir.
