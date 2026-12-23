# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements. Les propriétés des matériaux et des vêtements seront définies ultérieurement.

## Fabrication

Le vêtement comporte une seule structure. Le nombre de slots de structure est la somme des unités des emplacements couverts. Chaque slot textile accepte un tissu de la Nouvelle Boutique ; les autres familles gardent leurs données provisoires.

### Quantités de structure

| Emplacement | Unités |
| --- | ---: |
| Crâne | 2 |
| Visage | 1 |
| Cou | 1 |
| Torse | 10 |
| Bras | 3 |
| Main | 1 |
| Taille | 4 |
| Jambe | 6 |
| Pied | 1 |

Une unité de textile de référence pèse 0,1 kg. Les quantités sont abstraites et ne représentent pas une épaisseur réelle. Les poids des autres matériaux individuels ne sont pas encore calibrés : on peut renseigner leur masse unitaire à titre provisoire.

### Familles, rigidités et techniques

**Souple** : facilement pliable ; **Ferme** : pliable avec une certaine résistance ; **Rigide** : non pliable.

| Famille | Rigidités | Techniques compatibles | Masse de référence (kg) |
| --- | --- | --- | ---: |
| Textile | Souple, Ferme | Couture, Laçage, Fixation, Collage, Façonnage | 0.1 |
| Peau | Souple, Ferme | Couture, Laçage, Fixation, Collage, Façonnage | — |
| Métal | Ferme, Rigide | Laçage, Fixation, Soudage, Emboîtement, Façonnage | — |
| Bois | Ferme, Rigide | Laçage, Fixation, Collage, Emboîtement, Façonnage | - |
| Os | Rigide | Laçage, Fixation, Collage, Emboîtement, Façonnage | — |
| Écaille | Ferme, Rigide | Couture, Laçage, Fixation, Collage, Façonnage | — |
| Minéral | Rigide | Laçage, Fixation, Collage, Emboîtement, Façonnage | — |

Textile inclut notamment les tissus et feutres ; peau les cuirs et fourrures ; os inclut les cornes et défenses ; écaille inclut carapaces et coquilles ; minéral inclut pierre, cristal et verre. Le bois est ferme lorsqu'il est assemblé sous forme de lamelles pliables ou articulées, et rigide lorsqu'il est constitué de pièces non pliables. Le liège est réservé aux composants comme les semelles. Une cotte de mailles est ferme.

### Fils par type de vêtement

| Type technique | Fils par pièce |
| --- | ---: |
| couvre_chef | 1 |
| masque | 1 |
| casque | 2 |
| masque_col | 1 |
| col | 1 |
| passe_montagne | 2 |
| cache_face | 2 |
| haut_sans_manches | 2 |
| haut | 3 |
| haut_montant_sans_manches | 2 |
| haut_montant | 3 |
| manche | 1 |
| bolero | 2 |
| gant | 1 |
| gant_montant | 2 |
| culotte | 1 |
| bas | 3 |
| bas_integral | 4 |
| jambiere | 1 |
| chaussure | 1 |
| cuissarde | 2 |
| body_sans_manches | 3 |
| body_manches | 4 |
| robe_sans_manches | 4 |
| robe | 5 |

### Assemblage

| Technique | Composant | Règle de quantité |
| --- | --- | --- |
| Couture | Fil | Fils par type |
| Laçage | Cordon ou lanière | À définir |
| Fixation | Rivet, vis ou agrafe | À définir |
| Collage | Colle | À définir |
| Soudage | Métal d'apport (facultatif) | À définir |
| Emboîtement | — | Aucun |
| Façonnage | — | Aucun |

La couture utilise le nombre de fils fixé pour le type de vêtement, lorsque la technique choisie est la couture. Pour une paire de pièces latéralisées, doubler la quantité par pièce. Les autres quantités et masses de composants restent provisoires ; un composant obligatoire ne peut pas être nul, sauf le métal d’apport facultatif. Un calcul incomplet peut être exporté comme brouillon.

Chaque pied couvert nécessite exactement une semelle ferme ou rigide. Le poids final est la somme des masses de tous les matériaux, fils et autres composants, semelles comprises. La rigidité finale est celle de la structure ou de la semelle la plus rigide. Aucun vêtement de pied ne peut donc être entièrement souple.

Les affinités futures appartiendront aux matériaux individuels, pas aux familles : une technique privilégiée pourra apporter un avantage, sans pénaliser les autres techniques compatibles. Aucune valeur d'affinité, règle de volume ou quantité d'assemblage non validée n'est encore fixée.
