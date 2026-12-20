/**
 * 适配器接入日志
 *
 * 内核不接管适配器，只在 Bot.adapter 出现新账号时打一条日志。
 * 账号对象由适配器自己挂到 Bot[uin] 上，这里只读。
 */

/** 占位 uin：登录前与未启用登录时使用，不算真实账号 */
const PLACEHOLDERS = new Set(["0", "88888"])

function currentList(bot) {
  return Array.isArray(bot?.adapter) ? bot.adapter : []
}

export function watchAdapters(bot, { interval = 1000, logger = null } = {}) {
  const seen = new Set()
  /** 账号对象先出现、昵称后填，等几轮再打日志 */
  const pending = new Map()
  const PENDING_LIMIT = 5

  /** 账号标识以 uin 为准：列表里的键可能是登录前的占位别名 */
  const keyOf = (id, account) => String(account?.uin ?? id)

  const remember = items => {
    for (const id of items) {
      const account = bot[id]
      if (!account) continue
      const key = keyOf(id, account)
      if (PLACEHOLDERS.has(key)) continue
      seen.add(key)
    }
  }

  remember(currentList(bot))

  const tick = () => {
    const log = logger ?? globalThis.logger
    for (const id of currentList(bot)) {
      const account = bot[id]
      /** 账号对象可能晚于 uin 出现，下一轮再看 */
      if (!account) continue
      const key = keyOf(id, account)
      if (PLACEHOLDERS.has(key) || seen.has(key)) continue
      if (!account.nickname) {
        const waited = pending.get(key) ?? 0
        if (waited < PENDING_LIMIT) {
          pending.set(key, waited + 1)
          continue
        }
      }
      pending.delete(key)
      seen.add(key)
      const nickname = account.nickname || "未知"
      const uin = account.uin ?? id
      const version = account.version?.name || "未知"
      const tag = typeof log?.blue === "function" ? log.blue("[Adapter]") : "[Adapter]"
      const write = log?.mark ?? log?.info ?? console.log
      write.call(log, `${tag} ${nickname}(${uin}) 适配器接入 ${version}`)
    }
  }

  const timer = setInterval(tick, interval)
  timer.unref?.()
  tick()

  return {
    tick,
    dispose() {
      clearInterval(timer)
    },
  }
}

export default watchAdapters
