/**
 * 文件地址规范化（全站统一走 /api 前缀，不再使用 /ms）。
 * 后端存量数据 url 形如 /file/...，新上传数据形如 /api/file/...；
 * vite 的 /api 代理会把 /api/file/... 转成为后端的 /file/...。
 */

/**
 * 渲染用的地址：把后端返回的相对路径补上 /api 前缀。
 * 幂等：已是 /api、外链或 data: 的地址原样返回；兼容历史残留的 /ms。
 */
export const withApiPrefix = (url?: string | null): string => {
  if (!url) return ""
  if (/^(https?:\/\/|data:)/.test(url)) return url
  if (url.startsWith("/api/")) return url
  if (url.startsWith("/ms/")) return "/api" + url.slice(3)
  return "/api" + (url.startsWith("/") ? url : "/" + url)
}

/**
 * 归一化后端返回的地址：去掉 /api（及历史 /ms）前缀，统一成 /file/... 形式。
 * 供 API 层使用，页面渲染时再用 withApiPrefix 拼回。
 */
export const stripApiPrefix = (url?: string | null): string => {
  if (!url) return ""
  if (/^(https?:\/\/|data:)/.test(url)) return url
  if (url.startsWith("/api/")) return url.slice(4)
  if (url.startsWith("/ms/")) return url.slice(3)
  return url
}
