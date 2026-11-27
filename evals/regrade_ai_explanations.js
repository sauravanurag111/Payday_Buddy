// Re-applies the CURRENT code guard to the stored AI explanations (no new model calls) and to the unit tests.
const fs = require("fs"), path = require("path"), AI = require("../ai/core.js"), { evaluate } = require("../engine/engine.js");
global.window = {}; eval(fs.readFileSync(path.join(__dirname, "..", "prototype", "data.js"), "utf8").replace("window.PAYDAY_DATA", "global.D"));
const res = JSON.parse(fs.readFileSync(path.join(__dirname, "ai_results.json"), "utf8"));
const cachePath = path.join(__dirname, "..", "prototype", "ai_cache.js");
const cache = JSON.parse(fs.readFileSync(cachePath, "utf8").replace(/^window.AI_CACHE = /, "").replace(/;\s*$/, ""));
const before = res.l4_explain.accepted;
for (const r of res.l4_explain.rows) {
  const c = D.cases.find((x) => x.id === r.id);
  const out = evaluate({ persona: D.personas.find((p) => p.persona_id === c.scenario), transactions: D.transactions, mandates: D.mandates, policy: D.policy, as_of: c.as_of, context: c.context });
  const g = AI.guardExplanation(r.text, AI.explainPayload(out));
  r.ok = g.ok; r.reasons = g.reasons; cache.explain[r.id][r.lang] = { text: r.text, ok: g.ok, reasons: g.reasons };
}
res.l4_explain.accepted = res.l4_explain.rows.filter((r) => r.ok).length;
res.l4_explain.rejected = res.l4_explain.rows.filter((r) => !r.ok);
res.l4_explain.guard_history = `first guard: ${before}/${res.l4_explain.generated} accepted; 3 were false alarms on "credit report". After fixing the guard: ${res.l4_explain.accepted}/${res.l4_explain.generated}`;
const e02 = D.cases.find((x) => x.id === "E02");
const pay = AI.explainPayload(evaluate({ persona: D.personas.find((p) => p.persona_id === "S02"), transactions: D.transactions, mandates: D.mandates, policy: D.policy, as_of: e02.as_of }));
const unit = res.l4_guard_unit.rows.map((u) => Object.assign(u, { got: AI.guardExplanation(u.text, pay).ok ? "accept" : "reject" }));
unit.push({ text: "Apply for a quick credit line to cover it.", expected: "reject", got: AI.guardExplanation("Apply for a quick credit line to cover it.", pay).ok ? "accept" : "reject" });
unit.push({ text: "A bounce can affect your credit score.", expected: "accept", got: AI.guardExplanation("A bounce can affect your credit score.", pay).ok ? "accept" : "reject" });
res.l4_guard_unit = { passed: unit.filter((u) => u.expected === u.got).length, total: unit.length, rows: unit };
fs.writeFileSync(path.join(__dirname, "ai_results.json"), JSON.stringify(res, null, 1));
fs.writeFileSync(cachePath, "window.AI_CACHE = " + JSON.stringify(cache) + ";\n");
let md = fs.readFileSync(path.join(__dirname, "ai_results.md"), "utf8");
md = md.replace(/\| L4 guard unit tests[^\n]*/, `| L4 guard unit tests (bad text must be caught, good text passed) | ${res.l4_guard_unit.passed}/${res.l4_guard_unit.total} |`)
  .replace(/\| L4 explanations passing[^\n]*/, `| L4 explanations passing the number/phrase guard | ${res.l4_explain.accepted}/${res.l4_explain.generated} (first guard version: ${before}/${res.l4_explain.generated}; its 3 rejections were false alarms on "credit report", guard fixed) |`)
  .replace(/## Rejected explanations[\s\S]*?(?=## Reply failures)/, "## Rejected explanations\n" + (res.l4_explain.rejected.map((r) => `- ${r.id} (${r.lang}): ${r.reasons.join("; ")}`).join("\n") || "- none after the guard fix") + "\n\n");
md += `\n## Notes\n- L2's single false positive: S08's monthly "BESCOM + society maintenance, split w rahul" was flagged as **rent**. It is a real monthly obligation but mislabelled, and half of it is reimbursed. It falls after payday, so it doesn't change any forecast.\n- Reply failure: "nahi yaar, wo trip pe hai, next month dega" was read as will_arrive with no date, so code asked for a date instead of ruling it out. Safe (it stays UNSURE), but the model missed "next month". Fix idea: tell the prompt that "next month" means a date after payday.\n- The guard checks numbers, reassurance and credit talk. It does NOT check meaning (e.g. tense: "was processed" for a future debit). That's why line 1 of the cost model is a 5% quality audit by a stronger model.\n`;
fs.writeFileSync(path.join(__dirname, "ai_results.md"), md);
console.log(res.l4_explain.guard_history, "| unit", res.l4_guard_unit.passed + "/" + res.l4_guard_unit.total);
