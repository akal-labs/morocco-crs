# morocco-crs

> Morocco coordinate reference systems: Lambert Morocco zones I–IV (Nord Maroc, Sud Maroc…) ↔ WGS 84, UTM, DMS — offline, zero-dependency JavaScript

## Convert Lambert Morocco to GPS in JavaScript

```js
import { versWgs84 } from '@akal-labs/morocco-crs';

const { lon, lat, avertissements } = versWgs84(500000, 300000, 'EPSG:26191');
console.log({ lon, lat }); // WGS 84 in decimal degrees
if (avertissements.length) console.warn(...avertissements);
```

Use the Lambert zone from your source. `500000, 300000` are easting and northing in metres, not degrees. Geographic arguments are **longitude first**, then latitude.

## Convert GPS to Lambert Morocco in JavaScript

```js
import { depuisWgs84 } from '@akal-labs/morocco-crs';

const { x, y, code } = depuisWgs84(-6, 33.5, 'EPSG:26191'); // Nord Maroc
console.log({ x, y, code }); // metres and EPSG code
```

Omit the third argument to choose a Lambert zone by latitude when the target zone is not prescribed. For copyable examples, see [WGS 84 ↔ UTM, DMS, and geographic Merchich](AGENTS.md#3-convert-wgs-84-to-utm-and-back).

## Use the local package or CLI

`@akal-labs/morocco-crs` is a private local candidate, not on the npm registry. From another local Node project, run `npm install /path/to/morocco-crs` and use the imports above. Node.js 20 or later is required; CI targets Node.js 22 and 24 LTS. The ESM package has no dependencies and includes [TypeScript declarations](src/index.d.ts).

From this checkout:

```sh
node examples/conversion.mjs
node bin/morocco-crs.js 26191 500000 300000 --json
node bin/morocco-crs.js --inverse auto -6 33.5 --json
```

For a standalone browser demo, run `npm run demo` and open `demo/index.html` offline. A caller who already uses [proj4](https://proj4js.org/) can optionally register the definitions with `enregistrer(proj4)`; this is not required for conversions.

## Supported coordinate reference systems

| Lambert zone | EPSG | Name | Automatic selection by WGS 84 latitude |
| --- | --- | --- | --- |
| I | EPSG:26191 | Merchich / Nord Maroc | 31.5° N and above |
| II | EPSG:26192 | Merchich / Sud Maroc | 27.9° N to below 31.5° N |
| III | EPSG:26194 | Merchich / Sahara Nord | 24.3° N to below 27.9° N |
| IV | EPSG:26195 | Merchich / Sahara Sud | Below 24.3° N |

Also supported: **WGS 84 (EPSG:4326)** in longitude/latitude order, **geographic Merchich (EPSG:4261)**, and **WGS 84 / UTM 28N, 29N and 30N (EPSG:32628, EPSG:32629 and EPSG:32630)**. EPSG:26193 is deprecated and not supported. The II/III cutoff at 27.9° N is a convention inferred from the zone overlap, not an established official boundary. The coordinate plausibility check uses a rectangle, not a territorial boundary.

## Test coverage and limitations

```sh
npm test
npm run bench
```

The [PROJ replay](bench/README.md) checks 180 comparisons on 30 synthetic points, with numerical tolerances of 1 mm going from WGS 84 and 0.1 mm going back. Both engines use the same explicitly chosen transformation. This does not establish field accuracy, agreement away from the tested points or agreement with PROJ's automatic operation selection.

The library applies the EPSG:1166 translation even outside its published area of use and warns when it extrapolates. `precisionM` is nominal metadata from the [EPSG registry](https://epsg.org/), not a measurement from these tests; `precisionGarantie` is always `false`. Height is not modelled.

[Lire en français](README.fr.md) · [AI usage guide](AGENTS.md) · [LLM index](llms.txt) · [Full LLM context](llms-full.txt) · [Citation](CITATION.cff)

MIT — see [LICENSE](LICENSE), [contributing](CONTRIBUTING.md) and [security](SECURITY.md).
