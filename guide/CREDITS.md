# Credits and scope

This workshop, examples, geometry verifier, site actions, two networks, training phrases, nine small print designs, pattern generator and browser interface were developed for PieceParcel. The [MIT license](../LICENSE) applies to the original code. Please preserve third-party notices when copying the site.

## External components

- [Cognizant AI Labs, Agentic Web](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website), Apache 2.0. The original [browser runtime and provenance](../docs/runtime/README.md), [license](../docs/runtime/LICENSE.txt), generated bridge HTML, agent network build scripts and authoring guidance come from the sponsor's agentify-website skill. The runtime is copied intact. The source HOCON adapts the sponsor's example grounding instructions to the cutting table. The project adds its own domain-specific agents, tools, inference adapters, recipe and revision enforcement. Local checks compare the bundled runtime with a list of original file digests.
- [DM Sans](https://fontsource.org/fonts/dm-sans), [Fraunces](https://fontsource.org/fonts/fraunces) and [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) are self-hosted Latin WOFF2 files from Fontsource 6.0.0. Each has its own OFL 1.1 notice in [art](../docs/art/).
- The development-only package [@napi-rs/canvas](https://www.npmjs.com/package/@napi-rs/canvas) rasterizes procedural prints and fabric lighting. See [the locked versions](../package-lock.json). No external fonts or analytics are fetched by the cutting table.

The portable checker is built from the separate verifier and selected interface modules. It embeds the three original font notices, the MIT license, images and practice files. It contains neither the sponsor runtime nor the assistant. Regenerate it with `node tools/portable-check.mjs my-copy.html`. Choose a new filename so the existing copy stays intact.

## Art, code and data

OpenAI Codex assisted with development, testing, writing and review. OpenAI image generation produced the tabletop with the mat and sewing tools. The generated background is included as [table.webp](../docs/art/table.webp). The block itself is assembled at runtime from the actual bag layout. No third-party quilt photos or participant records were used. All examples, training inputs, test prompts and demonstration progress marks are synthetic. They do not describe a customer or an actual donation.

The generator starts from a fixed seed. To regenerate the prints or refresh the licensed font files on a development machine, run these commands. The resulting WebP encoding can vary across platforms. The included files are ready to use.

```sh
npm ci --ignore-scripts
node tools/fonts.mjs
node tools/prints.mjs
node tools/train.mjs
node tools/examples.mjs
node tools/check.mjs
```

The workshop sources linked in the [README](../README.md) document real practices and constraints. The example inventory, bag plans and sample dimensions were devised independently. No group, equipment vendor or model provider is represented as a sponsor of PieceParcel.

## Distribution notices

[Download the local license texts](../docs/notices.txt). This file collects the original project license, the Agentic Web browser runtime terms, MIT notices for JSON-Patch and js-sha256, and the font licenses. The **Licenses (TXT)** link in the app saves a copy without leaving the current page.
