import { connectHost, HostRequestError } from "@openchamber/sdk"
import { applyHostReady } from "@openchamber/sdk/ui"

const host = connectHost()
const root = document.querySelector("#root")
if (!root) throw new Error("missing #root")

const el = (tag, className, text) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

const style = document.createElement("style")
style.textContent = `
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px 18px 22px;
    background: var(--oc-bg, #fff);
    color: var(--oc-fg, #111);
    font: 13px/1.5 var(--oc-font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif);
  }
  h1 { margin: 0 0 2px; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; }
  .lede { margin: 0 0 18px; color: var(--oc-muted, #666); max-width: 46ch; }
  section { border-top: 1px solid var(--oc-border, #e6e6e6); padding-top: 14px; margin-top: 14px; }
  section:first-of-type { border-top: 0; padding-top: 0; margin-top: 0; }
  h2 {
    margin: 0 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.07em; color: var(--oc-muted, #666);
  }
  .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .btn {
    appearance: none; border: 1px solid var(--oc-border, #d8d8d8); background: var(--oc-elevated, #fafafa);
    color: inherit; font: inherit; font-weight: 500; padding: 6px 12px; border-radius: var(--oc-radius, 7px);
    cursor: pointer;
  }
  .btn:hover:not(:disabled) { background: var(--oc-hover, #f0f0f0); }
  .btn:disabled { opacity: 0.55; cursor: default; }
  .btn.primary { background: var(--oc-primary, #2563eb); border-color: transparent; color: var(--oc-primary-fg, #fff); }
  .btn.primary:hover:not(:disabled) { filter: brightness(1.06); background: var(--oc-primary, #2563eb); }
  .btn.danger { color: var(--oc-error-text, #b42318); }
  input[type="password"], input[type="text"] {
    flex: 1 1 220px; min-width: 0; font: inherit; padding: 6px 9px; border-radius: var(--oc-radius, 7px);
    border: 1px solid var(--oc-border, #d8d8d8); background: var(--oc-elevated, #fff); color: inherit;
  }
  input:focus-visible, .btn:focus-visible { outline: 2px solid var(--oc-focus, #2563eb); outline-offset: 1px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; margin: 0; }
  dt { color: var(--oc-muted, #666); }
  dd { margin: 0; overflow-wrap: anywhere; }
  code {
    background: var(--oc-elevated, #f4f4f4); border-radius: 4px; padding: 1px 5px;
    font: 11.5px/1.4 var(--oc-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  }
  .meter { margin: 0 0 10px; }
  .meter-head { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 4px; }
  .meter-head b { font-weight: 600; }
  .meter-head span { color: var(--oc-muted, #666); font-variant-numeric: tabular-nums; }
  .bar { height: 6px; border-radius: 3px; background: var(--oc-border, #e6e6e6); overflow: hidden; }
  .bar > i { display: block; height: 100%; border-radius: 3px; background: var(--oc-primary, #2563eb); }
  .bar.muted > i { background: var(--oc-muted, #999); }
  .verdict { margin-top: 10px; padding: 9px 11px; border-radius: var(--oc-radius, 7px); border: 1px solid; }
  .verdict.good { border-color: var(--oc-success, #157f3d); color: var(--oc-success-text, #157f3d); }
  .verdict.bad { border-color: var(--oc-error, #b42318); color: var(--oc-error-text, #b42318); }
  .verdict.warn { border-color: var(--oc-warning, #b54708); color: var(--oc-warning-text, #b54708); }
  .verdict p { margin: 4px 0 0; }
  .note { margin: 10px 0 0; color: var(--oc-muted, #666); }
  .hidden { display: none !important; }
`
document.head.append(style)

// ---------------------------------------------------------------------------
// state

let state = {
  status: null,
  busy: false,
  error: null,
  signIn: null,
  pollTimer: null,
  verdict: null,
  verifyElapsedMs: null,
}

const view = {
  title: el("h1", null, "Mistral Vibe"),
  lede: el("p", "lede", "Point OpenCode at your Mistral plan. Requests carry the Vibe code marker, so they bill the Vibe allowance and not the API credits."),
  auth: el("section"),
  usage: el("section"),
  verify: el("section"),
  error: el("div", "verdict bad hidden"),
}

root.append(view.title, view.lede, view.auth, view.usage, view.verify, view.error)

function showError(message) {
  view.error.textContent = message ?? ""
  view.error.classList.toggle("hidden", !message)
}

// ---------------------------------------------------------------------------
// service calls

async function call(path, options = {}) {
  const result = await host.serviceRequest({
    method: options.method ?? "GET",
    path,
    body: options.body,
  })
  let parsed = null
  try {
    parsed = result.body ? JSON.parse(result.body) : null
  } catch {}
  if (result.status >= 400) {
    const message = parsed?.error ?? `request failed: HTTP ${result.status}`
    throw new HostRequestError("HOST_REJECTED", message)
  }
  return parsed
}

// ---------------------------------------------------------------------------
// render

function meter(label, node) {
  const wrap = el("div", "meter")
  wrap.setAttribute("role", "group")
  const head = el("div", "meter-head")
  const spent =
    node && Number.isFinite(node.used) && Number.isFinite(node.limit)
      ? `${money((node.used / 100) * node.limit)} of ${money(node.limit)}`
      : node && Number.isFinite(node.used)
        ? `${node.used.toFixed(2)}%`
        : "unavailable"
  head.append(el("b", null, label), el("span", null, spent))
  wrap.setAttribute(
    "aria-label",
    `${label}: ${spent}`,
  )

  const bar = el("div", "bar")
  bar.setAttribute("role", "progressbar")
  bar.setAttribute("aria-valuemin", "0")
  bar.setAttribute("aria-valuemax", "100")
  if (node && Number.isFinite(node.used)) {
    bar.setAttribute("aria-valuenow", String(Math.round(node.used)))
    bar.setAttribute("aria-valuetext", spent)
  }
  const fill = el("i")
  if (node && Number.isFinite(node.used)) {
    fill.style.width = `${Math.min(100, Math.max(0, node.used))}%`
  }
  // The API pool is the fallback, not the goal: its bar is muted so the eye
  // reads the Vibe bar as the one that matters.
  if (node && Number.isFinite(node.limit) && node.limit <= 15) bar.classList.add("muted")
  bar.append(fill)
  wrap.append(head, bar)
  return wrap
}

function renderAuth() {
  const status = state.status
  view.auth.replaceChildren(el("h2", null, "Account"))

  if (state.signIn) {
    const row = el("div", "row")
    row.append(
      el("p", "note", "Approve the sign-in in your browser, then come back. This panel checks every two seconds."),
    )
    view.auth.append(row)

    const actions = el("div", "row")
    const reopen = el("button", "btn", "Open the browser again")
    reopen.addEventListener("click", () => {
      if (state.signIn?.signInUrl) void host.openUrl(state.signIn.signInUrl)
    })
    const cancel = el("button", "btn", "Cancel")
    cancel.addEventListener("click", () => {
      stopPolling()
      state.signIn = null
      render()
    })
    actions.append(reopen, cancel)
    view.auth.append(actions)
    return
  }

  if (status?.hasKey) {
    const dl = el("dl")
    dl.append(el("dt", null, "Key"), el("dd", null, status.keyMask ?? "stored"))
    dl.append(el("dt", null, "Plan"), el("dd", null, status.usage?.plan ?? "—"))
    dl.append(el("dt", null, "File"), el("dd", null, status.keyPath ?? ""))
    view.auth.append(dl)

    const actions = el("div", "row")
    actions.style.marginTop = "12px"
    const signOut = el("button", "btn danger", "Sign out")
    signOut.addEventListener("click", () => void signOutKey())
    actions.append(signOut)
    view.auth.append(actions)
    return
  }

  const dl = el("dl")
  dl.append(el("dt", null, "Key"), el("dd", null, "Not signed in"))
  view.auth.append(dl)

  const actions = el("div", "row")
  actions.style.marginTop = "12px"
  const signIn = el("button", "btn primary", "Sign in with Mistral")
  signIn.disabled = state.busy
  signIn.addEventListener("click", () => void startSignIn())
  actions.append(signIn)
  view.auth.append(actions)

  const manual = el("div", "row")
  manual.style.marginTop = "10px"
  const input = document.createElement("input")
  input.type = "password"
  input.placeholder = "or paste an API key (mstrl_…)"
  input.autocomplete = "off"
  input.spellcheck = false
  input.setAttribute("aria-label", "Mistral API key")
  const paste = el("button", "btn", "Save key")
  paste.disabled = state.busy
  const submit = () => {
    const value = input.value.trim()
    if (value) void saveKey(value)
  }
  paste.addEventListener("click", submit)
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") submit()
  })
  manual.append(input, paste)
  view.auth.append(manual)

  view.auth.append(
    el(
      "p",
      "note",
      "The key is stored at mode 600 in your own config directory. It is readable by any process running as you — file permissions stop other users, not an agent with your shell.",
    ),
  )
}

function renderUsage() {
  const usage = state.status?.usage
  view.usage.replaceChildren(el("h2", null, "Allowance this month"))
  if (!usage) {
    view.usage.append(el("p", "note", "Sign in to read the plan's usage."))
    return
  }
  view.usage.append(meter("Vibe allowance", usage.vibe))
  view.usage.append(meter("API credits", usage.api))
  if (usage.error) view.usage.append(el("p", "note", usage.error))
  const resetAt = expiryMs(usage.vibe?.resetAt)
  if (resetAt !== null) {
    view.usage.append(el("p", "note", `Resets ${new Date(resetAt).toISOString().slice(0, 10)}.`))
  }
}

function renderVerify() {
  view.verify.replaceChildren(el("h2", null, "Billing check"))

  view.verify.append(
    el(
      "p",
      "lede",
      "Sends one small completion, then reads both allowances before and after. Whichever moved is the pool this provider bills.",
    ),
  )

  // Say what the check actually measures. The probe sets the marker itself, so
  // a "vibe" verdict proves Mistral honours the field — not that this
  // extension's overlay is on the wire. Those are two different claims and
  // conflating them is how a broken provider passes its own test.
  view.verify.append(
    el(
      "p",
      "note",
      "The check proves Mistral routes requests carrying this marker to the Vibe allowance. It does not verify that this provider attaches the marker; that part is the provider registration, visible in the model picker as vibe/*.",
    ),
  )

  const actions = el("div", "row")
  const run = el(
    "button",
    "btn",
    state.busy && state.verifyElapsedMs !== null
      ? `Checking… ${(state.verifyElapsedMs / 1000).toFixed(0)}s`
      : state.verdict && state.verdict.status !== "vibe"
        ? "Run it again"
        : "Verify billing",
  )
  run.disabled = state.busy || !state.status?.hasKey
  run.addEventListener("click", () => void runVerify())
  actions.append(run)
  view.verify.append(actions)

  const verdict = state.verdict
  if (!verdict) return

  const bad = verdict.status === "api" || verdict.status === "both" || verdict.status === "error"
  const tone = verdict.status === "vibe" ? "good" : bad ? "bad" : "warn"
  const heading =
    verdict.status === "vibe"
      ? "Billed to the Vibe allowance"
      : verdict.status === "api"
        ? "Billed to the API credits"
        : verdict.status === "both"
          ? "Both allowances moved"
          : verdict.status === "error"
            ? "Check failed"
            : "Inconclusive"

  const box = el("div", `verdict ${tone}`)
  box.append(el("b", null, heading))
  box.append(el("p", null, verdict.message ?? ""))

  if (verdict.pools) {
    const facts = el("dl")
    facts.style.marginTop = "10px"
    const add = (label, value) => facts.append(el("dt", null, label), el("dd", null, value))

    const vibe = verdict.pools.vibe
    const api = verdict.pools.api

    // Same convention as the bars above: what is spent, of what is available.
    if (vibe) add("Vibe used", `${money(vibe.used)} of ${money(vibe.limit)}`)
    add("Vibe this call", vibe?.delta > 0 ? "moved" : "unchanged")
    add("API this call", api?.delta > 0 ? "moved" : "unchanged")
    if (api) add("API used", `${money(api.used)} of ${money(api.limit)}`)
    if (verdict.tokens?.total != null) {
      add("This call", `${tokens(verdict.tokens.total)} · ${verdict.model ?? "probe"}`)
    }
    if (Number.isFinite(verdict.latencyMs)) add("Latency", `${verdict.latencyMs} ms`)
    box.append(facts)
  }

  view.verify.append(box)
}

// Dollars, at a precision the value deserves. A $150 pool reports cents; a
// sub-cent difference is not worth a paragraph of zeros.
function money(value) {
  if (!Number.isFinite(value)) return "—"
  if (value === 0) return "$0.00"
  return Math.abs(value) < 0.01 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`
}

function tokens(count) {
  if (!Number.isFinite(count)) return "—"
  return `${count} token${count === 1 ? "" : "s"}`
}

function render() {
  showError(state.error)
  renderAuth()
  renderUsage()
  renderVerify()
  const usage = state.status?.usage?.vibe
  if (usage) void host.setBadge(Math.round(usage.used))
}

// ---------------------------------------------------------------------------
// actions

async function refresh() {
  try {
    state.status = await call("/status")
    state.error = null
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error)
  }
  render()
}

async function startSignIn() {
  state.busy = true
  state.error = null
  render()
  try {
    const started = await call("/login/start", { method: "POST" })
    state.signIn = started
    if (started.signInUrl) await host.openUrl(started.signInUrl)
    startPolling()
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error)
  } finally {
    state.busy = false
    render()
  }
}

function stopPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer)
    state.pollTimer = null
  }
}

function startPolling() {
  stopPolling()
  state.pollTimer = setInterval(() => void poll(), 2000)
}

// Sign-in processes expire upstream. Stop polling on our own clock too, so an
// abandoned browser tab does not leave a request every two seconds forever.
function expiryMs(value) {
  if (value === null || value === undefined) return null
  // The field is an ISO string today, but a numeric epoch is a plausible
  // upstream change and Date.parse() on a number is NaN, which would make the
  // guard silently never fire.
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 1e12 ? value * 1000 : value
  }
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function signInExpired() {
  const deadline = expiryMs(state.signIn?.expiresAt)
  return deadline !== null && Date.now() > deadline
}

async function poll() {
  if (!state.signIn) {
    stopPolling()
    return
  }
  if (signInExpired()) {
    stopPolling()
    state.signIn = null
    state.error = "The sign-in expired before it was approved. Start again."
    render()
    return
  }
  try {
    const result = await call("/login/poll")
    if (result.status === "completed") {
      stopPolling()
      await call("/login/exchange", { method: "POST" })
      state.signIn = null
      await refresh()
      return
    }
    if (result.status === "expired" || result.status === "denied" || result.status === "error") {
      stopPolling()
      state.signIn = null
      state.error =
        result.status === "denied"
          ? "The sign-in was denied in the browser."
          : result.status === "expired"
            ? "The sign-in expired. Start again."
            : `Sign-in failed: ${result.message ?? "unknown error"}`
      render()
    }
  } catch (error) {
    stopPolling()
    state.signIn = null
    state.error = error instanceof Error ? error.message : String(error)
    render()
  }
}

async function saveKey(value) {
  state.busy = true
  state.error = null
  render()
  try {
    await call("/key", { method: "POST", body: JSON.stringify({ key: value }) })
    await refresh()
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error)
  } finally {
    state.busy = false
    render()
  }
}

async function signOutKey() {
  state.busy = true
  render()
  try {
    await call("/key", { method: "DELETE" })
    state.verdict = null
    await refresh()
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error)
  } finally {
    state.busy = false
    render()
  }
}

async function runVerify() {
  state.busy = true
  state.verdict = null
  state.error = null
  render()
  try {
    const started = await call("/verify", { method: "POST" })
    const jobId = started?.jobId
    if (!jobId) throw new Error("the service did not start a check")

    // Poll the job. Each round trip stays well inside the host's 20 s cap,
    // which the check itself can exceed while it waits for lagging counters.
    const deadline = Date.now() + 120_000
    for (;;) {
      if (Date.now() > deadline) throw new Error("the check did not finish in two minutes")
      await new Promise((resolve) => setTimeout(resolve, 1500))
      const poll = await call(`/verify/result?jobId=${encodeURIComponent(jobId)}`)
      if (poll.state === "done") {
        state.verdict = poll.result
        break
      }
      state.verifyElapsedMs = poll.elapsedMs ?? null
      render()
    }
  } catch (error) {
    state.verdict = {
      status: "error",
      message: error instanceof Error ? error.message : String(error),
    }
  } finally {
    state.busy = false
    state.verifyElapsedMs = null
    render()
  }
}

// ---------------------------------------------------------------------------

const ready = (payload) => {
  applyHostReady(payload, document.documentElement)
}

host.onReady(ready)
void refresh()
