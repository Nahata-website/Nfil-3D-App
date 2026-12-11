// ============================================================
// NFIL3D web worker
// - GET /api/stock : live filament stock from the daily Google Sheet
//   ("STOCK - 3D FILAMENTS AND PRINTERS" > "1 KG NETT", CLOSING STOCK NETT),
//   matched to app products. The sheet is the source of truth for every
//   product it matches; the app overlays these numbers on Supabase stock.
// - everything else: the Expo web build (static assets, SPA fallback).
// ============================================================

const CACHE_SECONDS = 300; // sheet changes daily; 5 min keeps it fresh and cheap

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/stock") {
      if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
      return stockResponse(request, env, ctx, url.searchParams.has("debug"));
    }
    return env.ASSETS.fetch(request);
  },
};

async function stockResponse(request, env, ctx, debug) {
  const cache = caches.default;
  const key = new Request(new URL(debug ? "/api/stock?debug" : "/api/stock", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;

  let body;
  try {
    body = await buildStock(env, debug);
  } catch (e) {
    return Response.json({ error: String(e?.message ?? e) }, { status: 502, headers: CORS });
  }
  const res = Response.json(body, {
    headers: { ...CORS, "Cache-Control": `public, max-age=${CACHE_SECONDS}` },
  });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function buildStock(env, debug) {
  const csvUrl = `https://docs.google.com/spreadsheets/d/${env.STOCK_SHEET_ID}/export?format=csv&gid=${env.STOCK_SHEET_GID}`;
  const [csvRes, prodRes] = await Promise.all([
    fetch(csvUrl, { redirect: "follow" }),
    fetch(`${env.SUPABASE_URL}/rest/v1/products?select=id,name&category=eq.filament&limit=1000`, {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
    }),
  ]);
  if (!csvRes.ok) throw new Error(`sheet ${csvRes.status}`);
  if (!prodRes.ok) throw new Error(`products ${prodRes.status}`);
  const csv = await csvRes.text();
  if (!csv.includes("CLOSING STOCK")) throw new Error("sheet layout changed (no CLOSING STOCK header)");

  const rows = sheetRows(parseCsv(csv));
  const products = await prodRes.json();

  const stock = {};
  const matched = [];
  const unmatched = [];
  for (const p of products) {
    const parsed = productKey(p.name);
    const row = parsed && rows.get(`${parsed.line}|${parsed.colour}`);
    if (row) {
      stock[p.id] = row.qty;
      matched.push({ product: p.name, sheet: `${row.material} / ${row.colour}`, qty: row.qty });
    } else {
      unmatched.push(p.name);
    }
  }

  const out = { updatedAt: new Date().toISOString(), source: "sheet", count: matched.length, stock };
  if (debug) Object.assign(out, { matched, unmatched });
  return out;
}

// ---------- sheet parsing ----------

function parseCsv(t) {
  const rows = [];
  let r = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { r.push(f); f = ""; }
    else if (c === "\n") { r.push(f); rows.push(r); r = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  r.push(f); rows.push(r);
  return rows;
}

const clean = (s) =>
  (s ?? "").toLowerCase().replace(/\(.*$/, "").replace(/[^a-z0-9+ ]/g, " ").replace(/\s+/g, " ").trim();

// Sheet MATERIAL column -> product line
const SHEET_LINE = {
  "pla": "hs pla",
  "abs": "hi abs",
  "petg": "petg",
  "hips": "hips",
  "nylon": "nylon",
  "asa": "asa",
  "abs fr": "abs fr",
  "turbo finish": "turbo finish",
  "rpla": "rpla",
  "tpu": "tpu",
  "pla silk": "silk",
  "carbon fiber": "carbon fiber",
  "lw": "ultra light",
  "matte pastel": "matte",
};

// Colour synonyms used between the sheet and product names
const COLOUR_ALIAS = {
  "black": "raven black",
  "white": "natural white",
  "natural": "natural white",
  "st red": "strawberry red",
  "red": "strawberry red",
  "emerld green": "emerald green",
  "skin": "porcelain skin",
  "silver": "twinkling silver",
  "grey": "cement grey",
};
const canonColour = (c) => COLOUR_ALIAS[c] ?? c;

/** Map "line|colour" -> { qty, material, colour } from the 1 KG NETT tab. */
function sheetRows(rows) {
  const header = rows.findIndex((r) => r.some((c) => c.trim() === "CLOSING STOCK"));
  const colourIdx = rows[header].findIndex((c) => c.trim() === "COLOUR");
  const matIdx = rows[header].findIndex((c) => c.trim() === "MATERIAL");
  const qtyIdx = rows[header].findIndex((c) => c.trim() === "CLOSING STOCK");
  const map = new Map();
  for (const r of rows.slice(header + 1)) {
    const material = clean(r[matIdx]).replace(/-/g, " ");
    const line = SHEET_LINE[material];
    const colour = clean(r[colourIdx]);
    const raw = (r[qtyIdx] ?? "").trim();
    const qty = Number(raw);
    if (!line || !colour || raw === "" || !Number.isFinite(qty)) continue;
    const k = `${line}|${canonColour(colour)}`;
    if (!map.has(k)) map.set(k, { qty: Math.max(0, Math.floor(qty)), material: r[matIdx].trim(), colour: r[colourIdx].trim() });
  }
  return map;
}

// ---------- product name parsing ----------

// Ordered: more specific lines first.
const PRODUCT_LINE = [
  [/^abs fr\b/, "abs fr"],
  [/^premium hi abs\+?/, "hi abs"],
  [/^(premium |nfil3d )?hs pla\+?/, "hs pla"],
  [/^matte hs pla\+?/, "matte"],
  [/^turbo finish pla\+?/, "turbo finish"],
  [/^silk pla\+?/, "silk"],
  [/^ultra light pla\+?/, "ultra light"],
  [/^carbon fiber pla\+?/, "carbon fiber"],
  [/^premium petg/, "petg"],
  [/^premium rpla\+?/, "rpla"],
  [/^hips\b/, "hips"],
  [/^asa\b/, "asa"],
  [/^tpu\b/, "tpu"],
  [/^nylon\b(?= (natural|raven|snow))/, "nylon"],
];

/** "Premium HS PLA+ Strawberry Red 1.75mm" -> { line: "hs pla", colour: "strawberry red" } */
function productKey(name) {
  const n = clean(name.replace(/–.*$/, "")); // drop " – 1kg" style suffixes
  for (const [re, line] of PRODUCT_LINE) {
    const m = n.match(re);
    if (!m) continue;
    const colour = n
      .slice(m[0].length)
      .replace(/\b1 75 ?mm\b.*$/, "")
      .replace(/\bfilament\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!colour) return null;
    return { line, colour: canonColour(colour) };
  }
  return null;
}
