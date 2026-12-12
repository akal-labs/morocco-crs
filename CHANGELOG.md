# Changelog

## 0.1.0 — local candidate, unreleased

- JavaScript API, TypeScript declarations and CLI for Merchich Lambert, geographic Merchich, WGS 84, UTM and DMS.
- Added a local example and a frozen PROJ replay with synthetic inputs, plus Node LTS CI.
- Retained the nominal EPSG metadata but `precisionGarantie` now always returns `false`; the project does not establish field accuracy.
- Build the offline browser demonstration locally; the generated bundle is not tracked.
