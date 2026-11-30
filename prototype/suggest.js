// Suggested questions under the card. Shared by the app (browser) and the script that precomputes answers (Node),
// so the precomputed answers always match what the app shows.
(function (root) {
  function suggestions(r, persona) {
    const n = r.numbers || {}, reply = ((r.card && r.card.options) || []).some((o) => o.key === "answer_yes");
    const round = (x) => Math.max(500, Math.round(x / 500) * 500);
    if (reply) return ["He'll pay on Sunday", "Rahul ne bola kal bhej dega", "Not sure"];
    const q = [];
    if (r.state === "AT_RISK") { q.push(/SIP/.test(r.card.title) ? "What happens if the SIP fails?" : "What happens if it bounces?"); if (+persona.pot > 0) q.push("Pot se lena safe hai?"); q.push("Can I still spend ₹500 today?"); }
    else if (r.state === "SAFE") q.push(`Can I spend ₹${round((n.safe_to_spend || 1000) * 0.6).toLocaleString("en-IN")} this weekend?`, "When is my next payment?");
    else if (r.state === "UNSURE") q.push("What should I do now?", "What if it doesn't work out?");
    else if (r.state === "HANDOFF") q.push("Why aren't you counting my salary?", "Kitna kharch kar sakta hoon?");
    else if (r.state === "SALARY_DAY_PLAN") q.push("Why this amount?", "Can I spend ₹5,000 this week?");
    else if (r.state === "RUN_OUT") q.push("Can I spend ₹200 today?", "How did you work this out?");
    else if (r.state === "POST_BOUNCE") q.push("How do I pay the lender now?", "Will this hurt my credit score?");
    return q;
  }
  // "What if I spend ₹X?" is worked out by the engine, never by the AI.
  function amountIn(q) { const m = String(q).replace(/,/g, "").match(/₹\s?(\d{3,7})/); return m ? +m[1] : null; }
  const api = { suggestions, amountIn };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PaydaySuggest = api;
})(typeof window !== "undefined" ? window : globalThis);
