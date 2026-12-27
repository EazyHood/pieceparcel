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

Before cutting, give this physical lot a short unique mark with no personal names. Write it on the remnants, every cutting and assembly sheet, bag label and offcut label. Check both the lot mark and plan code before passing anything along. Repeated plans share a code. Different physical batches should have different lot marks.

| Exchange | Meaning |
|---|---|
| `pieceparcel-packet/1` | A JSON worksheet, blocks, cut rectangles, retained areas, bag assignments and recorded progress |
| `square-pattern/1` | A JSON square grid of A, B and C roles, independent of print and stock |
| `id,role,width_cm,height_cm,print` | Stock CSV. For inches use `width_in,height_in`. A print is 1–9. Each code is F1 through F96 and appears once per group |
| `batch,bag,slot,role,fabric,left_cm,top_cm,cut_cm` | Exact cutting labels. The letter is the grid row, the digit its column |
| `group,original,part,id,role,left_cm,top_cm,width_cm,height_cm,print` | Offcut CSV with coordinates on the original remnant. Open one group at a time using Files → Load a fabric list |

CSV uses unquoted fields and a decimal point. Both stock dimensions must use the unit in the header. Convert the values when changing units. The stock and offcut formats can come back in. Keep the offcut CSV alongside the original packet to preserve the parent coordinates. Label the physical leftovers before changing IDs.

## Hand the offcuts to another team

1. **Download both files from one plan.** Save the JSON packet and use **Files → Export planned offcuts**. Keep the unsorted original CSV. The first line begins with `group,original,part`. The stock list and the cutting coordinates are different exports.
2. **Check the packet first.** Choose the JSON in Parcel Check. The first verdict covers the recorded cuts and bags. Choose **Compare offcuts** and then the CSV. A match checks each original piece, strip number, destination label, role, print, size and upper-left coordinate. CSV row order is irrelevant. Duplicate areas on one source are rejected even across groups.
3. **Handle a mismatch.** Set the pieces aside. Look at the flagged rows, check the physical lot and export again from the right plan. In **Try a shifted CSV row**, F3's second offcut moves from 53.34 to 59.69 cm across. Its area is unchanged. It now shares 6.35 × 8.89 cm with F3's first strip. Hatching shows the 56.4515 cm² overlap. **See the original coordinates** reloads the unmodified example. User files are never repaired or overwritten.
4. **Print one group at a time.** In the matching example, **F3 · R2 → G1 · F2** means the second leftover of the old F3 becomes F2 in group 1. F4 stays whole, labeled G1 · F3. The five pieces total 1059.6753 cm². Each 8-up label sheet uses centimetres with width before height, then right and down arrows from the original top left. Use A4 or US Letter in portrait at 100% with browser headers off. Mark each tag with a unique physical lot and tick the box after measuring. Never measure off the diagram.
5. **Transfer after packing.** The checker marks provisional labels and holds back its five-column stock export until every planned bag is recorded as packed. This can be fewer bags than the original target. One file per group of up to 96 pieces uses new fabric codes. Each group restarts at F1. Keep the group, the original files and your physical lot together. Once a group has been used, note it on your copy so another team will not use it again.

A completed sample is available from **Try five kits → Compare offcuts → Try matching list → Open a separate sample with 5 of 5 packed**. Both examples are simulations. The separate 5/5 packet and the 2/5 one share the same geometry and therefore the same short mark. The mark cannot distinguish two real lots or authenticate a sender.

**Ask from either end.** With Halo on the example cutting table, ask Shuttle “Where does F3 R2 go?” and “Where is G1 F2 from?” The same planned square is 21″ across and 7″ down. G1 on its own can be a grid slot. Include both codes when tracing labels. The assistant reads the active table, even if you checked a different packet elsewhere. Match the printed mark and the real job.

**Two different levels of checking.** The cutting table can import the original ten-column CSV directly. It checks the rows for internal conflicts and asks before replacing stock. A CSV alone cannot identify a missing row, an otherwise valid shift, the exact outline of its former sheet or the progress log. Do the two-file check first. The checker handles up to 288 rows over G1, G2 and G3. Files use plain, unquoted columns, decimal points and whole multiples of 0.00005 cm. The limits are 1 MB for a packet and 32,000 characters for the CSV.

On Windows, extract the kit and run `INICIAR.cmd` with Node.js 22.16 or later. It verifies the inventory and serves a temporary copy. Use the address shown in the terminal in one tab, close that tab when finished, type `q` and press Enter.

**Sharing a computer.** Export the packet before changing shifts. Close your tab. A worksheet saved in this browser remains here. To leave an empty table, keep a copy of the packet and confirm **Files → New batch**. Replacing a worksheet or inventory clears the chat, draft and model key from this tab and brings back Weft. The clear-chat button resets a connected model without touching the worksheet. An external provider can receive previous context, instructions, messages and tool results including measurements. Clearing local history cannot erase data already sent. Use separate browser profiles if people must keep their worksheets private.

Share the included `pieceparcel-check.html` with the next team or build a separate checker with `node tools/portable-check.mjs another-copy.html` using a fresh filename. It includes English and Spanish, practice downloads and the font licenses. It opens without a server and keeps no working copy on refresh. Its report distinguishes the packet result, the CSV result and the packing record.

## Independent checking

[parcel-check.mjs](../docs/parcel-check.mjs) can be copied with its MIT license. It has no imports.

```js
import {verify, compareRemnants} from './parcel-check.mjs';
const packet = JSON.parse(textFromFile);
const report = verify(packet);
const receipt = compareRemnants(packet, csvText);
console.log(report.batch, report.kits, report.pieces, receipt.groups, receipt.finished);
```

The verifier rejects out-of-bounds rectangles, overlaps, gaps, mismatched roles, double assignments, incomplete kit yields, impossible recorded progress and other inconsistencies. It checks the geometry of the supplied layout. The editor also requires its own canonical cutting path to resume that layout. Reordering cuts may therefore pass geometry checks and still stop an import. The printed batch mark is a short visual aid. It provides no authentication. Confirm the actual pieces before combining records.

When files diverge, both must describe the identical recipe and each must be locked to offer a merge. The operator compares the difference before choosing. If someone deliberately corrected a mistaken check mark, a union would reinstate it. Do not combine such logs.
