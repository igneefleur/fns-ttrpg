# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Propriétés

- Chaque unité de structure apporte **5 points génériques**, quelle que soit sa qualité. Chaque emplacement reçoit en plus **la valeur de son propre jet de fabrication** (×1).
- Les affinités ne donnent aucun bonus de propriété automatique. Elles réduisent le coût de chaque niveau choisi, avec un minimum de zéro point. Une affinité de 10 rend donc les premiers niveaux gratuits mais il faut les sélectionner.
- Pour un emplacement de N matériaux de structure, les niveaux 1 à N coûtent 10 points chacun, N+1 à 2N coûtent 20, puis 30, etc. Le prix d'un niveau est ce coût moins l'affinité, au minimum zéro. Les points ne sont pas transférables entre emplacements.
- Chaque niveau négatif d'une propriété apporte provisoirement **10 points génériques**, sans réduction liée aux affinités ni augmentation par palier. Remonter d'un niveau négatif vers zéro coûte 10 points. Une même propriété utilise une valeur signée unique, positive, nulle ou négative ; les niveaux de chaque emplacement se compensent dans le résultat final.
- Pour une structure mixte, l'affinité utilisée est provisoirement la moyenne des affinités des unités de structure requises, arrondie à l'entier inférieur. Les cases vides et les matériaux neutres valent zéro. Les composants d'assemblage n'ajoutent pas de points ni d'affinités.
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

| Emplacement (nombre de matériaux) | 10 points par niveau | 20 points par niveau | 30 points par niveau |
| --- | --- | --- | --- |
| 1 | 1 | 2 | 3 |
| 2 | 1–2 | 3–4 | 5–6 |
| 4 | 1–4 | 5–8 | 9–12 |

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

Le vêtement comporte une seule structure. Le nombre de slots de structure est la somme des unités des emplacements couverts (20 pour le corps entier). Chaque emplacement dispose de ses propres cases de structure. En couture et laçage, chaque case accepte au choix du tissu ou de la peau ; les deux peuvent être mélangés. En tricotage, elle accepte un fil de la boutique, identique à celui utilisé en couture. Les quantités de structure du tableau restent identiques à titre provisoire.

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

| Technique | Composant | Règle de quantité |
| --- | --- | --- |
| Couture | Fil | 1 par emplacement |
| Laçage | Lacet et lot d’anneaux | 1 de chaque par emplacement |
| Tricotage | - | Aucun |
| Fixation | Clous (incluant les rivets), vis ou agrafe | À définir |
| Collage | Colle | À définir |
| Soudage | Métal d'apport (facultatif) | À définir |
| Emboîtement | — | Aucun |
| Façonnage | — | Aucun |

Chaque emplacement corporel couvert nécessite un fil pour la couture, ou un lacet et un lot d’anneaux pour le laçage. Le tricotage utilise directement les fils, sans fil de couture ni lacet supplémentaire. Les autres techniques restent indisponibles.

Les cases de chaque emplacement sont organisées en **Matière première**, **Technique** et **Accessoires**. Les cases de technique correspondent aux composants requis (couture : 1, laçage : 2, tricotage : 0). Le nombre de cases d'accessoires est `matières premières − technique + 1`, au minimum zéro. Les accessoires sont facultatifs et leurs objets et effets restent à définir ; les cases vides ne comptent ni dans le poids ni dans l'état de fabrication.

Chaque pied couvert nécessite exactement une semelle ferme ou rigide. Le poids final est la somme des masses de tous les matériaux, fils et autres composants, semelles comprises. La rigidité finale est celle de la structure ou de la semelle la plus rigide. Aucun vêtement de pied ne peut donc être entièrement souple.

### Durée de fabrication

| Technique | Heures par unité |
| --- | ---: |
| Couture | 2 |
| Laçage | 2 |
| Tricotage | 6 |

La durée d'un emplacement correspond au nombre d'unités de structure exigées pour cet emplacement, multiplié par le temps unitaire de la technique. Les fils, lacets, anneaux et semelles ne rajoutent pas de temps à ce barème provisoire. Le temps total du vêtement est la somme des durées de ses emplacements, y compris si le patron n'est pas encore rempli. Outils : trousse de couture pour la couture ; trousse de laçage pour le laçage ; aiguilles à tricoter ou crochet pour le tricotage. Les outils sont réutilisables et n'altèrent ni la durée, ni le poids du vêtement, ni ses propriétés.

Les fils de base utilisés comme structure en tricotage héritent des affinités de leur textile. Les composants d'assemblage ne donnent pas de points ni d'affinités. Les autres textiles et les caractéristiques manquantes des peaux restent à définir.
