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

Les tarifs des propriétés sans équivalent direct dans Outward (notamment les gains, certaines pertes et les poches) sont des estimations de travail. Les coefficients anatomiques sont également provisoires, sauf la résistance établie en discussion et les pieds à ×0,8 pour la vitesse. Pour une propriété rare, le coût de base fait déjà office de frein : il n'est pas nécessaire de rendre tous ses coefficients mauvais.

## Tableau de référence

Les colonnes bras, main, jambe et pied représentent chacune les deux emplacements gauche et droit.

| Propriété | Unité | Coût initial | Palier | Crâne | Visage | Cou | Torse | Bras | Main | Taille | Jambe | Pied |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Protection physique | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection feu | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection froid | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection éclair | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection décomposition | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection éthéré | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Protection brut | pt | 50 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance physique | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance feu | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance froid | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance éclair | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance décomposition | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance éthéré | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Résistance brut | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Puissance physique | pt | 75 | 5 | 1.4 | 1.6 | 1.6 | 1.2 | 1.0 | 0.8 | 1.2 | 1.4 | 1.4 |
| Puissance feu | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Puissance froid | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Puissance éclair | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Puissance décomposition | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Puissance éthéré | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Puissance brut | pt | 75 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification physique | % | 50 | 5 | 1.4 | 1.6 | 1.6 | 1.2 | 1.0 | 0.8 | 1.2 | 1.4 | 1.4 |
| Amplification feu | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification froid | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification éclair | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification décomposition | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification éthéré | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Amplification brut | % | 50 | 5 | 0.8 | 1.2 | 1.2 | 1.0 | 1.2 | 1.0 | 1.4 | 1.4 | 1.6 |
| Perte PV | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Perte PE | % | 25 | 5 | 1.4 | 1.6 | 1.4 | 0.8 | 1.2 | 1.4 | 1.0 | 1.0 | 1.2 |
| Perte PM | % | 25 | 5 | 0.8 | 1.4 | 1.2 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 | 1.6 |
| Perte PI | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Perte PS | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Perte PH | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Perte PR | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Gain PV | % | 25 | 5 | 1.2 | 1.4 | 1.6 | 0.8 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 |
| Gain PE | % | 25 | 5 | 1.4 | 1.6 | 1.4 | 0.8 | 1.2 | 1.4 | 1.0 | 1.0 | 1.2 |
| Gain PM | % | 25 | 5 | 0.8 | 1.4 | 1.2 | 1.0 | 1.2 | 1.0 | 1.2 | 1.4 | 1.6 |
| Gain PI | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Gain PS | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Gain PH | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Gain PR | % | 25 | 5 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 | 1.2 |
| Défense chaud | °C | 5 | 5 | 0.8 | 1.0 | 1.2 | 0.8 | 1.2 | 1.4 | 1.0 | 1.2 | 1.4 |
| Défense froid | °C | 5 | 5 | 0.8 | 0.8 | 0.8 | 0.8 | 1.0 | 1.0 | 1.2 | 1.0 | 1.0 |
| Vitesse | pas | 500 | 1 | 1.6 | 1.6 | 1.6 | 1.4 | 1.4 | 1.6 | 1.2 | 1.0 | 0.8 |
| Récupération d'action | DA | 1250 | 1 | 1.4 | 1.6 | 1.6 | 1.2 | 1.4 | 1.4 | 1.4 | 1.4 | 1.4 |
| Poches | L | 25 | 5 | 1.6 | 1.6 | 1.6 | 0.8 | 1.2 | 1.4 | 0.8 | 1.0 | 1.6 |

