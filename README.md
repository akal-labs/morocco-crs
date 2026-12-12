# morocco-crs

> Morocco coordinate reference systems: Lambert Morocco zones I–IV (Nord Maroc, Sud Maroc…) ↔ WGS 84, UTM, DMS — offline, zero-dependency JavaScript

## Convert Lambert Morocco to GPS in JavaScript

```js
import { toWgs84 } from '@akal-labs/morocco-crs';

const { lon, lat, warnings } = toWgs84(500000, 300000, 'EPSG:26191');
console.log({ lon, lat }); // WGS 84 in decimal degrees
if (warnings.length) console.warn(...warnings);
```

Use the Lambert zone from your source. `500000, 300000` are easting and northing in metres, not degrees. Geographic arguments are **longitude first**, then latitude.

## Convert GPS to Lambert Morocco in JavaScript

```js
import { fromWgs84 } from '@akal-labs/morocco-crs';

const { x, y, code } = fromWgs84(-6, 33.5, 'EPSG:26191'); // Nord Maroc
console.log({ x, y, code }); // metres and EPSG code
```

Omit the third argument to choose a Lambert zone by latitude when the target zone is not prescribed. For copyable examples, see [WGS 84 ↔ UTM, DMS, and geographic Merchich](AGENTS.md#3-convert-wgs-84-to-utm-and-back).

## Install and run

```sh
npm install /path/to/morocco-crs   # npm release pending
node examples/conversion.mjs
node bin/morocco-crs.js 26191 500000 300000 --json
node bin/morocco-crs.js --inverse auto -6 33.5 --json
```

Node.js 20 or later. ESM, zero dependencies, [TypeScript declarations](src/index.d.ts) included. CI runs on Node.js 22 and 24.

For coding assistants, install the separate [local MCP server](mcp/README.md).

`npm run demo` builds a standalone browser demo in `demo/index.html` that runs offline. Projects already using [proj4](https://proj4js.org/) can register the definitions with `register(proj4)`.

## Supported coordinate reference systems

| Lambert zone | EPSG | Name | Automatic selection by WGS 84 latitude |
| --- | --- | --- | --- |
| I | EPSG:26191 | Merchich / Nord Maroc | 31.5° N and above |
| II | EPSG:26192 | Merchich / Sud Maroc | 27.9° N to below 31.5° N |
| III | EPSG:26194 | Merchich / Sahara Nord | 24.3° N to below 27.9° N |
| IV | EPSG:26195 | Merchich / Sahara Sud | Below 24.3° N |

Also supported: **WGS 84 (EPSG:4326)**, longitude first; **geographic Merchich (EPSG:4261)**; **WGS 84 / UTM 28N, 29N and 30N (EPSG:32628–32630)**. EPSG:26193 is deprecated and not supported.

## Verification

```sh
npm test        # 194 tests
npm run bench   # 180 comparisons against PROJ
```

The [PROJ replay](bench/README.md) converts 30 points through both engines with the same explicit transformation. Tolerance: 1 mm from WGS 84, 0.1 mm back. Largest observed deviation: 0.0075 mm.

## Limits

- Agreement with PROJ is measured on the test points. Field accuracy is not measured.
- The EPSG:1166 translation is applied outside its published area of use, with a warning.
- `accuracyM` is the nominal value from the [EPSG registry](https://epsg.org/). `accuracyGuaranteed` is always `false`.
- The zone II/III cutoff at 27.9° N follows the zone overlap. The plausibility check uses a bounding rectangle.
- Height is not modelled.

[Lire en français](README.fr.md) · [AI usage guide](AGENTS.md) · [LLM index](llms.txt) · [Full LLM context](llms-full.txt) · [Citation](CITATION.cff)

MIT — see [LICENSE](LICENSE), [contributing](CONTRIBUTING.md) and [security](SECURITY.md).
