# Nouvelles règles

Règles en cours de définition, à compléter avant leur intégration dans le système de jeu.

## Fabrication — modificateurs des propriétés

Les 56 propriétés de fabrication reçoivent un modificateur de difficulté en fonction de la difficulté à les obtenir. Le physique sert de référence (0 %).

Ces modificateurs portent sur les points attribués, et non sur la valeur finale de la propriété.

### Propriétés élémentaires (28)

| Type | Protection | Résistance | Puissance | Amplification |
| --- | ---: | ---: | ---: | ---: |
| Physique | 0 % | 0 % | 0 % | 0 % |
| Feu | -20 % | -20 % | -20 % | -20 % |
| Froid | -20 % | -20 % | -20 % | -20 % |
| Éclair | -40 % | -40 % | -40 % | -40 % |
| Décomposition | -40 % | -40 % | -40 % | -40 % |
| Éthéré | -60 % | -60 % | -60 % | -60 % |
| Brut | -240 % | -240 % | -240 % | -240 % |

### Propriétés de réserves (14)

| Réserve | Perte | Gain |
| --- | ---: | ---: |
| PV | -180 % | -80 % |
| PE | -20 % | -20 % |
| PM | -20 % | -20 % |
| PI | -80 % | -180 % |
| PS | -60 % | -160 % |
| PH | -40 % | -140 % |
| PR | -120 % | -20 % |

La propriété Perte réduit une perte existante ; la propriété Gain amplifie un gain existant, sans créer de régénération spontanée.

### Autres propriétés (14)

| Propriété | Modificateur |
| --- | ---: |
| Défense au chaud | 0 % |
| Défense au froid | 0 % |
| Vitesse de marche | -60 % |
| Vitesse de nage | -20 % |
| Vitesse d'escalade | -40 % |
| Récupération d'action | -180 % |
| Poches | 0 % |
| Accès rapides | -40 % |
| Accroches | -20 % |
| Charge | À définir |
| PC maximum | À définir |
| Mémoire | À définir |
| Résistance aux altérations | -120 % |
| Amplification des altérations | -120 % |

Aucun modificateur de catégorie de vêtement n’est prévu. Les trois couches disposent des mêmes 13 emplacements anatomiques. Leurs modificateurs figurent dans les tableaux ci-dessous.

La propriété Vitesse est remplacée par trois propriétés distinctes : vitesse de marche, vitesse de nage et vitesse d'escalade (1 pas par niveau chacune).

La résistance aux altérations soustrait des points à chaque apport de cumul reçu, avec un minimum de zéro ; l'amplification ajoute des points à chaque apport de cumul émis. Leur modificateur de difficulté n'est pas un pourcentage appliqué au cumul.

## Fabrication — modificateurs par emplacement

Les modificateurs anatomiques des **56 propriétés** sont définis ci-dessous. Ils sont distincts des modificateurs globaux de difficulté de fabrication et portent sur les points attribués, non sur la valeur finale de la propriété.

Les vêtements, sous-vêtements et survêtements disposent des mêmes 13 emplacements : crâne, visage, cou, torse, bassin, bras gauche et droit, main gauche et droite, jambe gauche et droite, pied gauche et droit. Aucun modificateur par catégorie de vêtement n'est prévu.

Chaque colonne regroupée applique le même modificateur anatomique à chacune des propriétés qu'elle contient. Dans les tableaux, toutes les valeurs sont en pourcentage. Le total est la somme sur les 13 emplacements, avec une quantité de deux pour les zones bilatérales ; il sert à comparer les répartitions et ne constitue pas un modificateur supplémentaire.

### Échelle d'adéquation

| Modificateur | Adéquation de l'emplacement |
| ---: | --- |
| 🟢 +40 % | Extrêmement adapté |
| 🔵 +20 % | Adapté |
| ⚪ 0 % | Neutre |
| 🟠 −20 % | Peu adapté |
| 🔴 −40 % | Pas du tout adapté |

Le cou possède exceptionnellement un modificateur de −30 % pour la charge. L'emploi de tous les paliers dans une propriété n'est pas obligatoire.

### Combat, altérations, déplacement et rangement (38 propriétés)

- Prot. / Rés. / Rés. alt. : protection et résistance de tous les types élémentaires, et résistance aux altérations.
- Pui. / Amp. / Amp. alt. : puissance et amplification de tous les types élémentaires, et amplification des altérations.
- Déf. chaud / froid : défense au chaud et défense au froid, deux propriétés distinctes.
- Esc. / Nage : vitesse d'escalade et vitesse de nage, deux propriétés distinctes.
- Poches / Accès / Accr. : poches, accès rapides et accroches, trois propriétés distinctes.

| Emplacement | Qté | Prot. / Rés. / Rés. alt. | Pui. / Amp. / Amp. alt. | Déf. chaud | Déf. froid | Marche | Esc. / Nage | Poches / Accès / Accr. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Crâne | 1 | 🟢 +40 | 🟠 −20 | 🟢 +40 | 🟢 +40 | 🔴 −40 | 🔴 −40 | 🔴 −40 |
| Visage | 1 | ⚪ 0 | 🔴 −40 | ⚪ 0 | ⚪ 0 | 🔴 −40 | 🔴 −40 | 🔴 −40 |
| Cou | 1 | 🔵 +20 | 🔴 −40 | 🔵 +20 | 🔵 +20 | 🔴 −40 | 🔴 −40 | 🔴 −40 |
| Torse | 1 | 🟢 +40 | ⚪ 0 | 🟢 +40 | 🟢 +40 | 🟠 −20 | ⚪ 0 | 🟢 +40 |
| Bassin | 1 | 🔵 +20 | 🟢 +40 | ⚪ 0 | 🔵 +20 | ⚪ 0 | ⚪ 0 | 🟢 +40 |
| Bras | 2 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔴 −40 | 🔵 +20 | 🔵 +20 |
| Mains | 2 | 🔵 +20 | 🟢 +40 | 🟠 −20 | 🔵 +20 | 🔴 −40 | 🟢 +40 | 🟠 −20 |
| Jambes | 2 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔵 +20 |
| Pieds | 2 | 🔵 +20 | 🔵 +20 | ⚪ 0 | 🔵 +20 | 🟢 +40 | 🟢 +40 | 🟠 −20 |
| **Total** | **13** | **+280 %** | **+140 %** | **+140 %** | **+280 %** | **−180 %** | **+120 %** | **−40 %** |

### Réserves - perte et gain (14 propriétés)

Pour une même réserve, la perte et le gain partagent le même modificateur anatomique, sans fusionner leurs effets ni leurs modificateurs globaux de difficulté. Un gain amplifie un apport existant ; il ne crée pas de régénération spontanée.

- PV : vie ; PE : endurance ; PM : mana ; PI : innocence ; PS : satiété ; PH : hydratation ; PR : repos.

| Emplacement | Qté | PV | PE | PM | PI | PS | PH | PR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Crâne | 1 | ⚪ 0 | 🟠 −20 | 🟢 +40 | 🔵 +20 | 🔴 −40 | ⚪ 0 | 🟢 +40 |
| Visage | 1 | ⚪ 0 | 🟠 −20 | 🟢 +40 | 🟢 +40 | 🔴 −40 | ⚪ 0 | 🟢 +40 |
| Cou | 1 | ⚪ 0 | ⚪ 0 | ⚪ 0 | 🟠 −20 | 🔴 −40 | 🟠 −20 | ⚪ 0 |
| Torse | 1 | 🔵 +20 | 🟢 +40 | 🟢 +40 | ⚪ 0 | 🟠 −20 | ⚪ 0 | 🟢 +40 |
| Bassin | 1 | ⚪ 0 | 🟢 +40 | 🟢 +40 | 🟢 +40 | 🟠 −20 | 🟠 −20 | 🟢 +40 |
| Bras | 2 | 🔵 +20 | 🔵 +20 | 🔵 +20 | 🔴 −40 | 🟠 −20 | ⚪ 0 | 🔵 +20 |
| Mains | 2 | ⚪ 0 | ⚪ 0 | 🔵 +20 | 🔴 −40 | 🔴 −40 | 🔴 −40 | 🟠 −20 |
| Jambes | 2 | 🔵 +20 | 🔵 +20 | ⚪ 0 | 🔴 −40 | 🟠 −20 | ⚪ 0 | 🔵 +20 |
| Pieds | 2 | ⚪ 0 | 🟢 +40 | 🟠 −20 | 🔴 −40 | 🔴 −40 | 🔴 −40 | 🔵 +20 |
| **Total** | **13** | **+100 %** | **+200 %** | **+200 %** | **−240 %** | **−400 %** | **−200 %** | **+240 %** |

### Capacités et récupération d'action (4 propriétés)

| Emplacement | Qté | PC maximum | Mémoire | Récup. action | Charge |
| --- | ---: | ---: | ---: | ---: | ---: |
| Crâne | 1 | ⚪ 0 | 🟢 +40 | 🔴 −40 | 🔴 −40 |
| Visage | 1 | ⚪ 0 | 🔵 +20 | 🔴 −40 | 🔴 −40 |
| Cou | 1 | 🔵 +20 | 🟠 −20 | 🔴 −40 | 🟠 −30 |
| Torse | 1 | ⚪ 0 | 🔴 −40 | ⚪ 0 | 🟢 +40 |
| Bassin | 1 | 🔵 +20 | 🔴 −40 | ⚪ 0 | 🟢 +40 |
| Bras | 2 | 🔵 +20 | 🔴 −40 | 🔵 +20 | 🔵 +20 |
| Mains | 2 | 🟢 +40 | 🔴 −40 | 🟢 +40 | ⚪ 0 |
| Jambes | 2 | ⚪ 0 | 🔴 −40 | 🔵 +20 | 🟢 +40 |
| Pieds | 2 | 🟢 +40 | 🔴 −40 | 🟢 +40 | 🟢 +40 |
| **Total** | **13** | **+240 %** | **−360 %** | **+120 %** | **+170 %** |

Les 56 propriétés disposent ainsi d'un modificateur pour chacun des 13 emplacements.

## Calcul des modificateurs

Les modificateurs anatomiques sont définis. Les modificateurs globaux de difficulté de la charge, du PC maximum et de la mémoire restent à définir.

Les modalités précises de calcul des points, notamment pour les modificateurs globaux inférieurs à −100 % et l'interaction entre la difficulté globale, les affinités des matériaux et les emplacements, restent à préciser avant leur intégration dans l'atelier.

Le calcul du modificateur d'emplacement d'un objet couvrant plusieurs zones reste également à préciser. Un objet multi-emplacements ne doit appliquer son effet qu'une seule fois.

Ces règles sont documentées ici ; elles ne sont pas encore appliquées dans la fiche de personnage ni dans l'atelier.
