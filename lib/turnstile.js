/* Cloudflare Turnstile helpers — same contract as elementpay-admin / DevConsole.
   Site key is public; TURNSTILE_SECRET_KEY stays on the aggregator. */

export function getTurnstileSiteKey() {
  return String(
    (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) || ""
  ).trim();
}

export function isTurnstileConfigured() {
  return !!getTurnstileSiteKey();
}

/** True when captcha is not required, or a non-empty token is present. */
export function canSubmitWithTurnstile(turnstileConfigured, turnstileToken) {
  if (!turnstileConfigured) return true;
  return !!String(turnstileToken || "").trim();
}

/** Attach turnstile_token only when a non-empty token is present. */
export function withTurnstileToken(body, turnstileToken) {
  const token = String(turnstileToken || "").trim();
  if (!token) return Object.assign({}, body);
  return Object.assign({}, body, { turnstile_token: token });
}

/**
 * Prefer x-real-ip, else first X-Forwarded-For hop (the browser).
 * Used by the auth BFF so aggregator Turnstile remoteip matches the client.
 */
export function getClientIpFromHeaders(headers) {
  if (!headers || typeof headers.get !== "function") return undefined;
  const realIp = String(headers.get("x-real-ip") || "").split(",")[0].trim();
  if (realIp) return realIp;
  const xff = String(headers.get("x-forwarded-for") || "").trim();
  if (!xff) return undefined;
  const first = xff.split(",").map((h) => h.trim()).find(Boolean);
  return first || undefined;
}

export function withClientIpHeaders(headers, clientIp) {
  const ip = String(clientIp || "").trim();
  const out = Object.assign({}, headers || {});
  if (!ip) return out;
  out["X-Real-IP"] = ip;
  out["X-Forwarded-For"] = ip;
  return out;
}

export function getTurnstileClientErrorMessage(errorCode, hostname) {
  const code = String(errorCode ?? "").trim();
  const host = String(hostname || "").trim();
  const hostHint = host
    ? ' Add "' + host + '" under Cloudflare Turnstile → Hostname Management.'
    : " Add this site's hostname under Cloudflare Turnstile → Hostname Management.";

  if (code === "110200" || code.indexOf("110200") === 0) {
    return "Turnstile domain not authorized." + hostHint;
  }
  if (code === "110100" || code === "110110" || code === "400020") {
    return "Turnstile site key is invalid. Check NEXT_PUBLIC_TURNSTILE_SITE_KEY.";
  }
  if (code === "400070") {
    return "Turnstile site key is disabled in the Cloudflare dashboard.";
  }
  if (code) return "Turnstile failed (error " + code + "). Refresh and try again.";
  return "Turnstile failed to load. Refresh and try again.";
}
