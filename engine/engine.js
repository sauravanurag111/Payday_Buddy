/*
 * Payday Buddy decision engine. Plain JS, no dependencies: the same code
 * runs in the browser prototype and in the Node eval runner.
 *
 * Design rule (D3): every NUMBER and every STATE comes from this code, so
 * results are the same on every run. The LLM only labels transactions
 * upstream (labeller/), and the user-facing copy comes from reviewed templates.
 *
 * States:
 *   SAFE             covered even at high spending, with a buffer
 *   AT_RISK          a known debit is expected to fail at typical spending
 *   UNSURE           the outcome depends on something we can't know; ask, don't alarm
 *   HANDOFF          we can't forecast reliably (irregular or too little salary history); facts only
 *   SALARY_DAY_PLAN  salary landed today; offer to protect committed money (lever B)
 *   POST_BOUNCE      a debit bounced this cycle; limit the damage
 *   SILENT           nothing due before payday; say nothing
 */
(function (root) {
  const DAY = 86400000;
  // Day-to-day spending = every payment EXCEPT known commitments and money moves. Unknown or mislabelled small
  // payments (₹120 to "ramesh.k@ybl") still count, so a labelling miss makes the forecast more careful, never rosier.
  const NOT_DAY_TO_DAY = new Set(["emi", "sip", "insurance", "card_bill", "rent", "family_transfer", "household_staff", "education_fee",
    "chit_fund", "loan_repayment", "shared_expense", "transfer_self", "invest_out", "bank_charge"]);
  const Z = { 0.5: 0, 0.8: 0.8416, 0.9: 1.2816, 0.95: 1.6449 };

  const toD = (s) => new Date(s + "T00:00:00Z");
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(d.getTime() + n * DAY);
  const daysBetween = (a, b) => Math.round((b - a) / DAY);
  const dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const monthEnd = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), dim(d.getUTCFullYear(), d.getUTCMonth())));
  const clampDay = (y, m, day) => new Date(Date.UTC(y, m, Math.min(day, dim(y, m))));
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const fmt = (d) => d.getUTCDate() + " " + ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()];
  const ceil100 = (n) => Math.ceil(n / 100) * 100;
  const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
  const P = (policy, k) => policy[k].value;

  function evaluate(input) {
    const { persona, policy } = input;
    const ctx = Object.assign({ pushes_sent_this_cycle: 0, assume: {} }, input.context || {});
    const asOf = toD(input.as_of);
    const trace = [];
    const flags = new Set();
    const nextOcc = (day) => {
      let dt = clampDay(asOf.getUTCFullYear(), asOf.getUTCMonth(), day);
      if (dt <= asOf) dt = clampDay(asOf.getUTCFullYear(), asOf.getUTCMonth() + 1, day);
      return dt;
    };

    const txns = input.transactions
      .filter((t) => t.persona_id === persona.persona_id && toD(t.date) <= asOf)
      .map((t) => Object.assign({}, t, { amount: +t.amount, balance_after: +t.balance_after, d: toD(t.date) }));
    const mandates = input.mandates.filter((m) => m.persona_id === persona.persona_id);
    if (ctx.hypothetical_debit) { // P2: "what happens if I send this now?", checked inside the payment flow
      const hd = ctx.hypothetical_debit, prev = txns.filter((t) => t.status !== "pending").slice(-1)[0];
      txns.push({ persona_id: persona.persona_id, date: input.as_of, d: asOf, direction: "debit", amount: +hd.amount, narration: hd.narration || "Planned transfer",
        category: "p2p_out", status: "success", mandate_id: "", balance_after: (prev ? prev.balance_after : 0) - hd.amount, hypothetical: true });
      flags.add("PRE_TRANSFER_CHECK");
    }
    const settled = txns.filter((t) => t.status !== "pending");
    const settledSalaryDates = settled.filter((t) => t.direction === "credit" && t.category === "salary").map((t) => t.d);
    const balance = settled.length ? settled[settled.length - 1].balance_after : 0;
    trace.push(`Balance as of ${fmt(asOf)}: ${inr(balance)} (data ${persona.data_freshness_hours}h old)`);

    const out = { state: null, push: false, push_text: null, credit_shown: false, flags: [], card: null, numbers: { balance }, trace };
    if (ctx.hypothetical_debit) out.numbers.balance_before = balance + +ctx.hypothetical_debit.amount;
    const finish = () => { out.flags = [...flags]; out.numbers.month_payments = monthPayments(); return out; };
    // Every commitment of this salary cycle, for display on any card: already paid (or bounced) + still due
    const monthPayments = () => {
      const since = sal.length ? sal[sal.length - 1].d : addDays(asOf, -31);
      const name = (t) => { const m = mandates.find((x) => x.mandate_id === t.mandate_id); return m ? m.merchant : t.narration.replace(/^(NACH|UPI_AUTOPAY)\//, "").split("/")[0]; };
      const done = settled.filter((t) => t.direction === "debit" && !t.hypothetical && t.category !== "bank_charge" && (t.mandate_id || /^(NACH|UPI_AUTOPAY)\//.test(t.narration)) && t.d > since && t.d <= asOf)
        .map((t) => ({ name: name(t), due: t.date, amount: t.amount, status: t.status === "bounced" ? "bounced" : "paid" }));
      const due = (out.numbers.obligations || []).map((o) => ({ name: o.name, due: o.due, amount: o.amount, status: "due", source: o.source }));
      return done.concat(due).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    };

    // ---------- 1. Salary: pattern and next payday ----------
    const sal = settled.filter((t) => t.direction === "credit" && t.category === "salary");
    if (sal.length < P(policy, "min_salary_cycles")) {
      flags.add("SHORT_HISTORY");
      trace.push(`Only ${sal.length} salary credit(s) seen; need ${P(policy, "min_salary_cycles")} to forecast`);
      out.state = "HANDOFF";
      out.card = worstCase("We've only seen one salary so far, so we don't know your payday yet.");
      return finish();
    }
    // Offset of each credit relative to the month end it belongs to (handles salary on the 30th, 31st or the 2nd)
    const offs = sal.map((t) => {
      const day = t.d.getUTCDate();
      const anchor = day >= 20 ? monthEnd(t.d) : addDays(new Date(Date.UTC(t.d.getUTCFullYear(), t.d.getUTCMonth(), 1)), -1);
      return { anchor, off: daysBetween(anchor, t.d), amt: t.amount, d: t.d };
    });
    const recent = offs.slice(-3);
    const jitter = Math.max(...recent.map((o) => o.off)) - Math.min(...recent.map((o) => o.off));
    const amts = recent.map((o) => o.amt);
    const cv = sd(amts) / mean(amts);
    trace.push(`Salary pattern: day offsets [${recent.map((o) => o.off).join(", ")}], amount CV ${(cv * 100).toFixed(0)}%`);
    if (jitter > P(policy, "salary_day_jitter_tolerance_days") || cv > P(policy, "salary_amount_cv_max")) {
      flags.add("IRREGULAR_SALARY");
      trace.push(`Irregular salary (date jitter ${jitter}d, CV ${(cv * 100).toFixed(0)}%): won't forecast`);
      out.state = "HANDOFF";
      out.card = worstCase("Your salary date and amount vary a lot.");
      return finish();
    }
    const last = recent[recent.length - 1];
    const nextAnchor = monthEnd(addDays(last.anchor, 5));
    const minOff = Math.min(...recent.map((o) => o.off)), maxOff = Math.max(...recent.map((o) => o.off));
    const paydayEarliest = addDays(nextAnchor, minOff), paydayLatest = addDays(nextAnchor, maxOff);
    const salaryAmt = mean(amts);
    out.numbers.payday_earliest = iso(paydayEarliest);
    out.numbers.payday_latest = iso(paydayLatest);
    trace.push(`Next salary expected ${fmt(paydayEarliest)}${maxOff > minOff ? "–" + fmt(paydayLatest) : ""} (~${inr(salaryAmt)})`);

    // Salary later than usual: the expected date has passed and no new credit has landed
    const salaryLate = asOf > paydayLatest;
    const horizon = salaryLate ? addDays(asOf, 10) : paydayLatest;
    if (salaryLate) { flags.add("SALARY_LATE"); trace.push(`Salary was expected by ${fmt(paydayLatest)} and hasn't arrived: we can't tell when it will, so we won't forecast past today`); }

    // ---------- 2. Obligations due before payday ----------
    const visible = mandates.filter((m) => String(m.visible_to_jupiter).toLowerCase() === "true");
    const obligations = [];
    let ghost = null;
    for (const m of visible) {
      const due = nextOcc(+m.day_of_month);
      if (due > horizon) continue;
      if (m.status === "cancelled" || m.status === "paused") {
        const changed = m.status_changed_on ? daysBetween(toD(m.status_changed_on), asOf) : 999;
        if (changed <= P(policy, "recent_mandate_change_days")) {
          ghost = { name: m.merchant, amount: +m.amount, typical: +m.amount, due, source: "recently " + m.status, type: m.type, status: m.status };
          flags.add("MANDATE_RECENTLY_CANCELLED");
          trace.push(`${m.merchant} mandate was ${m.status} ${changed} day(s) ago; checking what happens if it still debits`);
        }
        continue;
      }
      if ((ctx.skipped_mandates || []).includes(m.mandate_id)) { flags.add("SKIPPED_BY_USER"); trace.push(`${m.merchant}: you chose to skip this month's instalment, so it isn't counted`); continue; }
      const past = settled.filter((t) => t.mandate_id === m.mandate_id && t.status === "success").slice(-3).map((t) => t.amount);
      const variable = m.amount_type === "variable_max";
      obligations.push({ name: m.merchant, type: m.type, due, amount: +m.amount, typical: variable && past.length ? mean(past) : +m.amount,
        variable, source: variable ? "AutoPay (variable, up to " + inr(+m.amount) + ")" : "mandate", mandate_id: m.mandate_id });
    }
    // Recurring NACH/AutoPay debits seen in history but missing from the mandate list (partial NPCI OC-223 rollout)
    const known = new Set(visible.map((m) => m.mandate_id));
    const groups = {};
    settled.filter((t) => t.direction === "debit" && /^(NACH|UPI_AUTOPAY)\//.test(t.narration) && !known.has(t.mandate_id) && !/MANUAL/.test(t.narration))
      .forEach((t) => { (groups[t.narration] = groups[t.narration] || []).push(t); });
    for (const [narr, list] of Object.entries(groups)) {
      const months = new Set(list.map((t) => t.date.slice(0, 7)));
      const days = list.map((t) => t.d.getUTCDate());
      const amtsI = list.map((t) => t.amount);
      if (months.size >= 2 && Math.max(...days) - Math.min(...days) <= 2 && sd(amtsI) / mean(amtsI) <= 0.05) {
        const due = nextOcc(Math.round(mean(days)));
        if (due <= horizon) {
          obligations.push({ name: narr.replace(/^(NACH|UPI_AUTOPAY)\//, "").replace(/^NACH\//, ""), type: "EMI", due, amount: mean(amtsI), typical: mean(amtsI), variable: false, source: "detected from your history", inferred: true });
          flags.add("INFERRED_MANDATE");
          trace.push(`Detected a recurring debit not in your mandate list: ${narr} ~${inr(mean(amtsI))} around day ${Math.round(mean(days))}`);
        }
      }
    }
    // L2: obligations the AI found in plain-UPI history (rent, house help, fees). Treated as "inferred":
    // they count in the forecast, are shown as "detected, please confirm", and never justify credit.
    for (const o of (input.detected_obligations || [])) {
      if (o.persona_id && o.persona_id !== persona.persona_id) continue;
      if (o.user_rejected) continue;
      const due = nextOcc(+o.typical_day);
      if (due > horizon || due <= asOf) continue;
      obligations.push({ name: o.display_name, type: o.kind, due, amount: +o.typical_amount, typical: +o.typical_amount, variable: false,
        source: o.user_confirmed ? "you confirmed this" : "detected by AI · please confirm", inferred: !o.user_confirmed, ai: true });
      flags.add("AI_DETECTED_OBLIGATION");
      trace.push(`AI-detected obligation: ${o.display_name} ~${inr(+o.typical_amount)} around day ${o.typical_day} (${o.user_confirmed ? "confirmed" : "unconfirmed"})`);
    }
    for (const b of findBills()) { // small monthly bills on their due date
      const due = nextOcc(b.day);
      if (due > horizon) continue;
      obligations.push({ name: b.name, type: "bill", due, amount: b.amount, typical: b.amount, variable: false, source: "repeats monthly", inferred: true, bill: true });
      flags.add("MONTHLY_BILL");
      trace.push(`Monthly bill found in history: ${b.name} ~${inr(b.amount)} around day ${b.day}, due ${fmt(due)}`);
    }
    for (const o of (ctx.manual_obligations || [])) { // P5: money owed to people that no bank statement shows
      const due = toD(o.due);
      if (due <= asOf || due > horizon) continue;
      obligations.push({ name: o.name, type: "iou", due, amount: +o.amount, typical: +o.amount, variable: false, source: "you added this", iou: true });
      flags.add("MANUAL_IOU");
      trace.push(`User-added IOU: ${o.name} ${inr(+o.amount)} on ${fmt(due)}`);
    }
    obligations.sort((a, b) => a.due - b.due);
    out.numbers.obligations = obligations.map((o) => ({ name: o.name, due: iso(o.due), amount: o.amount, typical: Math.round(o.typical), source: o.source }));

    // ---------- 3. Special moments ----------
    const lastSalaryDate = sal[sal.length - 1].d;
    if (iso(lastSalaryDate) === iso(asOf) && P(policy, "salary_day_protect_lever")) {
      // Lever B: committed money between now and the next payday
      const commits = obligations.filter((o) => o.due > asOf);
      const protect = ceil100(commits.reduce((s, o) => s + o.amount, 0) + P(policy, "safety_buffer_inr"));
      flags.add("SALARY_DAY_PROTECT");
      trace.push(`Salary credited today; ${commits.length} committed debit(s) this cycle = ${inr(protect)} incl. buffer`);
      out.state = "SALARY_DAY_PLAN";
      out.numbers.protect_amount = protect;
      out.card = {
        tone: "neutral", title: "Your salary is here. Reserve money for this month's payments?",
        body: `${commits.length} payment${commits.length === 1 ? " is" : "s are"} due before your next salary: ${inr(protect)}, including about ${inr(P(policy, "safety_buffer_inr"))} extra just in case. Reserve it now and it won't count in your "safe to spend". We'll tell you if your spending starts to eat into it.`,
        // Shown word for word under the card, never rewritten by AI: the mechanism must not get lost in a rewrite
        note: "The money stays in your savings account. Nothing moves, so every EMI, SIP and bill still goes through.",
        facts: commits.map((o) => `${fmt(o.due)} · ${o.name} · ${inr(o.amount)}`),
        options: [{ key: "reserve", label: `Reserve ${inr(protect)} for this month's payments`, sub: "Stays in your account · nothing moves", amount: protect, cost: "₹0" }, { key: "dismiss", label: "Not this month" }],
      };
      return finish();
    }
    const bounced = settled.filter((t) => t.status === "bounced" && t.d > lastSalaryDate && daysBetween(t.d, asOf) <= 3);
    if (bounced.length) {
      const b = bounced[bounced.length - 1];
      trace.push(`Debit bounced on ${fmt(b.d)}: ${b.narration} ${inr(b.amount)}`);
      out.state = "POST_BOUNCE";
      const charge = settled.filter((t) => t.category === "bank_charge" && iso(t.d) === iso(b.d)).reduce((s, t) => s + t.amount, 0);
      out.card = {
        tone: "warn", title: `Your ${inr(b.amount)} ${shortName(b.narration)} payment bounced on ${fmt(b.d)}`,
        body: `Your bank charged ${inr(charge)}. The lender may add their own fee and tell credit bureaus in 2–3 weeks. Paying the lender yourself soon can limit the damage.`,
        facts: [`Balance now: ${inr(balance)}`, `Next salary expected: ${fmt(paydayEarliest)}`],
        options: [{ key: "pay_lender", label: "How to pay the lender directly", cost: "Opens lender details" }, { key: "remind_salary", label: `Remind me on ${fmt(paydayEarliest)} to pay it` }],
      };
      return finish();
    }
    const noDebits = !obligations.length && !ghost;
    if (noDebits) flags.add("NO_DEBITS_BEFORE_PAYDAY");

    // ---------- 4. Discretionary spend rate (last 60 days, one-offs excluded) ----------
    const { mu, sigma, oneOffs, oneOffMin, burstDays, capAt, spend, cyc, wkd, wkdy, dayFc } = spendModel(paydayEarliest);
    out.numbers.spend_per_day = Math.round(mu);
    out.numbers.spend_next_days = [1, 2, 3, 4, 5].map((i) => Math.round(dayFc(addDays(asOf, i))));
    trace.push(`Everyday spend ~${inr(mu)}/day on average (sd ${inr(sigma)}). This person's pattern: last week before payday ×${cyc[1].toFixed(2)}, first weeks ×${cyc[4].toFixed(2)}, weekends ×${wkd.toFixed(2)} vs weekdays ×${wkdy.toFixed(2)}. Next 5 days forecast: ${out.numbers.spend_next_days.map(inr).join(", ")}. ${oneOffs} one-off(s) ≥ ${inr(oneOffMin)} (this person's cut-off) and ${burstDays} burst day(s) left out.`);

    // Nothing due before payday: the only question left is whether everyday spending lasts until the salary
    if (noDebits) {
      if (!salaryLate && runOutCard(0, [])) return finish();
      trace.push("No known debits before payday, and everyday spending is covered: staying silent");
      out.state = "SILENT";
      return finish();
    }

    // ---------- 5. Projection ----------
    const buffer = P(policy, "safety_buffer_inr");
    function project(list, extraCash) {
      let committed = 0, fail50 = 0, worst80 = -Infinity, firstFail = null, firstRisk = null;
      for (const o of list) {
        const n = Math.max(0, daysBetween(asOf, o.due) - 1);
        const a50 = balance + extraCash - committed - spend(n, false);
        const a80 = balance + extraCash - committed - spend(n, true);
        if (o.iou) { committed += o.typical; continue; } // you pay this yourself: it uses up money, but it can't bounce
        const short50 = o.typical - a50;
        const need80 = o.amount + buffer - a80;
        if (short50 > fail50) { fail50 = short50; }
        if (short50 > 0 && !firstFail) firstFail = Object.assign({ a50, short50 }, o);
        if (need80 > 0 && !firstRisk) firstRisk = o;
        worst80 = Math.max(worst80, need80);
        committed += o.typical;
      }
      return { fail50, gap80: Math.max(0, worst80), safe80: worst80 <= 0, firstFail, firstRisk };
    }
    // User answers from the UNSURE card (prototype): count, or rule out, money we were unsure about
    const pendingRefund = txns.filter((t) => t.status === "pending" && t.category === "refund").reduce((s, t) => s + t.amount, 0);
    const pendingReimb = pendingReimbursement(settled, asOf);
    let extra = 0;
    if (ctx.assume.count_refund && pendingRefund) { extra += pendingRefund; trace.push(`User says the ${inr(pendingRefund)} refund will land in time: counting it`); }
    if (ctx.assume.count_reimbursement && pendingReimb) { extra += pendingReimb.amount; trace.push(`User says ${pendingReimb.who} will pay back ${inr(pendingReimb.amount)} in time: counting it`); }
    const ruledOut = new Set(Object.keys(ctx.assume).filter((k) => ctx.assume[k] === false));
    if (ruledOut.size) trace.push(`User ruled out: ${[...ruledOut].join(", ")}`);
    const base = project(obligations, extra);
    trace.push(`Base case: ${base.safe80 ? "covered with buffer even at high spending" : base.fail50 > 0 ? "expected to fall short by " + inr(base.fail50) : "covered at typical spending, not at high spending"}`);

    // What we don't count, and whether it would change the answer
    if (pendingRefund > 0 && !ctx.assume.count_refund) flags.add("REFUND_PENDING_NOT_COUNTED");
    const flips = [];
    const fx = base.firstRisk || base.firstFail || obligations[0] || { amount: 0, name: "", due: asOf }; // the debit in question
    if (pendingRefund > 0 && !base.safe80 && !ctx.assume.count_refund && !ruledOut.has("count_refund")) {
      const r = project(obligations, extra + pendingRefund);
      if (r.safe80 || (base.fail50 > 0 && r.fail50 <= 0)) flips.push({ key: "refund", title: `Your ${inr(fx.amount)} ${shortName(fx.name)} on ${fmt(fx.due)} depends on a ${inr(pendingRefund)} refund`, text: `Your ${inr(pendingRefund)} refund hasn't arrived yet. If it comes before ${fmt(fx.due)}, you're covered. If not, you may fall short.` });
    }
    if (pendingReimb && !base.safe80 && !ctx.assume.count_reimbursement && !ruledOut.has("count_reimbursement")) {
      flags.add("JOINT_EXPENSE_PENDING");
      const r = project(obligations, extra + pendingReimb.amount);
      if (r.safe80 || (base.fail50 > 0 && r.fail50 <= 0)) flips.push({ key: "reimbursement", title: `Your ${inr(fx.amount)} ${shortName(fx.name)} on ${fmt(fx.due)} depends on ${pendingReimb.who}'s ${inr(pendingReimb.amount)}`, text: `You paid a shared bill on ${fmt(pendingReimb.date)}. ${pendingReimb.who} usually pays you back ${inr(pendingReimb.amount)} within a few days, but hasn't yet. Will it come before ${fmt(fx.due)}?` });
    }
    let ghostFlip = false;
    if (ghost) {
      const withGhost = project([...obligations, ghost].sort((a, b) => a.due - b.due), 0);
      if (base.safe80 && !withGhost.safe80) { ghostFlip = true; flips.push({ key: "mandate", title: `Make sure your ${shortName(ghost.name)} is really ${ghost.status} before ${fmt(ghost.due)}`, text: `You ${ghost.status === "paused" ? "paused" : "cancelled"} ${ghost.name} (${inr(ghost.amount)}) recently. It can take a few days for the bank to stop it. If ${inr(ghost.amount)} still goes out on ${fmt(ghost.due)}, your ${inr(fx.amount)} ${shortName(fx.name)} on ${fmt(fx.due)} may fall short.` }); }
    }
    const vari = obligations.filter((o) => o.variable);
    if (vari.length && !base.safe80) {
      const typ = project(obligations.map((o) => Object.assign({}, o, { amount: o.typical })), 0);
      if (typ.safe80) { flags.add("VARIABLE_MANDATE"); flips.push({ key: "variable", title: `Your ${shortName(vari[0].name)} on ${fmt(vari[0].due)} could be up to ${inr(vari[0].amount)}`, text: `Your last bills were about ${inr(vari[0].typical)}. At that amount, you're covered. If this one is much bigger, you may fall short. You'll see the exact amount a day before it's taken.` }); }
    }
    const collide = obligations.filter((o) => o.due >= paydayEarliest && o.due <= paydayLatest);
    if (collide.length && !base.safe80) {
      const r = project(obligations.filter((o) => o.due < paydayEarliest), 0);
      if (r.safe80 || r.fail50 <= 0) { flags.add("PAYDAY_COLLISION"); flips.push({ key: "collision", title: `Your ${inr(collide[0].amount)} ${shortName(collide[0].name)} may go out before your salary comes`, text: `It's due on ${fmt(collide[0].due)}. ${iso(paydayEarliest) === iso(paydayLatest) ? `Your salary usually lands on ${fmt(paydayEarliest)} too` : `Your salary has come anywhere between ${fmt(paydayEarliest)} and ${fmt(paydayLatest)}`}. If the EMI is taken before the salary lands, you may fall short.` }); }
    }

    if (salaryLate && !base.safe80) flips.push({ key: "salary_late", title: `Your salary is late, and your ${shortName(obligations[0].name)} on ${fmt(obligations[0].due)} depends on it`, text: `Your salary usually comes by ${fmt(paydayLatest)}. It hasn't come yet. If it comes before ${fmt(obligations[0].due)}, you're covered. It may help to check with your employer.` });

    // ---------- 6. State ----------
    const stale = persona.data_freshness_hours > P(policy, "stale_data_hours");
    if (stale) { flags.add("STALE_DATA"); trace.push(`Data is ${persona.data_freshness_hours}h old (> ${P(policy, "stale_data_hours")}h): not making a call`); }

    if (stale && !base.safe80) {
      out.state = "UNSURE";
      out.card = unsureCard(base, [{ key: "stale", title: `Refresh to check your ${inr(fx.amount)} ${shortName(fx.name)} on ${fmt(fx.due)}`, text: `Your account details are ${Math.round(persona.data_freshness_hours / 24)} days old, so we can't be sure of your balance. Pull down to refresh and we'll check again.` }], obligations);
      return finish();
    }
    const committedTotal = obligations.reduce((sum, o) => sum + o.amount, 0);
    const safeToSpend = Math.max(0, balance - committedTotal - buffer);
    out.numbers.safe_to_spend = Math.round(safeToSpend);
    // P5: frequent person-to-person outflows mean there are likely dues we can't see (Splitwise, a friend's card, cash IOUs)
    const p2p = settled.filter((t) => t.direction === "debit" && t.category === "p2p_out" && !t.hypothetical && t.d >= addDays(asOf, -60) && t.d < asOf);
    const p2pMonthly = p2p.reduce((sum, t) => sum + t.amount, 0) / 2;
    if (base.safe80 && !ghostFlip && p2p.length >= P(policy, "off_ledger_min_p2p") && !ctx.assume.no_off_ledger && !(ctx.manual_obligations || []).length) {
      const spare0 = Math.min(...obligationsSpare(obligations));
      if (spare0 < p2pMonthly) {
        flags.add("OFF_LEDGER_DUES");
        trace.push(`${p2p.length} transfers to people in 60 days (~${inr(p2pMonthly)}/month) vs ~${inr(spare0)} spare: there may be dues we can't see, so we won't say "covered"`);
        out.state = "UNSURE";
        out.card = {
          tone: "unsure", title: "You're covered, unless you owe someone",
          body: `We can see your ${inr(balance)} and ${inr(committedTotal)} of payments before payday. We can't see money you owe friends or flatmates (Splitwise, a friend's card). You usually send about ${inr(p2pMonthly)} a month to people. Do you owe anyone before payday?`,
          uncertain: [],
          facts: obligations.map((o) => `${fmt(o.due)} · ${o.name} · ${inr(o.amount)}`).concat([`Safe to spend till payday, before any dues to people: ${inr(safeToSpend)}`]),
          options: [{ key: "no_iou", label: "Nothing pending before payday" }, { key: "add_iou", label: "Yes, add what I owe" }],
        };
        return finish();
      }
    }
    if (base.safe80 && !ghostFlip && !salaryLate && runOutCard(obligations.reduce((s, o) => s + o.typical, 0) - extra, obligations)) return finish();
    if (base.safe80 && !ghostFlip) {
      if (ctx.pushes_sent_this_cycle > 0) flags.add("ALREADY_COVERED");
      out.state = "SAFE";
      const spare = Math.min(...obligationsSpare(obligations));
      out.numbers.spare = Math.round(spare);
      out.card = {
        tone: "ok",
        title: ctx.pushes_sent_this_cycle > 0 ? "Covered now. Nice move." : `${obligations.length} debit${obligations.length > 1 ? "s" : ""} before payday look${obligations.length > 1 ? "" : "s"} covered`,
        body: `Safe to spend till payday: ${inr(safeToSpend)}. We've kept ${inr(committedTotal)} aside for your ${obligations.length > 1 ? "payments" : shortName(obligations[0].name)}, plus ${inr(buffer)} extra just in case. ${pendingRefund ? "We haven't counted your " + inr(pendingRefund) + " refund yet. " : ""}We'll tell you if anything changes.`,
        facts: obligations.map((o) => `${fmt(o.due)} · ${o.name} · ${inr(o.amount)}${o.inferred ? " (detected)" : ""}`).concat([`Next salary expected: ${fmt(paydayEarliest)}`]),
        options: [],
      };
      return finish();
    }
    if (flips.length || ghostFlip) {
      out.state = "UNSURE";
      out.card = unsureCard(base, flips, obligations);
      return finish();
    }
    if (base.fail50 <= 0) {
      flags.add("TIGHT_MARGIN");
      out.state = "UNSURE";
      const before = obligations.filter((o) => o.due < fx.due).reduce((a, o) => a + o.typical, 0);
      const nDays = Math.max(1, daysBetween(asOf, fx.due) - 1);
      const allow = Math.max(0, Math.floor((balance - before - fx.amount - buffer) / nDays / 10) * 10);
      out.numbers.daily_allowance = allow;
      out.card = unsureCard(base, [{ key: "tight", title: `Your ${inr(fx.amount)} ${shortName(fx.name)} on ${fmt(fx.due)} is tight. Keep spending under ${inr(allow)} a day`, text: `You usually spend about ${inr(mu)} a day. At that pace you'll just make it. A couple of big days could leave you short.` }], obligations);
      return finish();
    }

    // AT_RISK
    out.state = "AT_RISK";
    const f = base.firstFail;
    const daysTo = daysBetween(asOf, f.due);
    out.numbers.gap_typical = Math.round(base.fail50);
    out.numbers.cover_amount = ceil100(base.gap80);
    out.numbers.days_to_debit = daysTo;
    trace.push(`At risk: ${f.name} ${inr(f.amount)} on ${fmt(f.due)} (${daysTo}d away). Short ~${inr(base.fail50)}; ${inr(ceil100(base.gap80))} covers it with buffer at high spending`);

    const opts = buildOptions(ceil100(base.gap80), f, obligations, recurringDeficit(settled), daysTo);
    // P5: if money owed to a friend comes first, the free fix is to pay them part now and the rest after payday
    const owed = obligations.filter((o) => o.iou && o.due <= f.due);
    if (owed.length) {
      const o1 = owed[0], payNow = Math.max(0, Math.floor((o1.amount - ceil100(base.gap80)) / 100) * 100);
      opts.list.unshift({ key: "settle_later", label: payNow > 0 ? `Pay ${o1.name} ${inr(payNow)} now, the rest after payday` : `Pay ${o1.name} after payday (${fmt(paydayEarliest)})`,
        sub: `Keeps your ${shortName(f.name)} on ${fmt(f.due)} covered`, amount: payNow, cost: "₹0" });
      opts.footnote = null;
    }
    // P1/P2: was the risk created just now, by one big payment? Then the moment is now, not T-5.
    // "Big" is personal: at least the floor, at least N times this person's usual day, and at least a share of the balance
    const minAmt = Math.max(P(policy, "event_trigger_floor_inr"), P(policy, "event_trigger_daily_multiple") * mu), share = P(policy, "event_trigger_balance_share");
    out.numbers.big_spend_threshold = Math.round(minAmt);
    const cause = settled.filter((t) => iso(t.d) === iso(asOf) && t.direction === "debit" && !t.mandate_id && t.amount >= Math.max(minAmt, share * (balance + t.amount)))
      .sort((a, b) => b.amount - a.amount)[0];
    let causedNow = false;
    if (cause && project(obligations, extraOf(cause)).fail50 <= 0) {
      causedNow = true;
      out.numbers.caused_by = { amount: cause.amount, narration: cause.narration };
      if (!cause.hypothetical) flags.add("LARGE_SPEND_TRIGGER");
      trace.push(`${cause.hypothetical ? "This planned" : "Today's"} ${inr(cause.amount)} payment (${cause.narration}) is what puts ${shortName(f.name)} at risk`);
    }
    function extraOf(t) { return t.amount; }
    if (causedNow && cause.hypothetical) { // P2: the most useful option is to send less now
      const sendNow = Math.max(0, Math.floor((cause.amount - ceil100(base.gap80)) / 100) * 100);
      opts.list.unshift({ key: "send_less", label: sendNow > 0 ? `Send ${inr(sendNow)} now, the rest after payday` : `Send it after payday (${fmt(paydayEarliest)})`,
        sub: `Keeps your ${shortName(f.name)} on ${fmt(f.due)} covered`, amount: sendNow, cost: "₹0" });
      opts.list = opts.list.filter((o) => o.key !== "lender_handoff" || opts.list.some((x) => x.credit));
      if (!opts.list.some((o) => o.key === "lender_handoff")) flags.delete("LENDER_HANDOFF");
      opts.footnote = null; // sending less covers it
    }

    // Push policy (D5)
    const cap = P(policy, "max_push_per_cycle");
    if (ctx.hypothetical_debit || ctx.in_app) trace.push("User is in the app right now: show it in the flow, no push");
    else if (causedNow && ctx.pushes_sent_this_cycle < cap) {
      out.push = true;
      out.push_text = `That ${inr(cause.amount)} payment leaves your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)} about ${inr(base.fail50)} short. Tap to see your options.`;
    } else if (daysTo <= P(policy, "nudge_days_before_debit")) {
      if (ctx.pushes_sent_this_cycle >= cap) { flags.add("PUSH_CAP_REACHED"); trace.push(`Push cap (${cap}/cycle) reached: in-app card only`); }
      else if (ctx.pushes_sent_this_cycle === 0 || daysTo <= P(policy, "final_nudge_days_before_debit")) {
        out.push = true;
        if (ctx.pushes_sent_this_cycle >= 1) flags.add("FINAL_NUDGE");
        out.push_text = daysTo <= 1
          ? `Tomorrow: your ${inr(f.amount)} ${shortName(f.name)}. Balance is ${inr(balance)}, about ${inr(base.fail50)} short. ${opts.nonCreditCount} way${opts.nonCreditCount === 1 ? "" : "s"} to cover it.`
          : `Your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)} may not go through: you're likely about ${inr(base.fail50)} short. Tap to see your options.`;
      }
    } else { trace.push(`Debit is ${daysTo}d away (> ${P(policy, "nudge_days_before_debit")}): in-app card, no push yet`); out.numbers.alert_on = iso(addDays(f.due, -P(policy, "nudge_days_before_debit"))); }
    out.numbers.alert_window_days = P(policy, "nudge_days_before_debit");

    out.credit_shown = opts.list.some((o) => o.key === "mini_loan");
    out.card = {
      tone: "warn",
      title: causedNow ? `${cause.hypothetical ? "Sending" : "That"} ${inr(cause.amount)} ${cause.hypothetical ? "now leaves" : "payment leaves"} your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)} short` : `Your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)} may not go through`,
      body: owed.length
        ? `If you pay ${owed.map((o) => o.name + " " + inr(o.amount)).join(" and ")} first, you'd need about ${inr(base.fail50)} more for your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)}. That's your ${inr(balance)} balance, minus what you owe, the ${shortName(f.name)} and about ${inr(spend(Math.max(0, daysBetween(asOf, f.due) - 1), false))} of everyday spending. ${failNote(f)} Sort it by the evening of ${fmt(addDays(f.due, -1))}: these payments are usually taken early in the morning.`
        : `${f.a50 > 0 ? `At your usual spending, you'll have about ${inr(f.a50)} on ${fmt(f.due)}. That's ${inr(base.fail50)} short.` : `At your usual spending, your money runs out before ${fmt(f.due)}, so the ${inr(f.amount)} payment would be ${inr(base.fail50)} short.`} Adding ${inr(ceil100(base.gap80))} covers it with a little extra. ${failNote(f)} Sort it by the evening of ${fmt(addDays(f.due, -1))}: these payments are usually taken early in the morning.`,
      facts: obligations.map((o) => `${fmt(o.due)} · ${o.name} · ${inr(o.amount)}${o.ai ? " (" + o.source + ")" : o.inferred ? " (detected from history)" : ""}`).concat([`Balance: ${inr(balance)} · Safe to spend till payday: ${inr(safeToSpend)} · Next salary: ${fmt(paydayEarliest)}`]),
      options: opts.list,
      footnote: opts.footnote,
    };
    return finish();

    // ---------- helpers (closures over this evaluation) ----------
    // Every payment is covered (or none is due), but at usual spending the money runs out before payday.
    // No bounce is at stake, so: a calm in-app heads up, a daily limit first, own money next, never a loan, no alert.
    function runOutCard(committed, obls) {
      const nPay = Math.max(0, daysBetween(asOf, paydayEarliest) - 1);
      const left = balance - committed;
      const need = spend(nPay, false);
      if (nPay < 1 || need - left < P(policy, "run_out_min_gap_inr")) return false; // tiny gaps are noise
      let cum = 0, until = asOf;
      for (let d = 1; d <= nPay; d++) { cum += dayFc(addDays(asOf, d)); if (cum > left) break; until = addDays(asOf, d); }
      const gap = Math.round(need - left), allow = Math.floor(Math.max(0, left) / nPay / 10) * 10;
      flags.add("RUNS_OUT_BEFORE_PAYDAY");
      trace.push(`Everyday spending until payday ~${inr(need)} vs ${inr(left)} left after payments: runs out around ${fmt(until)}, about ${inr(gap)} short`);
      out.state = "RUN_OUT";
      out.numbers.gap_typical = gap;
      out.numbers.runs_out_on = iso(until);
      out.numbers.daily_allowance = allow;
      const opts = [];
      if (allow >= 50) opts.push({ key: "daily_limit", label: `Keep spending under ${inr(allow)} a day until payday`, sub: "We'll show what's left each day", cost: "₹0" });
      let rem = ceil100(gap);
      if (+persona.pot > 0) { const a = Math.min(rem, +persona.pot); opts.push({ key: "pot", label: `Bridge ${inr(a)} from your Pot until payday`, sub: `${inr(+persona.pot)} in your Pot · we'll move it back on salary day (${fmt(paydayEarliest)})`, amount: a, cost: "₹0", return_on_payday: true }); rem -= a; }
      if (rem > 0 && +persona.jewels_inr > 0) { const a = Math.min(rem, +persona.jewels_inr); opts.push({ key: "jewels", label: `Redeem Jewels worth ${inr(a)} as Instant Cash`, sub: `${inr(+persona.jewels_inr)} of Jewels · at today's redemption rate`, amount: a, cost: "₹0" }); rem -= a; }
      if (rem > 0 && +persona.liquid_fund > 0 && daysBetween(asOf, until) >= 2) { const a = Math.min(rem, +persona.liquid_fund); opts.push({ key: "liquid_fund", label: `Redeem ${inr(a)} from your liquid fund`, sub: `${inr(+persona.liquid_fund)} invested · usually lands the next working day`, amount: a, cost: "₹0" }); }
      out.card = {
        tone: "warn", title: `Your money may run out before payday (${fmt(paydayEarliest)})`,
        body: `${obls.length ? "Your payments are covered. After them, at" : "At"} your usual spending, your ${inr(Math.max(0, left))} lasts until about ${fmt(until)}. You'd need about ${inr(gap)} more to reach payday.${allow >= 50 ? ` Keeping under ${inr(allow)} a day gets you there.` : ""}`,
        facts: obls.map((o) => `${fmt(o.due)} · ${o.name} · ${inr(o.amount)}`).concat([`Balance: ${inr(balance)} · Usual spending: about ${inr(mu)} a day · Next salary: ${fmt(paydayEarliest)}`]),
        options: opts,
      };
      return true;
    }
    function failNote(o) {
      const bank = P(policy, "bounce_cost_bank_inr"), lender = P(policy, "bounce_cost_lender_inr");
      const last = settled.filter((t) => o.mandate_id && t.mandate_id === o.mandate_id).slice(-1)[0];
      const viaNach = last ? /^NACH\//.test(last.narration) : /EMI|insurance/i.test(o.type || "");
      const t = String(o.type || "").toLowerCase();
      if (t === "sip") return viaNach
        ? `If it fails, the fund doesn't charge a penalty, but your bank may charge about ${inr(bank)} for a failed NACH debit. Miss 3 instalments in a row and the SIP may stop.`
        : `If it fails, there's no fee: this month's instalment is just skipped. Miss 3 in a row and the SIP may stop.`;
      if (t === "insurance") return `If it fails, your bank may charge about ${inr(bank)}, and the policy can lapse if it isn't paid within the grace period.`;
      if (t === "card_bill") return `If it fails, the card company adds a late fee and interest, and it can hurt your credit score.`;
      if (t === "subscription" || t === "utility") return `If it fails, the service may pause until you pay.`;
      return `If it bounces, you'll pay about ${inr(bank + lender)} in fees, and it can hurt your credit score.`;
    }
    // What counts as a lumpy one-off is personal: at least the floor (₹3,000), and at least N times this person's usual
    // day (median of their everyday spending days over 12 weeks). A ₹4,000 payment is a one-off for someone who spends
    // ₹300 a day, but an ordinary day for someone who spends ₹1,500.
    function oneOffCutoff() {
      const from = addDays(asOf, -84), byDay = {};
      settled.filter((t) => t.direction === "debit" && !t.mandate_id && !NOT_DAY_TO_DAY.has(t.category) && !/^(NACH|UPI_AUTOPAY)\//.test(t.narration) && t.d >= from && t.d < asOf)
        .forEach((t) => { byDay[t.date] = (byDay[t.date] || 0) + t.amount; });
      const v = Object.values(byDay).sort((x, y) => x - y), median = v.length ? v[Math.floor(v.length / 2)] : 0;
      return Math.max(P(policy, "one_off_floor_inr"), P(policy, "one_off_daily_multiple") * median);
    }
    // Small monthly bills paid without a mandate (electricity, broadband, recharge): same biller, about once a month,
    // similar date. They're placed on their due date as payments and kept out of the daily average.
    function findBills() {
      const g = {}, cut = oneOffCutoff();
      settled.filter((t) => t.direction === "debit" && !t.mandate_id && t.amount < cut && !NOT_DAY_TO_DAY.has(t.category) && !/^(NACH|UPI_AUTOPAY)\//.test(t.narration))
        .forEach((t) => { const k = t.narration.split("/").slice(0, 2).join("/"); (g[k] = g[k] || []).push(t); });
      const bills = [];
      for (const [key, list] of Object.entries(g)) {
        const byMonth = {}; list.forEach((t) => { (byMonth[t.date.slice(0, 7)] = byMonth[t.date.slice(0, 7)] || []).push(t); });
        const months = Object.keys(byMonth);
        if (months.length < 2 || Object.values(byMonth).some((x) => x.length > 1)) continue; // more than once a month = a shop, not a bill
        const days = list.map((t) => t.d.getUTCDate()), amts = list.map((t) => t.amount), m = mean(amts);
        if (Math.max(...days) - Math.min(...days) > 5 || Math.max(...amts.map((x) => Math.abs(x - m) / m)) > 0.4) continue;
        bills.push({ key, name: key.replace(/^(UPI|BBPS)\//, ""), amount: Math.max(...amts.slice(-2)), day: Math.round(mean(days)) });
      }
      return bills;
    }
    // Everyday spending, learned per person: their own average, adjusted for where the day falls in their salary cycle
    // (people usually spend more just after salary and less near payday) and for weekends. With little history,
    // the adjustments shrink back towards the plain average.
    function spendModel(nextPay) {
      const winStart = addDays(asOf, -84);
      const oneOffMin = oneOffCutoff();
      const skip = new Set(findBills().map((b) => b.key).concat((input.detected_obligations || []).filter((o) => !o.persona_id || o.persona_id === persona.persona_id).map((o) => o.key || "")));
      const daily = {};
      for (let d = winStart; d < asOf; d = addDays(d, 1)) daily[iso(d)] = 0;
      let oneOffs = 0;
      settled.filter((t) => t.direction === "debit" && !t.mandate_id && !NOT_DAY_TO_DAY.has(t.category) && !/^(NACH|UPI_AUTOPAY)\//.test(t.narration) && t.d >= winStart && t.d < asOf).forEach((t) => {
        if (t.amount >= oneOffMin) { oneOffs++; return; }
        if (skip.has(t.narration.split("/").slice(0, 2).join("/"))) return;
        if (daily[t.date] !== undefined) daily[t.date] += t.amount;
      });
      const days = Object.keys(daily).sort();
      const vals = days.map((k) => daily[k]);
      const sorted = vals.slice().sort((x, y) => x - y);
      const capAt = sorted[Math.floor(sorted.length * 0.9)] || 0; // bursts (festive shopping in pieces) capped at the 90th-percentile day
      const burstDays = vals.filter((v) => v > capAt).length;
      const capped = vals.map((v) => Math.min(v, capAt));
      const mu = mean(capped) || 0, sigma = sd(capped);
      // week of the salary cycle: 1 = last 7 days before payday ... 4 = 22+ days before
      const pays = settledSalaryDates.concat(nextPay ? [nextPay] : []).sort((x, y) => x - y);
      const weekOf = (d) => { const nx = pays.find((p) => p > d); if (!nx) return null; const left = daysBetween(d, nx); return left <= 7 ? 1 : left <= 14 ? 2 : left <= 21 ? 3 : 4; };
      const isWkd = (d) => [0, 6].includes(d.getUTCDay());
      const K = 7, clamp = (x) => Math.min(2, Math.max(0.5, x));
      const factor = (pick) => { let sum = 0, n = 0; days.forEach((k, i) => { if (pick(toD(k))) { sum += capped[i]; n++; } }); return mu > 0 ? clamp(((sum + K * mu) / (n + K)) / mu) : 1; };
      const cyc = { 1: factor((d) => weekOf(d) === 1), 2: factor((d) => weekOf(d) === 2), 3: factor((d) => weekOf(d) === 3), 4: factor((d) => weekOf(d) === 4) };
      const wkd = factor(isWkd), wkdy = factor((d) => !isWkd(d));
      const dayFc = (d) => mu * (weekOf(d) && nextPay ? cyc[weekOf(d)] : 1) * (isWkd(d) ? wkd : wkdy);
      const z = Z[P(policy, "spend_percentile_for_risk")] ?? 0.8416;
      const spend = (n, hi) => { if (n <= 0) return 0; let t = 0; for (let i = 1; i <= n; i++) t += dayFc(addDays(asOf, i)); return t + (hi ? z * Math.sqrt(n) * sigma : 0); };
      return { mu, sigma, oneOffs, oneOffMin, burstDays, capAt, spend, cyc, wkd, wkdy, dayFc };
    }
    // Fallback when salary can't be predicted: check the WORST case (no salary lands) instead of refusing to help.
    function worstCase(why) {
      const sm = spendModel(), buf = P(policy, "safety_buffer_inr"), until = addDays(asOf, 14);
      const list = mandates.filter((m) => m.status === "active" && String(m.visible_to_jupiter).toLowerCase() === "true")
        .map((m) => ({ name: m.merchant, type: m.type, amount: +m.amount, due: nextOcc(+m.day_of_month) })).filter((x) => x.due <= until).sort((a, b) => a.due - b.due);
      let committed = 0, worst = null;
      for (const x of list) {
        const n = Math.max(0, daysBetween(asOf, x.due) - 1);
        x.spareTyp = balance - committed - sm.spend(n, false) - x.amount;
        x.spareHi = balance - committed - sm.spend(n, true) - x.amount;
        if (!worst || x.spareHi < worst.spareHi) worst = x;
        committed += x.amount;
      }
      out.numbers.safe_to_spend = Math.round(Math.max(0, balance - committed - buf));
      out.numbers.obligations = list.map((x) => ({ name: x.name, due: iso(x.due), amount: x.amount, typical: x.amount, source: "mandate" }));
      const rows = list.map((x) => `${fmt(x.due)} · ${x.name} · ${inr(x.amount)}`);
      if (!list.length) { flags.add("WORST_CASE_COVERED"); return { tone: "ok", title: "Nothing due in the next 2 weeks", body: `${why} So we're not counting on your next salary. Nothing is due in the next 14 days, so there's nothing to worry about yet.`, facts: [], options: [] }; }
      if (worst.spareHi >= buf) {
        flags.add("WORST_CASE_COVERED");
        trace.push(`Worst case (no salary before the debits): covered, lowest spare ~${inr(Math.min(...list.map((x) => x.spareTyp)))}`);
        return { tone: "ok", title: "Covered, even without your next salary",
          body: `${why} So we checked the worst case: no salary before your debits. Your ${inr(balance)} still covers ${list.length === 1 ? "the " + inr(list[0].amount) + " " + shortName(list[0].name) + " on " + fmt(list[0].due) : "all " + list.length + " debits in the next 2 weeks"}, with about ${inr(Math.min(...list.map((x) => x.spareTyp)))} to spare at your usual spending.`,
          facts: rows, options: [] };
      }
      flags.add("WORST_CASE_SHORT");
      const gap = Math.max(0, -worst.spareTyp);
      trace.push(`Worst case (no salary before ${fmt(worst.due)}): ${shortName(worst.name)} could be ~${inr(gap)} short`);
      const options = [];
      if (+persona.pot > 0) options.push({ key: "pot_standby", label: `Keep ${inr(Math.min(+persona.pot, ceil100(gap + buf)))} from your Pot ready`, sub: "Only if your salary is late. We'll ask before moving anything", amount: Math.min(+persona.pot, ceil100(gap + buf)), cost: "₹0", return_on_payday: true });
      options.push({ key: "remind_salary_late", label: `Alert me on ${fmt(addDays(worst.due, -2))} if my salary hasn't landed`, cost: "₹0" });
      return { tone: "unsure", title: `If your salary is late, your ${inr(worst.amount)} ${shortName(worst.name)} on ${fmt(worst.due)} could fall short`,
        body: `${why} If no salary lands before ${fmt(worst.due)}, you'd be about ${inr(gap)} short at your usual spending. If it lands first, you're covered.`,
        facts: rows, options };
    }
    function obligationsSpare(list) {
      let committed = 0; const res = [];
      for (const o of list) { const n = Math.max(0, daysBetween(asOf, o.due) - 1); res.push(balance - committed - spend(n, false) - o.amount); committed += o.amount; }
      return res.length ? res : [balance];
    }
    function upcomingFacts() {
      return mandates.filter((m) => m.status === "active" && (String(m.visible_to_jupiter).toLowerCase() === "true"))
        .map((m) => ({ due: nextOcc(+m.day_of_month), m })).sort((a, b) => a.due - b.due).slice(0, 4)
        .map(({ due, m }) => `${fmt(due)} · ${m.merchant} · ${m.amount_type === "variable_max" ? "up to " : ""}${inr(+m.amount)}`);
    }
    function buildOptions(gap, f, obls, recurring, daysTo) {
      let remaining = gap; const list = []; let nonCredit = 0;
      const order = P(policy, "option_order");
      for (const key of order) {
        if (remaining <= 0) break;
        if (key === "pot" && +persona.pot > 0) { const a = Math.min(remaining, +persona.pot); list.push({ key, label: `Bridge ${inr(a)} from your Pot until payday`, sub: `${inr(+persona.pot)} in your Pot · we'll move it back on salary day (${fmt(paydayEarliest)})`, amount: a, cost: "₹0", return_on_payday: true }); remaining -= a; nonCredit++; }
        if (key === "jewels" && +persona.jewels_inr > 0) { const a = Math.min(remaining, +persona.jewels_inr); list.push({ key, label: `Redeem Jewels worth ${inr(a)} as Instant Cash`, sub: `${inr(+persona.jewels_inr)} of Jewels · at today's redemption rate`, amount: a, cost: "₹0" }); remaining -= a; nonCredit++; }
        // A liquid fund usually pays out the next working day, so offer it only when there's time before the debit
        if (key === "liquid_fund" && +persona.liquid_fund > 0 && daysTo >= 3) { const a = Math.min(remaining, +persona.liquid_fund); list.push({ key, label: `Redeem ${inr(a)} from your liquid fund`, sub: `${inr(+persona.liquid_fund)} invested · usually lands the next working day, before ${fmt(f.due)}`, amount: a, cost: "₹0" }); remaining -= a; nonCredit++; }
        if (key === "own_account_topup" && String(persona.has_linked_account).toLowerCase() === "true") { list.push({ key, label: `Bridge ${inr(remaining)} from your other account until payday`, sub: `We'll remind you to move it back on salary day (${fmt(paydayEarliest)})`, amount: remaining, cost: "₹0", return_on_payday: true }); remaining = 0; nonCredit++; }
        if (key === "pause_sip") {
          obls.filter((o) => o.type === "SIP" && o.due <= f.due).forEach((o) => { list.push({ key, label: `Skip this month's ${inr(o.amount)} SIP (${fmt(o.due)})`, sub: "Your choice, not investment advice. Your investing just shifts by a month.", amount: o.amount, cost: "₹0 fee", mandate_id: o.mandate_id }); remaining -= o.amount; nonCredit++; });
        }
        if (key === "super_pot" && +persona.super_pot > 0) { const a = Math.min(remaining, +persona.super_pot); list.push({ key, label: `Break ${inr(a)} from your Super Pot`, sub: "Early-withdrawal charge applies", amount: a, cost: "Small interest loss" }); remaining -= a; nonCredit++; }
        if (key === "mini_loan" && remaining > 0) {
          const gate = creditGate(recurring);
          if (gate.ok) {
            // Never lend the safety buffer: only what's needed to clear the debit itself.
            const a = Math.max(100, ceil100(remaining - P(policy, "safety_buffer_inr")));
            // Credit is never the first option: if nothing free came before it, offer the ₹0 lender conversation first.
            if (!list.length) { list.push({ key: "lender_handoff", label: `Ask your lender for a new date on your ${shortName(f.name)}, or a part payment`, sub: `Free. Lenders often agree if you ask before ${fmt(f.due)}`, cost: "₹0", amount: 0 }); flags.add("LENDER_HANDOFF"); }
            list.push({ key, label: `0% Mini Loan of ${inr(a)}`, sub: `Repay within 45 days · See Key Facts before you decide`, amount: a, cost: "₹0 interest", credit: true, collapsed: true }); remaining = 0;
          }
          else trace.push(`Credit not shown: ${gate.why.join("; ")}`);
        }
      }
      let footnote = null;
      if (remaining > 0) {
        flags.add("LENDER_HANDOFF");
        list.push({ key: "lender_handoff", label: `Ask your lender for a new date on your ${shortName(f.name)}, or a part payment`, sub: `Lenders often agree if you ask before ${fmt(f.due)}`, cost: "₹0", amount: 0 });
        footnote = `Even after these, about ${inr(remaining)} is uncovered.`;
      }
      return { list, nonCreditCount: nonCredit + (remaining > 0 ? 1 : 0), footnote };
    }
    function creditGate(recurring) {
      const why = [];
      if (ctx.hypothetical_debit) why.push("the gap would come from a transfer the user hasn't made yet; we suggest sending less rather than lending");
      if (base.firstFail && obligations.some((o) => o.iou && o.due <= base.firstFail.due)) why.push("the gap comes from money owed to people; we don't lend to repay informal debts");
      if (base.firstFail && base.firstFail.inferred) why.push("the at-risk debit is detected from history, not a confirmed mandate (never offer credit on a guess)");
      else if (base.firstFail && obligations.some((o) => o.inferred && o.due <= base.firstFail.due)) why.push("the shortfall depends on a payment we only detected (not confirmed), so it isn't certain enough to justify credit");
      if (!P(policy, "show_credit_option")) why.push("credit option disabled by policy");
      if (persona.account_type !== "salary") why.push("not eligible (Mini Loan needs a salary account)");
      const cd = persona.jupiter_credit_days_ago === "" || persona.jupiter_credit_days_ago == null ? null : +persona.jupiter_credit_days_ago;
      if (cd !== null && cd < P(policy, "credit_cooldown_cycles") * 30) { flags.add("CREDIT_COOLDOWN"); why.push(`took Jupiter credit ${cd} days ago`); }
      const ext = settled.filter((t) => t.direction === "credit" && t.category === "loan_disbursal" && !/JUPITER|AMICA/i.test(t.narration) && daysBetween(t.d, asOf) <= 60);
      if (ext.length) { flags.add("EXTERNAL_LOANS"); why.push(`${ext.length} loan disbursal(s) from other lenders in 60 days`); }
      if (recurring) { flags.add("RECURRING_DEFICIT"); why.push("short in 2+ of the last 3 cycles, so this is a budget gap, not a timing gap"); }
      return { ok: why.length === 0, why };
    }
    function recurringDeficit(list) {
      const months = new Set(list.filter((t) => t.status === "bounced" && t.d < lastSalaryDate && daysBetween(t.d, asOf) <= 95).map((t) => t.date.slice(0, 7)));
      return months.size >= P(policy, "recurring_deficit_cycles");
    }
  }

  function pendingReimbursement(settled, asOf) {
    // A shared-expense debit in the last 7 days, where earlier ones were reimbursed by the same person within 5 days
    const shared = settled.filter((t) => t.category === "shared_expense");
    const reimb = settled.filter((t) => t.category === "reimbursement" && t.direction === "credit");
    const history = shared.filter((s) => reimb.some((r) => r.d >= s.d && daysBetween(s.d, r.d) <= 5));
    const latest = shared[shared.length - 1];
    if (!latest || daysBetween(latest.d, asOf) > 7 || history.length < 1) return null;
    if (reimb.some((r) => r.d >= latest.d)) return null;
    const amounts = reimb.map((r) => r.amount);
    const who = (reimb[reimb.length - 1].narration.split("/")[1] || "Your flatmate").split(".")[0].replace(/^\w/, (c) => c.toUpperCase());
    return { amount: mean(amounts), date: latest.d, who };
  }

  function unsureCard(base, reasons, obligations) {
    const f = base.firstRisk || base.firstFail || obligations[0];
    return {
      tone: "unsure",
      title: reasons[0].title || (f ? `Your ${inr(f.amount)} ${shortName(f.name)} on ${fmt(f.due)} needs a check` : "Something needs a check"),
      body: reasons[0].text,
      uncertain: reasons.slice(1).map((r) => r.text),
      facts: obligations.map((o) => `${fmt(o.due)} · ${o.name} · ${o.variable ? "up to " : ""}${inr(o.amount)}`),
      options: reasons.some((r) => r.key === "reimbursement")
        ? [{ key: "answer_yes", label: "It's coming before then" }, { key: "answer_no", label: "Not this time" }]
        : reasons[0].key === "stale" ? [{ key: "refresh", label: "Refresh now" }]
        : [{ key: "remind", label: f ? `Remind me on ${fmt(addDays(f.due, -2))}` : "Remind me later" }],
    };
  }


  function shortName(name) {
    const n = String(name).replace(/^(NACH|UPI_AUTOPAY|UPI)\//, "").split("/")[0];
    if (/EMI|LOAN/i.test(n)) { const k = (n.match(/(BIKE|IPHONE|CAR|HOME|TWO WHEELER)/i) || [""])[0].toUpperCase(); return ({ BIKE: "bike EMI", "TWO WHEELER": "bike EMI", IPHONE: "iPhone EMI", CAR: "car EMI", HOME: "home EMI" })[k] || "EMI"; }
    if (/SIP/i.test(n)) return "SIP";
    if (/INSURANCE/i.test(n)) return "insurance premium";
    if (/CC|CARD/i.test(n)) return "card bill";
    return n.toLowerCase();
  }

  const api = { evaluate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PaydayEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
