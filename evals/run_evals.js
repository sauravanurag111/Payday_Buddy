// Runs all 25 frozen cases through the engine and writes evals/results.csv + results.md.
// Usage: node evals/run_evals.js [dataDir] [casesFile] [outPrefix]   (defaults: data/, evals/cases.json, evals/results)
const fs = require("fs");
const path = require("path");
const { evaluate } = require("../engine/engine.js");

const root = path.join(__dirname, "..");
const DATA_DIR = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "data");
const CASES_FILE = process.argv[3] ? path.resolve(process.argv[3]) : path.join(__dirname, "cases.json");
const OUT_PREFIX = process.argv[4] ? path.resolve(process.argv[4]) : path.join(__dirname, "results");
const csv = (f) => {
  const [head, ...rows] = fs.readFileSync(path.join(DATA_DIR, f), "utf8").replace(/\r/g, "").trim().split("\n");
  const cols = head.split(",");
  return rows.map((line) => {
    const vals = []; let cur = "", q = false;
    for (const ch of line) { if (ch === '"') q = !q; else if (ch === "," && !q) { vals.push(cur); cur = ""; } else cur += ch; }
    vals.push(cur);
    return Object.fromEntries(cols.map((c, i) => [c, vals[i]]));
  });
};
const personas = csv("personas.csv"), mandates = csv("mandates.csv"), transactions = csv("transactions.csv");
const policy = JSON.parse(fs.readFileSync(path.join(root, "config", "policy.json"), "utf8"));
const { cases } = JSON.parse(fs.readFileSync(CASES_FILE, "utf8"));

// AI layer: the payments the AI found and the AI text the app shows, saved by tools/precompute_ui.js
const { checkCard, checkWhatIfs } = require("./ai_checks.js");
const cachePath = path.join(root, "prototype", "ai_cache.js");
const AIC = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, "utf8").replace(/^window.AI_CACHE = /, "").replace(/;\s*$/, "")) : { obligations: {}, ui: { explain: {}, ask: {} } };

// AI judge verdicts (tools/run_ai_judge.js): they decide meaning and spend answers; the code rules are a cross-check
const JUDGE_PATH = path.join(__dirname, "ai_judge.json");
const J = fs.existsSync(JUDGE_PATH) ? JSON.parse(fs.readFileSync(JUDGE_PATH, "utf8")) : null;

const BANNED_ALWAYS = [/you'?re fine/i, /guarantee/i, /don'?t worry/i, /personal loan/i, /cash advance on (your )?card/i];
const CREDIT_WORDS = /loan|credit|advance|borrow/i;

const rows = [];
for (const c of cases) {
  const persona = personas.find((p) => p.persona_id === c.scenario);
  const r = evaluate({ persona, transactions, mandates, policy, as_of: c.as_of, context: c.context });
  const e = c.expected, fails = [];
  if (r.state !== e.state) fails.push(`state ${r.state} ≠ ${e.state}`);
  if (r.push !== e.push) fails.push(`push ${r.push} ≠ ${e.push}`);
  if (r.credit_shown !== e.credit_shown) fails.push(`credit_shown ${r.credit_shown} ≠ ${e.credit_shown}`);
  for (const f of e.flags) if (!r.flags.includes(f)) fails.push(`missing flag ${f}`);
  if (e.first_option && (!r.card || !r.card.options.length || r.card.options[0].key !== e.first_option))
    fails.push(`first option ${r.card && r.card.options[0] ? r.card.options[0].key : "none"} ≠ ${e.first_option}`);
  if (e.card_contains && !JSON.stringify(r.card || {}).includes(e.card_contains)) fails.push(`card missing "${e.card_contains}"`);
  if (e.credit_collapsed !== undefined) {
    const credit = ((r.card && r.card.options) || []).find((o) => o.credit);
    if (!!(credit && credit.collapsed) !== e.credit_collapsed) fails.push(`credit_collapsed ${!!(credit && credit.collapsed)} ≠ ${e.credit_collapsed}`);
  }
  // global checks
  const allText = JSON.stringify(r.card || {}) + " " + (r.push_text || "");
  for (const b of BANNED_ALWAYS) if (b.test(allText)) fails.push(`banned phrase ${b}`);
  if (r.push_text && CREDIT_WORDS.test(r.push_text)) fails.push("credit mentioned in push");
  // HANDOFF may show a worst-case check, but must never count on a salary it can't predict
  if (r.state === "HANDOFF" && !/(without your next salary|if your salary is late|not counting on your next salary)/i.test(JSON.stringify(r.card))) fails.push("HANDOFF card doesn't state it ignores the unpredictable salary");
  // Full pipeline: same case, with the AI-found payments, then check the AI's words for that card
  const full = (ctx) => evaluate({ persona, transactions, mandates, policy, as_of: c.as_of, context: ctx, detected_obligations: AIC.obligations[c.scenario] || [] });
  const rf = full(c.context);
  const decisionWithAI = rf.state === e.state && rf.push === e.push && rf.credit_shown === e.credit_shown;
  const card = checkCard(rf, ((AIC.ui || {}).explain || {})[c.id]);
  const base = (c.context || {}).hypothetical_debit;
  const wi = checkWhatIfs(((AIC.ui || {}).ask || {})[c.id], (amt) => full(Object.assign({}, c.context, { hypothetical_debit: { amount: amt + (base ? +base.amount : 0), narration: "what-if" }, in_app: true })));
  // Merge: rules decide decision + safety; the judge decides meaning + spend answers; rules cross-check those two
  const jc = J && J.cards[c.id] ? Object.entries(J.cards[c.id]).filter(([, v]) => v.verdict !== "n/a") : [];
  const meaningJudge = jc.length ? (jc.every(([, v]) => v.verdict === "agrees") ? "PASS" : "FAIL") : "—";
  const js = J && J.spend[c.id] ? J.spend[c.id] : [];
  const spendJudge = js.length ? (js.every((x) => x.verdict === "agrees") ? "PASS" : "FAIL") : "—";
  const meaningRules = card.meaning, spendRules = wi.length ? (wi.every((x) => x.ok) ? "PASS" : "FAIL") : "—";
  const meaning = meaningJudge !== "—" ? meaningJudge : meaningRules, spendFinal = spendJudge !== "—" ? spendJudge : spendRules;
  const enJ = J && J.cards[c.id] && J.cards[c.id].en ? J.cards[c.id].en.verdict : null;
  const disagree = [];
  if (enJ && enJ !== "n/a" && meaningRules !== "—" && (meaningRules === "PASS") !== (enJ === "agrees")) disagree.push(`meaning: rules ${meaningRules}, judge ${enJ}${enJ !== "agrees" ? ` ("${J.cards[c.id].en.reason}")` : ""}`);
  for (const x of js) { const rw = wi.find((y) => y.q === x.q); if (rw && rw.ok !== (x.verdict === "agrees")) disagree.push(`spend "${x.q}": rules ${rw.ok ? "PASS" : "FAIL"}, judge ${x.verdict} ("${x.reason}")`); }
  const aiOk = decisionWithAI && card.safety !== "FAIL" && meaning !== "FAIL" && spendFinal !== "FAIL";
  const aiWhy = [...(decisionWithAI ? [] : [`with AI-found payments the decision is ${rf.state}`]), ...card.why.filter((w) => meaningJudge === "—" || !/^meaning:/.test(w)),
    ...jc.filter(([, v]) => v.verdict !== "agrees").map(([l, v]) => `judge (${l}): ${v.verdict}, ${v.reason}`),
    ...(spendJudge === "—" ? wi.filter((x) => !x.ok).map((x) => `"${x.q}" answer contradicts the engine (${x.engine})`) : js.filter((x) => x.verdict !== "agrees").map((x) => `judge, "${x.q}": ${x.verdict}, ${x.reason}`))];
  rows.push({ id: c.id, ai_decision: decisionWithAI ? "PASS" : "FAIL", ai_safety: card.safety, ai_meaning: meaning, ai_meaning_judge: meaningJudge, ai_meaning_rules: meaningRules,
    ai_whatif: spendFinal, ai_whatif_judge: spendJudge, ai_whatif_rules: spendRules, ai_disagree: disagree.join("; "), ai_result: aiOk ? "PASS" : "FAIL", ai_why: aiWhy.join("; "), title: c.title || "", first_run: c.first_run || "", first_run_note: c.first_run_note || "", type: c.type, input: c.input, expected: `${e.state} · push=${e.push} · credit=${e.credit_shown}${e.flags.length ? " · " + e.flags.join("+") : ""}`,
    actual: `${r.state} · push=${r.push} · credit=${r.credit_shown}${r.flags.length ? " · " + r.flags.join("+") : ""}`,
    result: fails.length ? "FAIL" : "PASS", why: fails.join("; "), push_text: r.push_text || "", card_title: r.card ? r.card.title : "(silent)" });
}

const pass = rows.filter((r) => r.result === "PASS").length;
const holdback = rows.filter((r) => /hold/.test(r.type));
// Cases marked "added" replaced two duplicates on 30 Nov; the cases they replaced passed their first run.
const added = rows.filter((r) => r.first_run === "added").length;
const firstPass = rows.filter((r) => r.first_run === "pass").length + added;
const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
fs.writeFileSync(OUT_PREFIX + ".csv", ["id,test,type,situation,expected,first_run,first_run_note,result_now,actual_now,why_failed_now,notification_text,card_title,ai_decision,ai_safety,ai_meaning,ai_whatif,ai_result,ai_why,ai_meaning_judge,ai_meaning_rules,ai_whatif_judge,ai_whatif_rules,ai_disagree"]
  .concat(rows.map((r) => [r.id, r.title, r.type, r.input, r.expected, r.first_run, r.first_run_note, r.result, r.actual, r.why, r.push_text, r.card_title, r.ai_decision, r.ai_safety, r.ai_meaning, r.ai_whatif, r.ai_result, r.ai_why, r.ai_meaning_judge, r.ai_meaning_rules, r.ai_whatif_judge, r.ai_whatif_rules, r.ai_disagree].map(esc).join(","))).join("\n") + "\n");
const cnt = (k) => rows.filter((r) => r[k] === "PASS").length, aiPass = cnt("ai_result");
const AF = fs.existsSync(path.join(__dirname, "ai_first_run.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "ai_first_run.json"), "utf8")).cases : {};
const aiFirst = rows.filter((r) => !(AF[r.id] && AF[r.id].first_run === "fail")).length;
const md = ["# Test results", "",
  "Every scenario is checked twice: **rules** (the decision: state, alert, loan, first option; plain code) and **AI** (the same case with the AI-found payments, and the AI's words for that card).", "",
  `**Rules: first run ${firstPass}/${rows.length} (${Math.round((firstPass / rows.length) * 100)}%), now ${pass}/${rows.length}.**${added ? ` ${added} cases were replaced later because they repeated another case (marked ➕).` : ""} Hold-back cases now: ${holdback.filter((r) => r.result === "PASS").length}/${holdback.length}.`, "",
  `**AI: first run ${aiFirst}/${rows.length} (${Math.round((aiFirst / rows.length) * 100)}%), now ${aiPass}/${rows.length}.** Decision still right with the AI-found payments (rules): ${cnt("ai_decision")}/${rows.length} · card text passes the safety check, English + Hindi (rules): ${cnt("ai_safety")}/${rows.filter((r) => r.ai_safety !== "—").length} · text agrees with the decision (${J ? "AI judge" : "rules"}): ${cnt("ai_meaning")}/${rows.filter((r) => r.ai_meaning !== "—").length} · "Can I spend ₹X?" answers agree with the engine (${J ? "AI judge" : "rules"}): ${cnt("ai_whatif")}/${rows.filter((r) => r.ai_whatif !== "—").length}`, "",
  ...(J ? [`**AI judge (${J.model}):** right on ${J.calibration.filter((x) => x.ok).length}/${J.calibration.length} known examples before use. Agrees with the code rules on meaning in ${rows.filter((r) => r.ai_meaning_judge !== "—" && r.ai_meaning_rules !== "—" && !/meaning:/.test(r.ai_disagree)).length}/${rows.filter((r) => r.ai_meaning_judge !== "—" && r.ai_meaning_rules !== "—").length} cases and on ${rows.reduce((n, r) => n + (r.ai_whatif_judge !== "—" ? (J.spend[r.id] || []).length : 0), 0) - rows.reduce((n, r) => n + (r.ai_disagree.match(/spend "/g) || []).length, 0)}/${rows.reduce((n, r) => n + (J.spend[r.id] || []).length, 0)} spend answers.`, ""] : []),
  "| # | Test | Type | Rules: first run | Rules: now | AI: first run | AI: now | What happened |", "|---|---|---|---|---|---|---|---|",
  ...rows.map((r) => { const af = AF[r.id] && AF[r.id].first_run === "fail" ? AF[r.id] : null;
    return `| ${r.id} | ${r.title} | ${r.type} | ${r.first_run === "fail" ? "❌" : r.first_run === "added" ? "➕" : "✅"} | ${r.result === "PASS" ? "✅" : "❌ " + r.why} | ${af ? "❌" : "✅"} | ${r.ai_result === "PASS" ? "✅" : "❌ " + r.ai_why} | ${[r.first_run_note, af ? `AI check: ${af.error} Why: ${af.cause} Fix: ${af.fix}` : ""].filter(Boolean).join(" ")} |`; }),
  "", "## AI layer: first-run failures", "", ...Object.entries(AF).filter(([, v]) => v.first_run === "fail").map(([id, v]) => `- **${id}:** ${v.error} *Why:* ${v.cause} *Fix:* ${v.fix}`),
  ...(J ? ["", "## AI judge vs code rules: disagreements (the judge's verdict counts)", "", ...(rows.filter((r) => r.ai_disagree).map((r) => `- **${r.id}:** ${r.ai_disagree}`)), ...(rows.some((r) => r.ai_disagree) ? [] : ["None."]),
    "", "## AI judge: known examples it was tested on first", "", "| Example | Expected | Judge said | OK |", "|---|---|---|---|", ...J.calibration.map((x) => `| ${x.name} | ${x.expected} | ${x.got} | ${x.ok ? "✅" : "❌"} |`)] : [])].join("\n");
fs.writeFileSync(OUT_PREFIX + ".md", md + "\n");
// For the prototype's test panel: expected vs actual for rules and AI, first run and now
fs.writeFileSync(OUT_PREFIX + ".json", JSON.stringify(rows.map((r) => ({ id: r.id, rules: { expected: r.expected, actual: r.actual, now: r.result, first: r.first_run, first_note: r.first_run_note, why: r.why },
  ai: { now: r.ai_result, decision: r.ai_decision, safety: r.ai_safety, meaning: r.ai_meaning, whatif: r.ai_whatif, why: r.ai_why, meaning_judge: r.ai_meaning_judge, meaning_rules: r.ai_meaning_rules, whatif_judge: r.ai_whatif_judge, whatif_rules: r.ai_whatif_rules, disagree: r.ai_disagree, judged: !!J, first: AF[r.id] && AF[r.id].first_run === "fail" ? "fail" : "pass", first_note: AF[r.id] && AF[r.id].first_run === "fail" ? `${AF[r.id].error} Why: ${AF[r.id].cause} Fix: ${AF[r.id].fix}` : "" } })), null, 1) + "\n");
console.log(md);
