/**
 * Browser half of the account balance pill.
 *
 * Renders one compact reading under the composer: the signed-in DeepSeek
 * Platform account's available balance (recharge plus bonus wallets), refreshed
 * while the page is open. Clicking the reading opens the Platform usage page in
 * the system browser (Desktop) or a new tab (Web). The Host owns the Platform
 * request and serves the snapshot through the plugin's own authenticated route.
 */
window.__ModuleLoader__.load({
  id: 'cthuagent',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const ROUTE = '/api/cthuagent/account-balance'
    const SLOT = 'conversation.composer.dock'
    const ENTRY_ID = 'cthuagent-account-balance'
    const NS = 'cthuagent-account-balance'
    /** Balance changes only while the agent spends tokens; a slow poll is enough. */
    const POLL_MS = 30_000
    const STYLE_TAG = 'dsh-account-balance/pill.css'

    const DICTIONARY = {
      en: {
        label: 'Balance',
        signedOut: 'Not signed in',
        failed: 'Balance unavailable',
        updated: 'Updated',
        includesBonus: 'includes bonus',
        openUsage: 'Open the usage page',
      },
      zh: {
        label: '余额',
        signedOut: '账户未登录',
        failed: '余额暂不可用',
        updated: '更新于',
        includesBonus: '含赠金',
        openUsage: '打开用量页面',
      },
    }

    const CURRENCY = { CNY: '¥', USD: '$' }

    /** Matches the shipped composer stat pills, through theme tokens only. */
    const CSS = [
      '.dsh-ab-pill{display:inline-flex;align-items:center;gap:6px;padding:1px 8px;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-tertiary);font-size:calc(var(--dsh-content-font-size-secondary, 13px) - 1px);line-height:20px;font-variant-numeric:tabular-nums;white-space:nowrap;background:0 0;border:none;text-decoration:none}',
      'a.dsh-ab-pill{cursor:pointer}',
      '@media (hover:hover){a.dsh-ab-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}',
      'a.dsh-ab-pill:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}',
    ].join('')

    /** Install the pill stylesheet for the plugin lifetime. */
    function installStyles() {
      if (typeof document === 'undefined') return () => {}
      const existing = document.querySelector(`style[data-plugin-css="${STYLE_TAG}"]`)
      if (existing !== null) return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = 'cthuagent'
      tag.dataset.pluginCss = STYLE_TAG
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        if (tag.parentNode !== null) tag.parentNode.removeChild(tag)
      }
    }

    /** Translate one key, falling back to the shipped English copy. */
    function translate(t, key) {
      if (typeof t !== 'function') return DICTIONARY.en[key]
      let value
      try {
        value = t(key)
      } catch {
        return DICTIONARY.en[key]
      }
      return typeof value === 'string' && value !== '' && value !== key ? value : DICTIONARY.en[key]
    }

    /** The client build version the page booted with, for the Platform client headers. */
    function bootVersion() {
      const release = globalThis.__DSH_BOOT__?.release
      return typeof release?.version === 'string' ? release.version : ''
    }

    /** Sum every wallet per currency, keeping the currency order Platform sent. */
    function totalsOf(wallets) {
      const totals = new Map()
      for (const wallet of wallets) {
        const amount = Number(wallet.balance)
        if (!Number.isFinite(amount)) continue
        totals.set(wallet.currency, (totals.get(wallet.currency) ?? 0) + amount)
      }
      return totals
    }

    /** Format one amount group the way the Platform Web client does: two decimals, digit grouping. */
    function formatAmounts(totals, locale) {
      const parts = []
      for (const [currency, amount] of totals) {
        const symbol = CURRENCY[currency] ?? `${currency} `
        let digits
        if (amount > 0 && amount < 0.01) digits = '<0.01'
        else {
          try {
            digits = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
          } catch {
            digits = amount.toFixed(2)
          }
        }
        parts.push(`${symbol}${digits}`)
      }
      return parts.join(' · ')
    }

    /** Format one reading timestamp in the active UI language. */
    function formatTime(at, locale) {
      try {
        return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(at))
      } catch {
        return new Date(at).toLocaleTimeString()
      }
    }

    /** The wallet glyph beside the reading. */
    function WalletIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: false,
        style: { flex: 'none' },
      },
      h('rect', {
        x: 1.5, y: 3.5, width: 13, height: 9.5, rx: 2.5,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
      }),
      h('path', {
        d: 'M1.5 6.5h13', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
      }),
      h('circle', { cx: 11.2, cy: 9.6, r: 1.3, fill: 'currentColor' }))
    }

    return {
      inject: ['slots', 'locale'],

      apply(ctx) {
        ctx.effect(() => {
          try {
            return ctx.locale.register(NS, DICTIONARY)
          } catch (error) {
            console.warn('[account-balance] cannot register the pill dictionary:', error)
            return () => {}
          }
        }, 'account-balance: dictionary')
        ctx.effect(() => installStyles(), 'account-balance: pill styles')

        const locale = () => {
          try {
            const active = ctx.locale.getSnapshot().active
            return typeof active === 'string' && active !== '' ? active : 'en'
          } catch {
            return 'en'
          }
        }

        /** One compact balance reading, refreshed while the page stays open. */
        function BalancePill(props) {
          const t = props.t
          // null until the first answer; afterwards the latest known state.
          const [snapshot, setSnapshot] = React.useState(null)

          React.useEffect(() => {
            let disposed = false
            let timer
            let controller

            /** Keep the latest reading on a failed refresh; otherwise report the failure. */
            const fail = () => {
              if (disposed) return
              setSnapshot((previous) => (previous !== null && previous.kind === 'ready'
                ? previous
                : { kind: 'failed', usageUrl: previous?.usageUrl ?? '' }))
            }

            const accept = (body) => {
              if (disposed) return
              setSnapshot((previous) => {
                const usageUrl = typeof body?.links?.usageUrl === 'string' && body.links.usageUrl !== ''
                  ? body.links.usageUrl
                  : previous?.usageUrl ?? ''
                const keep = previous !== null && previous.kind === 'ready' ? previous : undefined
                if (body === null || typeof body !== 'object' || body.ok !== true
                  || body.value === null || typeof body.value !== 'object') {
                  return keep ?? { kind: 'failed', usageUrl }
                }
                const value = body.value
                if (value.state === 'ready') {
                  return {
                    kind: 'ready',
                    usageUrl,
                    wallets: Array.isArray(value.wallets) ? value.wallets : [],
                    bonusWallets: Array.isArray(value.bonusWallets) ? value.bonusWallets : [],
                    at: typeof value.fetchedAt === 'number' ? value.fetchedAt : Date.now(),
                  }
                }
                if (value.state === 'signed-out') return { kind: 'signed-out', usageUrl }
                return keep ?? { kind: 'failed', usageUrl }
              })
            }

            const load = async () => {
              if (controller !== undefined) controller.abort()
              const current = new AbortController()
              controller = current
              const query = new URLSearchParams({
                version: bootVersion(),
                locale: locale(),
                tz: String(-new Date().getTimezoneOffset() * 60),
              })
              try {
                const response = await fetch(`${ROUTE}?${query.toString()}`, { signal: current.signal, cache: 'no-store' })
                if (!response.ok) throw new Error(`balance route answered ${response.status}`)
                accept(await response.json())
              } catch (error) {
                if (disposed || current.signal.aborted) return
                console.warn('[account-balance] balance read failed:', error instanceof Error ? error.message : error)
                fail()
              }
            }

            const schedule = () => {
              timer = setTimeout(async () => {
                if (disposed) return
                if (document.visibilityState === 'visible') await load()
                schedule()
              }, POLL_MS)
            }

            const onVisible = () => {
              if (document.visibilityState === 'visible') load()
            }

            load().then(schedule)
            window.addEventListener('focus', onVisible)
            document.addEventListener('visibilitychange', onVisible)

            return () => {
              disposed = true
              clearTimeout(timer)
              controller?.abort()
              window.removeEventListener('focus', onVisible)
              document.removeEventListener('visibilitychange', onVisible)
            }
          }, [])

          if (snapshot === null) return null

          const openUsage = translate(t, 'openUsage')
          const clickable = typeof snapshot.usageUrl === 'string' && snapshot.usageUrl !== ''
          const elementProps = {
            className: 'dsh-ab-pill',
            'data-account-balance': snapshot.kind,
          }
          if (clickable) {
            elementProps.href = snapshot.usageUrl
            elementProps.target = '_blank'
            elementProps.rel = 'noopener noreferrer'
          }

          if (snapshot.kind === 'signed-out') {
            if (clickable) elementProps.title = openUsage
            return h(clickable ? 'a' : 'span', elementProps,
              h(WalletIcon), translate(t, 'signedOut'))
          }
          if (snapshot.kind === 'failed') {
            if (clickable) elementProps.title = openUsage
            return h(clickable ? 'a' : 'span', elementProps,
              h(WalletIcon), translate(t, 'failed'))
          }

          const total = totalsOf([...snapshot.wallets, ...snapshot.bonusWallets])
          const bonus = totalsOf(snapshot.bonusWallets)
          const reading = formatAmounts(total, locale())
          elementProps.title = [
            `${translate(t, 'updated')} ${formatTime(snapshot.at, locale())}`,
            bonus.size === 0 ? null : `${translate(t, 'includesBonus')} ${formatAmounts(bonus, locale())}`,
            clickable ? openUsage : null,
          ].filter((part) => part !== null).join(' · ')

          return h(clickable ? 'a' : 'span', elementProps,
            h(WalletIcon), `${translate(t, 'label')} ${reading}`)
        }

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: ENTRY_ID,
          order: 2,
          locale: NS,
        }, BalancePill))
      },
    }
  },
})
