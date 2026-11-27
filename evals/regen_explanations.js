// Regenerates explanations for given case ids with the current engine + prompt, updates ai_results + ai_cache.
// Usage: NODE_USE_ENV_PROXY=1 node evals/regen_explanations.js E03 [E..]
const fs = require("fs"), path = require("path"), AI = require("../ai/core.js"), { evaluate } = require("../engine/engine.js");
const apiKey = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8").match(/GEMINI_API_KEY=(.*)/)[1].trim();
global.window = {}; eval(fs.readFileSync(path.join(__dirname, "..", "prototype", "data.js"), "utf8").replace("window.PAYDAY_DATA", "global.D"));
const res = JSON.parse(fs.readFileSync(path.join(__dirname, "ai_results.json"), "utf8"));
const cachePath = path.join(__dirname, "..", "prototype", "ai_cache.js");
const cache = JSON.parse(fs.readFileSync(cachePath, "utf8").replace(/^window.AI_CACHE = /, "").replace(/;\s*$/, ""));
(async () => {
  for (const id of process.argv.slice(2)) {
    const c = D.cases.find((x) => x.id === id);
    const out = evaluate({ persona: D.personas.find((p) => p.persona_id === c.scenario), transactions: D.transactions, mandates: D.mandates, policy: D.policy, as_of: c.as_of, context: c.context });
    for (const row of res.l4_explain.rows.filter((r) => r.id === id)) {
      const x = await AI.explain(out, row.lang, apiKey);
      Object.assign(row, { ok: x.guard.ok, reasons: x.guard.reasons, text: x.text, regenerated: true });
      cache.explain[id][row.lang] = { text: x.text, ok: x.guard.ok, reasons: x.guard.reasons };
      console.log(id, row.lang, x.guard.ok ? "OK" : "REJECTED " + x.guard.reasons.join("; "), "|", x.text.slice(0, 140));
      await new Promise((r) => setTimeout(r, 4500));
    }
  }
  res.l4_explain.accepted = res.l4_explain.rows.filter((r) => r.ok).length;
  res.l4_explain.rejected = res.l4_explain.rows.filter((r) => !r.ok);
  fs.writeFileSync(path.join(__dirname, "ai_results.json"), JSON.stringify(res, null, 1));
  fs.writeFileSync(cachePath, "window.AI_CACHE = " + JSON.stringify(cache) + ";\n");
  console.log(`accepted ${res.l4_explain.accepted}/${res.l4_explain.generated}`);
})();
