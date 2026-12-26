// Exercises plugin/index.js with a stand-in provider editor, so the model
// shape and the overlays can be checked without a running OpenCode server.
//
// Hermetic on purpose: HOME points at a temp directory, so the plugin finds no
// key and never reaches the network. A test whose result depends on the
// developer's key or on Mistral being up is not a test.
//
// Run: node scripts/test-plugin.mjs

import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const home = mkdtempSync(join(tmpdir(), "vibe-plugin-test-"))
process.env.HOME = home
mkdirSync(join(home, ".config", "opencode"), { recursive: true })

// No network, ever. The plugin asks /v1/models when a key is present; stub the
// fetch so the offline catalog path is what runs and the result is stable.
globalThis.fetch = async () => {
  throw new Error("network disabled in tests")
}

function runPlugin() {
  const added = []
  const updates = []
  const ctx = {
    provider: {
      transformCallbacks: [],
      reloadCount: 0,
      transform(callback) {
        // Keep the callback so a test can replay it the way the runtime does
        // on a provider rebuild.
        this.transformCallbacks.push(callback)
        callback({
          get: (id) =>
            id === "vibe"
              ? {
                  provider: {
                    id,
                    // A stale hand-written block: proxy endpoint, old name,
                    // Anthropic package, plaintext key.
                    name: "Vibe (Claude route)",
                    package: "@ai-sdk/anthropic",
                    settings: { apiKey: "PLAINTEXT", baseURL: "http://100.123.112.11:8788/claude/v1" },
                  },
                  models: new Map(),
                }
              : undefined,
          add: (input) => added.push(input),
          update: (id, fn) => {
            const provider = {
              id,
              name: "Vibe (Claude route)",
              package: "@ai-sdk/anthropic",
              settings: { apiKey: "PLAINTEXT", baseURL: "http://100.123.112.11:8788/claude/v1" },
              // A user's own metadata key must survive the overlay merge.
              body: { metadata: { user_key: "keep-me" } },
            }
            fn(provider)
            updates.push(provider)
          },
          models: { set: (id, models) => added.push({ providerID: id, models }) },
        })
      },
      async reload() {
        this.reloadCount += 1
        for (const callback of this.transformCallbacks) {
          callback({
            get: () => ({ provider: { id: "vibe", settings: {} } }),
            add: () => {},
            update: (id, fn) => {
              const provider = { id, settings: {}, headers: {}, body: {} }
              fn(provider)
              updates.push(provider)
            },
            models: { set: () => {} },
          })
        }
      },
    },
  }
  return { ctx, added, updates }
}

// Fresh import per scenario: the plugin caches settings by mtime.
const load = async () => (await import(`../plugin/index.js?t=${Date.now()}`)).default

const results = []
const check = async (name, fn) => {
  try {
    await fn()
    results.push(`  ok    ${name}`)
  } catch (error) {
    results.push(`  FAIL  ${name}: ${error.message}`)
    throw error
  }
}

// --- scenario 1: an existing provider block is updated in place -------------
{
  const plugin = await load()
  const { ctx, added, updates } = runPlugin()
  await plugin.setup(ctx)

  await check("provider updated in place, not duplicated", () => {
    assert.equal(added.filter((entry) => entry.info).length, 0)
    assert.equal(updates.length, 1)
  })

  const provider = updates[0]
  const models = added.find((entry) => entry.models)?.models ?? []

  await check("native Mistral protocol", () => {
    assert.equal(provider.package, "@ai-sdk/mistral")
    assert.equal(provider.settings.baseURL, "https://api.mistral.ai/v1")
  })

  // Regression: a stale hand-written block kept its display name and endpoint,
  // so the picker showed the old label and requests still went to the proxy.
  await check("a stale config block is fully reclaimed", () => {
    assert.equal(provider.name, "Mistral Vibe", "display name must be overwritten")
    assert.equal(provider.package, "@ai-sdk/mistral", "package must be overwritten")
    assert.equal(provider.settings.baseURL, "https://api.mistral.ai/v1", "baseURL must be overwritten")
    assert.ok(
      !JSON.stringify(provider).includes("100.123.112.11"),
      "no proxy endpoint may survive",
    )
  })

  await check("call_source body overlay present", () => {
    assert.deepEqual(provider.body.metadata.call_source, "vibe_code")
  })

  await check("user's own metadata keys survive the merge", () => {
    assert.equal(provider.body.metadata.user_key, "keep-me")
  })

  await check("Vibe user-agent header", () => {
    assert.match(provider.headers["user-agent"], /^mistral-client-python\/Mistral-Vibe\//)
  })

  await check("no {file:} reference is handed to OpenCode", () => {
    // OpenCode only substitutes {file:} while loading config documents; a
    // provider registered at runtime would send the literal string as a bearer
    // token. Without a key the value must be empty, never a reference.
    assert.ok(
      !String(provider.settings.apiKey).includes("{file:"),
      "apiKey must not be a {file:} reference",
    )
    assert.equal(provider.settings.apiKey, "", "with no key file, apiKey is empty")
  })

  await check("no plaintext key leaks into settings", () => {
    assert.ok(!String(provider.settings.apiKey).startsWith("mstrl_"))
  })

  await check("one catalog entry per model, aliases collapsed", () => {
    assert.ok(models.length >= 10, `expected the canonical catalog, got ${models.length}`)
    const names = models.map((model) => model.name)
    assert.equal(new Set(names).size, names.length, `duplicate model names: ${names.join(", ")}`)
    const ids = models.map((model) => model.id)
    assert.ok(ids.includes("mistral-5-flash"))
    assert.ok(!ids.includes("mistral-5-0-flash"), "alias must not be a separate entry")
    assert.ok(!ids.includes("mistral-large-latest"), "alias must not be a separate entry")
  })

  await check("target model has the real limits", () => {
    const target = models.find((model) => model.id === "deepseek-v4-1-flash-1017")
    assert.ok(target)
    assert.equal(target.limit.context, 1_048_576)
    assert.equal(target.limit.output, 128_000)
    assert.deepEqual(target.variants.map((v) => v.id), ["none", "low", "high", "xhigh", "max"])
  })

  await check("bundled catalog carries reasoning levels from the API", () => {
    const flash = models.find((model) => model.id === "mistral-5-flash")
    assert.ok(flash)
    assert.deepEqual(flash.variants.map((v) => v.id), ["low", "high", "max"])
  })
}

// --- scenario 2: a key file is read and used as the bearer value ------------
{
  const keyPath = join(home, ".config", "opencode", "mistral-vibe-key")
  writeFileSync(keyPath, "mstrl_test_key_value_1234567890\n", { mode: 0o600 })

  const plugin = await load()
  const { ctx, updates } = runPlugin()
  await plugin.setup(ctx)

  await check("existing key file becomes the bearer value", () => {
    assert.equal(updates[0].settings.apiKey, "mstrl_test_key_value_1234567890")
  })

  // The plaintext key a user had in opencode.json must not survive.
  await check("a plaintext key is replaced by the stored key", () => {
    const json = JSON.stringify(updates[0])
    assert.ok(!json.includes("PLAINTEXT"), "the old plaintext key must be gone")
    assert.ok(json.includes("mstrl_test_key_value_1234567890"), "the stored key must be in use")
  })

  // The panel writes this file after setup has already run. A key captured at
  // setup would leave the provider carrying the old value until a restart, so
  // a rebuild must pick up the new file contents.
  await check("a key written after setup is picked up on the next rebuild", async () => {
    writeFileSync(keyPath, "mstrl_rotated_key_0987654321\n", { mode: 0o600 })
    await ctx.provider.reload()
    const latest = updates[updates.length - 1]
    assert.equal(latest.settings.apiKey, "mstrl_rotated_key_0987654321")
  })

  await check("signing out clears the key on the next rebuild", async () => {
    rmSync(keyPath, { force: true })
    await ctx.provider.reload()
    const latest = updates[updates.length - 1]
    assert.equal(latest.settings.apiKey, "", "a deleted key must not linger in memory")
  })
}

// --- scenario 3: a settings keyFile override is honoured --------------------
{
  const custom = join(home, "custom-key")
  writeFileSync(custom, "mstrl_from_settings_override\n", { mode: 0o600 })
  writeFileSync(
    join(home, ".config", "opencode", "mistral-vibe-provider.json"),
    JSON.stringify({ keyFile: custom }),
  )

  const plugin = await load()
  const { ctx, updates } = runPlugin()
  await plugin.setup(ctx)

  await check("settings.keyFile overrides the default path", () => {
    assert.equal(updates[0].settings.apiKey, "mstrl_from_settings_override")
  })
}

// --- scenario 4: live catalog collapses aliases and reads reasoning_efforts -
{
  const sample = {
    data: [
      {
        id: "mistral-5-flash",
        name: "mistral-5-flash",
        aliases: ["mistral-5-0-flash"],
        reasoning_efforts: ["low", "high", "max"],
        max_context_length: 1_048_576,
        released_at: null,
        capabilities: { completion_chat: true, function_calling: true, reasoning: true, vision: true },
      },
      {
        id: "mistral-5-0-flash",
        name: "mistral-5-flash",
        aliases: ["mistral-5-flash"],
        reasoning_efforts: ["low", "high", "max"],
        max_context_length: 1_048_576,
        released_at: null,
        capabilities: { completion_chat: true, function_calling: true, reasoning: true, vision: true },
      },
      {
        id: "codestral-2508",
        name: "codestral-2508",
        aliases: ["codestral-latest"],
        reasoning_efforts: null,
        max_context_length: 256_000,
        released_at: "2025-07-30",
        capabilities: { completion_chat: true, function_calling: true, reasoning: false, vision: false },
      },
      {
        id: "codestral-latest",
        name: "codestral-2508",
        aliases: ["codestral-2508"],
        reasoning_efforts: null,
        max_context_length: 256_000,
        released_at: "2025-07-30",
        capabilities: { completion_chat: true, function_calling: true, reasoning: false, vision: false },
      },
    ],
  }
  globalThis.fetch = async () => ({ ok: true, json: async () => sample })

  const plugin = await load()
  const { ctx, added } = runPlugin()
  await plugin.setup(ctx)
  const liveModels = added.find((entry) => entry.models)?.models ?? []

  await check("live catalog collapses alias entries into one model", () => {
    const ids = liveModels.map((model) => model.id)
    assert.deepEqual(ids, ["codestral-2508", "mistral-5-flash"], `got ${ids.join(", ")}`)
    assert.equal(liveModels.find((model) => model.id === "mistral-5-flash").name, "mistral-5-flash")
  })

  await check("live catalog takes reasoning levels from reasoning_efforts", () => {
    const flash = liveModels.find((model) => model.id === "mistral-5-flash")
    assert.deepEqual(
      flash.variants.map((v) => v.id),
      ["low", "high", "max"],
      "mistral-5-flash must expose thinking levels",
    )
    const codestral = liveModels.find((model) => model.id === "codestral-2508")
    assert.deepEqual(codestral.variants, [], "a non-reasoning model must have no variants")
    assert.equal(codestral.name, "Codestral 25.08", "bundled display name wins")
  })
}

console.log(results.join("\n"))
console.log("\nall plugin checks passed")
