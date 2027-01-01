/**
 * Host half of the account balance pill.
 *
 * Reads the signed-in DeepSeek Platform account's recharge and bonus wallets
 * through the Host account service and serves one small JSON snapshot to the
 * browser pill. The Host owns the Platform request, so the account token never
 * reaches the page; a short cache keeps several open windows and repeated
 * polls from turning into repeated Platform requests.
 */
const ROUTE = '/api/cthuagent/account-balance'
/** How long one Platform balance reading serves further polls. */
const CACHE_MS = 10_000
/** Longest client build version forwarded to the Platform client headers. */
const MAX_VERSION_CHARS = 64
/** Longest UI language forwarded to the Platform client headers. */
const MAX_LOCALE_CHARS = 32
/** UTC offsets accepted from the browser, in seconds. */
const MIN_TIMEZONE_SECONDS = -14 * 60 * 60
const MAX_TIMEZONE_SECONDS = 14 * 60 * 60

export const inject = ['connection', 'deepseekAccount']

/**
 * Build the request identity for one account read.
 * @param url - the browser request carrying the client build identity.
 * @returns the metadata the account Remote methods carry.
 */
function clientMetadata(url) {
  const read = (name, max) => {
    const value = url.searchParams.get(name)
    return typeof value === 'string' ? value.slice(0, max) : ''
  }
  const parsed = Number(url.searchParams.get('tz'))
  const offset = Number.isFinite(parsed)
    ? Math.min(MAX_TIMEZONE_SECONDS, Math.max(MIN_TIMEZONE_SECONDS, Math.trunc(parsed)))
    : -new Date().getTimezoneOffset() * 60
  const version = read('version', MAX_VERSION_CHARS)
  const locale = read('locale', MAX_LOCALE_CHARS)
  return {
    version: version === '' ? '0.0.0' : version,
    locale: locale === '' ? 'en-US' : locale,
    timezoneOffsetSeconds: offset,
  }
}

/**
 * Keep only the wallet fields the pill renders.
 * @param wallets - Platform wallets projected by the Host account service.
 * @returns plain currency/balance pairs.
 */
function walletsOf(wallets) {
  if (!Array.isArray(wallets)) return []
  return wallets
    .filter((wallet) => wallet !== null && typeof wallet === 'object'
      && typeof wallet.currency === 'string' && typeof wallet.balance === 'string')
    .map((wallet) => ({ currency: wallet.currency, balance: wallet.balance }))
}

export function apply(ctx) {
  /** Latest snapshot and when it was read. */
  let cached
  /** One Platform read shared by every poll that arrives while it runs. */
  let inflight
  let generation = 0

  /** Drop the cached reading so the next poll reads Platform again. */
  const invalidate = () => {
    generation++
    cached = undefined
    inflight = undefined
  }

  ctx.on('deepseek-account/signed-out', invalidate)
  ctx.on('deepseek-account/session-expired', invalidate)

  /**
   * Read the account balance, reusing a recent reading when one exists.
   * @param client - identity of the requesting UI.
   * @returns the plain snapshot served to the pill.
   */
  const read = async (client) => {
    const now = Date.now()
    if (cached !== undefined && now - cached.at < CACHE_MS) return cached.value
    if (inflight !== undefined) return inflight
    const session = generation
    inflight = Promise.resolve().then(async () => {
      let value
      try {
        const balance = await ctx.deepseekAccount.getBalance(client)
        if (balance === null) value = { state: 'signed-out' }
        else if (balance.status !== 'ready') value = { state: 'unavailable' }
        else {
          value = {
            state: 'ready',
            wallets: walletsOf(balance.value),
            bonusWallets: walletsOf(balance.bonusWallets),
            fetchedAt: Date.now(),
          }
        }
      } catch {
        value = { state: 'unavailable' }
      } finally {
        if (session === generation) inflight = undefined
      }
      if (session !== generation) return { state: 'signed-out' }
      cached = { at: Date.now(), value }
      return value
    })
    return inflight
  }

  /**
   * Read the Platform destinations the account service derives from its origin
   * configuration; they never carry a DSH token, the browser's own Platform
   * login opens them.
   * @returns the usage link when the service exposes one.
   */
  const linksOf = async () => {
    try {
      const state = await ctx.deepseekAccount.getState()
      const usageUrl = state?.links?.usageUrl
      return typeof usageUrl === 'string' && new URL(usageUrl).protocol === 'https:' ? { usageUrl } : {}
    } catch {
      return {}
    }
  }

  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const value = await read(clientMetadata(new URL(request.url)))
      return Response.json({ ok: true, value, links: await linksOf() }, { headers: { 'cache-control': 'no-store' } })
    },
  }), 'account-balance: snapshot route')
}
