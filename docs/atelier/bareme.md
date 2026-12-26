# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Propriétés

- Chaque unité de structure apporte **5 points génériques**, quelle que soit sa qualité. Chaque emplacement reçoit en plus **la valeur de son propre jet de fabrication** (×1).
- Les affinités ne donnent aucun bonus de propriété automatique. L'affinité cumulée d'une propriété réduit **le coût marginal de chaque niveau choisi**, avec un minimum de zéro point. Une affinité de 10 rend le premier niveau gratuit, mais il faut le sélectionner.
- Le niveau 1 coûte 10 points, le niveau 2 coûte 30 points au total, le niveau 3 coûte 60, et ainsi de suite, indépendamment du nombre de matériaux. Le passage au niveau N coûte `max(0, 10 × N − affinité cumulée)`. Le coût total est la somme de ces passages. Les points ne sont pas transférables entre emplacements.
- Chaque niveau négatif d'une propriété apporte provisoirement **10 points génériques**, sans réduction liée aux affinités ni augmentation par palier. Remonter d'un niveau négatif vers zéro coûte 10 points. Une même propriété utilise une valeur signée unique, positive, nulle ou négative ; les niveaux de chaque emplacement se compensent dans le résultat final.
- Les affinités des unités de structure **s'additionnent**, propriété par propriété et emplacement par emplacement. Deux matériaux à +10 donnent +20 ; un à +10 et un à +5 donnent +15. Les cases vides et les matériaux neutres ne modifient pas cette somme. Les composants secondaires n'ajoutent pas de points ni d'affinités.
- Les valeurs d'affinité actuelles sont fixes, sans distinction principale/secondaire. La qualité reste renseignée mais sa progression d'affinité est à définir.
- Les valeurs des propriétés sont additionnées sur l'objet. Perte signifie réduction de la perte ; Gain signifie augmentation du gain.

| Textile | Affinités |
| --- | --- |
| Chanvre | Aucune |
| Coton | Réduction perte PM +10 ; Défense chaud +5 |
| Lin | Défense chaud +10 ; Réduction perte PE +5 |
| Laine | Défense froid +10 ; Réduction perte PM +5 |
| Soie | Réduction perte PE +10 ; Défense chaud +5 |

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

La règle de rareté des alliages est le rang du composant le plus rare +1, avec un plafond de 10. L'électrum est fixé à 10. Les effets Sommeil, Sapped, la protection physique des métaux et leurs malus restent à définir. Le mécanisme de la pierre incrustée n'est pas encore actif.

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
| 1 | 10 | 10 |
| 2 | 20 | 30 |
| 3 | 30 | 60 |
| 4 | 40 | 100 |
| 5 | 50 | 150 |
| N | 10 × N | 5 × N × (N + 1) |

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

| Technique | Matériaux compatibles | Composants secondaires |
| --- | --- | --- |
| Couture | Tissus, Peaux | Fils |
| Laçage | Tissus, Peaux, Plaques | Lacets |
| Tricotage | Fils | — |
| Feutrage | Fibres | — |
| Tressage | Tiges végétales, Lacets, Fils | — |
| Fixation | Peaux, Plaques | Clous |
| Maillage | Anneaux | — |
| Façonnage | Peaux, Plaques, Lingots, Blocs, Os, Cornes | — |
| Moulage | Lingots, Argiles, Résines | Moules |
| Soudage | Plaques métalliques | — |
| Collage | Tissus, Peaux, Plaques | Colles |

Onze techniques, dont cinq nécessitent un composant secondaire. Le laçage ne demande plus d'anneau ; le soudage n'utilise aucun composant secondaire. Une case de technique par emplacement est réservée à chaque type de composant requis, à titre provisoire pour la fixation, le moulage et le collage.

Les cases de chaque emplacement sont organisées en **Structure**, **Technique** et **Accessoires**. Le nombre de cases de technique est celui des types de composants secondaires requis (0 ou 1). Le nombre de cases d'accessoires est **structure - technique + 1**, au minimum zéro. Les accessoires sont facultatifs et leurs objets et effets restent à définir ; les cases vides ne comptent ni dans le poids ni dans l'état de fabrication.

Les onze techniques sont sélectionnables, mais certaines familles de matériaux, certains composants et la plupart des outils n'existent pas encore dans la boutique. Leur absence ne crée pas d'article fictif.

Chaque pied couvert nécessite exactement une semelle ferme ou rigide. Le poids final est la somme des masses de tous les matériaux, fils et autres composants, semelles comprises. La rigidité finale est celle de la structure ou de la semelle la plus rigide. Aucun vêtement de pied ne peut donc être entièrement souple.

### Durée de fabrication

| Technique | Heures par unité |
| --- | ---: |
| Couture | 2 |
| Laçage | 2 |
| Tricotage | 6 |

La durée d'un emplacement correspond au nombre d'unités de structure exigées pour cet emplacement, multiplié par le temps unitaire de la technique. Les composants secondaires et semelles ne rajoutent pas de temps à ce barème provisoire. Le temps total du vêtement est la somme des durées de ses emplacements, y compris si le patron n'est pas encore rempli. Les durées des huit autres techniques ne sont pas définies. Outils définis : trousse de couture pour la couture ; trousse de laçage pour le laçage ; aiguilles à tricoter ou crochet pour le tricotage. Les outils sont réutilisables et n'altèrent ni la durée, ni le poids du vêtement, ni ses propriétés. Les outils des autres techniques restent à définir.

Les fils de base utilisés comme structure en tricotage héritent des affinités de leur textile. Les composants secondaires ne donnent pas de points ni d'affinités. Les autres textiles et les caractéristiques manquantes des peaux restent à définir.
