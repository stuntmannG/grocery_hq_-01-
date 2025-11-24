import React, { useEffect, useMemo, useState } from "react";
import useAuth from "../auth/useAuth";

const API_KEY = process.env.REACT_APP_GOOGLE_API_KEY;
const FALLBACK = process.env.REACT_APP_GOOGLE_CX;
const CX1 = process.env.REACT_APP_GOOGLE_CX_1 || FALLBACK || "";
const CX2 = process.env.REACT_APP_GOOGLE_CX_2 || "";
const CX1_LABEL = process.env.REACT_APP_GOOGLE_CX_1_LABEL || "Engine 1";
const CX2_LABEL = process.env.REACT_APP_GOOGLE_CX_2_LABEL || "Engine 2";

function loadEngine() {
  try {
    const saved = localStorage.getItem("cx_pref");
    if (saved === "1" || saved === "2") return saved;
  } catch {}
  return CX1 ? "1" : "2";
}

// --- helpers to safely extract image & price from Google CSE result item ---
function getMeta(r) {
  return (r?.pagemap?.metatags && r.pagemap.metatags[0]) || {};
}

function getImageUrl(r) {
  const meta = getMeta(r);
  return (
    r?.pagemap?.cse_image?.[0]?.src ||
    r?.pagemap?.cse_thumbnail?.[0]?.src ||
    meta["og:image:secure_url"] ||
    meta["og:image:url"] ||
    meta["og:image"] ||
    meta["twitter:image:src"] ||
    meta["twitter:image"] ||
    ""
  );
}

// ---- currency formatting + conservative fallback price detector ----
function formatCurrency(amount, currency) {
  if (!amount) return "";
  const symbols = { USD: "$", ZAR: "R", GBP: "£", EUR: "€", AUD: "A$", CAD: "C$", INR: "₹" };
  const sym = symbols[currency?.toUpperCase?.()] || (currency ? `${currency} ` : "");
  return `${sym}${amount}`;
}

// VERY conservative fallback: scan snippet/title for simple patterns like "R 1,299" or "$129.99"
function detectPriceFromText(r) {
  const text = `${r?.title || ""} ${r?.snippet || ""}`;
  const m = text.match(/(?:R\s?|\$|£|€)\s?\d{1,3}(?:[ ,]\d{3})*(?:\.\d{2})?/);
  if (!m) return null;
  const raw = m[0];
  let currency = "";
  if (/^R/i.test(raw)) currency = "ZAR";
  else if (/^\$/.test(raw)) currency = "USD"; // could be other "$", keep as Unverified later
  else if (/^£/.test(raw)) currency = "GBP";
  else if (/^€/.test(raw)) currency = "EUR";
  const amount = raw.replace(/[R$£€]\s?/, "").replace(/ /g, "");
  return { price: amount, currency, source: "snippet" };
}

// getPrice returns { price, currency, source }
function getPrice(r) {
  // Prefer structured data first
  const offer = r?.pagemap?.offer?.[0];
  if (offer?.price) {
    return {
      price: String(offer.price),
      currency: offer.pricecurrency || offer.priceCurrency || "",
      source: "structured",
    };
  }

  // Common meta tags
  const meta = getMeta(r);
  const price =
    meta["product:price:amount"] ||
    meta["og:price:amount"] ||
    meta["og:price"] ||
    meta["price"] ||
    "";
  const currency =
    meta["product:price:currency"] ||
    meta["og:price:currency"] ||
    meta["price:currency"] ||
    "";
  if (price) {
    return { price: String(price), currency: String(currency || ""), source: "meta" };
  }

  // Last resort (Unverified)
  const fallback = detectPriceFromText(r);
  if (fallback) return fallback;

  return { price: "", currency: "", source: "" };
}

export default function Search() {
  const { user, logout } = useAuth();
  const [q, setQ] = useState("");
  const [engine, setEngine] = useState(loadEngine());
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // UI controls
  const [pricedOnly, setPricedOnly] = useState(false);
  const [sortBy, setSortBy] = useState(""); // "", "asc", "desc"

  const selectedCx = engine === "2" ? CX2 : CX1;

  const search = async () => {
    setLoading(true);
    setError("");
    setResults([]);

    if (!API_KEY) {
      setError("Missing REACT_APP_GOOGLE_API_KEY in .env.local");
      setLoading(false);
      return;
    }
    if (!selectedCx) {
      setError(
        engine === "2"
          ? "Missing REACT_APP_GOOGLE_CX_2 in .env.local"
          : "Missing REACT_APP_GOOGLE_CX_1 (or REACT_APP_GOOGLE_CX) in .env.local"
      );
      setLoading(false);
      return;
    }

    try {
      const url = new URL("https://www.googleapis.com/customsearch/v1");
      url.searchParams.set("key", API_KEY);
      url.searchParams.set("cx", selectedCx);
      url.searchParams.set("q", q);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Custom Search failed (${res.status})`);
      const data = await res.json();

      const items = (data.items || []).map((it) => {
        const img = getImageUrl(it);
        const { price, currency, source } = getPrice(it);
        return { ...it, _imageUrl: img, _price: price, _currency: currency, _priceSource: source };
      });

      setResults(items);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const onEngineChange = (e) => {
    const v = e.target.value;
    setEngine(v);
    try {
      localStorage.setItem("cx_pref", v);
    } catch {}
  };

  // Compute the visible list with optional filter/sort
  const visibleResults = useMemo(() => {
    let list = results.slice();
    if (pricedOnly) list = list.filter((r) => r._price);
    if (sortBy) {
      list.sort((a, b) => {
        const av = parseFloat(String(a._price || "").replace(/[^\d.]/g, "")) || Infinity;
        const bv = parseFloat(String(b._price || "").replace(/[^\d.]/g, "")) || Infinity;
        return sortBy === "asc" ? av - bv : bv - av;
      });
    }
    return list;
  }, [results, pricedOnly, sortBy]);

  return (
    <div className="page-wrap">
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 20px",
        }}
      >
        <div style={{ fontWeight: 800, fontSize: "1.1rem" }}>
          🔎 🛒 🔎 Grocery_HQ_ 
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span>{user?.email}</span>
          <button
            onClick={logout}
            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #ddd" }}
          >
            Logout
          </button>
        </div>
      </header>

      <main
        style={{
          display: "grid",
          gridTemplateColumns: "1fr", // single column now
          gap: 20,
          padding: "0 20px 40px",
        }}
      >
        {/* Search Panel */}
        <section
          style={{
            background: "#000000ff",
            borderRadius: 16,
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.08)",
            padding: 16,
          }}
        >
          <h2 style={{ marginTop: 0 }}>Search</h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 8 }}>
            <input
  style={{
    padding: "10px 12px",
    borderRadius: 12,
    border: "2px solid #000000ff",
    color: "#000000",        
    background: "#ffffff",  
  }}
  value={q}
  onChange={(e) => setQ(e.target.value)}
  placeholder="Search term..."
/>

            <select
  value={engine}
  onChange={onEngineChange}
  style={{
    padding: "10px 12px",
    borderRadius: 12,
    border: "2px solid #000000ff",
    color: "#000000",      
    background: "#ffffff", 
  }}
  title="Choose search engine"
>
  {CX1 && <option value="1">{CX1_LABEL}</option>}
  {CX2 && <option value="2">{CX2_LABEL}</option>}
</select>

            <button
              onClick={search}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "none",
                background: "#007bff",
                color: "#000000ff",
              }}
            >
              Search
            </button>
          </div>

        
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: ".9rem" }}>
              <input
                type="checkbox"
                checked={pricedOnly}
                onChange={(e) => setPricedOnly(e.target.checked)}
              />
              Only items with price
            </label>
            <select
  value={sortBy}
  onChange={(e) => setSortBy(e.target.value)}
  style={{
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #000000ff",
    color: "#000000",       
    background: "#ffffff",  
  }}
  title="Sort by price"
>
  <option value="">Sort: none</option>
  <option value="asc">Price: low → high</option>
  <option value="desc">Price: high → low</option>
</select>

          </div>

          {loading && <div style={{ marginTop: 10 }}>Loading…</div>}
          {error && (
            <div
              style={{
                marginTop: 10,
                background: "#ffe6e6",
                color: "#a40000",
                padding: "8px 10px",
                borderRadius: 10,
                wordBreak: "break-word",
                whiteSpace: "pre-wrap",
              }}
            >
              {error}
            </div>
          )}

          <ul style={{ listStyle: "none", padding: 0, marginTop: 14, display: "grid", gap: 10 }}>
            {visibleResults.map((r) => (
              <li
                key={r.cacheId || r.link}
                style={{
                  border: "1px solid #eee",
                  borderRadius: 12,
                  padding: 12,
                  display: "grid",
                  gridTemplateColumns: "84px 1fr auto",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                {/* Thumbnail */}
                <div style={{ width: 84, height: 84, borderRadius: 8, overflow: "hidden", background: "#f6f6f6" }}>
                  {r._imageUrl ? (
                    <img
                      src={r._imageUrl}
                      alt=""
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                </div>

                {/* Text */}
                <div>
                  {/* Clickable title opens the website */}
                  <a
                    href={r.link}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontWeight: 700, marginBottom: 2, display: "inline-block", textDecoration: "none" }}
                    title={r.title}
                  >
                    {r.title}
                  </a>
                  <div style={{ fontSize: ".9rem", color: "#0a58ca", wordBreak: "break-all" }}>{r.link}</div>
                  <div style={{ fontSize: ".9rem", marginTop: 4 }}>{r.snippet}</div>

                  {/* Price (with source label) */}
                  {r._price && (
                    <div style={{ marginTop: 6, fontWeight: 700, display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
                      <span>Price: {formatCurrency(r._price, r._currency)}</span>
                      {r._priceSource === "structured" && (
                        <span style={{ fontSize: ".8rem", color: "#2f7a35" }}>(Verified)</span>
                      )}
                      {r._priceSource === "meta" && (
                        <span style={{ fontSize: ".8rem", color: "#2f7a35" }}>(Verified)</span>
                      )}
                      {r._priceSource === "snippet" && (
                        <span style={{ fontSize: ".8rem", color: "#b26a00" }}>(Unverified)</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Quick action: open link */}
                <div>
                  <a
                    href={r.link}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-block",
                      padding: "8px 12px",
                      border: "1px solid #f70b0bff",
                      borderRadius: 10,
                      textDecoration: "none",
                    }}
                  >
                    Open
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
