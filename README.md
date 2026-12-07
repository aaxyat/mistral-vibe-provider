# mistral-vibe-provider

An OpenChamber extension that registers the **Mistral Vibe proxy** as an OpenCode provider, so its models show up in the model picker without hand-editing `opencode.json`.

Installing the extension is enough. OpenChamber adds the bundled plugin to the OpenCode config it manages, and removing the extension takes it out again.

## What it registers

Provider `vibe`, OpenAI-compatible, one model:

| Field | Value |
|---|---|
| provider id | `vibe` |
| package | `aisdk:@ai-sdk/openai-compatible` |
| model id | `deepseek-v4-1-flash-1017` |
| name | DeepSeek V4.1 Flash (Vibe) |
| endpoint | `http://100.123.112.11:8788/openai/v1` (vibe-proxy on the tailnet) |

Only the model name is overridden on top of the SDK defaults. Model limits, tool support and reasoning variants come from the provider's own metadata, so nothing here can drift out of sync with a bad guess.

The key stays a reference, `{file:~/.config/opencode/mistral-api-key}` — the same key vibe-proxy holds on adguard. It is never copied into this repository, the plugin, or the config.

## What it does not do

- **No default model change.** Whatever model you selected stays selected. Point a session at `vibe/deepseek-v4-1-flash-1017` yourself when you want it.
- **No config writes.** The provider is registered at startup through the plugin API; `opencode.json` is untouched.
- **No network calls from the plugin.** It declares where the provider lives; OpenCode talks to the proxy.

Worth knowing before you switch to it: the Vibe proxy is backed by a Mistral key, so requests through it bill Mistral. If you are trying to avoid Mistral spend, stay on your flat-rate provider and leave this registered but unused.

## Install

In OpenChamber: **Settings → Extensions → Add**, paste this repository's Git URL, approve the capability dialog (*Add a plugin to OpenCode* and *Read its settings file*), then enable **Mistral Vibe Provider**.

The provider appears after OpenCode reloads. If it does not, restart the OpenCode server.

## Settings

Optional file at `~/.config/opencode/mistral-vibe-provider.json`, re-read when its mtime changes. Every key is optional:

```json
{
  "name": "Mistral Vibe (proxy)",
  "baseURL": "http://100.123.112.11:8788/openai/v1",
  "apiKey": "{file:~/.config/opencode/mistral-api-key}",
  "package": "aisdk:@ai-sdk/openai-compatible"
}
```

Change `baseURL` when vibe-proxy moves, or when you reach it by a different host. Change `apiKey` to point at a different key file.

Without the file the defaults above apply.

## How it works

`plugin/index.js` is an OpenCode server plugin. Its `setup` calls `ctx.provider.transform()`:

1. If provider `vibe` already exists — for example you still have the old hand-written `provider.vibe` block — it is updated in place instead of duplicated.
2. Otherwise the provider is added with `package`, `settings.baseURL`, `settings.apiKey`, and the model above.
3. Only the model's `name` is overridden; limits and capabilities stay as the SDK reports them.

It imports `@opencode/plugin` lazily. If that resolution differs between OpenCode builds, it falls back to the documented plain field names rather than failing to load.

## Layout

```
package.json          OpenChamber extension manifest (openchamber.contributes)
panel/index.html      rail panel: what is registered, where the settings live
plugin/index.js       the OpenCode server plugin
plugin/package.json   entry point OpenCode loads for this plugin directory
```

`contributes.filesystem` and `contributes.opencodePlugin` are runtime contributions, and OpenChamber rejects those without a panel page or a background entry — the panel is not decoration, it is what makes the manifest valid.

## License

MIT
