// Bundles panel/src/main.js into panel/main.js as a classic IIFE.
//
// The panel iframe cannot load ES modules, and OpenChamber installs a package
// from Git without building it, so panel/main.js is committed.

import { writeFile } from "node:fs/promises"
import { resolve } from "node:path"

const result = await Bun.build({
  entrypoints: [resolve("panel/src/main.js")],
  format: "iife",
  target: "browser",
  minify: true,
})

const artifact = result.outputs[0]
if (!result.success || !artifact) {
  console.error(result.logs.map((log) => log.message).join("\n") || "panel build failed")
  process.exit(1)
}

await writeFile(resolve("panel/main.js"), await artifact.text())
console.log(`panel/main.js  ${(artifact.size / 1024).toFixed(1)} KB`)
