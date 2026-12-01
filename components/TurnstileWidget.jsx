"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import {
  getTurnstileClientErrorMessage,
  getTurnstileSiteKey,
} from "../lib/turnstile";

function getTurnstileApi() {
  if (typeof window === "undefined") return undefined;
  return window.turnstile;
}

/**
 * Renders Cloudflare Turnstile when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 * No-op when the site key is missing so local/dev can run without captcha.
 */
export default function TurnstileWidget({ onToken }) {
  const siteKey = getTurnstileSiteKey();
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const [clientError, setClientError] = useState(null);

  const renderWidget = useCallback(() => {
    const api = getTurnstileApi();
    if (!siteKey || !containerRef.current || !api) return;
    if (widgetIdRef.current) return;

    containerRef.current.innerHTML = "";
    const widgetId = api.render(containerRef.current, {
      sitekey: siteKey,
      theme: "auto",
      size: "flexible",
      callback: (token) => {
        setClientError(null);
        onTokenRef.current(token);
      },
      "expired-callback": () => {
        onTokenRef.current(null);
      },
      "error-callback": (errorCode) => {
        onTokenRef.current(null);
        const hostname = typeof window !== "undefined" ? window.location.hostname : "";
        const message = getTurnstileClientErrorMessage(errorCode, hostname);
        setClientError(message);
        return true;
      },
    });
    widgetIdRef.current = widgetId || null;
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey) {
      onTokenRef.current(null);
      setClientError(null);
      return undefined;
    }
    if (getTurnstileApi()) renderWidget();
    return () => {
      const api = getTurnstileApi();
      if (widgetIdRef.current && api) {
        try { api.remove(widgetIdRef.current); } catch (e) { /* teardown race */ }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, renderWidget]);

  if (!siteKey) return null;

  return (
    <div style={{ marginBottom: 10 }}>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={renderWidget}
      />
      <div ref={containerRef} style={{ display: "flex", justifyContent: "center", minHeight: 65 }} />
      {clientError ? (
        <p role="alert" style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: "var(--bad-text)", textAlign: "center" }}>
          {clientError}
        </p>
      ) : null}
    </div>
  );
}
