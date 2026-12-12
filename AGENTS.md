# How an AI assistant should use morocco-crs

Use named ESM imports from `@akal-labs/morocco-crs`. The examples below assume the package is available to the project. It is currently a private local candidate, not on the npm registry. To use it from another local Node project, run `npm install /path/to/morocco-crs`. From the library checkout itself, Node also supports the package's self-reference by name. In a native browser `<script type="module">` without a bundler or import map, import by URL from `./src/index.js` instead.

## 1. Convert Lambert Morocco to GPS (WGS 84)

```js
import { toWgs84 } from '@akal-labs/morocco-crs';

const gps = toWgs84(500000, 300000, 'EPSG:26191');
console.log(gps.lon, gps.lat); // longitude, latitude in decimal degrees
if (gps.warnings.length) console.warn(...gps.warnings);
```

Use the zone from the source document. If it is missing, ask for it; projected x/y alone do not uniquely identify the zone.

## 2. Convert GPS to Lambert Morocco

```js
import { fromWgs84 } from '@akal-labs/morocco-crs';

const knownZone = fromWgs84(-6, 33.5, 'II'); // force Sud Maroc if the target requires it
const autoZone = fromWgs84(-6, 33.5); // chooses zone I at this latitude
console.log(knownZone.x, knownZone.y, knownZone.code, knownZone.warnings);
console.log(autoZone.x, autoZone.y, autoZone.code);
```

Omit the zone only when a conventional choice by latitude is acceptable. Retain the returned `code` with the coordinates. The JavaScript API does not accept the string `'auto'`; that is a CLI argument only.

## 3. Convert WGS 84 to UTM and back

```js
import { toUtm, fromUtm } from '@akal-labs/morocco-crs';

const utm = toUtm(-6, 33.5); // 30N (EPSG:32630)
const wgs84 = fromUtm(utm.easting, utm.northing, utm.zone);
console.log(utm.easting, utm.northing, utm.code);
console.log(wgs84.lon, wgs84.lat);
```

Use only WGS 84 UTM northern zones 28N, 29N and 30N. Supply the source UTM `zone` as a number (`28`, `29`, or `30`) when converting UTM back. It is not a Lambert zone or an EPSG code.

## 4. Parse and format degrees, minutes and seconds (DMS)

```js
import { parseDms, formatPosition } from '@akal-labs/morocco-crs';

const lon = parseDms('5 24 0 W', 'lon'); // -5.4
const lat = parseDms('33 18 0 N', 'lat'); // 33.3
console.log(formatPosition({ lon, lat })); // 33°18'00.00"N 5°24'00.00"W
```

Parse each angle separately; use the `lon` or `lat` axis to validate it. W or French O means west (negative longitude). Do not combine a minus sign with a hemisphere letter. The formatted text is latitude first, even though conversion functions take longitude first.

## 5. Convert geographic Merchich and WGS 84

```js
import { merchichToWgs84, wgs84ToMerchich } from '@akal-labs/morocco-crs';

const gps = merchichToWgs84(-5.4, 33.3); // input: EPSG:4261, decimal degrees
const merchich = wgs84ToMerchich(gps.lon, gps.lat);
console.log(gps.lon, gps.lat, gps.warnings);
console.log(merchich.lon, merchich.lat);
```

Geographic Merchich is not Lambert and does not take a zone; it shares the Merchich datum but uses angles, not metres.

## Axes, units and zone checklist

- Geographic calls take **longitude, latitude**, both signed decimal degrees. A Google Maps query, for example, usually displays latitude before longitude; build that output explicitly as `${r.lat},${r.lon}`. Do not infer this API's argument order from an EPSG axis definition.
- Projected calls take **easting, northing** in metres. Lambert results use `x`, `y`; UTM results use `easting`, `northing`. Parse input strings to numbers before calling the conversion API.
- Lambert identifiers: `1`/`'I'`/`'EPSG:26191'` (Nord Maroc), `2`/`'II'`/`'EPSG:26192'` (Sud Maroc), `3`/`'III'`/`'EPSG:26194'` (Sahara Nord), `4`/`'IV'`/`'EPSG:26195'` (Sahara Sud). `EPSG:26193` is deprecated and unsupported; do not silently substitute another code.
- For Lambert or geographic Merchich conversions, preserve `warnings` and respect `outsideExtent`. `accuracyM` is nominal EPSG:1166 metadata, not achieved field accuracy; `accuracyGuaranteed` is always `false`. The library is 2D and the bounds check is rectangular, not a territorial boundary.
- Handle invalid inputs via `GeodesyError.code` (`INVALID_INPUT`, `OUTSIDE_MOROCCO`, `UNKNOWN_ZONE`, `INVALID_DMS`), rather than matching the message text.

Use the [TypeScript declarations](src/index.d.ts) for the complete public API. There is no required third-party dependency: `register(proj4)` is only for callers who already use their own proj4 instance.
