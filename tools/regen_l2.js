// Re-runs L2 (hidden obligations) on the CURRENT data and updates ai_results + ai_cache. Usage: NODE_USE_ENV_PROXY=1 node evals/regen_l2.js
const fs = require("fs"), path = require("path"), AI = require("../ai/core.js"), { evaluate } = require("../engine/engine.js");
const apiKey = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8").match(/GEMINI_API_KEY=(.*)/)[1].trim();
global.window = {}; eval(fs.readFileSync(path.join(__dirname, "..", "prototype", "data.js"), "utf8").replace("window.PAYDAY_DATA", "global.D"));
const res = JSON.parse(fs.readFileSync(path.join(__dirname, "ai_results.json"), "utf8"));
const cachePath = path.join(__dirname, "..", "prototype", "ai_cache.js");
const cache = JSON.parse(fs.readFileSync(cachePath, "utf8").replace(/^window.AI_CACHE = /, "").replace(/;\s*$/, ""));
const allCases = D.cases.concat(D.cases_v2 || []);
(async () => {
  const rows = []; cache.obligations = {};
  for (const pid of [...new Set(D.personas.map((p) => p.persona_id))]) {
    const asOf = (allCases.find((c) => c.scenario === pid) || { as_of: "2026-11-24" }).as_of;
    const cands = AI.recurringCandidates(D.transactions, pid, asOf);
    const r = await AI.findObligations(cands, apiKey);
    cache.obligations[pid] = r.obligations.map((o) => Object.assign({ persona_id: pid }, o));
    rows.push({ pid, candidates: cands.map((c) => c.narration), judged: (r.judged || []).map((j) => `${j.key} → ${j.is_obligation ? j.kind : "not obligation"} (${j.confidence})`) });
    if (cands.length) await new Promise((x) => setTimeout(x, 4500));
  }
  const isTrue = (n) => /rent|ghar ke liye|sunita|maa\.home|landlord|pg\.owner|splitwise/i.test(n);
  let tp = 0, fp = 0, fn = 0; const fpd = [];
  for (const row of rows) { const fl = new Set(cache.obligations[row.pid].map((o) => o.narration));
    for (const n of row.candidates) { if (isTrue(n) && fl.has(n)) tp++; else if (!isTrue(n) && fl.has(n)) { fp++; fpd.push(row.pid + ": " + n); } else if (isTrue(n)) fn++; } }
  const run = (extra) => evaluate(Object.assign({ persona: D.personas.find((p) => p.persona_id === "S26"), transactions: D.transactions, mandates: D.mandates, policy: D.policy, as_of: "2026-11-24" }, extra));
  res.l2 = { personas: rows.length, true_positives: tp, false_positives: fp, missed: fn, false_positive_detail: fpd, S26_without_L2: run({}).state, S26_with_L2: run({ detected_obligations: cache.obligations.S26 }).state, detail: rows, rerun: "28 Nov on re-banded data" };
  fs.writeFileSync(path.join(__dirname, "ai_results.json"), JSON.stringify(res, null, 1));
  fs.writeFileSync(cachePath, "window.AI_CACHE = " + JSON.stringify(cache) + ";\n");
  let md = fs.readFileSync(path.join(__dirname, "ai_results.md"), "utf8");
  md = md.replace(/\| L2 hidden obligations[^\n]*/, `| L2 hidden obligations (${rows.length} personas, re-run on income-banded data) | ${tp} found · ${fp} false positives · ${fn} missed · S26: **${res.l2.S26_without_L2} without L2 → ${res.l2.S26_with_L2} with L2** |`);
  fs.writeFileSync(path.join(__dirname, "ai_results.md"), md);
  console.log(`L2: TP ${tp} FP ${fp} missed ${fn}`, fpd, res.l2.S26_without_L2, "->", res.l2.S26_with_L2);
})();
