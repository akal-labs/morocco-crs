# How an AI assistant should use morocco-crs

Use named ESM imports from `@akal-labs/morocco-crs`. The examples below assume the package is available to the project. It is currently a private local candidate, not on the npm registry. To use it from another local Node project, run `npm install /path/to/morocco-crs`. From the library checkout itself, Node also supports the package's self-reference by name. In a native browser `<script type="module">` without a bundler or import map, import by URL from `./src/index.js` instead.

## 1. Convert Lambert Morocco to GPS (WGS 84)

```js
import { versWgs84 } from '@akal-labs/morocco-crs';

const gps = versWgs84(500000, 300000, 'EPSG:26191');
console.log(gps.lon, gps.lat); // longitude, latitude in decimal degrees
if (gps.avertissements.length) console.warn(...gps.avertissements);
```

Use the zone from the source document. If it is missing, ask for it; projected x/y alone do not uniquely identify the zone.

## 2. Convert GPS to Lambert Morocco

```js
import { depuisWgs84 } from '@akal-labs/morocco-crs';

const knownZone = depuisWgs84(-6, 33.5, 'II'); // force Sud Maroc if the target requires it
const autoZone = depuisWgs84(-6, 33.5); // chooses zone I at this latitude
console.log(knownZone.x, knownZone.y, knownZone.code, knownZone.avertissements);
console.log(autoZone.x, autoZone.y, autoZone.code);
```

Omit the zone only when a conventional choice by latitude is acceptable. Retain the returned `code` with the coordinates. The JavaScript API does not accept the string `'auto'`; that is a CLI argument only.

## 3. Convert WGS 84 to UTM and back

```js
import { versUtm, depuisUtm } from '@akal-labs/morocco-crs';

const utm = versUtm(-6, 33.5); // 30N (EPSG:32630)
const wgs84 = depuisUtm(utm.est, utm.nord, utm.fuseau);
console.log(utm.est, utm.nord, utm.code);
console.log(wgs84.lon, wgs84.lat);
```

Use only WGS 84 UTM northern zones 28N, 29N and 30N. Supply the source fuseau as a number (`28`, `29`, or `30`) when converting UTM back. It is not a Lambert zone or an EPSG code.

## 4. Parse and format degrees, minutes and seconds (DMS)

```js
import { lireDms, formaterPosition } from '@akal-labs/morocco-crs';

const lon = lireDms('5 24 0 W', 'lon'); // -5.4
const lat = lireDms('33 18 0 N', 'lat'); // 33.3
console.log(formaterPosition({ lon, lat })); // 33°18'00.00"N 5°24'00.00"W
```

Parse each angle separately; use the `lon` or `lat` axis to validate it. W or French O means west (negative longitude). Do not combine a minus sign with a hemisphere letter. The formatted text is latitude first, even though conversion functions take longitude first.

## 5. Convert geographic Merchich and WGS 84

```js
import { merchichVersWgs84, wgs84VersMerchich } from '@akal-labs/morocco-crs';

const gps = merchichVersWgs84(-5.4, 33.3); // input: EPSG:4261, decimal degrees
const merchich = wgs84VersMerchich(gps.lon, gps.lat);
console.log(gps.lon, gps.lat, gps.avertissements);
console.log(merchich.lon, merchich.lat);
```

Geographic Merchich is not Lambert and does not take a zone; it shares the Merchich datum but uses angles, not metres.

## Axes, units and zone checklist

- Geographic calls take **longitude, latitude**, both signed decimal degrees. A Google Maps query, for example, usually displays latitude before longitude; build that output explicitly as `${r.lat},${r.lon}`. Do not infer this API's argument order from an EPSG axis definition.
- Projected calls take **easting, northing** in metres. Lambert results use `x`, `y`; UTM results use `est`, `nord`. Parse input strings to numbers before calling the conversion API.
- Lambert identifiers: `1`/`'I'`/`'EPSG:26191'` (Nord Maroc), `2`/`'II'`/`'EPSG:26192'` (Sud Maroc), `3`/`'III'`/`'EPSG:26194'` (Sahara Nord), `4`/`'IV'`/`'EPSG:26195'` (Sahara Sud). `EPSG:26193` is deprecated and unsupported; do not silently substitute another code.
- For Lambert or geographic Merchich conversions, preserve `avertissements` and respect `horsEmprise`. `precisionM` is nominal EPSG:1166 metadata, not achieved field accuracy; `precisionGarantie` is always `false`. The library is 2D and the bounds check is rectangular, not a territorial boundary.
- Handle invalid inputs via `ErreurGeodesie.code` (`ENTREE_INVALIDE`, `HORS_MAROC`, `ZONE_INCONNUE`, `DMS_INVALIDE`), rather than matching the French message text.

Use the [TypeScript declarations](src/index.d.ts) for the complete public API. There is no required third-party dependency: `enregistrer(proj4)` is only for callers who already use their own proj4 instance.
