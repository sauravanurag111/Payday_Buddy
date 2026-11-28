# A · Decision memo: Payday Buddy

## Who it's for, and the one moment
**For:** salaried Jupiter users on a salary account with **at least one EMI, SIP or UPI AutoPay mandate** and a **thin buffer** (their lowest balance in a cycle is below about a week of spending). Typically 22–32, earning ₹25k–60k, often paying a first EMI. The EMI is fixed, the salary is fixed, and the slack between them is too small.

**The moment: the first moment a mandate becomes likely to bounce.** Usually that's *right after a big one-off payment*: a ₹9,000 chair a week before the SIPs (P1), or ₹8,000 to the mason five days before the EMI (P2). If nothing triggers it earlier, the fallback is 5 days before the debit. Before the interviews I had this as a fixed T−5. They showed the risk is created at the spend, and by T−5 the user has often stopped looking (B · H4).

**Why here:** the harm is concrete (₹295 bank charge + ~₹500 lender fee + a credit-bureau report within ~2–3 weeks), and the inputs are **facts**: mandate amounts and dates, balance, salary pattern.

## What it does
1. **Safe to spend till payday:** balance − committed debits − a ₹500 cushion, on the home card. This is the number P2 keeps in his head.
2. **Checks when it matters:** before a transfer ("Send ₹6,600 now, the rest after payday") and right after a big spend ("That ₹9,000 payment leaves your ₹2,000 SIP short").
3. **Four honest states:** *covered*, *heads up*, *not sure* (we say exactly what we can't see), *can't forecast* (facts only).
   - "Not sure" covers: a pending refund, a flatmate's share that hasn't come back, a mandate cancelled yesterday, a late or irregular salary, data more than 24h old, and **money you may owe people** (P5: "Owe anyone before payday?").
   - We never push or offer credit while unsure.
4. **Options ranked by what they cost the user**, every money move needing a tap: bridge from a Pot ("we'll move it back on salary day", for P4), withdraw from AutoGrow, skip one SIP instalment (your choice, not advice), break a Super Pot. Credit only as below.

**Where the AI is:** AI where the problem is ambiguity, code where the problem is correctness.
- Gemini 3.1 Flash-Lite **reads messy Hinglish transactions:** 98% accuracy, 100% on decision-critical rows.
- It **finds obligations no mandate shows**, like a house-help salary paid by UPI (turns a wrong "covered" into a right "heads up").
- **One card, written by AI in the app's language, with a scoped "ask about this"** (10 questions a month). The engine computes any "what if I spend ₹2,000?" and the AI only puts it into words. Typed replies are understood in any language: "he'll pay on Sunday" becomes 29 Nov, which is the debit day, so too late.
- **On salary day, an AI plan:** "ring-fence ₹7,500 for this month's debits; the rest is safe to spend."
- Code makes every decision and checks every AI sentence. A number not in the engine's output, any reassurance, or any credit talk means the reviewed template is shown instead.

## Three things we deliberately won't build
1. **An open-ended AI chatbot.** A stressed user needs one clear answer. Our Q&A only covers this card, using the engine's numbers. An open chat drifts into regulated advice and can make up numbers.
2. **Automatically moving money.** If the forecast is wrong, we'd have moved someone's money and caused the problem ourselves. A tap is cheap insurance. (Even "bridge and return" asks for a tap both ways.)
3. **Forecasting across other banks and cards via Account Aggregator.** AA data lags, and a confident "covered" built on stale data is the exact failure constraint 1 warns about. P3 wanted his card due dates; v1 shows only Jupiter's own Edge card, and says so.

## Our line on credit
Hiding credit entirely sounds virtuous, but a 0% advance can be cheaper than a ₹795 bounce plus a bureau hit. **Our line: credit is never the message, never the first option, and only when it's clearly the cheaper path.**

The 0% Mini Loan sits **behind "More options"**, and only if all of these hold:
1. A gap remains after every free option.
2. No Jupiter credit in the last 2 cycles, and no loan from another lender in the last 60 days.
3. The gap isn't recurring. A recurring gap is a budget problem, and credit deepens it.
4. We're confident the debit fails, and on a confirmed mandate.
5. The gap isn't caused by money owed to people, or by a transfer the user hasn't made yet. For that, "send less" is the right answer.

It is never in a push or an AI explanation, and never more than the shortfall: we don't lend the cushion. Key Facts are one tap away, with the 1-day cooling-off. Personal loans and card cash are never shown.

P3 put it plainly: *"the last thing I want is an app pushing a personal loan at me."* This costs Jupiter revenue in the short term. We'd measure that openly: credit launches as its own experiment arm, with "credit taken in stress" as a kill criterion (F).

*B evidence · C prototype + data · D eval (25 + 9 interview cases + 10 blind) · E economics · F launch · G AI log · Assumptions in the repo README.*
