// Service-side tests: a real HTTP stub stands in for Mistral, and the real
// service process talks to it over HTTP. Nothing is monkey-patched, so the
// code under test is the code that ships.
//
// The module tested here holds the logic most likely to be wrong and least
// likely to be noticed — verify's verdict branches, the quota payload shape,
// and the key file's mode. A shape regression in the quota response is
// invisible until the Session panel silently shows nothing.
//
// Run: node scripts/test-service.mjs

import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import http from "node:http"
import { mkdtempSync, mkdirSync, readFileSync, statSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

// The host's own quota schema, so a shape regression fails here rather than
// showing up as an empty Usage list in the Session panel.
import { quotaProviderSchemasV1 } from "@openchamber/sdk/schemas"

const quotaUsageDataSchema = quotaProviderSchemasV1.data["usage.read"]

const projectDir = fileURLToPath(new URL("..", import.meta.url))
const home = mkdtempSync(join(tmpdir(), "vibe-service-test-"))
const configDir = join(home, ".config", "opencode")
mkdirSync(configDir, { recursive: true })

// ---------------------------------------------------------------------------
// The stub Mistral. Budget reads walk a scripted sequence so a test can say
// "unchanged, unchanged, then moved".

const stub = {
  budget: [{ vibe: 10, api: 5 }],
  budgetIndex: 0,
  chatStatus: 200,
  calls: [],
  // Sign-in: the poll result and what the exchange hands back.
  poll: { status: "completed", exchange_token: "stub-exchange-token" },
  exchangedKey: "mstrl_signed_in_key_abcdefghijklmnop",
}

const usage = (vibe, api) => ({
  vibe_budget: { usage_percentage: vibe, initial_budget: 150, reset_at: "2027-01-01T00:00:00Z" },
  api_budget: { usage_percentage: api, initial_budget: 15, reset_at: "2027-01-01T00:00:00Z" },
})

const stubServer = http.createServer((req, res) => {
  stub.calls.push(`${req.method} ${req.url}`)
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" })
    res.end(JSON.stringify(body))
  }

  if (req.url.includes("/billing/budget")) {
    const step = stub.budget[Math.min(stub.budgetIndex, stub.budget.length - 1)]
    stub.budgetIndex += 1
    return send(200, usage(step.vibe, step.api))
  }
  if (req.url.includes("/billing/subscription")) {
    return send(200, { plan_name: "EDU", vibe_payg_enabled: false })
  }
  if (req.url.includes("/chat/completions")) {
    if (stub.chatStatus !== 200) return send(stub.chatStatus, { detail: "stub rejection" })
    return send(200, { usage: { prompt_tokens: 11, completion_tokens: 2, total_tokens: 13 } })
  }
  if (req.url.includes("/models")) {
    return send(200, { data: [{ id: "deepseek-v4-1-flash-1017", capabilities: { completion_chat: true } }] })
  }
  if (req.url.includes("/vibe/sign-in/poll/")) {
    return send(200, stub.poll)
  }
  if (req.url.includes("/vibe/sign-in/") && req.url.includes("/exchange")) {
    return send(200, { api_key: stub.exchangedKey })
  }
  if (req.url.includes("/vibe/sign-in")) {
    if (req.method !== "POST") return send(405, {})
    return send(200, {
      process_id: "stub-process",
      sign_in_url: "https://stub.invalid/authenticate",
      poll_url: `${stubBase}/api/vibe/sign-in/poll/stub`,
      expires_at: new Date(Date.now() + 300_000).toISOString(),
    })
  }
  return send(404, { detail: "unexpected path" })
})

await new Promise((resolve) => stubServer.listen(0, "127.0.0.1", resolve))
const stubPort = stubServer.address().port
const stubBase = `http://127.0.0.1:${stubPort}`

// ---------------------------------------------------------------------------
// launch the service against the stub

const PORT = 59800 + Math.floor(Math.random() * 100)
const TOKEN = "test-token"

const child = spawn(process.execPath, ["service/main.js"], {
  cwd: projectDir,
  env: {
    ...process.env,
    HOME: home,
    OPENCHAMBER_SERVICE_PORT: String(PORT),
    OPENCHAMBER_SERVICE_TOKEN: TOKEN,
    // Both upstreams point at the stub, which is why no fetch patching is
    // needed and the service runs its real request code.
    MISTRAL_VIBE_API_BASE: stubBase,
    MISTRAL_VIBE_CONSOLE_BASE: stubBase,
  },
  stdio: ["ignore", "pipe", "pipe"],
})

let stderr = ""
child.stderr.on("data", (chunk) => {
  stderr += chunk.toString()
})

let exited = null
child.on("exit", (code, signal) => {
  exited = { code, signal }
})

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    // A dead child is a distinct, reportable failure: on a port collision the
    // service exits immediately and the health loop would otherwise blame
    // itself.
    if (exited) {
      throw new Error(`service exited with code ${exited.code} before becoming healthy. stderr: ${stderr}`)
    }
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/health`, {
        headers: { authorization: `Bearer ${TOKEN}` },
      })
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`service never became healthy on port ${PORT}. stderr: ${stderr}`)
}

const call = async (path, { method = "GET", body } = {}) => {
  const response = await fetch(`http://127.0.0.1:${PORT}${path}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  return { status: response.status, json: text ? JSON.parse(text) : null }
}

const keyPath = join(configDir, "mistral-vibe-key")
const results = []
const check = (name, fn) => {
  fn()
  results.push(`  ok    ${name}`)
}

function resetStub({ budget = [{ vibe: 10, api: 5 }], chatStatus = 200 } = {}) {
  stub.budget = budget
  stub.budgetIndex = 0
  stub.chatStatus = chatStatus
  stub.calls = []
  stub.poll = { status: "completed", exchange_token: "stub-exchange-token" }
  stub.exchangedKey = "mstrl_signed_in_key_abcdefghijklmnop"
}

async function runVerify() {
  const started = await call("/verify", { method: "POST" })
  assert.equal(started.status, 202, "verify must return a job rather than block")
  const { jobId } = started.json
  assert.ok(jobId)
  for (let attempt = 0; attempt < 200; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    const poll = await call(`/verify/result?jobId=${encodeURIComponent(jobId)}`)
    assert.equal(poll.status, 200)
    if (poll.json.state === "done") return poll.json.result
  }
  throw new Error("verify job never completed")
}

try {
  await waitForHealth()

  // --- auth ---------------------------------------------------------------
  {
    const response = await fetch(`http://127.0.0.1:${PORT}/health`)
    await check("a request without the bearer token is refused", () => {
      assert.equal(response.status, 401)
    })
  }

  // --- key storage --------------------------------------------------------
  {
    const bad = await call("/key", { method: "POST", body: { key: "not-a-mistral-key" } })
    await check("an invalid key is rejected before it is stored", () => {
      assert.equal(bad.status, 400)
    })

    const key = "mstrl_abcdefghijklmnopqrstuvwxyz012345"
    const good = await call("/key", { method: "POST", body: { key } })
    await check("a validated key is written mode 600 with exact bytes", () => {
      assert.equal(good.status, 200)
      assert.equal(statSync(keyPath).mode & 0o777, 0o600)
      assert.equal(readFileSync(keyPath, "utf8"), key)
    })
  }

  // --- verify verdicts ----------------------------------------------------
  {
    resetStub({ budget: [{ vibe: 10, api: 5 }, { vibe: 10, api: 5 }, { vibe: 10.000004, api: 5 }] })
    const result = await runVerify()
    await check("vibe verdict when only the Vibe pool moves", () => {
      assert.equal(result.status, "vibe")
      assert.ok(result.pools.vibe.delta > 0)
      assert.equal(result.pools.api.delta, 0)
    })
  }

  {
    resetStub({ budget: [{ vibe: 10, api: 5 }, { vibe: 10, api: 5.000004 }, { vibe: 10, api: 5.000004 }] })
    const result = await runVerify()
    await check("api verdict when only the API pool moves", () => {
      assert.equal(result.status, "api")
    })
  }

  {
    resetStub({ budget: [{ vibe: 10, api: 5 }, { vibe: 10.000004, api: 5.000004 }, { vibe: 10.000004, api: 5.000004 }] })
    const result = await runVerify()
    await check("both verdict when both pools move", () => {
      assert.equal(result.status, "both")
    })
  }

  {
    resetStub({ budget: [{ vibe: 10, api: 5 }] })
    const result = await runVerify()
    await check("inconclusive when nothing moves", () => {
      assert.equal(result.status, "inconclusive")
    })
  }

  {
    resetStub({ budget: [{ vibe: 10, api: 5 }], chatStatus: 422 })
    const result = await runVerify()
    await check("error verdict when the probe is rejected", () => {
      assert.equal(result.status, "error")
      assert.match(result.message, /422/)
    })
  }

  // --- quota --------------------------------------------------------------
  {
    resetStub({ budget: [{ vibe: 11.191416464, api: 6.44722396 }] })
    const { status, json } = await call("/quota", {
      method: "POST",
      body: { v: 1, requestId: "r1", method: "usage.read", provider: "vibe", input: { credentials: {} } },
    })
    await check("quota answers usage.read with two spend windows", () => {
      assert.equal(status, 200)

      // Validate against the host's schema first: if this fails, the panel
      // shows nothing and every downstream assertion is moot.
      const parsed = quotaUsageDataSchema.safeParse(json.data)
      assert.ok(parsed.success, `host schema rejected the payload: ${JSON.stringify(parsed.error?.issues)}`)

      assert.equal(json.ok, true)
      assert.equal(json.data.configured, true)
      assert.equal(json.data.planLabel, "EDU plan")
      const windows = json.data.usage.windows
      assert.deepEqual(Object.keys(windows).sort(), ["API", "Vibe"])
      assert.equal(windows.Vibe.value.kind, "spend")
      assert.equal(windows.Vibe.value.limit, 150)
      assert.equal(windows.Vibe.valueLabel, "$16.79 / $150")
      assert.ok(windows.Vibe.usedPercent > 11 && windows.Vibe.usedPercent < 12)
    })
  }

  {
    const { json } = await call("/quota", {
      method: "POST",
      body: { v: 1, requestId: "r2", method: "not-a-method", provider: "vibe", input: {} },
    })
    await check("quota refuses an unknown method", () => {
      assert.equal(json.ok, false)
      assert.equal(json.error.status, 400)
    })
  }

  {
    await call("/key", { method: "DELETE" })
    const { json } = await call("/quota", {
      method: "POST",
      body: { v: 1, requestId: "r3", method: "usage.read", provider: "vibe", input: { credentials: {} } },
    })
    await check("quota reports unconfigured without a key rather than failing", () => {
      assert.equal(json.ok, true)
      assert.equal(json.data.configured, false)
      assert.equal(json.data.usage, null)
    })
  }

  {
    const { status } = await call("/verify/result?jobId=unknown")
    await check("an unknown verify job is a 404", () => {
      assert.equal(status, 404)
    })
  }

  // --- sign-in (the PKCE state machine) -----------------------------------
  {
    // Must run before any sign-in starts: a failed exchange deliberately keeps
    // its state so the user can retry, so this case only exists at the start.
    const orphaned = await call("/login/exchange", { method: "POST" })
    await check("exchange without a sign-in in progress is refused", () => {
      assert.equal(orphaned.status, 500)
      assert.match(orphaned.json.error, /no sign-in/i)
    })
  }

  {
    resetStub()
    stub.poll = { status: "pending" }
    const started = await call("/login/start", { method: "POST" })
    await check("sign-in start returns a URL and an expiry", () => {
      assert.equal(started.status, 200)
      assert.match(started.json.signInUrl, /^https:\/\//)
      assert.ok(started.json.expiresAt)
    })

    const pending = await call("/login/poll")
    await check("a pending sign-in reports pending", () => {
      assert.equal(pending.json.status, "pending")
    })

    stub.poll = { status: "completed", exchange_token: "stub-exchange-token" }
    const completed = await call("/login/poll")
    await check("a completed sign-in exposes the exchange token to the service only", () => {
      assert.equal(completed.json.status, "completed")
      // The token must not leak to the panel: it is the thing that mints keys.
      assert.equal(completed.json.exchangeToken, undefined)
    })

    const exchanged = await call("/login/exchange", { method: "POST" })
    await check("exchange validates the minted key before storing it", () => {
      assert.equal(exchanged.status, 200)
      assert.equal(readFileSync(keyPath, "utf8"), "mstrl_signed_in_key_abcdefghijklmnop")
      assert.equal(statSync(keyPath).mode & 0o777, 0o600)
    })
  }

  {
    // A minted key Mistral refuses must not be stored, and must not leave the
    // panel saying "signed in".
    await call("/key", { method: "DELETE" })
    resetStub()
    stub.poll = { status: "completed", exchange_token: "stub-exchange-token" }
    stub.exchangedKey = ""
    stub.calls = []
    await call("/login/start", { method: "POST" })
    await call("/login/poll")
    const rejected = await call("/login/exchange", { method: "POST" })
    await check("a refused minted key is not stored and the failure is reported", () => {
      assert.equal(rejected.status, 500)
      assert.match(rejected.json.error, /refused|api_key/i)
      assert.throws(() => readFileSync(keyPath, "utf8"), "no key file should have been written")
    })
  }
} finally {
  child.kill("SIGTERM")
  stubServer.close()
}

console.log(results.join("\n"))
console.log("\nall service checks passed")
