// mistral-vibe-provider — registers the Mistral Vibe proxy as an OpenCode provider.
//
// Why: the Vibe proxy (vibe-proxy, over the tailnet) speaks the OpenAI-compatible
// API but is not a provider OpenCode knows. Without this plugin every machine has
// to hand-copy a `provider.vibe` block into opencode.json, including the baseURL
// and the `{file:...}` apiKey reference.
//
// What: at startup it registers provider `vibe` with one model,
// `deepseek-v4-1-flash-1017`, and the reasoning variants the proxy accepts. It
// does not change the default model, and it does not touch opencode.json.
//
// Settings come from ~/.config/opencode/mistral-vibe-provider.json, re-read when
// its mtime changes. Every key is optional; the defaults below are what a stock
// vibe-proxy on the tailnet uses:
//
//   {
//     "name": "Mistral Vibe (proxy)",
//     "baseURL": "http://100.123.112.11:8788/openai/v1",
//     "apiKey": "{file:~/.config/opencode/mistral-api-key}",
//     "package": "aisdk:@ai-sdk/openai-compatible"
//   }
//
// The apiKey stays a `{file:...}` reference, so the key never enters this repo,
// the plugin, or the OpenCode config.

import { readFileSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const PROVIDER_ID = "vibe"
const SETTINGS = join(homedir(), ".config", "opencode", "mistral-vibe-provider.json")

const DEFAULTS = {
  name: "Mistral Vibe (proxy)",
  baseURL: "http://100.123.112.11:8788/openai/v1",
  apiKey: "{file:~/.config/opencode/mistral-api-key}",
  package: "aisdk:@ai-sdk/openai-compatible",
}

const MODELS = [
  {
    id: "deepseek-v4-1-flash-1017",
    name: "DeepSeek V4.1 Flash (Vibe)",
    context: 1000000,
    output: 384000,
    toolCall: true,
    reasoning: true,
    variants: {
      none: { reasoningEffort: "none" },
      low: { reasoningEffort: "low" },
      high: { reasoningEffort: "high" },
      max: { reasoningEffort: "max" },
    },
  },
]

let cached = { mtime: -1, value: null }

function loadSettings() {
  try {
    const mtime = statSync(SETTINGS).mtimeMs
    if (mtime === cached.mtime) return cached.value
    const parsed = JSON.parse(readFileSync(SETTINGS, "utf8"))
    cached = { mtime, value: parsed && typeof parsed === "object" ? parsed : {} }
    return cached.value
  } catch {
    return {}
  }
}

// The plugin SDK is provided by the host. Importing it lazily keeps this module
// loadable even when its resolution differs between OpenCode builds; the plain
// objects below are the documented field names, so a missing SDK degrades to a
// best-effort registration rather than a plugin that refuses to load.
async function loadSdk() {
  try {
    return await import("@opencode/plugin")
  } catch {
    return null
  }
}

function plainProvider(settings) {
  return {
    id: PROVIDER_ID,
    name: settings.name,
    activation: "enabled",
    package: settings.package,
    settings: { baseURL: settings.baseURL, apiKey: settings.apiKey },
  }
}

function plainModel(model) {
  return {
    id: model.id,
    providerID: PROVIDER_ID,
    name: model.name,
    limit: { context: model.context, output: model.output },
    tool_call: model.toolCall,
    reasoning: model.reasoning,
    variants: model.variants,
  }
}

async function register(ctx, settings) {
  const sdk = await loadSdk()
  const providerID = sdk ? sdk.Provider.ID.make(PROVIDER_ID) : PROVIDER_ID
  const info = sdk
    ? {
        ...sdk.Provider.Info.empty(providerID),
        name: settings.name,
        activation: "enabled",
        package: settings.package,
        settings: { baseURL: settings.baseURL, apiKey: settings.apiKey },
      }
    : plainProvider(settings)
  const models = sdk
    ? MODELS.map((model) => ({
        ...sdk.Model.Info.default(providerID, sdk.Model.ID.make(model.id)),
        name: model.name,
        limit: { context: model.context, output: model.output },
        tool_call: model.toolCall,
        reasoning: model.reasoning,
        variants: model.variants,
      }))
    : MODELS.map(plainModel)

  await ctx.provider.transform((editor) => {
    // Re-registering on every start is the point; a provider the user already
    // declared by hand is updated in place instead of duplicated.
    if (editor.get(providerID)) {
      editor.update(providerID, (provider) => {
        provider.name = info.name
        provider.settings = { ...provider.settings, ...info.settings }
      })
      editor.models.set(providerID, models)
      return
    }
    editor.add({ info, models })
  })
}

export default {
  id: "mistral-vibe-provider",
  async setup(ctx) {
    await register(ctx, { ...DEFAULTS, ...loadSettings() })
    return () => {}
  },
}
