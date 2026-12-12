/**
 * Host half of the OpenCode Go usage bundle.
 *
 * Answers one authenticated JSON route for the Client panel:
 *   GET /plugin/opencode-go-usage[?refresh=1]
 *
 * The route reads the API key the Models page stores for the `opencode-go`
 * provider (`apiKeyEnv: OPENCODE_GO_API_KEY`) through `ctx.credentials` on
 * every operation, so a replaced key reaches the next read without a restart.
 * The key stays in this process: the response carries meters, spend totals and
 * the key's public prefix only.
 */

/** Go allowance meters: the 5-hour window, the week, and the month. */
const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage'
/** Workspace, key scopes and plan role — used to explain what is readable. */
const ME_URL = 'https://opencode.ai/console/api/v2/me'
/** Per-day CSV export; needs the `usage:read` scope on the API key. */
const EXPORT_URL = 'https://opencode.ai/console/api/v2/usage/export'

/** Route the Client half fetches, document-relative from the page. */
const ROUTE_PATH = '/plugin/opencode-go-usage'
const RANGES = new Set(['7d', '30d', '90d'])
const REQUEST_TIMEOUT_MS = 15_000
const ONE_US_DOLLAR_IN_MICRO_CENTS = 100_000_000
const CHART_DAYS = 7

export const inject = ['webServer']

/**
 * Normalize the row config so a partial override in a profile patch keeps
 * defaults for every field it omits.
 * @param {Record<string, unknown>} config - the Loader row config.
 * @returns {{ tokenEnv: string, refreshMs: number, range: string }} resolved options.
 */
function resolveOptions(config) {
  const source = config !== null && typeof config === 'object' ? config : {}
  const tokenEnv = typeof source.tokenEnv === 'string' && source.tokenEnv.trim() !== ''
    ? source.tokenEnv.trim()
    : 'OPENCODE_GO_API_KEY'
  const refreshRaw = Number(source.refreshMs)
  const refreshMs = Number.isFinite(refreshRaw) ? Math.min(3_600_000, Math.max(15_000, Math.round(refreshRaw))) : 60_000
  const range = typeof source.range === 'string' && RANGES.has(source.range) ? source.range : '7d'
  return { tokenEnv, refreshMs, range }
}

/**
 * Split one CSV line, honoring doubled quotes inside a quoted cell.
 * @param {string} line - the raw line.
 * @returns {string[]} the cells.
 */
function splitCsvLine(line) {
  const cells = []
  let value = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          value += '"'
          index += 1
        } else quoted = false
      } else value += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      cells.push(value)
      value = ''
    } else value += char
  }
  cells.push(value)
  return cells
}

/**
 * Strip the spreadsheet-safety apostrophe the export prefixes to text cells.
 * @param {string | undefined} value - the raw cell.
 * @returns {string} the display value.
 */
function textCell(value) {
  if (typeof value !== 'string') return ''
  return value.startsWith("'") ? value.slice(1) : value
}

/**
 * Read one response as JSON without throwing on a non-2xx status.
 * @param {string} url - absolute URL.
 * @param {string} token - bearer token.
 * @returns {Promise<{ status: number, ok: boolean, body: unknown, text: string }>} the response.
 */
async function requestJson(url, token) {
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = undefined
  }
  return { status: response.status, ok: response.ok, body, text }
}

/**
 * Error message carried by an OpenCode Console error body.
 * @param {unknown} body - parsed response body.
 * @returns {string | undefined} the message.
 */
function errorMessageOf(body) {
  if (body === null || typeof body !== 'object') return undefined
  const error = body.error
  if (error !== null && typeof error === 'object' && typeof error.message === 'string') return error.message
  return undefined
}

/**
 * Normalize one meter so the Client renders the same shape for `rolling`,
 * `weekly` and `monthly`.
 * @param {unknown} meter - the meter from the Go usage response.
 * @returns {{ status: string, percent: number, resetsAt: string | null } | null} the meter.
 */
function normalizeMeter(meter) {
  if (meter === null || typeof meter !== 'object') return null
  const percentRaw = Number(meter.percent)
  return {
    status: typeof meter.status === 'string' ? meter.status : 'ok',
    percent: Number.isFinite(percentRaw) ? Math.min(100, Math.max(0, Math.round(percentRaw))) : 0,
    resetsAt: typeof meter.resetsAt === 'string' ? meter.resetsAt : null,
  }
}

/**
 * Aggregate the usage export CSV into totals, per-model rows, today's share,
 * and a zero-filled week for the panel's small chart.
 * @param {string} text - the CSV body.
 * @returns {object} the spend summary.
 */
function summarizeCsv(text) {
  const lines = text.split(/\r?\n/)
  const headerLine = lines[0]
  if (typeof headerLine !== 'string' || headerLine === '') return null
  const header = splitCsvLine(headerLine).map(name => name.trim())
  if (!header.includes('cost_usd') || !header.includes('day')) return null
  const column = new Map(header.map((name, index) => [name, index]))
  const pick = (cells, name) => {
    const index = column.get(name)
    return index === undefined ? undefined : cells[index]
  }
  const count = (cells, name) => {
    const value = Number.parseInt(pick(cells, name) ?? '', 10)
    return Number.isFinite(value) ? value : 0
  }

  const totals = {
    costUsd: 0, requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0,
  }
  const byModel = new Map()
  const byDay = new Map()
  let modelCount = 0
  let rowCount = 0

  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index]
    if (typeof line !== 'string' || line === '') continue
    const cells = splitCsvLine(line)
    if (cells.length < header.length) continue
    rowCount += 1

    const micro = Number.parseInt(pick(cells, 'cost_micro_cents') ?? '', 10)
    const microUsd = Number.isFinite(micro) ? micro / ONE_US_DOLLAR_IN_MICRO_CENTS : undefined
    const parsedUsd = Number.parseFloat(pick(cells, 'cost_usd') ?? '')
    const costUsd = microUsd ?? (Number.isFinite(parsedUsd) ? parsedUsd : 0)

    const tokens = count(cells, 'input_tokens') + count(cells, 'output_tokens')
      + count(cells, 'cache_read_tokens') + count(cells, 'cache_write_5m_tokens')
      + count(cells, 'cache_write_1h_tokens')

    totals.costUsd += costUsd
    totals.requests += count(cells, 'requests')
    totals.inputTokens += count(cells, 'input_tokens')
    totals.outputTokens += count(cells, 'output_tokens')
    totals.cacheReadTokens += count(cells, 'cache_read_tokens')
    totals.cacheWriteTokens += count(cells, 'cache_write_5m_tokens') + count(cells, 'cache_write_1h_tokens')

    const provider = textCell(pick(cells, 'provider'))
    const model = textCell(pick(cells, 'model'))
    const modelKey = `${provider}/${model}`
    const modelRow = byModel.get(modelKey) ?? { provider, model, costUsd: 0, requests: 0, tokens: 0 }
    modelRow.costUsd += costUsd
    modelRow.requests += count(cells, 'requests')
    modelRow.tokens += tokens
    byModel.set(modelKey, modelRow)
    modelCount = byModel.size

    const day = textCell(pick(cells, 'day'))
    if (day !== '') byDay.set(day, (byDay.get(day) ?? 0) + costUsd)
  }

  const today = new Date().toISOString().slice(0, 10)
  const days = []
  for (let offset = CHART_DAYS - 1; offset >= 0; offset -= 1) {
    const stamp = new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)
    days.push({ day: stamp, costUsd: Math.round((byDay.get(stamp) ?? 0) * 1e6) / 1e6 })
  }

  return {
    totals: {
      costUsd: Math.round(totals.costUsd * 1e6) / 1e6,
      requests: totals.requests,
      inputTokens: totals.inputTokens,
      outputTokens: totals.outputTokens,
      cacheReadTokens: totals.cacheReadTokens,
      cacheWriteTokens: totals.cacheWriteTokens,
    },
    today: { day: today, costUsd: Math.round((byDay.get(today) ?? 0) * 1e6) / 1e6 },
    days,
    models: [...byModel.values()]
      .sort((left, right) => right.costUsd - left.costUsd || right.tokens - left.tokens)
      .slice(0, 8)
      .map(row => ({
        provider: row.provider,
        model: row.model,
        costUsd: Math.round(row.costUsd * 1e6) / 1e6,
        requests: row.requests,
        tokens: row.tokens,
      })),
    modelCount,
    rowCount,
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - the plugin context.
 * @param {Record<string, unknown>} config - the Loader row config.
 */
export function apply(ctx, config = {}) {
  const options = resolveOptions(config)
  let snapshotCache = { value: undefined, at: 0 }
  let snapshotPending
  let spendCache = { token: undefined, value: undefined, at: 0 }
  let spendPending

  /**
   * Resolve the configured credential reference on this operation only.
   * @returns {Promise<{ token: string | undefined, source: string | undefined, available: boolean }>} the credential.
   */
  async function resolveCredential() {
    const credentials = ctx.get('credentials')
    if (credentials === undefined) return { token: undefined, source: undefined, available: false }
    const hit = await credentials.resolve(options.tokenEnv)
    if (hit === undefined) return { token: undefined, source: undefined, available: true }
    return { token: hit.value, source: hit.source, available: true }
  }

  /**
   * Read the usage export once per token; failures are cached too, so a key
   * without the scope does not re-download on every poll.
   * @param {string} token - bearer token.
   * @param {boolean} force - bypass the cache.
   * @returns {Promise<object>} the spend block.
   */
  async function loadSpend(token, force) {
    const now = Date.now()
    const ttl = Math.max(300_000, options.refreshMs * 5)
    if (!force && spendCache.token === token && spendCache.value !== undefined && now - spendCache.at < ttl) {
      return spendCache.value
    }
    if (spendPending !== undefined) return spendPending
    spendPending = (async () => {
      let value
      try {
        const response = await fetch(`${EXPORT_URL}?range=${options.range}`, {
          headers: { authorization: `Bearer ${token}`, accept: 'text/csv' },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        })
        const text = await response.text()
        if (response.ok) {
          const summary = summarizeCsv(text)
          value = summary === null
            ? { available: false, reason: 'unreadable', message: 'The usage export had no rows.' }
            : { available: true, range: options.range, ...summary }
        } else {
          let body
          try {
            body = JSON.parse(text)
          } catch {
            body = undefined
          }
          const missingScope = response.status === 403
          value = {
            available: false,
            range: options.range,
            reason: missingScope ? 'missing-scope' : 'refused',
            status: response.status,
            message: errorMessageOf(body) ?? `Usage export answered HTTP ${response.status}.`,
          }
        }
      } catch (error) {
        value = {
          available: false,
          range: options.range,
          reason: 'unreachable',
          message: error instanceof Error ? error.message : String(error),
        }
      }
      spendCache = { token, value, at: Date.now() }
      return value
    })().finally(() => {
      spendPending = undefined
    })
    return spendPending
  }

  /**
   * Build one snapshot: workspace facts, Go meters, and spend when readable.
   * @returns {Promise<object>} the Client payload.
   */
  async function buildSnapshot() {
    const fetchedAt = new Date().toISOString()
    const credential = await resolveCredential()
    if (!credential.available) {
      return { ok: false, connected: false, reason: 'credentials-unavailable', tokenEnv: options.tokenEnv, fetchedAt }
    }
    if (credential.token === undefined) {
      return { ok: false, connected: false, reason: 'no-credential', tokenEnv: options.tokenEnv, fetchedAt }
    }
    const token = credential.token

    const [meResult, usageResult] = await Promise.allSettled([
      requestJson(ME_URL, token),
      requestJson(USAGE_URL, token),
    ])
    const me = meResult.status === 'fulfilled' ? meResult.value : undefined
    const usage = usageResult.status === 'fulfilled' ? usageResult.value : undefined

    const facts = me !== undefined && me.ok && me.body !== null && typeof me.body === 'object' ? me.body : {}
    const key = {
      env: options.tokenEnv,
      source: credential.source,
      prefix: typeof facts.credential?.key_prefix === 'string' ? facts.credential.key_prefix : undefined,
      workspace: typeof facts.workspace?.name === 'string' ? facts.workspace.name : undefined,
      role: typeof facts.effective_role === 'string' ? facts.effective_role : undefined,
      permissions: typeof facts.permissions === 'string' ? facts.permissions : undefined,
      scopes: Array.isArray(facts.scopes) ? facts.scopes.filter(scope => typeof scope === 'string') : undefined,
      expiresAt: typeof facts.credential?.expires_at === 'string' ? facts.credential.expires_at : undefined,
    }

    if (usage === undefined) {
      const reason = usageResult.status === 'rejected' ? usageResult.reason : undefined
      return {
        ok: false,
        connected: true,
        reason: 'unreachable',
        message: reason instanceof Error ? reason.message : 'The Go usage endpoint could not be reached.',
        token: key,
        fetchedAt,
        refreshMs: options.refreshMs,
        range: options.range,
      }
    }
    if (!usage.ok) {
      const message = errorMessageOf(usage.body) ?? `The Go usage endpoint answered HTTP ${usage.status}.`
      // A 403 is only an entitlement fact when OpenCode says so; other refusals
      // keep their own message instead of being reported as "not subscribed".
      const errorType = usage.body !== null && typeof usage.body === 'object'
        && usage.body.error !== null && typeof usage.body.error === 'object'
        ? usage.body.error.type
        : undefined
      const reason = usage.status === 401
        ? 'unauthorized'
        : usage.status === 403 && (errorType === 'EntitlementError' || /subscription/i.test(message))
          ? 'not-covered'
          : 'upstream'
      return {
        ok: false,
        connected: true,
        reason,
        message,
        status: usage.status,
        token: key,
        fetchedAt,
        refreshMs: options.refreshMs,
        range: options.range,
      }
    }

    const metersRaw = usage.body !== null && typeof usage.body === 'object' ? usage.body.usage : undefined
    const usageMeters = {
      rolling: normalizeMeter(metersRaw?.rolling),
      weekly: normalizeMeter(metersRaw?.weekly),
      monthly: normalizeMeter(metersRaw?.monthly),
    }
    const scopes = key.scopes
    const spendAllowed = scopes === undefined || scopes.includes('usage:read')
    const spend = spendAllowed
      ? await loadSpend(token, false)
      : {
          available: false,
          range: options.range,
          reason: 'missing-scope',
          message: 'This API key is missing the required scope: usage:read.',
        }

    return {
      ok: true,
      connected: true,
      fetchedAt,
      refreshMs: options.refreshMs,
      range: options.range,
      token: key,
      usage: usageMeters,
      spend,
    }
  }

  /**
   * Serve the cached snapshot, rebuilding it when stale or forced.
   * @param {boolean} force - ignore the cache.
   * @returns {Promise<object>} the Client payload.
   */
  async function loadSnapshot(force) {
    const now = Date.now()
    if (!force && snapshotCache.value !== undefined && now - snapshotCache.at < options.refreshMs) {
      return snapshotCache.value
    }
    if (snapshotPending !== undefined) return snapshotPending
    snapshotPending = buildSnapshot()
      .catch(error => ({
        ok: false,
        connected: true,
        reason: 'internal',
        message: error instanceof Error ? error.message : String(error),
        tokenEnv: options.tokenEnv,
        fetchedAt: new Date().toISOString(),
      }))
      .then((value) => {
        // "Not connected yet" is a cheap local fact: re-check it on the next
        // poll so a key saved in Settings appears without waiting for the TTL.
        snapshotCache = value.connected === false
          ? { value: undefined, at: 0 }
          : { value, at: Date.now() }
        return value
      })
      .finally(() => {
        snapshotPending = undefined
      })
    return snapshotPending
  }

  /**
   * Answer one page read: JSON, never cached, and never containing the key.
   * @param {Request} request - the page request.
   * @returns {Promise<Response>} the snapshot.
   */
  async function serve(request) {
    const url = new URL(request.url, 'http://localhost')
    const force = url.searchParams.get('refresh') === '1'
    if (force) spendCache = { token: undefined, value: undefined, at: 0 }
    const payload = await loadSnapshot(force)
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    })
  }

  ctx.effect(
    () => ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      auth: 'required',
      resource: serve,
    }),
    'opencode-go-usage: usage endpoint',
  )

  ctx.logger?.debug?.(`opencode-go-usage: serving ${ROUTE_PATH} for ${options.tokenEnv}`)
}
