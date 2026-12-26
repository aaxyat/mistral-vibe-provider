// Builds plugin/models.json — the fallback catalog the plugin uses when the
// key is missing or the network is down.
//
// Two sources, merged by canonical model id:
//   api.mistral.ai/v1/models   the authority on what exists right now
//                              (aliases, max_context_length, vision, tool
//                              calling, reasoning_efforts, released_at)
//   models.dev/api.json        what OpenCode needs and Mistral's list lacks
//                              (display name, output limit, cost)
//
// Mistral lists every alias as its own entry (`mistral-5-flash` and
// `mistral-5-0-flash`, `mistral-large-latest`, ...) with the same name and
// each other in `aliases`. Only one representative per alias group is written,
// so the picker shows one row per model.
//
// A model in Mistral's list but not in models.dev keeps conservative
// defaults: tools on and 32k output. Under-reporting the output limit only
// caps generation; over-reporting makes Mistral reject the request.
//
// Usage: MISTRAL_API_KEY=... node scripts/gen-models.mjs

import { readFile, writeFile } from "node:fs/promises"

const KEY = process.env.MISTRAL_API_KEY
if (!KEY) {
  console.error("MISTRAL_API_KEY is required")
  process.exit(1)
}

const DEFAULT_OUTPUT = 32_000

async function getJSON(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`)
  return response.json()
}

const [mistral, modelsdev] = await Promise.all([
  getJSON("https://api.mistral.ai/v1/models", { headers: { authorization: `Bearer ${KEY}` } }),
  getJSON("https://models.dev/api.json"),
])

const catalog = modelsdev.mistral?.models ?? {}
const models = []

function canonicalModels(apiModels) {
  const byId = new Map(apiModels.map((model) => [model.id, model]))
  const seen = new Set()
  const result = []
  for (const model of apiModels) {
    if (seen.has(model.id)) continue
    const group = []
    const queue = [model.id, ...(model.aliases ?? [])]
    for (const id of queue) {
      const member = byId.get(id)
      if (!member || seen.has(member.id)) continue
      seen.add(member.id)
      group.push(member)
      for (const alias of member.aliases ?? []) {
        if (!seen.has(alias)) queue.push(alias)
      }
    }
    result.push(
      group.find((entry) => entry.id === entry.name) ??
        group.find((entry) => !entry.id.endsWith("-latest")) ??
        group[0],
    )
  }
  return result
}

const chat = (mistral.data ?? []).filter((model) => model.capabilities?.completion_chat)

for (const model of canonicalModels(chat)) {
  const caps = model.capabilities ?? {}
  const known = catalog[model.id]
  const knownReasoning = (known?.reasoning_options ?? [])
    .filter((option) => option.type === "effort")
    .flatMap((option) => option.values ?? [])
  const efforts = caps.reasoning === false ? [] : (model.reasoning_efforts ?? knownReasoning)

  models.push({
    id: model.id,
    name: known?.name ?? model.name ?? model.id,
    context: model.max_context_length ?? known?.limit?.context ?? 128_000,
    output: known?.limit?.output ?? DEFAULT_OUTPUT,
    input: caps.vision ? ["text", "image"] : ["text"],
    tools: caps.function_calling !== false,
    reasoning: caps.reasoning === true && Array.isArray(efforts) ? efforts : [],
    cost: known?.cost
      ? {
          input: known.cost.input ?? 0,
          output: known.cost.output ?? 0,
          cacheRead: known.cost.cache_read ?? 0,
        }
      : null,
    released: model.released_at ?? known?.release_date ?? null,
  })
}

models.sort((a, b) => a.id.localeCompare(b.id))

const out = {
  generatedAt: new Date().toISOString(),
  source: "api.mistral.ai/v1/models + models.dev/api.json",
  models,
}

await writeFile(new URL("../plugin/models.json", import.meta.url), `${JSON.stringify(out, null, 2)}\n`)
console.log(`plugin/models.json — ${models.length} chat models, ${models.filter((m) => m.reasoning.length).length} with reasoning`)
