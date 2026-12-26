// Renders panel/index.html against a fake OpenChamber host so the UI can be
// checked without installing the extension.
//
// The panel talks to the host over postMessage (openchamber.sdk). This script
// answers the same envelope the real host does, with fixture data.
//
// Run: node scripts/preview-panel.mjs [signed-out|signed-in|verdict]

import { chromium } from "playwright"
import { resolve } from "node:path"

const scenario = process.argv[2] ?? "signed-out"

const fixtures = {
  "signed-out": {
    status: {
      hasKey: false,
      keyMask: null,
      keyPath: "~/.config/opencode/mistral-vibe-key",
      settings: {},
      usage: null,
    },
  },
  "signed-in": {
    status: {
      hasKey: true,
      keyMask: "mstrl_…tIWu (45 chars)",
      keyPath: "~/.config/opencode/mistral-vibe-key",
      settings: {},
      usage: {
        plan: "EDU",
        payg: false,
        vibe: { used: 10.92, limit: 150, resetAt: "2027-01-01T00:00:00Z" },
        api: { used: 6.45, limit: 15, resetAt: "2027-01-01T00:00:00Z" },
        error: null,
      },
    },
  },
  verdict: {
    status: {
      hasKey: true,
      keyMask: "mstrl_…tIWu (45 chars)",
      keyPath: "~/.config/opencode/mistral-vibe-key",
      settings: {},
      usage: {
        plan: "EDU",
        payg: false,
        vibe: { used: 10.92, limit: 150, resetAt: "2027-01-01T00:00:00Z" },
        api: { used: 6.45, limit: 15, resetAt: "2027-01-01T00:00:00Z" },
        error: null,
      },
    },
    verify: {
      status: "vibe",
      message: "The Vibe allowance moved and the API credits did not, so this provider bills the plan.",
      pools: {
        vibe: { used: 16.54, limit: 150, delta: 5.7e-6, resetAt: "2027-01-01T00:00:00Z" },
        api: { used: 0.97, limit: 15, delta: 0, resetAt: "2027-01-01T00:00:00Z" },
      },
      tokens: { prompt: 11, completion: 2, total: 13 },
      latencyMs: 368,
      waitedMs: 3000,
      model: "deepseek-v4-1-flash-1017",
      vibeDelta: 3.8e-6,
      apiDelta: 0,
    },
  },
}

const fixture = fixtures[scenario] ?? fixtures["signed-out"]

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 380, height: 720 } })

const errors = []
page.on("pageerror", (error) => errors.push(error.message))
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text())
})

// The host protocol: the guest posts `{channel:"openchamber.sdk", v:1, ...}`
// to parent and expects a `{type:"ready"}` first, then replies per request id.
await page.addInitScript(({ fixture }) => {
  const CHANNEL = "openchamber.sdk"
  const frame = window

  // A stand-in parent. connectHost rejects when parent === window, and
  // postMessage must land back in this frame with `source` set to the fake
  // parent so its source check passes. A DedicatedWorkerGlobalScope-free
  // MessagePort stands in for the parent's event target.
  const parent = new MessageChannel().port1
  parent.postMessage = (message) => {
    setTimeout(() => {
      frame.dispatchEvent(new MessageEvent("message", { source: parent, data: message }))
    }, 0)
  }
  Object.defineProperty(frame, "parent", { value: parent, configurable: true })

  const ready = {
    channel: CHANNEL,
    v: 1,
    type: "ready",
    payload: {
      theme: {
        mode: "light",
        surface: "panel",
        tokens: {
          background: "#ffffff",
          foreground: "#16181d",
          muted: "#6b7280",
          border: "#e5e7eb",
          elevated: "#fafafa",
          hover: "#f3f4f6",
          primary: "#2563eb",
          primaryForeground: "#ffffff",
          success: "#157f3d",
          error: "#b42318",
          warning: "#b54708",
          focus: "#2563eb",
          font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
          mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
          radius: "7px",
        },
      },
      surface: "panel",
    },
  }

  const answer = (id, payload) => {
    parent.postMessage({ channel: CHANNEL, v: 1, type: "result", id, ok: true, payload })
  }

  frame.addEventListener("message", (event) => {
    const data = event.data
    if (!data || data.channel !== CHANNEL) return

    if (data.type === "hello") {
      setTimeout(() => parent.postMessage(ready), 10)
      return
    }

    if (data.type === "service-request") {
      const path = data.payload?.path
      if (path === "/status") {
        answer(data.id, { status: 200, body: JSON.stringify(fixture.status) })
        return
      }
      if (path === "/verify") {
        answer(data.id, { status: 200, body: JSON.stringify(fixture.verify) })
        return
      }
      answer(data.id, { status: 200, body: JSON.stringify({ ok: true }) })
      return
    }

    // openUrl, setBadge, toast: acknowledge with a bare result.
    answer(data.id, { ok: true })
  })
}, { fixture })

await page.goto(`file://${resolve("panel/index.html")}`)
await page.waitForTimeout(600)

if (scenario === "verdict") {
  await page.getByRole("button", { name: "Verify billing" }).click()
  await page.waitForTimeout(400)
}

await page.screenshot({ path: `/tmp/vibe-panel-${scenario}.png`, fullPage: true })
console.log(`screenshot: /tmp/vibe-panel-${scenario}.png`)
console.log(`errors: ${errors.length === 0 ? "none" : errors.join(" | ")}`)

await browser.close()
