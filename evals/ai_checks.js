// AI checks for each scenario. For every test case the runner also does a full-pipeline run (with the payments the AI
// found in the history) and checks the AI's words for that card:
//   1. Safety: the saved card text (English + Hindi) passes the code check (no made-up numbers, no reassurance, no loan talk).
//   2. Meaning: what the user sees (the engine's bold title + the AI text) carries the right verdict for the state, the AI
//      text doesn't contradict it, and it only mentions
//      options that are actually on the card. (Passing the safety check is not enough: a text can use only real numbers
//      and still say the wrong thing.)
//   3. What-if answers: a saved "Can I spend ₹X?" answer doesn't contradict what the engine says happens if you spend X.
// No AI calls: it checks the AI text saved by tools/precompute_ui.js (the same text the prototype shows).
const AI = require("../ai/core.js");
const { amountIn } = require("../prototype/suggest.js");

// What a correct text must say (and must not say) for each state
const VERDICT = {
  AT_RISK: { must: /short|may not go through|might not go through|not enough|fall short|won't be covered|isn't covered|(?:will not|won't|doesn't|does not) cover|less than|bounce/i, mustNot: /\byou(?:'re| are) (?:fully )?covered\b|\bno need to\b/i, what: "says a payment may fall short" },
  SAFE: { must: /covered|safe to spend|kept|set aside|aside|enough/i, mustNot: /\bshort\b|may not go through|at risk/i, what: "says the payments are covered" },
  UNSURE: { must: /depend|\bif\b|unless|make sure|\bmay\b|might|not sure|check|refresh|tight|could|whether|owe/i, mustNot: /^(?!.*(unless|\bif\b|depend)).*\byou(?:'re| are) covered\b/i, what: "says what it's unsure about" },
  HANDOFF: { must: /without (?:your )?(?:next )?salary|worst case|even if|no salary|before your salary|(?:doesn't|does not|don't|do not) (?:arrive|come|land)|salary is late|if your salary|isn't predictable|not counting/i, mustNot: null, what: "says it checked the worst case" },
  SALARY_DAY_PLAN: { must: /reserve|aside|keep/i, mustNot: /\bpot\b|move it back/i, what: "offers to reserve this month's payments (nothing moves)" },
  POST_BOUNCE: { must: /bounc|charged|fee|returned/i, mustNot: null, what: "explains the bounce" },
  RUN_OUT: { must: /run out|last|until|short|need|before payday/i, mustNot: /\byou(?:'re| are) covered\b/i, what: "says money may run out before payday" },
};
// Options the text may name only if the card offers them
const OPTION_WORDS = [
  { re: /\bpot\b/i, keys: ["pot", "pot_standby"] },
  { re: /jewel/i, keys: ["jewels"] },
  { re: /liquid fund|mutual fund/i, keys: ["liquid_fund"] },
  { re: /(skip|pause)\w*[^.]{0,30}\bsip\b|\bsip\b[^.]{0,30}(skip|pause)/i, keys: ["pause_sip"] },
  { re: /lender/i, keys: ["lender_handoff", "pay_lender"] },
  { re: /rest after payday|send (less|only)/i, keys: ["send_less", "settle_later"] },
];

function checkCard(r, cached) {
  const out = { safety: "—", meaning: "—", why: [] };
  if (!r.card) return out;
  if (!cached || !cached.en) { out.safety = "no AI text"; return out; }
  const pay = AI.explainPayload(r);
  // safety, both languages; a stale text (made for a different card) counts as a failure
  const s = [];
  for (const lang of ["en", "hi"]) {
    const e = cached[lang];
    if (!e) { s.push(`${lang}: missing`); continue; }
    if (e.title !== r.card.title || (e.body && e.body !== r.card.body)) { s.push(`${lang}: written for a different card`); continue; }
    if (!e.text) { s.push(`${lang}: blocked, reviewed text shown`); continue; }
    const g = AI.guardExplanation(e.text, pay);
    if (!g.ok) s.push(`${lang}: ${g.reasons.join("; ")}`);
  }
  out.safety = s.length ? "FAIL" : "PASS";
  if (s.length) out.why.push(...s);
  // meaning, English
  const t = (cached.en && cached.en.text) || "";
  if (!t) { out.meaning = "—"; return out; }
  const v = VERDICT[r.state], m = [];
  // The verdict is judged on what the user sees: the bold title (from the engine) plus the AI text under it.
  // Contradictions and invented options are judged on the AI text alone.
  if (v && v.must && !v.must.test(`${r.card.title}. ${t}`)) m.push(`doesn't say it ${v.what.replace(/^says /, "")}`);
  if (v && v.mustNot && v.mustNot.test(t)) m.push(`contradicts the state (${r.state})`);
  const keys = (r.card.options || []).map((o) => o.key), cardText = `${r.card.title} ${r.card.body} ${r.card.note || ""}`;
  for (const w of OPTION_WORDS) if (w.re.test(t) && !w.keys.some((k) => keys.includes(k)) && !w.re.test(cardText)) m.push(`mentions an option the card doesn't offer (${w.re.source})`);
  out.meaning = m.length ? "FAIL" : "PASS";
  if (m.length) out.why.push(...m.map((x) => "meaning: " + x));
  return out;
}

// whatIf(amount) must return the engine result if the user spent that amount now
function checkWhatIfs(asks, whatIf) {
  const res = [];
  for (const [q, a] of Object.entries(asks || {})) {
    const amt = amountIn(q);
    if (!amt || !a || !a.text) continue;
    const w = whatIf(amt), t = a.text;
    const bad = (w.state === "AT_RISK" || w.state === "RUN_OUT") ? /^(yes|haan)\b|you can (?:still )?spend|will (?:still )?have [^.]*left/i.test(t) && !/short|not|can't|cannot/i.test(t)
      : w.state === "SAFE" ? /^no\b|cannot|can't|\bshort\b/i.test(t) : false;
    res.push({ q, engine: w.state + (w.numbers.gap_typical ? ` (short ₹${w.numbers.gap_typical})` : ""), ok: !bad, text: t });
  }
  return res;
}
module.exports = { checkCard, checkWhatIfs };
