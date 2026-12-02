/* Partner discovery helpers for payment links (OnRamp) and payouts (OffRamp).
   Uses merchant JWT facade `/users/me/partner/*` (same shapes as `/partner/*`). */

const TYPE_LABEL = {
  mobile_money: "Mobile money",
  bank: "Bank transfer",
  BankLocal: "Bank transfer",
  BankSepa: "SEPA bank",
  BankSwift: "SWIFT bank",
};

/* International bank / Nuvion corridors — hide until wired in console. */
const BLOCKED_LINK_CURRENCIES = { USD: 1, EUR: 1, GBP: 1, CAD: 1, AED: 1 };

export function countryFromCurrency(cur, markets) {
  const m = (markets && markets[cur]) || null;
  const iso = m && m.iso ? String(m.iso) : "";
  return iso ? iso.toUpperCase() : "";
}

/**
 * OnRamp corridors from GET /users/me/partner/catalog.
 * Returns [{ country, currency }] for local-fiat only (no USD/EUR/…).
 */
export function onrampCorridorsFromCatalog(catalog) {
  const countries = (catalog && catalog.onramp && catalog.onramp.countries) || {};
  const byCur = {};
  Object.keys(countries).forEach((cc) => {
    const row = countries[cc] || {};
    if (row.enabled === false) return;
    const cur = String(row.currency || "").toUpperCase();
    const country = String(cc || row.country_code || row.country || "").toUpperCase();
    if (!cur || !country || BLOCKED_LINK_CURRENCIES[cur]) return;
    if (byCur[cur]) return;
    byCur[cur] = { country, currency: cur };
  });
  return Object.keys(byCur).sort().map((k) => byCur[k]);
}

export function resolveCountryIso(currency, catalog, markets) {
  const cur = String(currency || "").toUpperCase();
  const fromMarket = countryFromCurrency(cur, markets);
  if (fromMarket) return fromMarket;
  const hit = onrampCorridorsFromCatalog(catalog).find((c) => c.currency === cur);
  return hit ? hit.country : "";
}

export function linkCurrencyOptions(catalog, homeCur, markets) {
  const corridors = onrampCorridorsFromCatalog(catalog);
  let curs = corridors.map((c) => c.currency);
  if (!curs.length) {
    curs = Object.keys(markets || {}).filter((c) => !BLOCKED_LINK_CURRENCIES[c]);
  }
  const home = String(homeCur || "KES").toUpperCase();
  if (home && curs.indexOf(home) < 0 && !BLOCKED_LINK_CURRENCIES[home]) curs.unshift(home);
  return curs;
}

/** Flatten partner payment-methods payload into active rail rows. */
export function activeMethodRows(payload, orderType) {
  if (!payload || typeof payload !== "object") return [];
  const want = String(orderType || "").toLowerCase();
  let rows = [];
  if (Array.isArray(payload.methods)) {
    rows = payload.methods;
  } else if (want === "onramp" && Array.isArray(payload.onramp)) {
    rows = payload.onramp;
  } else if (want === "offramp" && Array.isArray(payload.offramp)) {
    rows = payload.offramp;
  } else {
    rows = [].concat(payload.onramp || [], payload.offramp || []);
  }
  return rows.filter((r) => {
    const st = String((r && r.status) || "active").toLowerCase();
    return st === "active" || st === "live" || !r.status;
  });
}

export function methodLabel(type) {
  const t = String(type || "");
  return TYPE_LABEL[t] || t.replace(/_/g, " ") || "Payment method";
}

/** Build console chip groups for the payment-link method picker. */
export function linkMethodGroups(payload, countryName) {
  const rows = activeMethodRows(payload, "OnRamp");
  const groups = [];
  const momo = rows.filter((r) => String(r.type || "").toLowerCase() === "mobile_money");
  const bank = rows.filter((r) => {
    const t = String(r.type || "");
    return t.toLowerCase() === "bank" || /^Bank/i.test(t);
  });
  if (momo.length) {
    groups.push({
      head: "Mobile money",
      key: "mobile_money",
      items: momo.map((r) => ({
        type: r.type,
        label: methodLabel(r.type),
        sub: (countryName || "Local") + " · prompt on the payer's phone",
        tag: "Live",
        networks: r.networks || [],
      })),
    });
  }
  if (bank.length) {
    groups.push({
      head: "Bank transfer",
      key: "bank",
      items: bank.map((r) => ({
        type: r.type,
        label: methodLabel(r.type),
        sub: "Local bank, pay with a reference",
        tag: "Live",
        networks: r.networks || [],
      })),
    });
  }
  return groups;
}

/** KE-oriented fallback when catalog omits crypto_assets (USDC/USDT × common nets). */
const KE_OFFRAMP_FUNDING_FALLBACK = [
  { currency: "USDT", network: "POLYGON" },
  { currency: "USDC", network: "BASE" },
  { currency: "USDT", network: "BNB" },
  { currency: "USDC", network: "BNB" },
];

const NET_LABEL = {
  POLYGON: "Polygon",
  BASE: "Base",
  BNB: "BNB",
  BSC: "BNB",
  STELLAR: "Stellar",
  SOLANA: "Solana",
  SOL: "Solana",
  ARC: "Arc",
};

/**
 * Funding rails for quote-first OffRamp (asset + network to send after accept).
 * Prefers catalog offramp.countries[CC].crypto_assets; else KE allowlist.
 * Returns [{ id, currency, network, label, sub }].
 */
export function offrampFundingRailsFromCatalog(catalog, countryIso) {
  const cc = String(countryIso || "").toUpperCase();
  const countries = (catalog && catalog.offramp && catalog.offramp.countries) || {};
  let raw = [];
  if (cc && countries[cc] && Array.isArray(countries[cc].crypto_assets)) {
    raw = countries[cc].crypto_assets;
  } else {
    Object.keys(countries).forEach((k) => {
      const row = countries[k] || {};
      if (Array.isArray(row.crypto_assets)) raw = raw.concat(row.crypto_assets);
    });
  }
  if (!raw.length) raw = KE_OFFRAMP_FUNDING_FALLBACK.slice();
  const seen = {};
  const out = [];
  raw.forEach((a) => {
    const currency = String((a && a.currency) || "").toUpperCase();
    let network = String((a && a.network) || "").toUpperCase();
    if (network === "BSC") network = "BNB";
    if (!currency || !network) return;
    const id = currency + ":" + network;
    if (seen[id]) return;
    seen[id] = 1;
    out.push({
      id,
      currency,
      network,
      label: currency,
      sub: (NET_LABEL[network] || network) + " · fund after quote",
    });
  });
  return out;
}

/** Build withdraw/payout provider catalog from OffRamp payment-methods. */
export function payoutCatalogFromMethods(payload, currency) {
  const rows = activeMethodRows(payload, "OffRamp");
  const mobile = [];
  const bank = [];
  rows.forEach((r) => {
    const t = String(r.type || "");
    const nets = Array.isArray(r.networks) ? r.networks : [];
    if (t.toLowerCase() === "mobile_money") {
      if (nets.length) {
        nets.forEach((n) => {
          mobile.push([
            String(n.id || n.name || "mm"),
            String(n.name || "Mobile money"),
            String(n.currency || currency || ""),
            String(n.name || "M").charAt(0).toUpperCase(),
            "#1f9d55",
          ]);
        });
      } else {
        mobile.push(["mobile_money", "Mobile money", currency || "", "M", "#1f9d55"]);
      }
    } else if (t.toLowerCase() === "bank" || /^Bank/i.test(t)) {
      if (nets.length) {
        nets.forEach((n) => bank.push(String(n.name || n.id || "Bank")));
      } else {
        bank.push(methodLabel(t));
      }
    }
  });
  return { mobile, bank };
}
