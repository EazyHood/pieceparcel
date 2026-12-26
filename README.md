# PieceParcel

**One square decides whether five volunteers can each take a sewing kit home.** PieceParcel turns measured remnants into cut sheets, labeled bags and an independently checkable handoff. Every square has an address on a piece of fabric and a destination in a bag.

[Open the cutting table](https://eazyhood.github.io/pieceparcel/?lang=en) · [Abrir en español](https://eazyhood.github.io/pieceparcel/?lang=es) · [Check a packet](https://eazyhood.github.io/pieceparcel/check.html) · [Try the patterns](https://eazyhood.github.io/pieceparcel/selvedge/) · [Run network checks](https://eazyhood.github.io/pieceparcel/network.html)

![The Bloom sample on a ruled mat, with four complete kits and a shortage of four B squares](guide/table.jpg)

## Try it with the example

Open in a fresh browser profile, or use **Files → Restore the example** after saving any current work. The example is synthetic.

1. Select the center of Bloom. C3 needs a B square. F4 is 15″ long but only 3¼″ wide. A 3½″ cut won't fit.
2. Ask Shuttle **“Why are we one bag short?”**. Open **How I checked**. The cutting desk reads the same plan you can edit on screen.
3. Choose **Review Halo**. Only the center changes, from B to A. Decline to keep four kits, or save to get five 15″ finished blocks. **Undo** restores the original draft. To keep the pattern and finished size, bring one usable 14″ × 3½″ B strip instead.
4. In **Cut sheets**, read the instructions and check all dimensions before locking. F1 supplies 24 squares, F2 supplies 21, F3 supplies 20 and F5 supplies 60. Keep F4 whole. Each map gives both bag and grid position.
5. In **Pack kits**, select **Bag 03**. Match the 25 squares against the four sources below. A real workshop records each sheet only after cutting it and confirms each source count before packing. The assistant cannot mark physical work.
6. Save the packet. The next shift can inspect it without replacing its own worksheet. In [Parcel Check](https://eazyhood.github.io/pieceparcel/check.html), compare **Try five kits** with **Try an overlap**. Both examples contain 125 squares. Only one occupies valid, disjoint parts of the fabric.

![The third bag with 6 F1, 3 F2, 4 F3 and 12 F5 pieces](guide/bag-three.jpg)

**Try a second network.** Ask **“Ask Selvedge for wheel 2.”** Check the exact outgoing request. Allowing the public recipe never saves a pattern. The table separately previews the verified layout for you to accept or reject. The [network guide](guide/NETWORK.md) covers the two origins, portable HOCON, provider choices and tests.

## Use it in a workshop

- Press and measure flat rectangles of **usable** fabric. Exclude selvages, holes, damaged sections and any trim allowance. Mark them with the on-screen F numbers. Group interchangeable prints as A, B and C. The previews are illustrative.
- Choose a 3×3 through 7×7 block, one common square cut from 1½″ through 10″, up to 24 kits and 96 rectangles. One kit makes **one block**. Each edge includes a ¼″ seam. Test a seam and check your group's size and fabric requirements. The printed drawings are guides. Cut with a ruler.
- Use **Files** to import the [stock CSV](docs/examples/workshop.csv) or a pattern from Selvedge. Download [sample coordinates](docs/examples/labels.csv), a [sample handoff](docs/examples/five-kits.json) or [offcuts](docs/examples/offcuts.csv). Once all bags are packed, carry leftovers into another batch. Never record a cut just to try a new design.
- The browser keeps one current worksheet per origin. Clearing site data can remove it. Download a packet before switching devices. Compare diverging logs and combine them only after checking the physical batch. Correcting a mark cannot restore fabric. Draft undo is tab-local and stops at a lock, replacement packet or new batch.

[Workshop notes and format](guide/WORKSHOP.md) · [Guía en español](guide/TALLER.md)

## Run from a checkout

Use Node.js 24.16 or newer in a current browser. No packages, account, key or remote model are needed to run the table or the checks.

```sh
node tools/offline.mjs
```

Visit [127.0.0.1:5485/pieceparcel/](http://127.0.0.1:5485/pieceparcel/). The offline command starts two read-only loopback servers. The partner files are on port 5486. Ctrl+C stops both. To try the public partner instead, run `node tools/serve.mjs`. A static HTTPS site can serve `docs/` directly. Keep hidden discovery files and the runtime. JavaScript modules need HTTP or HTTPS.

```sh
node tools/check.mjs
node tools/verify.mjs docs/examples/five-kits.json
```

The first command checks file references, upstream runtime hashes, network definitions, training and sample reproducibility, and the tests. The second checks one packet using a separate geometry verifier. See [what the checks cover](guide/NETWORK.md#verification). The optional development packages in `package-lock.json` are only for regenerating local font and print assets.

## Why this workflow

[Carquinez Strait Stitchers](https://cssquilter.org/community-outreach/) lists sizes for donated scraps and invites volunteers to take kits home to sew. [Sew4Service](https://www.sew4service.org/patterns) publishes projects for volunteers. A [Project Linus UK scrap quilt guide](https://projectlinusuk.org.uk/tag/scrap-quilts/) illustrates why cutting dimensions and seam allowance must agree. Those public descriptions informed the workflow. These groups have not endorsed or tested PieceParcel. The worked example demonstrates a calculation and handoff, with no claim of measured savings or adoption.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). Development included AI-assisted code, design, tests and writing. The tabletop image was generated with OpenAI image generation. The nine print designs and four seam maps are procedural. [Credits, provenance and reuse](guide/CREDITS.md) · [MIT license for original code](LICENSE)
