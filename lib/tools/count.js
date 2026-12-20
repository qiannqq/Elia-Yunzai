/**
 * 运行期计数器
 *
 * 键格式：
 *   Yz:count:<type>:total
 *   Yz:count:<type>:day:MMDD
 *   Yz:count:<type>:month:M
 *   Yz:count:group:<群号>:<type>:...
 */

export const PREFIX = "Yz:count:"
const EXPIRE = 3600 * 24 * 30

function client() {
  return globalThis.redis
}

function keys(type, groupId) {
  const now = new Date()
  const day = String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0")
  const month = String(now.getMonth() + 1)
  let base = PREFIX
  if (groupId) base += `group:${groupId}:`
  return {
    total: `${base}${type}:total`,
    day: `${base}${type}:day:${day}`,
    month: `${base}${type}:month:${month}`,
  }
}

/** 累加计数；没有 redis 时静默跳过 */
export function bumpCount(type, { groupId = "", times = 1 } = {}) {
  const redis = client()
  if (!redis) return
  const key = keys(type, groupId)
  const add = (name, num) => {
    if (num === 1 && redis.incr) return redis.incr(name)
    const incrBy = redis.incrBy ?? redis.incrby
    if (incrBy) return incrBy.call(redis, name, num)
    for (let i = 0; i < num; i++) redis.incr?.(name)
  }
  for (const name of ["day", "month"]) {
    add(key[name], times)
    redis.expire?.(key[name], EXPIRE)
  }
  add(key.total, times)
}

/** 归零总数，用于进程启动时重置「本次运行」 */
export function resetTotal(type) {
  const redis = client()
  if (!redis?.set) return
  redis.set(keys(type).total, "0")
}

/** 读取单个计数 */
export async function getCount(type, { groupId = "", range = "total" } = {}) {
  const redis = client()
  if (!redis?.get) return 0
  const key = keys(type, groupId)
  const value = await redis.get(key[range])
  return Number(value) || 0
}

export default { bumpCount, resetTotal, getCount }
