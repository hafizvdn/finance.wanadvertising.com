// Pure: failed-login limit. The login server action calls Better Auth directly, which skips its HTTP rate limiter.

export const WINDOW_MS = 15 * 60 * 1000;
export const MAX_PER_USER = 5;  // per IP + username: guessing one account
export const MAX_PER_IP = 20;   // per IP: trying many accounts

export const userKey = (ip: string, username: string) => `${ip}|${username}`;

/** Locked when either key has reached its limit inside the window. `counts` are failures since now − WINDOW_MS. */
export function isLocked(counts: { user: number; ip: number }): boolean {
  return counts.user >= MAX_PER_USER || counts.ip >= MAX_PER_IP;
}

/** Client IP: Cloudflare's header in production; the first forwarded address locally. */
export function clientIp(h: { get(name: string): string | null }): string {
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}
