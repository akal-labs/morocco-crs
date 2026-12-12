# Frozen PROJ reference check

After `npm ci`, run `node bench/verifier-proj.mjs` (or `npm run bench`). The replay only reads the committed [fixture](../test/fixtures/cs2cs.json). It requires neither a PROJ installation nor network access, reports each maximum and exits nonzero for any non-finite or out-of-tolerance comparison.

## Where the points and outputs come from

The [generator](../scripts/generer-fixture.mjs) defines 30 synthetic WGS 84 inputs: six latitude/longitude intersections per Lambert zone, plus one pair at and immediately below each of the three automatic zone cutoffs. They were selected for this test; they are not observations, city coordinates, survey points or boundary data. They also cover UTM zones 28N, 29N and 30N. Expected Lambert zones follow the documented library convention.

The expected coordinates were generated with [`cs2cs`](https://proj.org/en/stable/apps/cs2cs.html) from PROJ 8.2.1, with output rounded to ten decimal places. Reverse comparisons take the **PROJ forward outputs** as their inputs, not outputs calculated by the library. The generator uses independent [explicit PROJ definitions](../scripts/cs2cs.mjs) based on EPSG:4261, 26191, 26192, 26194, 26195 and operation 1166. It sets the same three-parameter translation in all zones for the comparison instead of asking PROJ to choose an operation. No transformation grid is supplied or used. To regenerate deliberately with PROJ installed: `npm run fixture`. Review any diff before updating the fixture, especially with a different PROJ version.

## Acceptance thresholds

| Comparisons | Maximum allowed horizontal difference |
| --- | ---: |
| WGS 84 → Lambert, geographic Merchich or UTM | 1 mm |
| Lambert, geographic Merchich or UTM → WGS 84 | 0.1 mm |

Projected differences use the Euclidean distance in metres. Angular differences use a local ellipsoidal approximation on WGS 84 (also used as an approximation for the small differences in geographic Merchich). There are 180 comparisons, not 180 independent ground controls. The thresholds measure numerical agreement for the frozen sample with this model, not accuracy on the ground or behaviour when PROJ selects another operation.
