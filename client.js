/**
 * Client half of the OpenCode Go usage bundle.
 *
 * The composer dock holds one compact reading of the Go allowance; clicking it
 * opens a host-style dialog (a `shell.overlay` entry) with the three meters,
 * their reset times, and spend when the API key can read it. Every figure comes
 * from this package's own Host route (`plugin/opencode-go-usage`); the page
 * never sees the API key.
 */
window.__ModuleLoader__.load({
  id: '@chavaphanish/dsh-opencode-go-usage',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'opencode-go-usage'
    const ENDPOINT = 'plugin/opencode-go-usage'
    const POLL_MS = 60_000
    const DIALOG_ID = 'opencode-go-usage-dialog'

    const EN = {
      'dock.label': 'OpenCode Go usage',
      'panel.title': 'OpenCode Go usage',
      'panel.close': 'Close',
      'panel.refresh': 'Refresh',
      'panel.refreshing': 'Refreshing…',
      'panel.updated': 'Updated {time}',
      'panel.key': '{prefix} · {source}',
      'panel.allowance': 'Allowance',
      'panel.spend': 'Spend · {range}',
      'meter.rolling': '5-hour limit',
      'meter.weekly': 'Weekly limit',
      'meter.monthly': 'Monthly limit',
      'meter.resets': 'resets {when}',
      'meter.limitReached': 'Limit reached',
      'meter.missing': 'Not reported',
      'spend.total': '{cost} total',
      'spend.requests': '{count} requests',
      'spend.tokens': '{count} tokens',
      'spend.todayUtc': 'Today (UTC) {cost}',
      'spend.modelsByCost': 'By model · spend',
      'spend.modelsByTokens': 'By model · tokens',
      'spend.noScope': 'Spend needs the Usage › Read permission on this API key. Enable it in the OpenCode Console under Settings › API keys; the allowance meters above keep working either way.',
      'spend.unavailable': 'Spend is unavailable: {message}',
      'spend.included': 'Go-covered usage bills at $0.00; only usage beyond the allowance or on balance appears here.',
      'spend.empty': 'No usage in this window.',
      'spend.chartAria': 'Daily spend for the last 7 days (UTC). Highest: {day}, {cost}.',
      'pill.prefix': 'Go',
      'pill.window.rolling': '5h',
      'pill.window.weekly': 'wk',
      'pill.window.monthly': 'mo',
      'pill.summary': '{window} {percent}%',
      'pill.cost': '{cost}',
      'pill.aria': '5-hour {rolling}% used, weekly {weekly}% used, monthly {monthly}% used',
      'pill.ariaSpend': '5-hour {rolling}% used, weekly {weekly}% used, monthly {monthly}% used; {cost} billed in the last {range}',
      'pill.unavailable': 'OpenCode Go unavailable',
      'pill.rejected': 'OpenCode Go key rejected',
      'pill.noSubscription': 'OpenCode Go not active',
      'state.stale': 'Showing the last reading — {message}. Retrying automatically.',
      'state.unauthorized': 'The stored key was rejected. Replace it in Settings › Models.',
      'state.notCovered': 'This key has no active OpenCode Go subscription.',
      'state.unreachable': 'Could not read usage: {message}',
      'state.error': 'Could not reach the Harness: {message}',
      'reset.now': 'now',
      'reset.minutes': 'in {minutes}m',
      'reset.hours': 'in {hours}h {minutes}m',
      'reset.hoursOnly': 'in {hours}h',
      'reset.date': 'on {date}',
      'range.7d': '7 days',
      'range.30d': '30 days',
      'range.90d': '90 days',
    }

    const ZH = {
      'dock.label': 'OpenCode Go 用量',
      'panel.title': 'OpenCode Go 用量',
      'panel.close': '关闭',
      'panel.refresh': '刷新',
      'panel.refreshing': '刷新中…',
      'panel.updated': '更新于 {time}',
      'panel.key': '{prefix} · {source}',
      'panel.allowance': '额度',
      'panel.spend': '费用 · 近 {range}',
      'meter.rolling': '5 小时限额',
      'meter.weekly': '每周限额',
      'meter.monthly': '每月限额',
      'meter.resets': '{when} 重置',
      'meter.limitReached': '已达上限',
      'meter.missing': '未上报',
      'spend.total': '共 {cost}',
      'spend.requests': '{count} 次请求',
      'spend.tokens': '{count} tokens',
      'spend.todayUtc': '今日（UTC）{cost}',
      'spend.modelsByCost': '按模型 · 费用',
      'spend.modelsByTokens': '按模型 · tokens',
      'spend.noScope': '费用需要该 API 密钥具备 Usage › Read 权限。请在 OpenCode Console 的 Settings › API keys 中启用；上方的额度计量不受影响。',
      'spend.unavailable': '费用不可用：{message}',
      'spend.included': 'Go 套餐内的用量计为 $0.00；只有超出额度或使用余额的用量会显示在这里。',
      'spend.empty': '该时间段内没有用量。',
      'spend.chartAria': '最近 7 天（UTC）的每日费用。最高：{day}，{cost}。',
      'pill.prefix': 'Go',
      'pill.window.rolling': '5 小时',
      'pill.window.weekly': '本周',
      'pill.window.monthly': '本月',
      'pill.summary': '{window} {percent}%',
      'pill.cost': '{cost}',
      'pill.aria': '5 小时已用 {rolling}%，本周已用 {weekly}%，本月已用 {monthly}%',
      'pill.ariaSpend': '5 小时已用 {rolling}%，本周已用 {weekly}%，本月已用 {monthly}%；近 {range} 计费 {cost}',
      'pill.unavailable': 'OpenCode Go 不可用',
      'pill.rejected': 'OpenCode Go 密钥被拒绝',
      'pill.noSubscription': 'OpenCode Go 未开通',
      'state.stale': '显示上次读取结果 — {message}。正在自动重试。',
      'state.unauthorized': '已存储的密钥被拒绝，请在 设置 › 模型 中替换。',
      'state.notCovered': '该密钥没有已开通的 OpenCode Go 订阅。',
      'state.unreachable': '无法读取用量：{message}',
      'state.error': '无法连接 Harness：{message}',
      'reset.now': '即将',
      'reset.minutes': '{minutes} 分钟后',
      'reset.hours': '{hours} 小时 {minutes} 分钟后',
      'reset.hoursOnly': '{hours} 小时后',
      'reset.date': '{date}',
      'range.7d': '7 天',
      'range.30d': '30 天',
      'range.90d': '90 天',
    }

    const CSS = `
.ogu-root{display:inline-flex;min-width:0;max-width:100%;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.ogu-pill{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer}
.ogu-pill[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
@media (hover:hover){.ogu-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.ogu-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.ogu-pill svg{width:14px;height:14px;flex:none}
.ogu-pill-label{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ogu-warn{color:var(--dsw-alias-state-warn-primary)}
.ogu-danger{color:var(--dsw-alias-state-error-primary)}
.ogu-layer{pointer-events:auto;box-sizing:border-box;position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:max(24px,var(--dsh-frame-overlay-top,24px)) 24px}
.ogu-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);backdrop-filter:var(--dsw-mask-blur)}
.ogu-dialog{position:relative;z-index:1;display:flex;flex-direction:column;box-sizing:border-box;width:min(420px,100%);max-height:100%;padding:16px;overflow:hidden;border:0;border-radius:var(--dsw-radius-panel);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.ogu-dialog:focus{outline:none}
.ogu-card-head{display:flex;align-items:baseline;gap:10px;margin-bottom:10px}
.ogu-card-title{margin:0;flex:1 1 auto;min-width:0;font-size:14px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.ogu-meta{flex:none;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.ogu-close{flex:none;width:24px;height:24px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:16px;line-height:1;cursor:pointer}
.ogu-close:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.ogu-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.ogu-body{min-height:0;overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.ogu-banner{margin-bottom:10px;padding:6px 8px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.ogu-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:8px;color:var(--dsw-alias-label-primary);font-weight:500}
.ogu-meter+.ogu-meter{margin-top:8px}
.ogu-meter-top{display:flex;justify-content:space-between;gap:12px}
.ogu-meter-value{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.ogu-track{height:4px;margin-top:5px;border-radius:2px;background:var(--dsw-alias-border-l1);overflow:hidden}
.ogu-fill{height:100%;border-radius:2px;background:var(--dsw-alias-brand-primary);transition:width 240ms ease}
.ogu-fill.ogu-tone-warn{background:var(--dsw-alias-state-warn-primary)}
.ogu-fill.ogu-tone-danger{background:var(--dsw-alias-state-error-primary)}
.ogu-meter-note{margin-top:4px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.ogu-section{margin-top:14px;padding-top:12px;border-top:0.5px solid var(--dsw-alias-border-l2)}
.ogu-summary{display:flex;flex-wrap:wrap;gap:4px 12px;color:var(--dsw-alias-label-tertiary)}
.ogu-chart{display:flex;align-items:flex-end;gap:3px;height:28px;margin-top:8px}
.ogu-bar{flex:1 1 0;min-height:2px;border-radius:1.5px;background:var(--dsw-alias-brand-primary);opacity:0.5}
.ogu-bar:last-child{opacity:1}
.ogu-subhead{margin-top:12px;color:var(--dsw-alias-label-tertiary)}
.ogu-rows{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;margin:6px 0 0}
.ogu-rows dt{margin:0;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ogu-rows dd{margin:0;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;text-align:right}
.ogu-note{color:var(--dsw-alias-label-tertiary)}
.ogu-included{margin-top:8px}
.ogu-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding-top:10px;border-top:0.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.ogu-key{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.ogu-link{min-height:24px;border:0;padding:0 4px;background:none;color:var(--dsw-alias-brand-primary);font:inherit;font-size:11px;cursor:pointer}
.ogu-link:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}
.ogu-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:var(--dsw-radius-sm)}
@media (max-width:520px){.ogu-layer{padding:12px}.ogu-dialog{width:100%}}
@media (prefers-reduced-motion:reduce){.ogu-fill{transition:none}}
`

    /** @type {{ data: object | null, failure: string | null, open: boolean, busy: boolean, pending: Promise<void> | null }} */
    const store = { data: null, failure: null, open: false, busy: false, pending: null }
    const listeners = new Set()
    /** The dock button that opened the dialog, so closing can restore focus. */
    let pillElement = null

    function notify() {
      for (const listener of Array.from(listeners)) {
        try {
          listener()
        } catch (error) {
          console.error('opencode-go-usage: a panel listener failed', error)
        }
      }
    }

    /**
     * @param {boolean} open - the next dialog state.
     */
    function setOpen(open) {
      if (store.open === open) return
      store.open = open
      notify()
    }

    /**
     * Read the Host snapshot; concurrent callers share one request.
     * @param {{ force?: boolean }} [options] - force bypasses the Host cache.
     * @returns {Promise<void>} settles the read.
     */
    function refresh(options = {}) {
      if (store.pending !== null) return store.pending
      const url = options.force === true ? `${ENDPOINT}?refresh=1` : ENDPOINT
      store.busy = true
      notify()
      store.pending = (async () => {
        try {
          const response = await fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          store.data = await response.json()
          store.failure = null
        } catch (error) {
          // Keep the last figures; the panel marks them stale instead of blanking.
          store.failure = error instanceof Error ? error.message : String(error)
        } finally {
          store.pending = null
          store.busy = false
          notify()
        }
      })()
      return store.pending
    }

    /**
     * @param {string} template - a localized template.
     * @param {Record<string, string | number>} [params] - named placeholders.
     * @returns {string} the rendered text.
     */
    function interpolate(template, params) {
      return template.replace(/\{(\w+)\}/g, (match, name) => (params !== undefined && name in params ? String(params[name]) : match))
    }

    /**
     * @param {number} value - a US-dollar amount.
     * @returns {string} a short currency reading.
     */
    function formatCost(value) {
      if (!Number.isFinite(value) || value <= 0) return '$0.00'
      if (value < 0.01) return '<$0.01'
      if (value < 1000) return `$${value.toFixed(2)}`
      return `$${Math.round(value).toLocaleString('en-US')}`
    }

    /**
     * @param {number} value - a token count.
     * @returns {string} a compact count.
     */
    function formatTokens(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`
      if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 1e8 ? 0 : 1)}M`
      if (value >= 1e3) return `${Math.round(value / 1e3)}k`
      return String(value)
    }

    /**
     * @param {string} iso - an instant.
     * @returns {string} a date and time for the card header.
     */
    function formatWhen(iso) {
      const at = Date.parse(iso)
      if (!Number.isFinite(at)) return ''
      return new Date(at).toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    }

    /**
     * @param {string} day - a UTC `YYYY-MM-DD` day.
     * @returns {string} a short day label.
     */
    function formatDay(day) {
      const at = Date.parse(`${day}T00:00:00Z`)
      if (!Number.isFinite(at)) return day
      return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
    }

    /**
     * @param {object | null} meter - one normalized meter.
     * @returns {number} the used share as a whole percent.
     */
    function percentOf(meter) {
      return meter === null || meter === undefined ? 0 : Math.min(100, Math.max(0, Math.round(meter.percent)))
    }

    /**
     * @param {string | null} iso - the reset instant.
     * @param {number} now - current epoch milliseconds.
     * @param {(key: string, params?: object) => string} t - translate.
     * @returns {string | null} a localized reset reading.
     */
    function resetText(iso, now, t) {
      if (typeof iso !== 'string') return null
      const at = Date.parse(iso)
      if (!Number.isFinite(at)) return null
      const delta = at - now
      if (delta <= 0) return t('reset.now')
      if (delta < 3_600_000) return t('reset.minutes', { minutes: Math.max(1, Math.round(delta / 60_000)) })
      if (delta < 86_400_000) {
        const hours = Math.floor(delta / 3_600_000)
        const minutes = Math.round((delta % 3_600_000) / 60_000)
        return minutes === 0 ? t('reset.hoursOnly', { hours }) : t('reset.hours', { hours, minutes })
      }
      const date = new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      return t('reset.date', { date })
    }

    /**
     * The shared severity scale for the pill and the meter bars.
     * @param {{ status?: string, percent?: number } | null} meter - one meter.
     * @returns {'' | 'ogu-tone-warn' | 'ogu-tone-danger'} the fill tone class.
     */
    function toneOf(meter) {
      if (meter === null || meter === undefined) return ''
      if (meter.status === 'rate-limited') return 'ogu-tone-danger'
      if (meter.status !== 'ok') return 'ogu-tone-warn'
      const percent = percentOf(meter)
      if (percent >= 90) return 'ogu-tone-danger'
      if (percent >= 70) return 'ogu-tone-warn'
      return ''
    }

    /** @returns {typeof store} the live store for rendering. */
    function useSnapshot() {
      const [, setRevision] = React.useState(0)
      React.useEffect(() => {
        const listener = () => setRevision(value => value + 1)
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      }, [])
      return store
    }

    /** Three stacked bars: the allowance readings the panel reports. */
    function ReadingIcon() {
      return h('svg', { viewBox: '0 0 36 36', 'aria-hidden': true, focusable: 'false' },
        h('rect', { x: 6, y: 9, width: 24, height: 4, rx: 2, fill: 'currentColor', opacity: 0.35 }),
        h('rect', { x: 6, y: 9, width: 10, height: 4, rx: 2, fill: 'currentColor' }),
        h('rect', { x: 6, y: 16, width: 24, height: 4, rx: 2, fill: 'currentColor', opacity: 0.35 }),
        h('rect', { x: 6, y: 16, width: 16, height: 4, rx: 2, fill: 'currentColor' }),
        h('rect', { x: 6, y: 23, width: 24, height: 4, rx: 2, fill: 'currentColor', opacity: 0.35 }),
        h('rect', { x: 6, y: 23, width: 21, height: 4, rx: 2, fill: 'currentColor' }))
    }

    /**
     * One limit row: name, percent, meter bar, and the reset or limit state.
     * @param {{ label: string, meter: object | null, now: number, t: Function }} props - row inputs.
     * @returns {object} the row element.
     */
    function MeterRow({ label, meter, now, t }) {
      const percent = percentOf(meter)
      const tone = toneOf(meter)
      const reset = meter === null ? null : resetText(meter?.resetsAt ?? null, now, t)
      const reached = meter !== null && meter.status === 'rate-limited'
      const note = meter === null
        ? t('meter.missing')
        : reached
          ? [t('meter.limitReached'), reset === null ? null : t('meter.resets', { when: reset })].filter(Boolean).join(' · ')
          : reset === null ? null : t('meter.resets', { when: reset })
      return h('div', { className: 'ogu-meter' },
        h('div', { className: 'ogu-meter-top' },
          h('span', null, label),
          h('span', { className: 'ogu-meter-value' }, meter === null ? '—' : `${percent}%`)),
        meter === null
          ? null
          : h('div', {
              className: 'ogu-track',
              role: 'progressbar',
              'aria-label': label,
              'aria-valuemin': 0,
              'aria-valuemax': 100,
              'aria-valuenow': percent,
              'aria-valuetext': note === null ? `${percent}%` : `${percent}% — ${note}`,
            }, h('div', { className: `ogu-fill ${tone}`.trim(), style: { width: `${percent}%` } })),
        note === null ? null : h('div', { className: 'ogu-meter-note' }, note))
    }

    /**
     * Seven small bars: spend by UTC day, oldest first.
     * @param {{ days: Array<{ day: string, costUsd: number }>, t: Function }} props - chart inputs.
     * @returns {object | null} the chart element.
     */
    function SpendChart({ days, t }) {
      const peak = Math.max(0, ...days.map(day => day.costUsd))
      if (peak <= 0) return null
      const highest = days.reduce((best, day) => (day.costUsd > best.costUsd ? day : best), { day: '', costUsd: 0 })
      return h('div', {
        className: 'ogu-chart',
        role: 'img',
        'aria-label': t('spend.chartAria', { day: formatDay(highest.day), cost: formatCost(highest.costUsd) }),
      }, days.map(day => h('span', {
        key: day.day,
        className: 'ogu-bar',
        'aria-hidden': true,
        style: { height: `${Math.max(4, Math.round((day.costUsd / peak) * 100))}%` },
        title: `${formatDay(day.day)} · ${formatCost(day.costUsd)}`,
      })))
    }

    /**
     * The spend block: totals, weekly chart, and per-model rows, or why it is absent.
     * @param {{ spend: object, range: string, t: Function }} props - spend inputs.
     * @returns {object} the section element.
     */
    function SpendSection({ spend, range, t }) {
      const heading = h('div', { className: 'ogu-head' },
        h('span', null, t('panel.spend', { range: t(`range.${range}`) })),
        spend?.available === true ? h('span', { className: 'ogu-meta' }, t('spend.total', { cost: formatCost(spend.totals.costUsd) })) : null)

      if (spend?.available !== true) {
        return h('div', { className: 'ogu-section' },
          heading,
          h('div', { className: 'ogu-note' }, spend?.reason === 'missing-scope'
            ? t('spend.noScope')
            : t('spend.unavailable', { message: spend?.message ?? 'unknown' })))
      }

      const totals = spend.totals
      const tokens = totals.inputTokens + totals.outputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
      const zeroCost = totals.costUsd === 0
      return h('div', { className: 'ogu-section' },
        heading,
        h('div', { className: 'ogu-summary' },
          h('span', null, t('spend.todayUtc', { cost: formatCost(spend.today?.costUsd ?? 0) })),
          h('span', null, t('spend.requests', { count: totals.requests })),
          h('span', null, t('spend.tokens', { count: formatTokens(tokens) }))),
        range === '7d' ? h(SpendChart, { days: spend.days ?? [], t }) : null,
        zeroCost
          ? h('div', { className: 'ogu-note ogu-included' }, tokens > 0 ? t('spend.included') : t('spend.empty'))
          : null,
        spend.models !== undefined && spend.models.length > 0
          ? h(React.Fragment, null,
              h('div', { className: 'ogu-subhead' }, zeroCost ? t('spend.modelsByTokens') : t('spend.modelsByCost')),
              h('dl', { className: 'ogu-rows' },
                spend.models.map(row => h(React.Fragment, { key: `${row.provider}/${row.model}` },
                  h('dt', { title: `${row.provider}/${row.model}` }, row.model),
                  h('dd', null, zeroCost ? formatTokens(row.tokens) : formatCost(row.costUsd))))))
          : null)
    }

    /**
     * Key identity and the refresh action, shared by the ready and error cards.
     * @param {{ data: object | null, t: Function, busy: boolean, onRefresh: Function }} props - footer inputs.
     * @returns {object} the footer element.
     */
    function CardFooter({ data, t, busy, onRefresh }) {
      const prefix = data?.token?.prefix
      const source = data?.token?.source
      const keyText = prefix === undefined
        ? (data?.tokenEnv ?? data?.token?.env ?? '')
        : source === undefined || source === '' ? prefix : t('panel.key', { prefix, source })
      return h('div', { className: 'ogu-foot' },
        h('span', { className: 'ogu-key' }, keyText),
        h('button', {
          type: 'button',
          className: 'ogu-link',
          disabled: busy,
          onClick: onRefresh,
          'aria-busy': busy,
        }, busy ? t('panel.refreshing') : t('panel.refresh')))
    }

    /** The dialog: header, meters and spend, or the failure that prevented them. */
    function Card({ t }) {
      const snapshot = useSnapshot()
      const data = snapshot.data
      const failure = snapshot.failure
      const dialogRef = React.useRef(null)

      React.useEffect(() => {
        const dialog = dialogRef.current
        if (dialog !== null) dialog.focus()
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setOpen(false)
            return
          }
          if (event.key !== 'Tab' || dialog === null) return
          const focusable = Array.from(dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
            .filter(element => !element.hasAttribute('disabled'))
          if (focusable.length === 0) {
            event.preventDefault()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (pillElement !== null) pillElement.focus()
        }
      }, [])

      if (data === null && failure === null) return null

      const ok = data !== null && data.ok === true && data.usage !== undefined
      const now = Date.now()
      const updated = data?.fetchedAt === undefined ? '' : formatWhen(data.fetchedAt)
      const body = ok
        ? h(React.Fragment, null,
            h('div', { className: 'ogu-head' }, h('span', null, t('panel.allowance'))),
            h(MeterRow, { label: t('meter.rolling'), meter: data.usage.rolling ?? null, now, t }),
            h(MeterRow, { label: t('meter.weekly'), meter: data.usage.weekly ?? null, now, t }),
            h(MeterRow, { label: t('meter.monthly'), meter: data.usage.monthly ?? null, now, t }),
            h(SpendSection, { spend: data.spend, range: data.range ?? '7d', t }))
        : h('div', { className: 'ogu-note' }, data === null
          ? t('state.error', { message: failure })
          : data.reason === 'unauthorized'
            ? t('state.unauthorized')
            : data.reason === 'not-covered'
              ? t('state.notCovered')
              : t('state.unreachable', { message: data.message ?? 'unknown' }))

      return h('div', { className: 'ogu-layer' },
        h('div', { className: 'ogu-mask', 'aria-hidden': true, onClick: () => setOpen(false) }),
        h('div', {
          className: 'ogu-dialog',
          id: DIALOG_ID,
          ref: dialogRef,
          tabIndex: -1,
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'opencode-go-usage-title',
        },
          h('div', { className: 'ogu-card-head' },
            h('div', { className: 'ogu-card-title', id: 'opencode-go-usage-title' }, t('panel.title')),
            updated === '' ? null : h('span', { className: 'ogu-meta' }, t('panel.updated', { time: updated })),
            h('button', {
              type: 'button',
              className: 'ogu-close',
              'aria-label': t('panel.close'),
              onClick: () => setOpen(false),
            }, '×')),
          ok && failure !== null
            ? h('div', { className: 'ogu-banner', role: 'status' }, t('state.stale', { message: failure }))
            : null,
          h('div', { className: 'ogu-body' }, body),
          h(CardFooter, {
            data,
            t,
            busy: snapshot.busy,
            onRefresh: () => {
              void refresh({ force: true })
            },
          })))
    }

    /**
     * The dock entry: one compact reading that opens the dialog.
     * @param {{ t: Function }} props - locale seat plus slot props.
     * @returns {object | null} the entry element.
     */
    function DockPanel(props) {
      const { t } = props
      const snapshot = useSnapshot()
      // Hooks must run before any early return.
      const narrow = typeof props.useMediaQuery === 'function' ? props.useMediaQuery('(max-width: 520px)') : false
      const data = snapshot.data
      const failure = snapshot.failure

      if (data !== null && data.connected === false) return null
      if (data === null && failure === null) return null

      const ok = data !== null && data.ok === true && data.usage !== undefined
      let visible
      let aria
      let tone = ''

      if (ok) {
        const windows = [
          { label: t('pill.window.rolling'), meter: data.usage.rolling ?? null },
          { label: t('pill.window.weekly'), meter: data.usage.weekly ?? null },
          { label: t('pill.window.monthly'), meter: data.usage.monthly ?? null },
        ]
        const top = windows.reduce((best, entry) => (percentOf(entry.meter) > percentOf(best.meter) ? entry : best), windows[0])
        const billed = data.spend?.available === true ? data.spend.totals.costUsd : 0
        const parts = []
        if (!narrow) parts.push(t('pill.prefix'))
        parts.push(t('pill.summary', { window: top.label, percent: percentOf(top.meter) }))
        if (!narrow && billed > 0) parts.push(t('pill.cost', { cost: formatCost(billed) }))
        visible = parts.join(' · ')
        const detail = billed > 0
          ? t('pill.ariaSpend', {
              rolling: percentOf(windows[0].meter),
              weekly: percentOf(windows[1].meter),
              monthly: percentOf(windows[2].meter),
              cost: formatCost(billed),
              range: t(`range.${data.range ?? '7d'}`),
            })
          : t('pill.aria', {
              rolling: percentOf(windows[0].meter),
              weekly: percentOf(windows[1].meter),
              monthly: percentOf(windows[2].meter),
            })
        aria = `${visible} — ${detail}`
        const ratio = toneOf(top.meter)
        if (ratio === 'ogu-tone-danger') tone = 'ogu-danger'
        else if (ratio === 'ogu-tone-warn') tone = 'ogu-warn'
      } else {
        visible = failure !== null && data === null
          ? t('pill.unavailable')
          : data.reason === 'unauthorized'
            ? t('pill.rejected')
            : data.reason === 'not-covered'
              ? t('pill.noSubscription')
              : t('pill.unavailable')
        aria = visible
        if (!(data?.reason === 'not-covered')) tone = 'ogu-danger'
      }
      if (failure !== null && ok && tone === '') tone = 'ogu-warn'

      return h('div', { className: 'ogu-root' },
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h('button', {
          type: 'button',
          ref: element => {
            pillElement = element
          },
          className: `ogu-pill ${tone}`.trim(),
          'aria-haspopup': 'dialog',
          'aria-expanded': snapshot.open,
          'aria-controls': snapshot.open ? DIALOG_ID : undefined,
          'aria-label': aria,
          title: aria,
          onClick: () => setOpen(!snapshot.open),
        },
          h(ReadingIcon),
          h('span', { className: 'ogu-pill-label' }, visible)))
    }

    /** The overlay entry: renders the dialog only while it is open. */
    function Dialog(props) {
      const snapshot = useSnapshot()
      if (!snapshot.open) return null
      return h(Card, { t: props.t })
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const locale = ctx.get('locale')
        let translate = null
        if (locale !== undefined) {
          for (const [language, dictionary] of [['en', EN], ['zh', ZH]]) {
            try {
              ctx.effect(() => locale.register(NS, language, dictionary), `opencode-go-usage: ${language} dictionary`)
            } catch (error) {
              console.error(`opencode-go-usage: ${language} dictionary registration failed`, error)
            }
          }
          try {
            translate = locale.bind(NS)
          } catch (error) {
            console.error('opencode-go-usage: locale binding failed', error)
          }
        }
        const t = (key, params) => {
          if (translate !== null) {
            try {
              const value = translate(key, params)
              if (typeof value === 'string' && value !== key) return value
            } catch {
              // A dictionary miss must not blank the reading.
            }
          }
          return interpolate(EN[key] ?? key, params)
        }

        ctx.effect(() => {
          let stopped = false
          const tick = () => {
            if (stopped) return
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
            void refresh()
          }
          void refresh()
          const timer = setInterval(tick, POLL_MS)
          return () => {
            stopped = true
            clearInterval(timer)
          }
        }, 'opencode-go-usage: polling')

        const Entry = props => h(DockPanel, { ...props, t })
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'opencode-go-usage',
          order: 2,
          label: () => t('dock.label'),
        }, Entry))

        const Overlay = props => h(Dialog, { ...props, t })
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'opencode-go-usage-dialog',
        }, Overlay))
      },
    }
  },
})
