// mistral-vibe-provider — the service half.
//
// Three jobs the sandboxed panel cannot do for itself:
//
//   1. Hold the API key on disk at mode 600, in its own file.
//   2. Run browser sign-in (the unauthenticated /vibe/sign-in call must not
//      carry the panel's integration token).
//   3. Prove which budget a request billed, by reading both budget counters
//      before and after a probe call.
//
// The host spawns this on the first serviceRequest with
// OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN in the env, and polls
// GET /health until it answers. Every request carries the bearer token.
//
// Note on the key at rest: this file is mode 600 and the directory is the
// user's own config dir. That stops other users and casual reads. It does not
// stop a process running as this user — no scheme that leaves the key readable
// by the extension can, since the extension must decrypt it to use it.

import { createHash, randomBytes } from "node:crypto"
import { chmodSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import http from "node:http"

const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT)
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? ""

if (!Number.isInteger(PORT) || PORT <= 0 || !TOKEN) {
  console.error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required")
  process.exit(1)
}

const KEY_PATH = join(homedir(), ".config", "opencode", "mistral-vibe-key")
// The panel and the plugin must agree on which file is authoritative, or a key
// the provider happily uses can leave the panel claiming "Not signed in" and a
// sign-out that revokes nothing. Same resolution order in both: an explicit
// settings.keyFile, then the service's own file, then a user-written one.
const EDITABLE_KEY_PATH = join(homedir(), ".config", "opencode", "mistral-vibe-api-key")

function expandHome(path) {
  if (path === "~") return homedir()
  if (path.startsWith("~/")) return join(homedir(), path.slice(2))
  return path
}

function keyCandidates() {
  const settings = readSettings()
  const paths = []
  if (typeof settings.keyFile === "string" && settings.keyFile.trim()) {
    paths.push(expandHome(settings.keyFile.trim()))
  }
  paths.push(KEY_PATH, EDITABLE_KEY_PATH)
  return paths
}

function currentKeyPath() {
  for (const path of keyCandidates()) {
    try {
      if (readFileSync(path, "utf8").trim().length > 0) return path
    } catch {}
  }
  return KEY_PATH
}
const SETTINGS_PATH = join(homedir(), ".config", "opencode", "mistral-vibe-provider.json")

const DEFAULT_API_BASE = "https://api.mistral.ai/v1"
// Overridable so a test can point a real HTTP stub at it; the service then
// exercises its own code rather than a stubbed fetch.
const DEFAULT_CONSOLE_API = "https://console.mistral.ai/api"
const DEFAULT_MODEL = "deepseek-v4-1-flash-1017"

function consoleApi() {
  const fromEnv = process.env.MISTRAL_VIBE_CONSOLE_BASE
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim().replace(/\/+$/, "")
  return DEFAULT_CONSOLE_API
}

// The API base is read per call rather than captured at startup, so a settings
// change moves the budget and verify reads along with the provider. Reading it
// once at boot was how the panel could end up showing the usage of a different
// endpoint than the one being billed.
function apiBase() {
  const fromEnv = process.env.MISTRAL_VIBE_API_BASE
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim().replace(/\/+$/, "")
  const fromSettings = readSettings().baseURL
  if (typeof fromSettings === "string" && fromSettings.trim()) return fromSettings.trim().replace(/\/+$/, "")
  return DEFAULT_API_BASE
}

// Probe costs one tiny completion. 8 tokens is enough to bill something and
// small enough that the $150 pool does not notice.
const PROBE_MAX_TOKENS = 8
// Budget counters are aggregated upstream; a single immediate read can miss
// the movement. Poll with backoff instead of reporting a false verdict.
const VERIFY_DELAYS_MS = [3000, 6000, 12000]

// ---------------------------------------------------------------------------
// key at rest

function readKey() {
  for (const path of keyCandidates()) {
    try {
      const key = readFileSync(path, "utf8").trim()
      if (key.length > 0) return key
    } catch {}
  }
  return null
}

function writeKey(key) {
  const dir = dirname(KEY_PATH)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  // Write then rename so a crash cannot leave a truncated key in place.
  const temp = `${KEY_PATH}.tmp-${process.pid}`
  writeFileSync(temp, key, { mode: 0o600 })
  chmodSync(temp, 0o600)
  renameSync(temp, KEY_PATH)
  chmodSync(KEY_PATH, 0o600)
}

function deleteKey() {
  try {
    unlinkSync(KEY_PATH)
  } catch {}
}

function maskKey(key) {
  if (!key) return null
  return `${key.slice(0, 6)}…${key.slice(-4)} (${key.length} chars)`
}

// ---------------------------------------------------------------------------
// settings

function readSettings() {
  try {
    const parsed = JSON.parse(readFileSync(SETTINGS_PATH, "utf8"))
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function writeSettings(patch) {
  const next = { ...readSettings(), ...patch }
  mkdirSync(dirname(SETTINGS_PATH), { recursive: true, mode: 0o700 })
  const temp = `${SETTINGS_PATH}.tmp-${process.pid}`
  writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
  renameSync(temp, SETTINGS_PATH)
  return next
}

// ---------------------------------------------------------------------------
// mistral

async function mistral(path, { method = "GET", key, body, timeout = 15_000 } = {}) {
  const response = await fetch(`${apiBase()}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(body ? { "content-type": "application/json" } : {}),
      accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  })
  const text = await response.text()
  let parsed = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {}
  return { status: response.status, body: parsed, text }
}

function budgetOf(body) {
  const pick = (node) =>
    node && typeof node.usage_percentage === "number"
      ? {
          used: node.usage_percentage,
          limit: typeof node.initial_budget === "number" ? node.initial_budget : null,
          resetAt: node.reset_at ?? null,
        }
      : null
  return { vibe: pick(body?.vibe_budget), api: pick(body?.api_budget) }
}

async function readUsage(key) {
  const [subscription, budget] = await Promise.all([
    mistral("/billing/subscription", { key }).catch(() => null),
    mistral("/billing/budget", { key }).catch(() => null),
  ])
  return {
    plan: subscription?.status === 200 ? (subscription.body?.plan_name ?? null) : null,
    payg: subscription?.status === 200 ? (subscription.body?.vibe_payg_enabled ?? null) : null,
    ...budgetOf(budget?.status === 200 ? budget.body : null),
    error:
      budget && budget.status !== 200
        ? `budget read failed: HTTP ${budget.status}`
        : null,
  }
}

// ---------------------------------------------------------------------------
// browser sign-in (PKCE), mirroring the Vibe CLI's own flow

const signIn = {
  processId: null,
  pollUrl: null,
  signInUrl: null,
  verifier: null,
  expiresAt: null,
  exchangeToken: null,
}

function pkce() {
  const verifier = randomBytes(48).toString("base64url")
  const challenge = createHash("sha256").update(verifier).digest("base64url")
  return { verifier, challenge }
}

async function signInStart() {
  const { verifier, challenge } = pkce()
  const response = await fetch(`${consoleApi()}/vibe/sign-in`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ code_challenge: challenge, code_challenge_method: "S256" }),
    signal: AbortSignal.timeout(20_000),
  })
  const text = await response.text()
  if (!response.ok) {
    throw new Error(`sign-in start failed: HTTP ${response.status} ${text.slice(0, 200)}`)
  }
  const body = JSON.parse(text)
  Object.assign(signIn, {
    processId: body.process_id,
    pollUrl: body.poll_url,
    signInUrl: body.sign_in_url,
    verifier,
    expiresAt: body.expires_at ?? null,
    exchangeToken: null,
  })
  return { signInUrl: signIn.signInUrl, expiresAt: signIn.expiresAt }
}

async function signInPoll() {
  if (!signIn.pollUrl) return { status: "idle" }
  const response = await fetch(signIn.pollUrl, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  })
  if (response.status === 410) return { status: "expired" }
  const text = await response.text()
  if (!response.ok) return { status: "error", message: `HTTP ${response.status}` }
  let body = {}
  try {
    body = JSON.parse(text)
  } catch {}
  if (body.status === "completed" && body.exchange_token) {
    signIn.exchangeToken = body.exchange_token
  }
  return { status: body.status ?? "pending", message: body.message ?? null }
}

async function signInExchange() {
  if (!signIn.processId || !signIn.exchangeToken || !signIn.verifier) {
    throw new Error("no sign-in in progress")
  }
  const response = await fetch(`${consoleApi()}/vibe/sign-in/${signIn.processId}/exchange`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      exchange_token: signIn.exchangeToken,
      code_verifier: signIn.verifier,
    }),
    signal: AbortSignal.timeout(20_000),
  })
  const text = await response.text()
  if (!response.ok) {
    throw new Error(`sign-in exchange failed: HTTP ${response.status} ${text.slice(0, 300)}`)
  }
  const body = JSON.parse(text)
  if (!body.api_key) throw new Error("sign-in exchange returned no api_key")
  const key = body.api_key.trim()

  // Validate before storing, same as the paste path. A minted key that cannot
  // list models is not usable, and storing it first would make the panel claim
  // a working sign-in.
  const check = await mistral("/models", { key })
  if (check.status !== 200) {
    throw new Error(
      `the signed-in key was refused by Mistral (HTTP ${check.status}). Paste an API key from console.mistral.ai instead.`,
    )
  }

  writeKey(key)
  Object.assign(signIn, { processId: null, pollUrl: null, signInUrl: null, verifier: null, exchangeToken: null, expiresAt: null })
  return { keyMask: maskKey(key) }
}

// ---------------------------------------------------------------------------
// the money check

// A pool is reported as a percentage of a dollar budget. Dollars are what a
// reader can act on, so convert once here rather than formatting percentages
// in the panel. A probe moves a $150 pool by a fraction of a cent, which is
// why the panel shows what moved rather than what it cost.
function spend(before, after) {
  if (!before && !after) return null
  const limit = after?.limit ?? before?.limit ?? 0
  const start = before ? (before.used / 100) * (before.limit ?? limit) : 0
  const end = after ? (after.used / 100) * (after.limit ?? limit) : start
  return {
    used: end,
    limit,
    // Dollars added between the two reads.
    delta: end - start,
    resetAt: after?.resetAt ?? before?.resetAt ?? null,
  }
}

// A probe moves the counter by ~0.000004 percentage points — eight tokens
// against a $150 budget. Any positive difference is real spend, so epsilon
// only guards float noise in the subtraction.
function moved(before, after) {
  if (!before || !after) return 0
  const delta = after.used - before.used
  return delta > 1e-9 ? delta : 0
}

async function verify(key) {
  const model = readSettings().probeModel ?? DEFAULT_MODEL
  const before = await readUsage(key)
  if (before.error) return { status: "error", message: before.error, before }

  const started = Date.now()
  const probe = await mistral("/chat/completions", {
    method: "POST",
    key,
    body: {
      model,
      messages: [{ role: "user", content: "Reply with the single word: ok" }],
      max_tokens: PROBE_MAX_TOKENS,
      // The field under test, sent explicitly so the probe measures the
      // rewrite rather than the plugin's overlay.
      metadata: { call_source: "vibe_code" },
    },
    timeout: 30_000,
  })
  const latencyMs = Date.now() - started

  if (probe.status !== 200) {
    return {
      status: "error",
      message: `probe rejected: HTTP ${probe.status} ${probe.text.slice(0, 200)}`,
      before,
    }
  }

  // What the call itself says it cost. Usage is the ground truth for the
  // request; the counters below are ground truth for the bucket. Reporting
  // both lets the reader tell "the pool moved by less than a cent" from
  // "the pool did not move at all".
  const usage = probe.body?.usage ?? {}
  const tokens = {
    prompt: usage.prompt_tokens ?? null,
    completion: usage.completion_tokens ?? null,
    total: usage.total_tokens ?? null,
  }

  let after = before
  let vibeMoved = 0
  let apiMoved = 0
  let waitedMs = 0
  for (const delay of VERIFY_DELAYS_MS) {
    await new Promise((resolve) => setTimeout(resolve, delay))
    waitedMs += delay
    const current = await readUsage(key)
    if (current.error) return { status: "error", message: current.error, before, after: current }
    after = current
    vibeMoved = moved(before.vibe, current.vibe)
    apiMoved = moved(before.api, current.api)
    if (vibeMoved > 0 || apiMoved > 0) break
  }

  const pools = {
    vibe: spend(before.vibe, after.vibe),
    api: spend(before.api, after.api),
  }

  const base = {
    before,
    after,
    pools,
    tokens,
    latencyMs,
    waitedMs,
    model,
    // Percentages kept for anyone reading the JSON directly.
    vibeDelta: vibeMoved,
    apiDelta: apiMoved,
  }

  if (apiMoved > 0 && vibeMoved === 0) {
    return {
      status: "api",
      message: "This call billed the API credits. metadata.call_source is not being honoured.",
      ...base,
    }
  }
  if (vibeMoved > 0 && apiMoved > 0) {
    return {
      status: "both",
      message: "Both pools moved. Something else spent API credits during the check; run it again by itself.",
      ...base,
    }
  }
  if (vibeMoved > 0) {
    return {
      status: "vibe",
      message: "The Vibe allowance moved and the API credits did not, so this provider bills the plan.",
      ...base,
    }
  }
  return {
    status: "inconclusive",
    message: `No counter moved in ${(waitedMs / 1000).toFixed(0)}s, though the call itself succeeded. Upstream counters can lag by minutes; run the check again later.`,
    ...base,
  }
}

// ---------------------------------------------------------------------------
// quota provider — the Session panel's Usage rows
//
// OpenChamber's wire: POST /quota with
//   { v: 1, requestId, method: "usage.read", provider, input: { credentials } }
// and it answers through this service's normal HTTP body:
//   { ok: true, data: <usage.read schema> }
//
// The rows are drawn by the host, so the window names and labels here are the
// text a user reads. Two windows, both `spend`, because each Mistral pool is a
// dollar budget rather than a request count.

const QUOTA_PATH = "/quota"

function quotaWindow(node) {
  if (!node || !Number.isFinite(node.used) || !Number.isFinite(node.limit)) return null
  const spent = (node.used / 100) * node.limit
  return {
    // usedPercent drives the bar; the host treats it as the fill share.
    usedPercent: node.used,
    resetAt: node.resetAt ? Date.parse(node.resetAt) : null,
    // valueLabel is what the row prints on the right, so it carries the money.
    valueLabel: `$${spent.toFixed(2)} / $${node.limit.toFixed(0)}`,
    value: { kind: "spend", spent, limit: node.limit },
  }
}

async function quotaResponse(raw) {
  let wire
  try {
    wire = JSON.parse(raw)
  } catch {
    return { ok: false, error: { message: "malformed quota request", status: 400 } }
  }
  if (wire?.v !== 1 || wire?.method !== "usage.read") {
    return { ok: false, error: { message: "unsupported quota method", status: 400 } }
  }

  const key = readKey()
  if (!key) {
    // `configured: false` is the honest answer, and the host renders it as
    // "not set up" rather than as a failure with a scary message.
    return { ok: true, data: { ok: true, configured: false, planLabel: null, usage: null } }
  }

  const usage = await readUsage(key)
  if (usage.error) {
    return { ok: true, data: { ok: true, configured: true, error: usage.error, planLabel: null, usage: null } }
  }

  const windows = {}
  const vibe = quotaWindow(usage.vibe)
  const api = quotaWindow(usage.api)
  if (vibe) windows.Vibe = vibe
  if (api) windows.API = api

  return {
    ok: true,
    data: {
      ok: true,
      configured: true,
      planLabel: usage.plan ? `${usage.plan} plan` : null,
      usage: Object.keys(windows).length > 0 ? { windows } : null,
    },
  }
}

// ---------------------------------------------------------------------------
// verify jobs
//
// A job exists because the panel's route to this service is capped at 20 s by
// the host, while the check can wait 21 s for counters that lag. POST starts
// it, GET /verify/result?jobId= collects it.

const VERIFY_JOB_TTL_MS = 5 * 60_000
const verifyJobs = new Map()

function startVerifyJob(key) {
  const jobId = randomBytes(12).toString("base64url")
  const job = { state: "running", startedAt: Date.now(), result: null }
  verifyJobs.set(jobId, job)
  void (async () => {
    try {
      job.result = await verify(key)
    } catch (error) {
      job.result = {
        status: "error",
        message: error instanceof Error ? error.message : "verify failed",
      }
    } finally {
      job.state = "done"
    }
  })()
  // Bound the map even if nothing ever collects a job.
  setTimeout(() => verifyJobs.delete(jobId), VERIFY_JOB_TTL_MS).unref?.()
  return jobId
}

function scheduleJobExpiry(jobId) {
  const job = verifyJobs.get(jobId)
  if (!job || job.expiresAt) return
  job.expiresAt = Date.now()
  setTimeout(() => verifyJobs.delete(jobId), 60_000).unref?.()
}

// ---------------------------------------------------------------------------
// http

function json(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(body) })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on("data", (chunk) => {
      size += chunk.length
      if (size > 64 * 1024) {
        reject(new Error("body too large"))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")))
    req.on("error", reject)
  })
}

const server = http.createServer(async (req, res) => {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    json(res, 401, { error: "unauthorized" })
    return
  }

  const url = new URL(req.url ?? "/", "http://127.0.0.1")

  try {
    if (url.pathname === "/health") {
      json(res, 200, { ok: true, pid: process.pid })
      return
    }

    if (url.pathname === "/status") {
      const key = readKey()
      const settings = readSettings()
      const usage = key ? await readUsage(key) : null
      json(res, 200, {
        hasKey: Boolean(key),
        keyMask: maskKey(key),
        keyPath: currentKeyPath(),
        settings,
        usage,
      })
      return
    }

    if (url.pathname === "/key" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}")
      const key = typeof body.key === "string" ? body.key.trim() : ""
      if (!key.startsWith("mstrl_") || key.length < 20) {
        json(res, 400, { error: "That does not look like a Mistral API key." })
        return
      }
      // Validate before storing: a key that cannot list models is no use, and
      // storing it first would make the panel claim it is signed in.
      const check = await mistral("/models", { key })
      if (check.status !== 200) {
        json(res, 400, { error: `Mistral rejected that key: HTTP ${check.status}` })
        return
      }
      writeKey(key)
      json(res, 200, { ok: true, keyMask: maskKey(key) })
      return
    }

    if (url.pathname === "/key" && req.method === "DELETE") {
      deleteKey()
      json(res, 200, { ok: true })
      return
    }

    if (url.pathname === "/login/start" && req.method === "POST") {
      json(res, 200, await signInStart())
      return
    }

    if (url.pathname === "/login/poll") {
      json(res, 200, await signInPoll())
      return
    }

    if (url.pathname === "/login/exchange" && req.method === "POST") {
      json(res, 200, await signInExchange())
      return
    }

    if (url.pathname === "/verify" && req.method === "POST") {
      const key = readKey()
      if (!key) {
        json(res, 400, { error: "no key stored" })
        return
      }
      // Run it as a job. The panel reaches this service through the host's
      // proxy, which caps every request at 20 s (GUEST_REQUEST_TIMEOUT_MS) and
      // offers no override; the check itself can legitimately wait 21 s for
      // lagging counters. A synchronous handler would time out after the probe
      // was already billed.
      const jobId = startVerifyJob(key)
      json(res, 202, { jobId })
      return
    }

    if (url.pathname === "/verify/result") {
      const jobId = url.searchParams.get("jobId") ?? ""
      const job = verifyJobs.get(jobId)
      if (!job) {
        json(res, 404, { error: "unknown or expired job" })
        return
      }
      json(res, 200, job.state === "running" ? { state: "running", elapsedMs: Date.now() - job.startedAt } : { state: "done", result: job.result })
      // Keep a finished job long enough for a poller to collect it, then let
      // it go so a long-running service does not accumulate results.
      if (job.state === "done") scheduleJobExpiry(jobId)
      return
    }

    if (url.pathname === "/settings" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}")
      const patch = {}
      if (typeof body.name === "string") patch.name = body.name
      if (typeof body.baseURL === "string") patch.baseURL = body.baseURL
      if (typeof body.userAgent === "string") patch.userAgent = body.userAgent
      if (typeof body.probeModel === "string") patch.probeModel = body.probeModel
      json(res, 200, { ok: true, settings: writeSettings(patch) })
      return
    }

    // OpenChamber's quota provider protocol. It asks for usage and draws the
    // rows in the Session panel's Usage list itself, under whichever OpenCode
    // provider this service claims. That is what keeps the balances visible
    // when the provider is `vibe` rather than the built-in `mistral`.
    if (url.pathname === QUOTA_PATH && req.method === "POST") {
      json(res, 200, await quotaResponse(await readBody(req)))
      return
    }

    json(res, 404, { error: "not-found" })
  } catch (error) {
    json(res, 500, { error: error instanceof Error ? error.message : "service error" })
  }
})

server.listen(PORT, "127.0.0.1")

const shutdown = () => server.close(() => process.exit(0))
process.on("SIGTERM", shutdown)
process.on("SIGINT", shutdown)
