// Precomputes the AI text the app shows for every scenario (card in English + Hindi, and answers to the suggested
// questions), so the app opens instantly. Live AI is then only needed for what a user types or changes.
// Usage: NODE_USE_ENV_PROXY=1 node evals/precompute_ui.js
const fs = require("fs"), path = require("path"), AI = require("../ai/core.js"), { evaluate } = require("../engine/engine.js");
const { suggestions, amountIn } = require("../prototype/suggest.js");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.join(__dirname, "..");
const apiKey = fs.readFileSync(path.join(root, ".env.local"), "utf8").match(/GEMINI_API_KEY=(.*)/)[1].trim();
global.window = {}; eval(fs.readFileSync(path.join(root, "prototype", "data.js"), "utf8").replace("window.PAYDAY_DATA", "global.D"));
const cachePath = path.join(root, "prototype", "ai_cache.js");
const cache = JSON.parse(fs.readFileSync(cachePath, "utf8").replace(/^window.AI_CACHE = /, "").replace(/;\s*$/, ""));
const CASES = D.cases.concat([{ id: "A01", scenario: "S26", as_of: "2026-11-24" }, { id: "P01", scenario: "S29", as_of: "2026-11-23" }]);
async function safe(fn) { for (let i = 0; i < 4; i++) { try { return await fn(); } catch (e) { await sleep(10000); } } return null; }
(async () => {
  const ui = cache.ui && cache.ui.version === 2 ? cache.ui : { version: 2, explain: {}, ask: {} }; let calls = 0, rejected = 0;
  for (const c of CASES) {
    if (ui.explain[c.id] && Object.keys(ui.explain[c.id]).length === 2 && (ui.ask[c.id] || ui.explain[c.id].en.title)) continue; // done earlier
    const persona = D.personas.find((p) => p.persona_id === c.scenario);
    const run = (extra = {}) => evaluate({ persona, transactions: D.transactions, mandates: D.mandates, policy: D.policy, as_of: c.as_of,
      context: Object.assign({}, c.context || {}, extra), detected_obligations: cache.obligations[c.scenario] || [] });
    const r = run(); if (!r.card) continue;
    ui.explain[c.id] = {};
    for (const lang of ["en", "hi"]) {
      const x = await safe(() => AI.explain(r, lang, apiKey)); calls++; if (!x) continue; if (!x.guard.ok) rejected++;
      ui.explain[c.id][lang] = { text: x.shown, ok: x.guard.ok, reasons: x.guard.reasons, title: r.card.title, body: r.card.body, model: x.model };
      await sleep(4200);
    }
    const reply = (r.card.options || []).some((o) => o.key === "answer_yes");
    if (reply) continue; // typed replies are parsed live (or by the example cache)
    ui.ask[c.id] = {};
    for (const q of suggestions(r, persona)) {
      const amt = amountIn(q); let whatIf = null;
      if (amt) { const w = run({ hypothetical_debit: { amount: amt, narration: "what-if" }, in_app: true }); whatIf = { amount: amt, state_after: w.state, safe_to_spend_after: w.numbers.safe_to_spend, short_after: w.numbers.gap_typical ?? null }; }
      const x = await safe(() => AI.askAboutCard(r, q, whatIf, apiKey)); calls++; if (!x) continue; if (!x.guard.ok) rejected++;
      ui.ask[c.id][q] = { text: x.shown, ok: x.guard.ok, reasons: x.guard.reasons, model: x.model };
      await sleep(4200);
    }
    process.stdout.write(c.id + " ");
    cache.ui = ui; fs.writeFileSync(cachePath, "window.AI_CACHE = " + JSON.stringify(cache) + ";\n"); // save after every case
  }
  cache.ui = ui;
  fs.writeFileSync(cachePath, "window.AI_CACHE = " + JSON.stringify(cache) + ";\n");
  console.log(`\nprecomputed: ${calls} AI calls, ${rejected} rejected by the code check (template shown instead)`);
})();
