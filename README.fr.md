# morocco-crs

[Read in English](README.md)

Bibliothèque JavaScript et ligne de commande pour convertir des coordonnées en deux dimensions entre WGS 84, Merchich géographique (EPSG:4261) et les quatre zones Lambert Merchich. Elle prend aussi en charge l’UTM WGS 84 nord (fuseaux 28 à 30) et les degrés, minutes et secondes (DMS). Le paquet ESM `@akal-labs/morocco-crs` fonctionne hors ligne sans dépendance et inclut des déclarations TypeScript.

## Exécuter depuis cette copie

```sh
npm ci
node examples/conversion.mjs
node bin/morocco-crs.js --inverse auto -6 33.5 --json
```

Node.js 20 ou version ultérieure ; la CI cible Node.js 22 et 24 LTS. Cette copie est une candidate locale, non publiée sur npm. Le paquet est marqué privé pour empêcher une publication accidentelle. Pour construire la démo hors ligne, lancez `npm run demo` puis ouvrez `demo/index.html` localement.

## Zones Lambert

| Zone | EPSG | Choix automatique par latitude |
| --- | --- | --- |
| I | 26191 | À partir de 31,5° N |
| II | 26192 | De 27,9° N à moins de 31,5° N |
| III | 26194 | De 24,3° N à moins de 27,9° N |
| IV | 26195 | En dessous de 24,3° N |

Les entrées géographiques sont dans l’ordre longitude, latitude, en degrés décimaux. Les entrées projetées sont dans l’ordre est, nord, en mètres. Si vous connaissez la zone utilisée dans le document à convertir, indiquez-la explicitement. La limite II/III à 27,9° N est une convention déduite du recouvrement des zones, non une limite officielle établie. Le contrôle de vraisemblance utilise un rectangle, pas une frontière territoriale.

EPSG:26193 est obsolète et n’est pas pris en charge. Pour les exemples d’import et d’utilisation, voir [AGENTS.md](AGENTS.md).

## Périmètre des essais et limites

```sh
npm test
npm run bench
```

Le [banc de rejeu PROJ](bench/README.md) réalise 180 comparaisons sur 30 points synthétiques, avec des tolérances numériques de 1 mm au départ de WGS 84 et de 0,1 mm au retour. Les deux moteurs appliquent le même modèle explicite. Ces comparaisons ne démontrent ni une précision sur le terrain, ni la concordance en dehors des points testés, ni celle avec l’opération choisie automatiquement par PROJ.

La bibliothèque applique la translation EPSG:1166 même hors de son emprise publiée et signale cette extrapolation. Le champ `precisionM` reprend une valeur nominale du [registre EPSG](https://epsg.org/), non une mesure issue des essais ; `precisionGarantie` vaut toujours `false`. La hauteur n’est pas modélisée.

MIT — voir [LICENSE](LICENSE). Voir aussi [contribution](CONTRIBUTING.md), [sécurité](SECURITY.md) et [citation](CITATION.cff).
