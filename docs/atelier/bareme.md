# Barème des vêtements

Le barème de l'Atelier est provisoire. Il ne concerne que les vêtements, pas les sous-vêtements, les survêtements ou les accessoires.

<div id="owd-bareme">
  <noscript>Les diagrammes interactifs requièrent JavaScript. Le tableau complet reste disponible ci-dessous.</noscript>
  <p>Chargement des diagrammes…</p>
</div>

## Budget et calcul

| Conversion | Points |
| --- | ---: |
| Points par pièce d'argent | 5 |

- Le prix d'achat fournit **5 points de création par pièce d'argent**, pour conserver l'échelle économique après multiplication des coûts par cinq.
- Un vêtement possède un budget commun à ses emplacements. Chaque emplacement attribue ses propres valeurs de propriétés, dont les coûts progressent indépendamment.
- À chaque palier de (p) unités, le coût marginal augmente d'une fois le coût initial. Les unités 1 à (p) coûtent (C) chacune, les suivantes (2C), puis (3C), etc.
- Le coût cumulé d'une propriété sur un emplacement est multiplié par son coefficient. Chaque valeur ci-dessous est un multiple de 0,2. Les cinq tiers naturels sont **0,8 / 1,0 / 1,2 / 1,4 / 1,6**. Les arts futurs pourront réduire les coefficients ; ils ne sont pas encore implémentés.
- Les propriétés finales sont additionnées une seule fois par vêtement. Les deux côtés des bras, mains, jambes et pieds ont le même coefficient, mais leur progression est indépendante.
- Perte signifie une **réduction** de la perte ; Gain signifie une augmentation du gain. Les malus donnant des points ne sont pas autorisés pour l'instant.

Les tarifs des propriétés sans équivalent direct dans Outward (notamment les gains, certaines pertes et les poches) restent des estimations de travail. Les coefficients anatomiques ci-dessous sont ceux retenus lors de la comparaison des 13 emplacements. Le cou conserve sa répartition actuelle, sans spécialité supplémentaire.

## Tableau de référence

Les colonnes bras, main, jambe et pied représentent chacune les deux emplacements gauche et droit.

| Propriété | Unité | Coût initial | Palier | Crâne | Visage | Cou | Torse | Bras | Main | Taille | Jambe | Pied |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Protection physique | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection feu | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection froid | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection éclair | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection décomposition | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection éthéré | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Protection brut | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 1.0 | 0.8 | 1.2 | 1.2 | 1.0 | 1.4 |
| Résistance physique | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance feu | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance froid | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance éclair | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance décomposition | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance éthéré | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance brut | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Puissance physique | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance feu | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance froid | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance éclair | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance décomposition | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance éthéré | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Puissance brut | pt | 75 | 5 | 1.0 | 1.4 | 1.6 | 1.4 | 1.0 | 0.8 | 1.4 | 1.2 | 1.2 |
| Amplification physique | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification feu | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification froid | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification éclair | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification décomposition | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification éthéré | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Amplification brut | % | 50 | 5 | 0.8 | 1.4 | 1.6 | 1.0 | 1.2 | 1.0 | 1.2 | 1.2 | 1.4 |
| Perte PV | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Perte PE | % | 25 | 5 | 1.4 | 1.6 | 1.6 | 1.0 | 1.2 | 1.4 | 1.2 | 0.8 | 1.0 |
| Perte PM | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Perte PI | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Perte PS | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Perte PH | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Perte PR | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Gain PV | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Gain PE | % | 25 | 5 | 1.4 | 1.6 | 1.6 | 1.0 | 1.2 | 1.4 | 1.2 | 0.8 | 1.0 |
| Gain PM | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Gain PI | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Gain PS | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Gain PH | % | 25 | 5 | 1.0 | 1.6 | 1.0 | 0.8 | 1.2 | 1.4 | 0.8 | 1.2 | 1.4 |
| Gain PR | % | 25 | 5 | 0.8 | 0.8 | 1.0 | 1.0 | 1.4 | 1.2 | 1.2 | 1.4 | 1.6 |
| Défense chaud | °C | 5 | 5 | 0.8 | 0.8 | 1.0 | 0.8 | 1.2 | 1.6 | 1.2 | 1.0 | 1.4 |
| Défense froid | °C | 5 | 5 | 1.4 | 1.6 | 1.2 | 0.8 | 1.0 | 1.2 | 1.0 | 0.8 | 1.2 |
| Vitesse | pas | 500 | 1 | 1.6 | 1.6 | 1.6 | 1.4 | 1.4 | 1.2 | 1.2 | 1.0 | 0.8 |
| Récupération d'action | DA | 1250 | 1 | 0.8 | 1.0 | 1.0 | 1.2 | 1.4 | 1.2 | 1.4 | 1.6 | 1.6 |
| Poches | L | 25 | 5 | 1.6 | 1.6 | 1.6 | 0.8 | 1.2 | 1.6 | 1.0 | 0.8 | 1.4 |

## Fabrication

Le vêtement comporte une à trois couches complètes, de l’intérieur vers l’extérieur. Le nombre de slots de structure pour chaque couche est la somme des unités des emplacements couverts. Chaque slot textile accepte un tissu de la Nouvelle Boutique ; les autres familles gardent leurs données provisoires. Les couches ne remplacent pas les catégories d’équipement.

### Quantités de structure

| Emplacement | Unités par couche |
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

La couture utilise le nombre de fils fixé pour le type de vêtement, dès qu’au moins une couche est cousue. Le nombre de couches n’augmente pas cette quantité. Pour une paire de pièces latéralisées, doubler la quantité par pièce. Les autres quantités et masses de composants restent provisoires ; un composant obligatoire ne peut pas être nul, sauf le métal d’apport facultatif. Un calcul incomplet peut être exporté comme brouillon.

Chaque pied couvert nécessite exactement une semelle ferme ou rigide, indépendamment du nombre de couches. Le poids final est la somme des masses de tous les matériaux, fils et autres composants, semelles comprises. La rigidité finale est celle de la couche ou de la semelle la plus rigide. Aucun vêtement de pied ne peut donc être entièrement souple.

Les affinités futures appartiendront aux matériaux individuels, pas aux familles : une technique privilégiée pourra apporter un avantage, sans pénaliser les autres techniques compatibles. Aucune valeur d'affinité, règle de volume, quantité d'assemblage non validée ou conversion entre matériaux et budget de propriétés n'est encore fixée. Le budget reste fondé sur le prix d'achat saisi.
