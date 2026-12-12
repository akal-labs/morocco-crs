# maroc-geodesie

[Lire en français](README.fr.md)

JavaScript library and CLI for two-dimensional coordinate conversions between WGS 84, geographic Merchich (EPSG:4261) and four Merchich Lambert zones. It also handles northern WGS 84 UTM zones 28–30 and degrees, minutes and seconds (DMS). The ESM package includes TypeScript declarations.

## Run from this checkout

```sh
npm ci
node examples/conversion.mjs
node bin/maroc-geodesie.js --inverse auto -6 33.5 --json
```

Node.js 20 or later; CI targets Node.js 22 and 24 LTS. This is a local publication candidate, not an npm release. The package is marked private to prevent accidental publication. To build the offline browser example, run `npm run demo` and open `demo/index.html` locally.

## Lambert zones

| Zone | EPSG | Automatic selection by latitude |
| --- | --- | --- |
| I | 26191 | 31.5° N and above |
| II | 26192 | 27.9° N to below 31.5° N |
| III | 26194 | 24.3° N to below 27.9° N |
| IV | 26195 | Below 24.3° N |

Geographic inputs are longitude, then latitude, in decimal degrees; projected inputs are easting, then northing, in metres. Pass the known zone explicitly when converting an existing document. The II/III cutoff at 27.9° N is a convention inferred from the zone overlap, not an established official boundary. The coordinate plausibility check uses a rectangle, not a territorial boundary.

## Test coverage and limitations

```sh
npm test
npm run bench
```

The [PROJ replay](bench/README.md) checks 180 comparisons on 30 synthetic points, with numerical tolerances of 1 mm going from WGS 84 and 0.1 mm going back. Both engines use the same explicitly chosen transformation. This does not establish field accuracy, agreement away from the tested points or agreement with PROJ's automatic operation selection.

The library applies the EPSG:1166 translation even outside its published area of use and warns when it extrapolates. The `precisionM` field is nominal metadata from the [EPSG registry](https://epsg.org/), not a measurement from these tests; `precisionGarantie` is always `false`. Height is not modelled.

MIT — see [LICENSE](LICENSE). See also [contributing](CONTRIBUTING.md), [security](SECURITY.md) and [citation](CITATION.cff).
