// @ts-nocheck
/* eslint-disable */
"use client";

import React, { useEffect, useMemo, useState } from "react";

const NET_LABEL = {
  base: "Base",
  polygon: "Polygon",
  stellar: "Stellar",
  arbitrum: "Arbitrum",
  scroll: "Scroll",
  evm: "EVM (generic)",
};

function hintFor(network) {
  const n = String(network || "").toLowerCase();
  if (n === "stellar") return "Paste a Stellar public key starting with G…";
  return "Paste a 0x… EVM address for this network";
}

function placeholderFor(network) {
  const n = String(network || "").toLowerCase();
  if (n === "stellar") return "G…";
  return "0x…";
}

/**
 * Settlement wallet sheet — address + network.
 * Rendered from Console (not the generated markup) so we can ship a real UI
 * without regenerating the design export.
 */
export default function SettlementModal({
  open,
  address,
  network,
  networks,
  busy,
  error,
  editing,
  onClose,
  onSave,
}) {
  const opts = useMemo(() => {
    const list = (networks && networks.length)
      ? networks
      : ["base", "polygon", "stellar", "arbitrum", "scroll", "evm"];
    return list.map((n) => String(n).toLowerCase());
  }, [networks]);

  const [addr, setAddr] = useState(address || "");
  const [net, setNet] = useState((network || opts[0] || "base").toLowerCase());
  const [localErr, setLocalErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setAddr(address || "");
    setNet((network || opts[0] || "base").toLowerCase());
    setLocalErr("");
  }, [open, address, network, opts]);

  if (!open) return null;

  const stop = (e) => { e.stopPropagation(); };
  const title = editing ? "Edit settlement wallet" : "Set settlement wallet";
  const sub = "Payment-link collect settles USDC to this address on the network you pick.";

  const submit = () => {
    const a = String(addr || "").trim();
    const n = String(net || "").trim().toLowerCase();
    if (!a) { setLocalErr("Address is required"); return; }
    if (!n) { setLocalErr("Pick a network"); return; }
    if (n === "stellar") {
      if (!(a.startsWith("G") && a.length >= 56)) {
        setLocalErr("Stellar address must be a G… public key");
        return;
      }
    } else if (!(a.toLowerCase().startsWith("0x") && a.length >= 42)) {
      setLocalErr("EVM address must be a 0x… address");
      return;
    }
    setLocalErr("");
    onSave({ wallet_address: a, network: n });
  };

  const err = localErr || error || "";

  return (
    <div
      data-ep-backdrop=""
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        background: "rgba(20,24,28,0.42)",
        backdropFilter: "blur(3px)",
        display: "grid",
        placeItems: "safe center",
        padding: 24,
        fontFamily: "var(--font-inter), Inter, system-ui, sans-serif",
        color: "var(--ink)",
      }}
    >
      <div
        data-ep-sheet=""
        data-ep-trap=""
        role="dialog"
        aria-modal="true"
        aria-labelledby="ep-settle-title"
        onClick={stop}
        style={{
          animation: "ep-rise 0.28s cubic-bezier(0.2,0.9,0.25,1) both",
          width: "min(440px, 100%)",
          maxHeight: "min(90dvh, 720px)",
          overflowY: "auto",
          background: "var(--panel)",
          border: "1px solid var(--glass-line)",
          borderRadius: 14,
          backdropFilter: "var(--glass-blur)",
          boxShadow: "0 30px 80px rgba(10,9,23,0.4)",
          padding: 22,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <span
              id="ep-settle-title"
              style={{
                fontSize: 19,
                fontWeight: 600,
                letterSpacing: "-0.01em",
              }}
            >
              {title}
            </span>
            <span style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45 }}>
              {sub}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              marginLeft: "auto",
              width: 30,
              height: 30,
              borderRadius: 8,
              border: "1px solid var(--border-strong)",
              background: "var(--panel)",
              color: "var(--ink)",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: "var(--muted)",
          }}
        >
          Network
          <select
            value={net}
            onChange={(e) => setNet(e.target.value.toLowerCase())}
            disabled={!!busy}
            style={{
              padding: "11px 12px",
              border: "1px solid var(--border-strong)",
              borderRadius: 8,
              background: "var(--panel)",
              color: "var(--ink)",
              fontSize: 13.5,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {opts.map((n) => (
              <option key={n} value={n}>
                {NET_LABEL[n] || n.toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: "var(--muted)",
          }}
        >
          Wallet address
          <input
            type="text"
            value={addr}
            onChange={(e) => setAddr(e.target.value)}
            placeholder={placeholderFor(net)}
            spellCheck={false}
            autoComplete="off"
            disabled={!!busy}
            style={{
              padding: "11px 12px",
              border: "1px solid var(--border-strong)",
              borderRadius: 8,
              background: "var(--panel)",
              color: "var(--ink)",
              fontSize: 13.5,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            }}
          />
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--faint)", lineHeight: 1.4 }}>
            {hintFor(net)} · USDC only
          </span>
        </label>

        {err ? (
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              padding: "10px 12px",
              borderRadius: 9,
              background: "var(--bad-bg)",
              color: "var(--bad-text)",
            }}
          >
            {err}
          </div>
        ) : null}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={!!busy}
            style={{
              padding: "10px 14px",
              borderRadius: 9,
              border: "1px solid var(--border-strong)",
              background: "var(--panel)",
              color: "var(--ink)",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!!busy}
            style={{
              padding: "10px 16px",
              borderRadius: 9,
              border: 0,
              background: "var(--indigo)",
              color: "var(--on-indigo)",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: busy ? "not-allowed" : "pointer",
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? "Saving…" : editing ? "Save changes" : "Save settlement"}
          </button>
        </div>
      </div>
    </div>
  );
}
