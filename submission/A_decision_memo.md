# A · Decision memo: Payday Buddy (≤ 2 pages)
*Draft: lines marked ⟦INTERVIEW⟧ get rewritten from the 5 conversations.*

## Who it's for, and the one moment
**For:** salaried Jupiter users on a salary account who have **at least one EMI or UPI AutoPay mandate** and a **thin buffer** (their lowest balance in a cycle is below about a week of spending). Typically 22–32, earning ₹25k–60k, often a first EMI (phone, bike). They're the ones the brief describes: the EMI is fixed, the salary is fixed, and the slack in between is too small.

**The moment:** **3–5 days before a mandate is projected to bounce**, while there's still time to act. Not salary day, when everything looks fine. Not the 24-hour pre-debit notice, when it's too late to move money calmly. Not after the bounce, when the fee and the credit-bureau report are already on their way. ⟦INTERVIEW: the quote that showed when the "uh-oh" actually happens⟧

Why this moment: the harm is concrete (₹295 bank charge + ~₹500 lender fee + a bureau report within about 2–3 weeks), and the inputs are **facts, not guesses**: mandate amount and date, balance, and the salary pattern. That's where an AI can be right often enough to be trusted.

## What it does
1. **Forecasts one thing:** will each known debit before payday clear? It answers in one of four honest states: *covered*, *heads up* (expected to fail), *not sure* (we say exactly what we can't see), or *can't forecast* (facts only).
2. **When a debit is at risk:** one push at T−5 (and a final one at T−1 only if nothing changed; at most 2 per cycle), then a card with **options ranked by what they cost the user**: move money from a Pot (₹0), withdraw from AutoGrow (₹0), skip one SIP instalment (your choice, not advice), break a Super Pot, and only then credit (see the credit line). Every money move needs a tap.
3. **On salary day (support lever):** an optional "ring-fence this month's EMIs in a Pot", which prevents the shortfall instead of reacting to it.

**How it handles being unsure (constraint 1).** Being unsure is a state in the product, not a disclaimer. The engine checks whether anything it can't verify would change the answer, and if so it says **"not sure"** instead of "fine" or "short". Things it checks:
- a pending refund it won't count;
- a flatmate's share that hasn't come back (it asks the user);
- a mandate cancelled yesterday;
- a variable card AutoPay;
- salary that has landed anywhere from the 30th to the 2nd;
- a late salary;
- data more than 24h old.

It never pushes or offers credit while unsure.

**Where the AI is, and why only there:** AI where the problem is ambiguity, code where the problem is correctness.
1. **Reading messy, Hinglish transactions.** For example, telling "rent share" from "udhaar, return by 5th". 98% accuracy, and 100% on rows that change a decision.
2. **Finding obligations no mandate shows**, like a house-help salary paid by plain UPI. In one persona this turned a wrong "covered" into a correct "heads up".
3. **Explaining in English, Hinglish or Hindi, and understanding typed replies.** "He'll pay on Sunday" becomes a date; Sunday is the debit day, so code rules it too late.

Every AI output passes a code check before a user sees it: any number not in the engine's output, any reassurance, or any credit talk means the reviewed template is shown instead. All of it runs on Gemini 3.1 Flash-Lite, the model we benchmarked and the one the live demo runs.

## Three things we deliberately won't build
1. **A free-form AI chat ("ask me anything about your money").** A stressed user needs one clear answer, not a conversation. Chat costs more, drifts into regulated advice, and can make up numbers. ⟦INTERVIEW evidence if any⟧
2. **Automatically moving money.** It's tempting ("we'll sweep from your Pot so the EMI clears"). But if our forecast is wrong, we've moved someone's money and caused the problem ourselves. A tap is cheap insurance.
3. **Forecasting across other banks via Account Aggregator.** It would raise coverage, but AA data lags, and a confident "covered" built on stale data from another bank is exactly the wrong answer constraint 1 warns about. v1 covers the Jupiter account only, and says so.

## Our line on credit
Hiding credit entirely sounds virtuous, but a 0% advance can be cheaper than a ₹795 bounce plus a bureau hit, and hiding it is also a harm. So our line is: **credit is the last option, never the first message, and only when it's clearly the cheaper path for the user.** The 0% Mini Loan appears **only if all** of these hold:
1. A gap remains after every non-credit option.
2. The user hasn't taken Jupiter credit in 2 cycles and has no loan from another lender in 60 days.
3. The gap isn't recurring (short in fewer than 2 of the last 3 cycles; a recurring gap is a budget problem, and credit deepens it).
4. We're confident the debit will fail, and it's a confirmed mandate, not one we only detected.

Never in a push or an AI explanation. Never pre-selected, never the first option (a free "ask the lender" always comes first). Never more than the shortfall: we don't lend the safety buffer. Key Facts one tap away, with the 1-day cooling-off. Personal loans and card cash are never shown by this feature. **This costs Jupiter revenue in the short term, and we'd measure that cost openly** (launch plan: the credit arm is its own experiment, with "credit taken in stress" as a kill-criteria guardrail).

*Evidence → B · Prototype + data → C · Eval (25 dev cases + 10 blind) → D · Economics → E · Launch → F · AI log → G · Assumptions: see repo README.*
