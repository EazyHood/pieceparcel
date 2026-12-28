# Shuttle and Selvedge

[Public manifest](https://eazyhood.github.io/pieceparcel/agent-manifest.json) · [Source network](../docs/pieceparcel.hocon) · [Resolved network](../docs/pieceparcel.network.json) · [Browser checks](https://eazyhood.github.io/pieceparcel/network.html) · [Agentic Web specification at the start](https://github.com/cognizant-ai-labs/agentic-web/blob/e4a8727d5c6807233b8976f28494bbdac7bc1c6e/docs/worldwide_agentic_web_mvp_spec.md)

## Ask one question and check the route

Run the workshop on HTTPS or start the offline pair with `node tools/offline.mjs`. A fresh profile opens a synthetic inventory. Open **How I checked** on a reply to see the agents and tools that finished, including elapsed time. Change the goal by hand and ask again. Each turn reads the current revision. The editor also works if the assistant fails to start.

| Try in a fresh example | Route | What to check |
|---|---|---|
| Why are we one bag short? | shuttle → cutting_desk → website_explore | Four B squares short. Three distinct remedies |
| How many kits without F3? | shuttle → cutting_desk → website_explore | Zero, with no change to the stock |
| How many 3-inch squares fit on F4? | shuttle → website_locate | Five across, one down. The current cut is still 3½″ |
| Trace the center of bag 3 | shuttle → website_locate | C3 points to F3 in Bloom |
| Use Halo for this batch. | shuttle → steward → website_preview → website_apply | A browser-owned dialog shows C3, the new total, the exact operation and the origin. Try declining, then ask again and approve |
| After applying Halo, ask “Where does F3 R2 go?” or “Where is G1 F2 from?” | shuttle → website_locate | Both identify IWL-FDV and the same 3½″ square, 21″ across and 7″ down. No write or contact |
| What is Selvedge? | local explanation | No permission dialog |
| Show wheel 2 from Selvedge. | shuttle → remote wheel → orbit_writer | Permission to use the recipe, then a local preview |
| Ask Selvedge for wheel 2. | shuttle → remote wheel → orbit_writer, then steward | Two separate choices, first about contact and later about saving |
| Order fabric from a shop. | shuttle → cutting_desk → website_inspect | No order or external contact is possible |

## Check the boundary between a question, a preview and an edit

A [small parser](../docs/network/selvedge.js) reads each wheel request before the model runs. An explicit request needs one number from 1 through 6. An explanation, a withdrawal or an ambiguous number ends here. This is a limited English and Spanish grammar. Unsupported phrasing may need to be reworded. It does not grant permission to read or save anything.

A direct preview and an edit request both ask for permission to use Selvedge. The first approved use loads the partner manifest, network and link metadata. Within this session the runtime can reuse the verified recipe. It still asks again, and the public request must match the number. Preview output is computed against the current sheet. A preview cannot open the save dialog. A new edit request needs its own approval to apply the checked pattern.

Run `node --test test/choices.test.mjs` with Node.js 22.16 or later. Two simulated origins exercise the shipped session, including repeated reads and a scripted provider that proposes the wrong wheel. The test does not contact a live provider.

## Public data, local execution

PieceParcel ships Cognizant's reference browser runtime, its license and published network files. The [table adapter](../docs/network/session.js) uses the runtime's validation, routing, budgets, tool calls, context handling, consent and peer registry. Its browser model adapter implements the completion and tool-call interface. There is no inference proxy, hidden publisher credential or hosted MCP service.

The top network has three task agents. Shuttle routes requests. The cutting desk compares arrangements and explains the constraint. The steward turns an explicit change into a fresh preview and a one-use approval. They share the same worksheet and calculations as the editor.

| Page capability | Owner | Effect and boundary |
|---|---|---|
| `inspect` | [facts](../docs/network/facts.js) | Read current counts, dimensions, seam, sewing order, capabilities and progress |
| `explore` | [planner](../docs/loom/planner.js) | Read only. Compare a target, cut, pattern or remnant change. Calculate shortages and alternatives |
| `locate` | [station](../docs/loom/station.js) | Read a bag, a lettered position, a fabric, cutting sequence or planned leftover. Match an old fabric and part to a new group and fabric, in either direction |
| `measure` | [facts](../docs/network/facts.js) | Read only. Compute from the caller's three supplied measurements |
| `preview` | [desk](../docs/site-actions.js) | Read only. Stage a proposal in memory for the current turn |
| `apply` | [desk](../docs/site-actions.js) | Classified irreversible for consent. Only the exact approved proposal can enter the local sheet. Draft history provides undo until locking or replacing |

The site never grants a model control of physical check marks, printing, downloads, a shopping cart, arbitrary URLs or a messaging service. A preview reference alone cannot save an operation. An approved reference is single-use and belongs to this turn, revision, origin and measurement unit. A dirty form or a change from a different tab invalidates it. A lock blocks changes to the recipe. Current browsers provide Web Locks for coordinating tabs. Transfer across devices uses explicit packet files.

## Two origins

The remote reference is `https://raw.githubusercontent.com/EazyHood/pieceparcel/main/docs/selvedge/selvedge`. It resolves by reading the [partner manifest](https://raw.githubusercontent.com/EazyHood/pieceparcel/main/docs/selvedge/agent-manifest.json), the exact network it names and its link metadata. The final path segment is a network name. Use the manifest URL to read the files. Both networks are published by the same author on different origins. The [visual pattern studio](https://eazyhood.github.io/pieceparcel/selvedge/) uses the recipe locally too.

1. Request wheel 2. Decline. The table can continue immediately and makes no request to the partner host.
2. Ask again. The permission dialog shows the full canonical request `Draft wheel 2.` and names the partner host. If allowed, the browser reads public files without cookies, authorization or a request body. As with a normal file visit the host can see connection metadata. The partner agent runs **on the visitor's device** using the caller's inference policy. It receives only that one instruction, with no private fields, history or stock. A cached partner still needs permission on each new request.
3. The writer expands six seeds into four positions each. C3 stays fixed. The browser checks the returned grid against the recipe, counts and exact requested number. Only validated rows may reach the table. For an edit request, a separate review shows the proposed edit. Decline to leave the table unchanged.
4. The optional [action bridge](../docs/bridge/bridge-actions.js) exports only isolated rectangle measurement to explicitly allowed callers at `https://eazyhood.github.io` and the local test origin `http://127.0.0.1:5486`. Other origins can read the public definitions, but the bridge offers them no action. The worksheet is never shared through it.

## Inference choices

**Weft** is the default on this page. The manifest's `llm_router.browser_default` describes the adapter. The standard HTTPS route and model are available for portable clients that use their own key. Weft uses 494 authored training phrases across 20 intents, character and word TF-IDF features, nearest-example scoring and a constrained bilingual decoder. It runs in the browser. The registered tools produce the facts and calculations. The model has no free-form general knowledge. Use one change per request and name the cut unit. If a question is ambiguous, inspect the preview or enter it directly. The selector and grammar can misinterpret unfamiliar phrasing.

**Optional external route.** Open AI model settings, choose OpenAI or OpenRouter and enter a compatible model and your own key. The provider receives new messages, agent instructions, conversational context and tool results, which may include fabric dimensions. A clear provider response and the authoritative tool results are shown separately. The provider may charge for use and must support browser CORS and streaming tool calls. This interface accepts OpenAI API keys starting with `sk-` and [OpenRouter API keys](https://openrouter.ai/docs/api/reference/authentication) starting with `sk-or-`. A format check can catch some mistaken pastes. It cannot authenticate the key. Switching providers clears the field. Re-selecting the current provider preserves the unsaved key and model. Only the explicit save accepts the choice. The key stays in memory for this tab and goes only to the selected provider as authorization. Clear local chat, remove the key, or reload to return to Weft. Opening another packet, applying a replacement inventory, starting a batch, restoring the example, reusing leftovers or detecting an external worksheet update also resets the draft, chat and provider for this tab. This cannot undo an earlier request or delete a provider’s records. Export the worksheet before handing over a shared device and close your tab. Do not type keys or personal details in chat.

**Optional local route.** On a loopback installation, choose a local Ollama model that supports [structured output](https://docs.ollama.com/capabilities/structured-outputs). The local service at `127.0.0.1:11434` gets the current question to classify, without the worksheet or history. The local decoder extracts the measurements and handles tools. This was exercised with `qwen3:4b-instruct-2507-q4_K_M` on Edge. It requires an existing installation that allows the local origin.

## Verification

Run from the root with Node.js 24.16.0.

```sh
node tools/check.mjs
node --test --test-concurrency=1 "test/*.test.mjs"
node tools/evaluate.mjs
node tools/verify.mjs docs/examples/five-kits.json docs/examples/offcuts.csv
```

- The sample packet returns batch `IWL-FDV`, 5 kits, 125 squares, 2 bags marked packed and 5 sheet records. These are simulated progress marks.
- The classifier's highest-ranked category matched 69/80 and 32/40 before grammar rules. The complete decoder routes 80/80 and 40/40 on those regression sets, with four requests for clarification. Those examples informed decoder repairs. These results describe specific tests, with no estimate of accuracy in the field.
- Network tests include both languages, consent refusal, revision changes, wrong schemas, cycle and origin checks, a hostile router override, provider cancellation and a simulated credential echo. HTTP provider tests use a stand-in responder in Node. No real paid cloud key is needed. See [the tests](../test/network.test.mjs).
- **Network checks** on the site runs the imported runtime functions against the published local definitions and isolated counterexamples. These exercise specific guards. They do not score the contest or test a live external endpoint.
- The first release was exercised in Edge on Windows, with separate loopback origins and local Ollama. The 1.1 work adds a two-file verifier, print layouts, a file-only build and form checks. The added browser checks used headless Chromium and simulated inputs. No volunteer study or physical sewing trial is claimed.

To rebuild the network files, use the [pinned sponsor skill](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website). With that repository alongside this one, run these checks from PieceParcel. Remove `--check` to generate fresh output after editing HOCON or the manifest.

```sh
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs docs/pieceparcel.hocon --manifest docs/agent-manifest.json --check
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs docs/selvedge/selvedge.hocon --manifest docs/selvedge/agent-manifest.json --runtime docs/runtime --check
```

The project deploys from `docs/` on the main branch. Preserve CORS access to the public definitions and allow embedding of the read-only action bridge. For another deployment, review the exact host allowlists, the absolute peer link, CSP and presentation links. The [upstream conformance guide](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/conformance) distinguishes file checks, scripted page checks and provider checks.
