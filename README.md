# PieceParcel

**One square decides whether five volunteers can each take a sewing kit home.** PieceParcel turns measured remnants into cut sheets, labeled bags and an independently checkable handoff. Every square has an address on a piece of fabric and a destination in a bag.

[Open the cutting table](https://eazyhood.github.io/pieceparcel/?lang=en) · [Abrir en español](https://eazyhood.github.io/pieceparcel/?lang=es) · [Check a packet](https://eazyhood.github.io/pieceparcel/check.html) · [Try the patterns](https://eazyhood.github.io/pieceparcel/selvedge/) · [Run network checks](https://eazyhood.github.io/pieceparcel/network.html)

![The Bloom sample on a ruled mat, with four complete kits and a shortage of four B squares](guide/table.jpg)

### New in 1.1 · Who gets the leftovers?

Two strips can cover the same cloth even when their combined area looks right. In **Parcel Check → Try a shifted CSV row**, follow the hatched 56.4515 cm² back to rows 2 and 3. Restore the example's coordinates to trace one offcut into the next batch. With Halo on the five-kit workshop table, ask Shuttle **“Where does F3 R2 go?”** and then **“Where does G1 F2 come from?”**. Both trace the same piece. Print its group of labels in the checker. The checker can export new stock once all planned bags are recorded as packed.

[Check a packet and a list](guide/WORKSHOP.md#hand-the-offcuts-to-another-team) · [Pasar los sobrantes](guide/TALLER.md#pasar-los-sobrantes-a-otra-mesa) · [Matching list](docs/examples/offcuts.csv) · [Separate completed example](docs/examples/packed-example.json)

This guide describes the source in this checkout. If the hosted copy differs, use the local instructions below.

## Try it with the example

Open in a fresh browser profile, or use **Files → Restore the example** after saving any current work. The example is synthetic.

1. Select the center of Bloom. C3 needs a B square. F4 is 15″ long but only 3¼″ wide. A 3½″ cut won't fit.
2. Ask Shuttle **“Why are we one bag short?”**. Open **How I checked**. The cutting desk reads the same plan you can edit on screen.
3. Choose **Review Halo**. Only the center changes, from B to A. Decline to keep four kits, or save to get five 15″ finished blocks. **Undo** restores the original draft. To keep the pattern and finished size, bring one usable 14″ × 3½″ B strip instead.
4. In **Cut sheets**, read the instructions and check all dimensions before locking. F1 supplies 24 squares, F2 supplies 21, F3 supplies 20 and F5 supplies 60. Keep F4 whole. Each map gives both bag and grid position.
5. In **Pack kits**, select **Bag 03**. Match the 25 squares against the four sources below. A real workshop records each sheet only after cutting it and confirms each source count before packing. The assistant cannot mark physical work.
6. Save the packet. The next shift can inspect it without replacing its own worksheet. In [Parcel Check](https://eazyhood.github.io/pieceparcel/check.html), compare **Try five kits** with **Try an overlap**. Both examples contain 125 squares. Only one occupies valid, disjoint parts of the fabric.

![The third bag with 6 F1, 3 F2, 4 F3 and 12 F5 pieces](guide/bag-three.jpg)

**Try a second network.** Type **“Ask Selvedge for wheel 2.”** Check the exact outgoing request. Allowing the public recipe never saves a pattern. The table separately previews the verified layout for you to accept or reject. The [network guide](guide/NETWORK.md) covers the two origins, portable HOCON, provider choices and tests.

## See a wheel before considering a change

In **Design**, try these prompts with the built-in assistant. No account or API key is needed.

| Ask Shuttle | What happens |
| --- | --- |
| What is Selvedge? | Explains the six quilt patterns. No partner request. |
| Show wheel 2 from Selvedge. | Shows a permission dialog. After approval, compare the miniature and the kit counts. This turn has no save option. |
| Ask Selvedge for wheel 2. | After permission, the table offers a separate review. Check the grid and counts before deciding whether to save. |

After previewing 2, choose **Preview wheel 3** to see another option, or **Review wheel 2** to consider the one you saw. The previews cycle back to 1 after 6. You can type **Review wheel 2** to return to an earlier number. A new worksheet resets the suggestion. File access is explained in the dialog. For a fully local session start with `node tools/offline.mjs` and use Weft.

This behavior is in the 1.1.1 source. Earlier walkthroughs may show a single Selvedge suggestion.

## Use it in a workshop

- Press and measure flat rectangles of **usable** fabric. Exclude selvages, holes, damaged sections and any trim allowance. Mark them with the on-screen F numbers. Group interchangeable prints as A, B and C. The previews are illustrative.
- Choose a 3×3 through 7×7 block, one common square cut from 1½″ through 10″, up to 24 kits and 96 rectangles. One kit makes **one block**. Each edge includes a ¼″ seam. Test a seam and check your group's size and fabric requirements. The printed drawings are guides. Cut with a ruler.
- Use **Files** to import the [stock CSV](docs/examples/workshop.csv) or a pattern from Selvedge. Download [sample coordinates](docs/examples/labels.csv), a [sample handoff](docs/examples/five-kits.json) or [offcuts](docs/examples/offcuts.csv). Once all bags are packed, carry leftovers into another batch. Never record a cut just to try a new design.
- The browser keeps one current worksheet per origin. Clearing site data can remove it. Download a packet before switching devices. Compare diverging logs and combine them only after checking the physical batch. Correcting a mark cannot restore fabric. Draft undo is tab-local and stops at a lock, replacement packet or new batch.

[Workshop notes and format](guide/WORKSHOP.md) · [Guía en español](guide/TALLER.md)

## Run from a checkout

In the Windows ZIP, start with `INICIAR.cmd` to check the inventory, or open the included `pieceparcel-check.html` directly for verification only. Close your tab when done. Type `q` then Enter to stop the launcher. The commands below are for the source tree.

Use Node.js 22.16 or newer (tested on 24.16) and a current browser. No packages, account, key or remote model are needed to run the table or the checks.

```sh
node tools/offline.mjs
```

Visit [127.0.0.1:5485/pieceparcel/](http://127.0.0.1:5485/pieceparcel/). The offline command starts two read-only loopback servers. The partner files are on port 5486. Ctrl+C stops both. To try the public partner instead, run `node tools/serve.mjs`. A static HTTPS site can serve `docs/` directly. Keep hidden discovery files and the runtime. JavaScript modules need HTTP or HTTPS.

```sh
node tools/check.mjs
node tools/verify.mjs docs/examples/five-kits.json docs/examples/offcuts.csv
node tools/portable-check.mjs my-copy.html
```

The first command checks file references, upstream runtime hashes, network definitions, training and sample reproducibility, and the tests. The second checks the packet and list together using the separate geometry verifier. Omit the CSV to check just the packet. The third writes a single portable checker, `my-copy.html`. Open this file directly, without a server or an account. Pass a new filename ending in `.html` to create another copy. See [what the checks cover](guide/NETWORK.md#verification). The optional development packages in `package-lock.json` are only for regenerating local font and print assets.

## Why this workflow

[Carquinez Strait Stitchers](https://cssquilter.org/community-outreach/) lists sizes for donated scraps and invites volunteers to take kits home to sew. [Sew4Service](https://www.sew4service.org/patterns) publishes projects for volunteers. A [Project Linus UK scrap quilt guide](https://projectlinusuk.org.uk/tag/scrap-quilts/) illustrates why cutting dimensions and seam allowance must agree. Those public descriptions informed the workflow. These groups have not endorsed or tested PieceParcel. The worked example demonstrates a calculation and handoff, with no claim of measured savings or adoption.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). Development included AI-assisted code, design, tests and writing. The tabletop image was generated with OpenAI image generation. The nine print designs and four seam maps are procedural. [Credits, provenance and reuse](guide/CREDITS.md) · [MIT license for original code](LICENSE)

## Distribution notices

[Download the local license texts](docs/notices.txt). This file collects the original project license, the Agentic Web browser runtime terms, MIT notices for JSON-Patch and js-sha256, and the font licenses. The **Licenses (TXT)** link in the app saves a copy without leaving the current page.
