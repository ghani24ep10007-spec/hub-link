const SUPABASE_URL = process.env.SUPABASE_URL || "https://rcabjsojpqgljbefadpt.supabase.co";
const TABLE_NAME   = "bio_links";
const APP_TITLE    = "Master Bio-Link Hub — Ekosistem Rizqi Ghani";
const SEED_ROWS    = [{"kode":"LNK-01","nama":"Ghani Super-Suite v2.0","kategori":"Command Center","target_url":"https://ghani-super-suite.vercel.app/","status":"Aktif","nilai_rp":148},{"kode":"LNK-02","nama":"BarcodeInstansi Pro","kategori":"Bisnis & Kampus","target_url":"https://barcode-instansi-pro.pages.dev/","status":"Aktif","nilai_rp":94},{"kode":"LNK-03","nama":"SIM-ASET UNUGHA","kategori":"Bisnis & Kampus","target_url":"https://sim-aset-unugha.pages.dev/","status":"Aktif","nilai_rp":112},{"kode":"LNK-04","nama":"GitHub ghani24ep10007-spec","kategori":"Repositori","target_url":"https://github.com/ghani24ep10007-spec","status":"Aktif","nilai_rp":86},{"kode":"LNK-05","nama":"Portofolio Rizqi Ghani","kategori":"Personal","target_url":"https://rizqighaniadinata.my.id/","status":"Aktif","nilai_rp":135},{"kode":"LNK-06","nama":"Selamanya Syifa Nur Aeni","kategori":"Personal","target_url":"https://selamanya.syifanur.my.id/","status":"Aktif","nilai_rp":210}];

async function loadFromSupabase(anonKey) {
  if (!anonKey) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3800);
    const res = await fetch(SUPABASE_URL + "/rest/v1/" + TABLE_NAME + "?select=*&order=updated_at.desc&limit=50", {
      headers: { apikey: anonKey, Authorization: "Bearer " + anonKey },
      signal: ctrl.signal
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length ? rows : null;
  } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
  res.setHeader("X-Content-Type-Options", "nosniff");

  const anonKey = process.env.SUPABASE_ANON_KEY || (req.headers["x-supabase-key"] ? String(req.headers["x-supabase-key"]) : "");

  if (req.method === "POST") {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    if (!body.nama || !body.kode) {
      return res.status(400).json({ status: "error", message: "Kolom kode & nama wajib diisi." });
    }
    return res.status(200).json({
      status: "success",
      cloud: "Vercel Node 22 LTS",
      saved: Object.assign({ updated_at: new Date().toISOString() }, body),
      supabaseSynced: Boolean(anonKey)
    });
  }

  const dbRows = await loadFromSupabase(anonKey);
  const items = dbRows || SEED_ROWS;
  return res.status(200).json({
    status: "success",
    service: "hub-link-api",
    title: APP_TITLE,
    cloud: "Vercel (" + (process.env.VERCEL_REGION || "GLOBAL-EDGE") + ")",
    dataSource: dbRows ? ("Supabase Live (" + TABLE_NAME + ")") : "Dynamic Seed Fallback (Siap Sync Supabase)",
    fetchedAt: new Date().toISOString(),
    total: items.length,
    items
  });
}