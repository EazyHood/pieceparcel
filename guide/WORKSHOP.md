# From a remnant to a bag

A group can cut one set of identical-size squares, split them across households and keep a useful record of the remaining fabric. Assign a role by position, such as background, frame or accent. Every print assigned to a role must be acceptable wherever that letter occurs. Use different roles if two prints cannot be substituted.

## Worked sample

The requested 15″ finished block has five squares across. Each visible square is 3″. Add two ¼″ edges to get the 3½″ cut side. The pieced block before joining it to another block measures 15½″.

| Role | Usable squares | Bloom per kit | Bloom × 5 | Halo per kit | Halo × 5 |
|---|---:|---:|---:|---:|---:|
| A | 45 | 8 | 40 | 9 | 45 |
| B | 21 | 5 | 25 | 4 | 20 |
| C | 64 | 12 | 60 | 12 | 60 |

The Bloom pattern needs 25 B squares for five volunteers. F3 yields 21. F4 provides zero. Switching the center to A frees one B per block. All five Halo blocks fit, with one B and four C square positions of unused **capacity**. Actual offcuts are rectangles. They can include narrower strips that have area but no whole squares.

Choosing a 3¼″ square instead keeps Bloom and changes the finished size to 13¾″. Check the destination first. A group collecting 15″ blocks may have no use for a smaller one.

## The planner's guarantees

For a rectangle with usable dimensions `w × h` and cut side `u`, the grid holds `floor(w/u) × floor(h/u)` whole squares. Add the capacities within each role. For each role used, divide the available count by its squares per kit, rounding down. The smallest quotient is the maximum complete kit count in this model. The planner stops at the requested target.

For a fixed role and target, no set of k rectangles can beat the sum of the k largest capacities. The planner consumes the largest capacities until a final rectangle covers the remainder. It uses the smallest sufficient last rectangle. This reaches the minimum number of touched rectangles. Each selected rectangle compares four straight-strip layouts, transposing the cutting order and trying two ways to preserve the unused edges. Largest contiguous leftover comes first among those variants. A global optimum for every possible offcut shape is outside this claim.

Cut-size alternatives search a monotone grid in sixteenths of an inch or tenths of a centimeter. Measurements use integer half-micrometre ticks. One inch is 50,800 ticks. One centimeter is 20,000 ticks. Where inch display would require rounding, retain the exact centimeter value. Every position starts at the **upper left of its own fabric**, x to the right, y down. Keep printed motifs upright. The layout assumes flat, axis-aligned rectangles, a common square size and zero kerf. It has no grain, shrinkage, motif matching, irregular edges, triangular piecing, batting or backing model.

## Files

| Exchange | Meaning |
|---|---|
| `pieceparcel-packet/1` | A JSON worksheet, blocks, cut rectangles, retained areas, bag assignments and recorded progress |
| `square-pattern/1` | A JSON square grid of A, B and C roles, independent of print and stock |
| `id,role,width_cm,height_cm,print` | Stock CSV. For inches use `width_in,height_in`. A print is 1–9. Each code is F1 through F96 and appears once per group |
| `batch,bag,slot,role,fabric,left_cm,top_cm,cut_cm` | Exact cutting labels. The letter is the grid row, the digit its column |
| `group,original,part,id,role,left_cm,top_cm,width_cm,height_cm,print` | Offcut CSV with coordinates on the original remnant. Open one group at a time using Files → Load a fabric list |

CSV uses unquoted fields and a decimal point. The stock and offcut formats can come back in. Keep the offcut CSV alongside the original packet to preserve the parent coordinates. Label the physical leftovers before changing IDs.

## Independent checking

[parcel-check.mjs](../docs/parcel-check.mjs) can be copied with its MIT license. It has no imports.

```js
import {verify} from './parcel-check.mjs';
const report = verify(JSON.parse(textFromFile));
console.log(report.batch, report.kits, report.pieces);
```

The verifier rejects out-of-bounds rectangles, overlaps, gaps, mismatched roles, double assignments, incomplete kit yields, impossible recorded progress and other inconsistencies. It checks the geometry of the supplied layout. The editor also requires its own canonical cutting path to resume that layout. Reordering cuts may therefore pass geometry checks and still stop an import. The printed batch mark is a short visual aid. It provides no authentication. Confirm the actual pieces before combining records.

When files diverge, both must describe the identical recipe and each must be locked to offer a merge. The operator compares the difference before choosing. If someone deliberately corrected a mistaken check mark, a union would reinstate it. Do not combine such logs.
