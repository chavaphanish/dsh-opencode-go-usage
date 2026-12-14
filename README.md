# OpenCode Go usage for DeepSeek Harness

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) bundle that
puts your **OpenCode Go** allowance and spend under the message composer, inside
the Harness — no separate dashboard to open.

![The reading under the composer: a Go pill and a dialog with three allowance meters and a week of spend](docs/preview.svg)

## What it does

- **A pill under the composer** reports the allowance window closest to its
  limit (`5h`, `wk`, `mo`) and today's billed spend, so one compact row is
  enough at a glance.
- **Click it** for a dialog with the 5-hour, weekly, and monthly meters —
  percentage used, a bar that turns amber from 70% and red from 90%, reset
  times, and *Limit reached* when a window is used up.
- **Spend** for the last 7 days (configurable): total, today (UTC), request and
  token counts, a daily chart, and the top models by cost — or by tokens when
  everything is plan-covered.
- **Refresh** on demand; the panel otherwise polls once a minute and pauses
  while the tab is hidden.

## Requirements

- DeepSeek Harness `^0.3.0-rc.1` (declared in `engines.dsh`; Discover shows the
  entry as incompatible on other versions instead of installing it).
- An OpenCode API key connected for the `opencode-go` provider — **Settings ›
  Models**, stored as `OPENCODE_GO_API_KEY` by default. The pill stays hidden
  until one is connected.
- Optional: the key's **Usage › Read** permission for the spend section
  (OpenCode Console → Settings → API keys). The allowance meters work without it.

## Install

### From the command line

```bash
dsh plugin --profile web add github:chavaphanish/dsh-opencode-go-usage
```

This installs the repository's current default branch. The paths below pin a
specific release instead.

### From the plugin index (Discover)

**Plugins → Discover → Add index source** and paste:

```
https://github.com/chavaphanish/dsh-opencode-go-usage
```

The repository root holds an [`index.json`](index.json) in plugin-market format 1,
so Discover reads this repository directly. Its 1.0.0 entry installs the commit
pinned there; later releases add newer versions to the same file.

### From a Git spec or npm

**Plugins → Add plugin** and paste either:

```
git+https://github.com/chavaphanish/dsh-opencode-go-usage.git#a1ebcf21ecd65a7bbd694b21bcc3186687f46b38
@chavaphanish/dsh-opencode-go-usage@1.0.0
```

The Git spec works today. The npm spec works once the package is published from
this directory (`npm publish`; `publishConfig` already declares public access).

### From a checkout (development)

Point **Add plugin** at this directory. It installs as a `link:` dependency, so
edits reach the running app on the next recomposition; no rebuild step is
needed because the Host and Client halves are plain JavaScript.

## Using it

1. Open any chat session and look under the message input, after the built-in
   speed and cache readings: **`Go · mo 61%`**.
2. Click it. The dialog shows the three limits, then spend.
3. Close with **Escape**, the **×**, or a click outside.

The percentages are **of each window's own limit** — the 5-hour limit is 20% of
the monthly allowance and the weekly limit is 50%, so compare percentages only
within one window. Inside the Go subscription, usage bills at `$0.00`; only
overage or balance spending shows as real cost, and the card says so.

## Configuration

Override the row by id in the profile's `cordis.patch.yml` layer:

```yaml
- id: opencode-go-usage
  name: '@chavaphanish/dsh-opencode-go-usage'
  config:
    range: 30d
```

| Field | Default | Meaning |
|---|---|---|
| `tokenEnv` | `OPENCODE_GO_API_KEY` | Credential reference resolved through `ctx.credentials`. |
| `refreshMs` | `60000` | Host cache lifetime, clamped to 15 s–1 h. |
| `range` | `7d` | Spend window: `7d`, `30d`, or `90d` (the export's supported ranges). |

An override replaces the whole row config; omitted fields fall back to the
defaults above.

## Data and privacy

- The API key is read on the Host through `ctx.credentials` on every operation,
  so a replaced key works without a restart. **It is never sent to the page**;
  the response carries the key's public prefix only.
- Outbound requests go to `opencode.ai` only:
  `GET /inference/go/v1/usage` for the meters, `GET /console/api/v2/me` for key
  scopes, and `GET /console/api/v2/usage/export?range=…` for spend when the key
  may read it.
- Reads are cached on the Host (one minute; spend five minutes), and the page
  asks the Host route `plugin/opencode-go-usage` on the same origin, which
  requires the authenticated owner session.
- Turning the plugin off removes the pill and the route and stops all requests.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| No pill under the composer | No `opencode-go` key connected, or no session open (the dock renders with a session). Connect the key in **Settings › Models**, open a session, refresh the page once. |
| Pill says *OpenCode Go key rejected* | The stored key was revoked or replaced; re-enter it in Settings › Models. |
| *Spend needs the Usage › Read permission* | Enable that scope on the key in the OpenCode Console, then press **Refresh**. |
| Entry disabled in Discover | The index version's `engines.dsh` does not accept the running Harness version. |
| Pill appears after up to a minute | The first read runs at startup; the Host re-checks an unconfigured key immediately, so a newly saved key shows on the next poll. |

## How it works

| File | Role |
|---|---|
| `index.js` | Host half: resolves the credential, calls OpenCode, caches snapshots and spend, and serves the authenticated `GET /plugin/opencode-go-usage` route. |
| `client.js` | Client half: registers the composer-dock reading and the `shell.overlay` dialog; en/zh copy; no framework imports beyond React. |
| `cordis.patch.yml` | Inserts the `opencode-go-usage` row and its defaults. |
| `locale/en.json` | Plugin-manager display metadata and the detail document pointer. |
| `docs/DETAIL.md`, `docs/preview.svg` | The plugin page's single feature image. |
| `icon.svg` | Plugin icon. |
| `index.json` | Format-1 plugin-market index for this repository. |

## Development

```bash
pnpm pack --pack-destination dist     # inspect what ships
npm publish                           # publishConfig declares public access
```

The package has no dependencies and no build step. Before releasing, check that
the package name, the `name` in `cordis.patch.yml`, and the
`window.__ModuleLoader__.load({ id })` in `client.js` all match — a mismatch
loads the Host half but silently drops the Client half. Bump `version`, publish,
then add the version and its Unix-seconds publish time to `index.json` — pin the
release commit for a Git source, or switch the source to `{"type":"npm"}` once
the package is on the registry.

## Listing

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT — see [LICENSE](LICENSE).
