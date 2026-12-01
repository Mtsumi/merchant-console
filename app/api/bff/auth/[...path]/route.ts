/**
 * Auth BFF — proxies FE-gated /auth/* issuance routes to the aggregator and
 * attaches X-FE-Client-Secret from server-only env. Browser never sees the secret.
 */
import { NextRequest, NextResponse } from "next/server";
import {
  getClientIpFromHeaders,
  withClientIpHeaders,
} from "../../../../../lib/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Paths relative to /auth that require the FE client secret on the API. */
const ALLOWED = new Set([
  "login",
  "register",
  "verify-email",
  "resend-verification",
  "token/refresh",
  "password/reset/request",
  "password/reset/confirm",
  "request-otp",
  "verify-otp",
  "oauth/callback",
]);

function upstreamBase(): string {
  /* Must match the browser client's BASE (NEXT_PUBLIC_API_BASE only). A separate
     API_BASE override would mint tokens against a different authority than /auth/me. */
  const raw =
    process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api/v1";
  return String(raw).replace(/\/$/, "");
}

async function proxy(req: NextRequest, parts: string[]) {
  const sub = parts.filter(Boolean).join("/");
  if (!sub || !ALLOWED.has(sub)) {
    return NextResponse.json(
      { status: "error", message: "Not found" },
      { status: 404 }
    );
  }

  const secret = String(process.env.FE_CLIENT_SECRET || "").trim();
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  else headers["Content-Type"] = "application/json";

  /* Local without a secret still proxies (API can keep REQUIRED=false).
     Production must set FE_CLIENT_SECRET or live REQUIRED=true will 401. */
  if (secret) headers["X-FE-Client-Secret"] = secret;

  const auth = req.headers.get("authorization");
  if (auth) headers.Authorization = auth;

  const clientIp = getClientIpFromHeaders(req.headers);
  Object.assign(headers, withClientIpHeaders({}, clientIp));

  const url = `${upstreamBase()}/auth/${sub}`;
  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, init);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "upstream unreachable";
    return NextResponse.json(
      { status: "error", message: "Auth upstream failed: " + msg },
      { status: 502 }
    );
  }

  const text = await upstream.text();
  return new NextResponse(text, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") || "application/json",
    },
  });
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  return proxy(req, path || []);
}
