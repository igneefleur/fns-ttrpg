# Barème des vêtements

Les quantités et compatibilités ci-dessous concernent les vêtements. Les propriétés sont calculées indépendamment sur chaque emplacement.

## Propriétés

- Chaque tissu de qualité 0 à 10 apporte **5 points génériques par niveau de qualité**. Chaque emplacement reçoit aussi **2 × le résultat du jet de crafting** en points génériques, indépendamment du nombre de tissus.
- Les points naturels restent réservés à leur propriété. Lin : +10 en défense chaud ; laine : +10 en défense froid ; soie : +10 en Perte PE ; coton : +10 en Perte PM. Le chanvre est neutre. Les autres textiles restent à définir.
- Pour un emplacement de N tissus, les niveaux 1 à N coûtent 10 points chacun, N+1 à 2N coûtent 20, puis 30, etc. Le même coût s'applique à toutes les propriétés. Les points verrouillés sont utilisés en priorité ; leur reliquat réduit le coût du prochain niveau de cette propriété. Les génériques ne sont pas transférables entre emplacements.
- Les valeurs des propriétés sont additionnées sur l'objet. Perte signifie réduction de la perte ; Gain signifie augmentation du gain. Aucun malus ni bonus des fils, lacets ou autres familles n'est défini pour l'instant.

| Emplacement (nombre de tissus) | 10 points par niveau | 20 points par niveau | 30 points par niveau |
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

Le vêtement comporte une seule structure. Le nombre de slots de structure est la somme des unités des emplacements couverts (20 pour le corps entier). Chaque emplacement dispose de ses propres cases de tissu. Chaque slot textile accepte un tissu de la Nouvelle Boutique ; les autres familles gardent leurs données provisoires.

### Quantités de structure

| Emplacement | Unités |
| --- | ---: |
| Crâne | 1 |
| Visage | 1 |
| Cou | 1 |
| Torse | 4 |
| Bras | 2 |
| Main | 1 |
| Taille | 1 |
| Jambe | 2 |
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

Les affinités des autres familles et les quantités d'assemblage non validées restent à définir.
