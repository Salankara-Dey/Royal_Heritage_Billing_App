// Resilient browser fetch wrapper with automatic retry on transient connection/503 errors,
// safe JSON parsing (prevents HTML 502/503 SyntaxError crashes), and clean session-expiry handling.

export class ApiFetchError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status = 0, retryable = false) {
    super(message);
    this.name = "ApiFetchError";
    this.status = status;
    this.retryable = retryable;
  }
}

interface ApiFetchOptions {
  retries?: number;
  timeoutMs?: number;
  redirectOnUnauthorized?: boolean;
}

const TRANSIENT_STATUSES = new Set([408, 429, 502, 503, 504]);

export async function apiFetchJson<T = any>(
  url: string,
  init: RequestInit = {},
  options: ApiFetchOptions = {}
): Promise<{ res: Response; data: T }> {
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const redirectOnUnauthorized = options.redirectOnUnauthorized ?? true;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        ...init,
        signal: init.signal ?? controller.signal,
      });
      clearTimeout(timer);

      const rawText = await res.text();
      let parsed: any = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = null;
        }
      }

      if (res.status === 401 && redirectOnUnauthorized && typeof window !== "undefined") {
        if (!window.location.pathname.startsWith("/login")) {
          window.location.assign("/login");
        }
      }

      const shouldRetry =
        attempt < retries &&
        (TRANSIENT_STATUSES.has(res.status) || parsed?.retryable === true);

      if (shouldRetry) {
        const delay = 300 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }

      return { res, data: (parsed ?? { message: res.statusText || "Server response error" }) as T };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        const delay = 300 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
    }
  }

  const msg =
    lastError instanceof Error && lastError.name === "AbortError"
      ? "Connection timed out. Please check your network and try again."
      : "Unable to reach the server. Please check your connection and try again.";

  throw new ApiFetchError(msg, 0, true);
}
