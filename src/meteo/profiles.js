/* Profils OWD v2 : réglages de conception pour Aurai, inspirés de Wadjet.
 * Valeurs de fond au centre des quatre saisons ; interpolation annuelle.
 * Les références décrivent le terrain du jeu, pas les chiffres météorologiques.
 * Chaque saison expose aussi sa fréquence humide théorique et son volume moyen.
 * Régime normal : f = pwd / (1 - pww + pwd) ; moyenne humide = shape * scale.
 * Le vent est régional en terrain ouvert : aucun abri local de sous-bois.
 * Les directions Ouest/Sud-Ouest sont une convention commune explicitée.
 * Ces profils fournissent les conditions ; les modificateurs OWD vivent dans phenomena.js. */
'use strict';
module.exports={
  "chersonese": {
    "id": "chersonese",
    "name": "Chersonèse",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "atlantic-green",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Côte montagneuse",
      "rationale": "Façade côtière et relief montagneux : humidité maritime, vents présents et automne humide. Été moins arrosé sans devenir aride.",
      "references": [
        "https://outward.wiki.gg/wiki/Chersonese"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.62,
          "precipitation.pwd": 0.2751724137931034,
          "precipitation.shape": 0.9,
          "precipitation.scale": 5.555555555555555,
          "humidity.dry": 0.72,
          "humidity.wet": 0.9,
          "cloud.dry": 0.45,
          "cloud.wet": 0.88,
          "wind.speed": 17,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 70,
          "wind.calmFraction": 0.08
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.42,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.45,
          "precipitation.pwd": 0.18333333333333335,
          "precipitation.shape": 0.7,
          "precipitation.scale": 5.714285714285714,
          "humidity.dry": 0.62,
          "humidity.wet": 0.85,
          "cloud.dry": 0.25,
          "cloud.wet": 0.78,
          "wind.speed": 13,
          "wind.speedSd": 6,
          "wind.direction": 260,
          "wind.directionSpread": 85,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.25,
          "precipitationMeanMmPerWetDay": 4
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.68,
          "precipitation.pwd": 0.2953846153846153,
          "precipitation.shape": 0.85,
          "precipitation.scale": 8.23529411764706,
          "humidity.dry": 0.76,
          "humidity.wet": 0.93,
          "cloud.dry": 0.53,
          "cloud.wet": 0.92,
          "wind.speed": 18,
          "wind.speedSd": 8,
          "wind.direction": 245,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.07
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.48,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.68,
          "precipitation.pwd": 0.31999999999999995,
          "precipitation.shape": 1,
          "precipitation.scale": 5.0,
          "humidity.dry": 0.78,
          "humidity.wet": 0.94,
          "cloud.dry": 0.62,
          "cloud.wet": 0.94,
          "wind.speed": 19,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.06
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.5,
          "precipitationMeanMmPerWetDay": 5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.07,
      "humidityNoise": 0.035,
      "cloudNoise": 0.08,
      "windNoise": 0.3,
      "windDayIncrease": 0.12,
      "directionNoiseDeg": 18
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "enmerkar": {
    "id": "enmerkar",
    "name": "Enmerkar",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "birch-heartland",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Forêt intérieure vallonnée et montagneuse",
      "rationale": "À l’intérieur, à l’est/sud-est de Chersonèse : pluies dans toutes les saisons, été moins humide mais avec des averses plus abondantes. Vent régional modérément réduit ; ni abri total de canopée ni brume ancestrale.",
      "references": [
        "https://outward.wiki.gg/wiki/Enmerkar_Forest"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.58,
          "precipitation.pwd": 0.2574193548387097,
          "precipitation.shape": 0.85,
          "precipitation.scale": 5.294117647058823,
          "humidity.dry": 0.68,
          "humidity.wet": 0.88,
          "cloud.dry": 0.4,
          "cloud.wet": 0.86,
          "wind.speed": 14,
          "wind.speedSd": 6,
          "wind.direction": 250,
          "wind.directionSpread": 85,
          "wind.calmFraction": 0.13
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.38,
          "precipitationMeanMmPerWetDay": 4.5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.5,
          "precipitation.pwd": 0.2142857142857143,
          "precipitation.shape": 0.65,
          "precipitation.scale": 9.23076923076923,
          "humidity.dry": 0.58,
          "humidity.wet": 0.84,
          "cloud.dry": 0.28,
          "cloud.wet": 0.8,
          "wind.speed": 12,
          "wind.speedSd": 6,
          "wind.direction": 260,
          "wind.directionSpread": 95,
          "wind.calmFraction": 0.17
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.3,
          "precipitationMeanMmPerWetDay": 6
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.62,
          "precipitation.pwd": 0.2751724137931034,
          "precipitation.shape": 0.85,
          "precipitation.scale": 6.470588235294118,
          "humidity.dry": 0.75,
          "humidity.wet": 0.92,
          "cloud.dry": 0.5,
          "cloud.wet": 0.9,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 245,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.42,
          "precipitationMeanMmPerWetDay": 5.5
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.6,
          "precipitation.pwd": 0.2666666666666667,
          "precipitation.shape": 1,
          "precipitation.scale": 3.5,
          "humidity.dry": 0.79,
          "humidity.wet": 0.94,
          "cloud.dry": 0.56,
          "cloud.wet": 0.92,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.4,
          "precipitationMeanMmPerWetDay": 3.5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.1,
      "humidityNoise": 0.04,
      "cloudNoise": 0.09,
      "windNoise": 0.35,
      "windDayIncrease": 0.16,
      "directionNoiseDeg": 22
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "plateau-antique": {
    "id": "plateau-antique",
    "name": "Plateau antique",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "atlantic-green",
      "license": "MIT",
      "usage": "Inspiration structurelle seulement ; toutes les valeurs saisonnières ci-dessous sont des réglages OWD, pas les observations de la station terrestre."
    },
    "adaptation": {
      "terrain": "Plateau tempéré exposé",
      "rationale": "Même famille climatique que Chersonèse ; relief de plateau retenu par le JDR : vent plus soutenu, calmes plus rares, nuages et précipitations fréquents en automne/hiver. Aucune ombre pluviométrique supposée, aucune altitude chiffrée inventée.",
      "references": [
        "https://outward.wiki.gg/wiki/Antique_Plateau"
      ],
      "calibration": "Valeurs de fond aux centres des saisons ; interpolation annuelle continue. Les régimes humide/sec et les tirages font varier les résultats réels.",
      "prevailingWindAssumption": "Flux dominant Ouest/Sud-Ouest commun aux trois régions : convention de conception OWD, pas une donnée canonique mesurée.",
      "temperaturePolicy": "Courbes Monde conservées comme référence ; modificateurs de phénomènes ajoutés par Monde."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.65,
          "precipitation.pwd": 0.27499999999999997,
          "precipitation.shape": 0.9,
          "precipitation.scale": 6.111111111111111,
          "humidity.dry": 0.66,
          "humidity.wet": 0.9,
          "cloud.dry": 0.48,
          "cloud.wet": 0.9,
          "wind.speed": 21,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 65,
          "wind.calmFraction": 0.04
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.44,
          "precipitationMeanMmPerWetDay": 5.5
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.5,
          "precipitation.pwd": 0.19444444444444448,
          "precipitation.shape": 0.7,
          "precipitation.scale": 7.142857142857143,
          "humidity.dry": 0.55,
          "humidity.wet": 0.85,
          "cloud.dry": 0.3,
          "cloud.wet": 0.83,
          "wind.speed": 17,
          "wind.speedSd": 7,
          "wind.direction": 260,
          "wind.directionSpread": 80,
          "wind.calmFraction": 0.06
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.28,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.7,
          "precipitation.pwd": 0.30000000000000004,
          "precipitation.shape": 0.9,
          "precipitation.scale": 7.777777777777778,
          "humidity.dry": 0.73,
          "humidity.wet": 0.94,
          "cloud.dry": 0.58,
          "cloud.wet": 0.95,
          "wind.speed": 23,
          "wind.speedSd": 9,
          "wind.direction": 245,
          "wind.directionSpread": 60,
          "wind.calmFraction": 0.03
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.5,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.7,
          "precipitation.pwd": 0.32500000000000007,
          "precipitation.shape": 1,
          "precipitation.scale": 5.0,
          "humidity.dry": 0.76,
          "humidity.wet": 0.95,
          "cloud.dry": 0.66,
          "cloud.wet": 0.96,
          "wind.speed": 24,
          "wind.speedSd": 9,
          "wind.direction": 250,
          "wind.directionSpread": 60,
          "wind.calmFraction": 0.03
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.52,
          "precipitationMeanMmPerWetDay": 5
        }
      }
    ],
    "humiditySd": 0.08,
    "cloudSd": 0.12,
    "windWetScale": 1.25,
    "hourly": {
      "humidityCycle": 0.09,
      "humidityNoise": 0.04,
      "cloudNoise": 0.1,
      "windNoise": 0.35,
      "windDayIncrease": 0.14,
      "directionNoiseDeg": 20
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.7,
        "meanDurationDays": 12
      },
      {
        "id": "wet-spell",
        "weight": 0.15,
        "meanDurationDays": 6,
        "apply": [
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.25
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.6
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 9,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.4
          }
        ]
      }
    ]
  },
  "abrassar": {
    "id": "abrassar",
    "name": "Abrassar",
    "version": 2,
    "source": {
      "project": "U+13080 Weather",
      "commit": "5a7bead4a10f4d624f5ee59c4df7adc767c9d20b",
      "preset": "owd-desert",
      "license": "MIT",
      "usage": "Réglages propres à OWD, selon les mêmes paramètres que les autres régions."
    },
    "adaptation": {
      "terrain": "Désert aride",
      "rationale": "Pluie rare, sécheresse persistante, amplitudes thermiques importantes et épisodes de vent fort.",
      "references": [
        "https://outward.wiki.gg/wiki/Abrassar"
      ],
      "calibration": "Valeurs de fond validées aux centres des saisons. Les épisodes de rafales permettent les tempêtes violentes sans changer les moyennes de référence.",
      "prevailingWindAssumption": "Ouest/Sud-Ouest, convention OWD.",
      "temperaturePolicy": "Courbes spécifiques à Abrassar dans Monde ; modificateurs météo communs."
    },
    "seasons": [
      {
        "season": "Printemps",
        "at": 0.125,
        "values": {
          "precipitation.pww": 0.16,
          "precipitation.pwd": 0.025979381443298966,
          "precipitation.shape": 0.75,
          "precipitation.scale": 5.333333333333333,
          "humidity.dry": 0.18,
          "humidity.wet": 0.55,
          "cloud.dry": 0.1,
          "cloud.wet": 0.8,
          "wind.speed": 24,
          "wind.speedSd": 10,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.08
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.03,
          "precipitationMeanMmPerWetDay": 4
        }
      },
      {
        "season": "Été",
        "at": 0.375,
        "values": {
          "precipitation.pww": 0.09,
          "precipitation.pwd": 0.009191919191919192,
          "precipitation.shape": 0.65,
          "precipitation.scale": 10.769230769230768,
          "humidity.dry": 0.12,
          "humidity.wet": 0.48,
          "cloud.dry": 0.05,
          "cloud.wet": 0.75,
          "wind.speed": 20,
          "wind.speedSd": 9,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.1
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.01,
          "precipitationMeanMmPerWetDay": 7
        }
      },
      {
        "season": "Automne",
        "at": 0.625,
        "values": {
          "precipitation.pww": 0.2,
          "precipitation.pwd": 0.03333333333333333,
          "precipitation.shape": 0.75,
          "precipitation.scale": 6.666666666666667,
          "humidity.dry": 0.2,
          "humidity.wet": 0.6,
          "cloud.dry": 0.12,
          "cloud.wet": 0.82,
          "wind.speed": 18,
          "wind.speedSd": 8,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.12
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.04,
          "precipitationMeanMmPerWetDay": 5
        }
      },
      {
        "season": "Hiver",
        "at": 0.875,
        "values": {
          "precipitation.pww": 0.25,
          "precipitation.pwd": 0.05645161290322582,
          "precipitation.shape": 0.85,
          "precipitation.scale": 3.5294117647058822,
          "humidity.dry": 0.27,
          "humidity.wet": 0.68,
          "cloud.dry": 0.15,
          "cloud.wet": 0.83,
          "wind.speed": 15,
          "wind.speedSd": 7,
          "wind.direction": 250,
          "wind.directionSpread": 75,
          "wind.calmFraction": 0.14
        },
        "reference": {
          "wetDayFractionNormalRegime": 0.07,
          "precipitationMeanMmPerWetDay": 3
        }
      }
    ],
    "humiditySd": 0.045,
    "cloudSd": 0.07,
    "windWetScale": 1.15,
    "hourly": {
      "humidityCycle": 0.045,
      "humidityNoise": 0.025,
      "cloudNoise": 0.045,
      "windNoise": 0.35,
      "windDayIncrease": 0.16,
      "directionNoiseDeg": 18
    },
    "regimes": [
      {
        "id": "normal",
        "weight": 0.73,
        "meanDurationDays": 10
      },
      {
        "id": "wet-spell",
        "weight": 0.08,
        "meanDurationDays": 3,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 1.8
          },
          {
            "param": "precipitation.pww",
            "op": "scale",
            "value": 1.2
          }
        ]
      },
      {
        "id": "dry-spell",
        "weight": 0.15,
        "meanDurationDays": 12,
        "apply": [
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.35
          }
        ]
      },
      {
        "id": "dry-gale",
        "weight": 0.04,
        "meanDurationDays": 3,
        "apply": [
          {
            "param": "wind.speed",
            "op": "scale",
            "value": 2.8
          },
          {
            "param": "wind.speedSd",
            "op": "scale",
            "value": 1.5
          },
          {
            "param": "wind.calmFraction",
            "op": "set",
            "value": 0
          },
          {
            "param": "humidity.dry",
            "op": "scale",
            "value": 0.75
          },
          {
            "param": "precipitation.pwd",
            "op": "scale",
            "value": 0.25
          }
        ]
      }
    ]
  }
};
