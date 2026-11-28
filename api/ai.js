// Vercel serverless function: the ONLY place the Gemini key lives (env var GEMINI_API_KEY).
// It is not a general proxy: two fixed tasks, server-side prompts, input size caps,
// per-IP rate limits, and the code guard runs here before anything reaches the browser.
const AI = require("../ai/core.js");
AI.setRetries(2);

const ALLOWED_ORIGINS = [/^https:\/\/[a-z0-9-]+\.vercel\.app$/, /^https:\/\/sauravanurag111\.github\.io$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map(); // ip -> timestamps (best effort, per instance)
let globalHits = [];

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  globalHits = globalHits.filter((t) => now - t < 60 * 60 * 1000);
  if (list.length >= 25 || globalHits.length >= 400) return true;
  list.push(now); hits.set(ip, list); globalHits.push(now);
  return false;
}

module.exports = async (req, res) => {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.some((r) => r.test(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "AI not configured" });
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ error: "Demo rate limit reached. Try again in a few minutes." });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (JSON.stringify(body).length > 8000) return res.status(413).json({ error: "Too large" });
  try {
    if (body.task === "explain") {
      const lang = ["en", "hinglish", "hi"].includes(body.lang) ? body.lang : "en";
      const r = body.result || {};
      if (!r.state || !r.card) return res.status(400).json({ error: "Bad result" });
      const x = await AI.explain({ state: String(r.state), card: r.card, numbers: r.numbers || {} }, lang, key);
      return res.json({ text: x.shown, rejected: x.guard.ok ? null : { text: x.text, reasons: x.guard.reasons }, model: x.model, usage: x.usage });
    }
    if (body.task === "reply") {
      const q = body.question || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q.debit_date || "")) return res.status(400).json({ error: "Bad question" });
      const x = await AI.parseReply(String(body.reply || "").slice(0, 300), { text: String(q.text || "").slice(0, 300), today: String(q.today || "").slice(0, 40), debit_date: q.debit_date }, key);
      return res.json({ parsed: x.parsed, decision: x.decision, model: x.model, usage: x.usage });
    }
    if (body.task === "ask") {
      const r = body.result || {};
      if (!r.state || !r.card) return res.status(400).json({ error: "Bad result" });
      const x = await AI.askAboutCard({ state: String(r.state), card: r.card, numbers: r.numbers || {} }, String(body.question || "").slice(0, 300), body.what_if || null, key);
      return res.json({ text: x.shown, rejected: x.guard.ok ? null : { reasons: x.guard.reasons }, model: x.model, usage: x.usage });
    }
    return res.status(400).json({ error: "Unknown task" });
  } catch (e) {
    return res.status(502).json({ error: "AI unavailable right now; the app falls back to its reviewed templates." });
  }
};
