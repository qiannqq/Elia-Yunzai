import segment from "./segment.js"
import createStubBot from "./stub.js"
import { watchAdapters } from "./watch.js"

/**
 * 启动流程
 *
 * 内核只提供一个空的占位 Bot，随后按普通插件的顺序挂上事件监听、加载全部插件。
 * 适配器就是普通插件（与 ncad / slad 一样）：它在自己的初始化里往全局 Bot 挂账号、
 * 函数与事件，不需要注册，也没有单独的登录阶段。
 */
export async function boot({ listeners = null, plugins = null } = {}) {
  const listenerLoader = listeners ?? (await import("../listener/loader.js")).default
  const pluginLoader = plugins ?? (await import("../plugins/loader.js")).default

  globalThis.Bot = createStubBot({ uin: 88888 })
  watchAdapters(globalThis.Bot)
  globalThis.segment = globalThis.segment ?? segment

  /** 先挂监听：适配器插件在加载过程中 emit 的事件由内核接住 */
  await listenerLoader.load(globalThis.Bot)
  await pluginLoader.load()
  return globalThis.Bot
}

export default boot
