// 线上分享域名要求每个请求携带 sharecode，否则网关返回「链接不完整」。
// 从当前页面 URL 读取，本地开发时无该参数则忽略。

export function getShareCode(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("sharecode") ?? "";
}

// 给 API 请求加上 sharecode：query 参数 + 请求头双保险
export function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const code = getShareCode();
  if (!code) return fetch(input, init);

  const url = new URL(input, window.location.origin);
  if (!url.searchParams.has("sharecode")) {
    url.searchParams.set("sharecode", code);
  }

  const headers = new Headers(init?.headers);
  headers.set("X-Share-Code", code);
  return fetch(`${url.pathname}${url.search}`, { ...init, headers });
}
