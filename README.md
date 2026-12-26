# mistral-vibe-provider

A complete Mistral provider for OpenCode, packaged as an OpenChamber extension. It supplies the key, registers every chat model Mistral serves, and routes spend to your Vibe allowance instead of your API credits.

## The problem it solves

A Mistral plan has two separate monthly allowances:

| Allowance | Size | What spends it |
|---|---|---|
| Vibe & Studio | **$150** | the official Vibe CLI, and requests carrying `metadata.call_source = "vibe_code"` |
| API credits | **$15** | every other call to `api.mistral.ai` |

Point your own tool at `api.mistral.ai` and every token chews through the small bucket. This extension adds the marker to every request, so the same usage lands on the large one.

## What it does

1. Signs you in: browser sign-in (PKCE) against `console.mistral.ai`, or paste an API key. Either path validates the key against `/v1/models` before storing it, so a refused key never leaves the panel claiming success.

2. Registers the provider: `vibe`, on Mistral's native protocol pointed straight at `api.mistral.ai`, with no proxy, no extra port and no translation layer.

3. Picks up a key change without a restart: the plugin reads the key on every provider rebuild and watches the key and settings files, reloading on change. Signing in or out takes effect on the next request.

4. Rewrites the request: one body field and one header.

   ```jsonc
   {
     "headers": { "user-agent": "mistral-client-python/Mistral-Vibe/3.1.5" },
     "body": { "metadata": { "call_source": "vibe_code" } }
   }
   ```

   OpenCode deep-merges provider `body` into every JSON request body after the protocol lowers it, and merges `headers` case-insensitively. That reaches the agent loop, title generation and compaction alike.

5. Registers each model once: chat models from `/v1/models` with aliases folded into their canonical entry (14 distinct models at the time of writing), the context window from `max_context_length`, thinking levels from `reasoning_efforts` as variants where the model accepts them, and prices from models.dev. The catalog is rebuilt at setup from `/v1/models`, so a new model appears without a release; `plugin/models.json` is only the fallback.

6. Proves the routing: the panel sends one tiny completion and reads both budget counters before and after. Whichever moved is the pool you are paying from.

7. Fills in the Usage list: the extension answers OpenChamber's quota-provider protocol, so `Vibe` and `API` rows with live dollar balances appear under Mistral Vibe Provider in Settings → Usage, independent of the built-in `mistral` provider, which owns its own row and its own credential.

## Why the header alone would not work

Tested against the wire directly, on a live account:

| Request | Result |
|---|---|
| `metadata: {call_source: "vibe_code"}` | 200 |
| no `metadata` | 200, but bills the API pool |
| `metadata` as a string | 422 |
| Vibe `User-Agent`, no `metadata` | 200, still the API pool |

The marker in the body is what moves money. The user agent is cosmetic: it makes the request look like the official client, which costs nothing to send.

## Install

Either path, then approve the capability dialog and enable Mistral Vibe Provider:

- From Git: Settings → Extensions → Add, paste the repository URL. This installs the pushed revision, so anything uncommitted in a working tree is not included.
- From a folder: the same dialog accepts a local path. The only way to run an unreleased working tree.

The dialog asks for three capabilities:

| Capability | What it grants |
|---|---|
| `service` | runs the local sign-in, key and budget process |
| `filesystem` | access to `~/.config/opencode/mistral-vibe-provider.json` |
| `opencodePlugin` | registers the `vibe` provider with OpenCode |

The `filesystem` grant is declared but not used yet: the service runs as a host process and reads and writes the settings file itself, and nothing in the panel calls the host's file API. Dropping it would be the tidier choice, but adding or removing a capability stops the extension loading until the new list is approved. That approval failure is silent: no error in the OpenCode log, and the provider simply is not there.

## The panel

| State | What it shows |
|---|---|
| signed out | a sign-in button, and a field to paste a key |
| signing in | the browser opens; the panel polls every two seconds until the sign-in is approved or expires |
| signed in | plan, both allowance bars, and a sign-out button |
| after a check | a verdict: Vibe, API, both pools, inconclusive, or an error |

The rail button draws the mark only, with no badge and no number. The balances live in the panel and in the Usage list.

## The billing check

A probe is capped at 8 generated tokens, so a single call moves the $150 pool by roughly `$0.000006`. That is below one rounding step of the percentage the API reports, so the check re-reads both pools with backoff (3 s, 6 s, 12 s) and reports in dollars:

```
Billed to the Vibe allowance
The Vibe allowance moved and the API credits did not, so this provider bills the plan.

Vibe used        $18.54 of $150.00
Vibe this call   moved
API this call    unchanged
API used         $0.97 of $15.00
This call        13 tokens · deepseek-v4-1-flash-1017
Latency          514 ms
```

The check runs as a job. The panel reaches the service through the host's proxy, which caps every request at 20 s (`GUEST_REQUEST_TIMEOUT_MS`) with no override, while the check can legitimately wait 21 s for lagging counters. `POST /verify` returns `202 { jobId }` in about 40 ms and the panel polls `/verify/result` every 1.5 s for up to two minutes, so the wait never lands on a host timeout after the probe has already been billed.

What it proves, and what it does not. The probe sets `metadata.call_source` itself, so a `vibe` verdict establishes that Mistral routes that marker to the Vibe allowance. It does not establish that this provider attaches the marker; that is the provider registration, visible as the `vibe/*` models in the picker. The two claims are different, and the panel says so instead of conflating them.

The counters can lag upstream, so a check that sees no movement reports inconclusive with the wait it allowed, never a pass.

## The key at rest

```
~/.config/opencode/mistral-vibe-key        0600, written by the service
~/.config/opencode/mistral-vibe-api-key    0600, optional, written by you
```

The plugin reads the canonical file, falling back to the user-managed one, so someone who prefers to write the key themselves is not forced through the panel. Resolution order is shared by both halves: settings `keyFile`, then the canonical file, then the user file. `/status` reports which one is in use.

The plugin hands OpenCode the key value, not a `{file:...}` reference, for a mechanical reason: OpenCode resolves `{file:}` only while loading config documents (`ConfigVariable.substitute`, called from the config loader). A provider registered at runtime through `ctx.provider.transform` never passes through that step, and the auth factory formats `Bearer ${apiKey}` from the string as given, so a reference there would be sent literally and every request would 401. The value stays out of `opencode.json` because the provider registry is in memory; nothing writes it to disk.

File permissions are the whole protection, and they stop at your user account. They keep other users and casual reads out. They do not stop a process running as you: an agent with a shell can `cat` the file, and no scheme that leaves the key readable by the extension can prevent that, because the extension has to read it to use it. If that matters, use a key scoped to one workspace with its own spending limit, and rotate it.

## How the provider is registered

The plugin declares `package: "@ai-sdk/mistral"` and lets the host resolve it, because the host keeps an alias table that maps each `@ai-sdk/*` name to a provider implementation bundled inside the app. So `@ai-sdk/mistral` becomes `@opencode/ai/providers/mistral` and nothing is installed at runtime.

Two nearby spellings look right and are not:

| Specifier | What the host does |
|---|---|
| `@ai-sdk/mistral` | resolves to the bundled implementation |
| `aisdk:@opencode/ai/providers/mistral` | not in the alias table; falls through to an npm install that fails with `Could not read package.json: ENOENT` under the home directory |
| `@opencode/ai/providers/mistral` | bundled, but only because the alias table already rewrote it — not a value to declare |

Registration overwrites name, package, endpoint and headers on every rebuild, so a hand-written `vibe` block in `opencode.json` from an earlier setup cannot keep its own name, endpoint or plaintext key. The model inventory is replaced rather than merged, so a stale hand-written model entry cannot survive alongside the generated catalog.

## The Usage rows

OpenChamber draws a quota row from a registered quota service. The built-in `Mistral` row is bound to the built-in `mistral` provider, so a setup that only uses `vibe` would lose it.

The extension registers its own source:

```jsonc
"service": { "entry": "service/main.js", "runtime": "host", "provides": ["quota"] },
"quota": { "providers": [] }
```

`providers` is an empty list on purpose. The host treats a non-empty list as a filter over OpenCode's credential table and returns `Not configured` when no entry matches. This extension never creates a `vibe` credential, because the plugin registers a provider with its own key instead. An empty list means "always configured": the service reads its own key file and ignores the credentials the host passes. Naming `["vibe"]` there is the intuitive-looking mistake that makes the row never appear.

`POST /quota` answers `usage.read` with two `spend` windows:

```
Mistral Vibe Provider usage
Plan: EDU plan · last updated: 3:16 PM
Vibe   $18.54 of $150.00   Resets Fri, Jan 1, 5:45 AM
API    $0.97 of $15.00     Resets Fri, Jan 1, 5:45 AM
```

The rows are keyed to the extension, not to the provider id, so they read Mistral Vibe Provider. The response is validated in the test suite against the host's own exported schema (`quotaProviderSchemasV1`), not just eyeballed.

## The provider mark

The model picker draws a provider's icon from, in order: a logo the user uploaded, a logo the user picked by name, `models.dev/logos/<id>.svg`, and finally a logo the extension contributes.

`vibe` is not one of models.dev's 327 providers, and its logo endpoint is a catch-all: it returns a generic sparkle for any unknown name. Without a contributed mark the picker would draw that sparkle rather than nothing, which is why the extension contributes one.

One file serves three surfaces:

```jsonc
"icon": "logos/vibe.svg",                        // the extension card, Settings → Extensions
"contributes": {
  "panel":  { "icon": "logos/vibe.svg" },        // the rail button
  "providerLogos": { "vibe": "logos/vibe.svg" }  // the model picker
}
```

`icon` and `contributes.panel.icon` accept either a Tabler icon name or an `.svg` inside the package, so the same path works for both. The host renders it three different ways, and the artwork has to survive all three:

| Surface | How it is drawn |
|---|---|
| model picker | `<img>` of `/api/guests/<guest>/logos/vibe.svg`, at 14–16 px |
| rail button | CSS `mask-image` in a `bg-current` span, 17 px, inset to 84% |
| extension card | CSS `mask-image` in a `bg-current` span, 20 px, same 84% inset |

Only the picker uses an `<img>`. The two mask surfaces paint the shape in whatever colour the surrounding text has, which is why the file needs no colours of its own and no second copy for dark mode.

For the picker, where the SVG is fetched rather than masked, the host injects a theme colour into the SVG root before sending it:

```html
<style data-openchamber-theme-icon="1">:root{color:#f5f5f5!important;}</style>
```

so `currentColor` resolves per theme with no second file.

## The letterform

The mark is a `V` drawn at the same width as Mistral's own `M`, so the two read as a pair.

```svg
<path fill="currentColor" stroke="currentColor" stroke-width="2.2"
      stroke-linejoin="round" stroke-linecap="round"
      d="M5.2 7H12.8L20 27.5L27.2 7H34.8L20 34Z"/>
```

| | Width | Height |
|---|---|---|
| Mistral `M` | 31.0 | 22.1 |
| this `V` | 31.8 | 29.2 |

The heights differ on purpose. The `V` uses thinner strokes than the solid `M`, so it is drawn taller to carry the same optical weight in a 14 px box.

Four decisions, each checked by rasterising the mark at the size it is drawn at:

- Tapered, not uniform: the inner edges converge faster than the outer ones, so the stroke narrows from 7.6 at the shoulder to 6.5 at the foot. A uniform stroke read as a chevron rather than a letter.
- Pointed foot: a flat bottom made the letter look blunted; a point gives it direction, and it stays visible at 14 px.
- Softer corners: a 2.2-wide stroke of the same colour with `stroke-linejoin: round` rounds every corner without changing the silhouette. 3.2 rounded the point away and the letter read as a `U`.
- Not stepped: a pixel-stepped `V` was tried first, to echo the square corners of the Mistral mark. Rejected on evidence, because at 14–16 px its vertical stem makes it read as a `Y`.

## Settings

`~/.config/opencode/mistral-vibe-provider.json`, read by both halves. Every key is optional:

```json
{
  "name": "Mistral Vibe",
  "baseURL": "https://api.mistral.ai/v1",
  "userAgent": "mistral-client-python/Mistral-Vibe/3.1.5",
  "probeModel": "deepseek-v4-1-flash-1017",
  "keyFile": "~/.config/opencode/mistral-vibe-key"
}
```

`baseURL` moves the provider and the service's budget and verify reads, so the panel can never report usage for a different endpoint than the one being billed. It can also be set with `MISTRAL_VIBE_API_BASE`, and the sign-in host with `MISTRAL_VIBE_CONSOLE_BASE`.

The file is read on every provider rebuild, so an edit takes effect without a restart. `POST /settings` writes `name`, `baseURL`, `userAgent` and `probeModel` with the same temp-then-rename dance as the key file. `keyFile` is honoured when present but is not one of the keys that endpoint accepts.

## Layout

```
package.json              OpenChamber manifest: panel, service, quota, providerLogos, opencodePlugin, filesystem
logos/vibe.svg            the mark, used by all three icon surfaces
panel/index.html          panel markup
panel/src/main.js         panel source
panel/main.js             built IIFE, committed (OpenChamber installs from Git without building)
service/main.js           sign-in, key storage, budget reads, the verify job, the quota answer
plugin/index.js           the OpenCode plugin: provider, overlays, model catalog
plugin/package.json       entry metadata for the plugin folder
plugin/models.json        bundled catalog, the fallback when the key or network is missing
scripts/gen-models.mjs    regenerates plugin/models.json from the API and models.dev
scripts/build-panel.mjs   bundles panel/src/main.js → panel/main.js
scripts/test-plugin.mjs   18 checks against a stand-in provider editor
scripts/test-service.mjs  18 checks against a local HTTP stub
scripts/preview-panel.mjs renders the panel for a given state
```

## Development

```sh
bun install                                     # devDependencies only
bun run build                                   # rebuild the panel
npm test                                        # 18 plugin + 18 service checks
MISTRAL_API_KEY=… node scripts/gen-models.mjs   # refresh the model catalog
node scripts/preview-panel.mjs signed-in        # signed-out | signed-in | verdict
```

Both suites are hermetic: a temp `HOME`, no network, and a local HTTP stub standing in for Mistral, so they pass on a machine with no key. Nothing in them reaches the real API. `npm test` needs only Node; `bun` is required for the build, because `scripts/build-panel.mjs` uses `Bun.build` to produce the IIFE the panel iframe needs, and it cannot load ES modules.

`@openchamber/sdk` is pinned to `2.9.0` to match the host, and the manifest declares `engines.openchamber: ">=2.7.0"`, the first host release whose SDK parses `service.provides: ["quota"]`. On 2.6.0 the install is refused with `host-too-old` rather than silently losing the Usage rows. A stale pin is a confusing failure in its own right: an older SDK validates the manifest itself and rejects a manifest the installed host would accept.

`scripts/test-service.mjs` points the service at a local stub through `MISTRAL_VIBE_API_BASE` / `MISTRAL_VIBE_CONSOLE_BASE`. That is the same setting a self-hosted deployment would use, so the override is not test-only scaffolding.

## What has been exercised

Recorded so the claims above can be checked against their evidence.

| Claim | Evidence |
|---|---|
| `call_source` moves the money | live probes against `api.mistral.ai` on a live account, both pools read before and after |
| the provider registers | `vibe/*` models in the picker; 14 models in the running host's `/api/model` payload |
| the package resolves to the bundled implementation | all 14 models report `@opencode/ai/providers/mistral` |
| the icon renders on all three surfaces | picker, rail and extension card, in both themes |
| the quota rows render | Settings → Usage shows **Mistral Vibe Provider** with `Plan: EDU plan`, `Vibe $18.54 of $150.00` and `API $0.97 of $15.00` |
| Vibe spend is moving | over one working session the Vibe pool went `$16.61 → $18.54 → $18.69` while the API pool stayed at `$0.97` |

Figures in this README are readings from a live account, not constants; the pools move as you use the provider. The `/quota` values are re-read on every call, so the panel always shows the current balance rather than anything quoted here.

Not exercised: a full browser sign-in completed by a human end to end (the start, poll and exchange are covered against a stub), and any platform other than macOS.

## Known limits

- Quota routing is undocumented behaviour. Mistral accepted `call_source` when measured. It can stop, and if it does, spend silently returns to the API pool. The billing check is the thing that catches it, and it only catches it when you press it.
- Budget counters can lag or round. An inconclusive verdict is honest, not a bug.
- A sign-in-minted key may have narrower scope than a console key. The exchange was written against the shape in the Vibe CLI's own source; if a minted key is refused on `/v1/billing/budget`, the panel reports the usage as unavailable and the pasted-key path still works.
- No `call_type`, `session_id` or `message_id` is sent: the upstream proxy derives those per request, and a static overlay cannot. Mistral returns 200 with only `call_source` set, so they are not needed for the routing.

## License

MIT
