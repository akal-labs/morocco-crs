# Changelog

## 0.1.0 — local candidate, unreleased

- The public API, result keys, error codes and messages, CLI flags and output are all in English (for example `toWgs84`, `fromWgs84`, `GeodesyError`, `accuracyM`, `warnings`).
- Renamed the package to `@akal-labs/morocco-crs` and the CLI to `morocco-crs`.
- Documented five common tasks in `AGENTS.md`, added `llms.txt` and `llms-full.txt`, and expanded the TypeScript declarations.
- Replaced the projection dependency with a standalone JavaScript implementation. `register` still works with an optional, caller-supplied proj4 instance.
- JavaScript API, TypeScript declarations and CLI for Merchich Lambert, geographic Merchich, WGS 84, UTM and DMS.
- Added a local example and a frozen PROJ replay with synthetic inputs, plus Node LTS CI.
- Retained the nominal EPSG metadata but `accuracyGuaranteed` now always returns `false`; the project does not establish field accuracy.
- Build the offline browser demonstration locally; the generated bundle is not tracked.
