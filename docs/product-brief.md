# Payday Buddy: product brief

## Who it's for
People paid a monthly salary into their Jupiter account who have **at least one EMI, SIP or AutoPay** going out each month, and **very little left over** by the end of the month. Usually 22–32 years old, on any income. A ₹2 lakh earner with a big rent and card bill can run as short as a ₹30k earner.

## The moment we design for
**The first moment an EMI or SIP is likely to bounce.**
- Usually that's right after a big payment: a ₹9,000 chair a week before the SIPs, or ₹8,000 to a mason five days before the EMI.
- If nothing like that happens, we check 5 days before the payment is due.
- We first planned a fixed "5 days before". The interviews showed the problem starts at the big payment, and by day 5 people have often stopped looking.

**Why this moment:**
- A bounce has a real cost: about ₹295 from the bank, about ₹500 from the lender, and a mark on your credit score within 2–3 weeks.
- We can see the facts that matter: the EMI amount and date, the balance, and the salary pattern.

**Deadline:** NACH payments are usually taken between 3 and 6 AM. So the real deadline is **the evening before**, and our messages say so.

## Where it lives
Two places only:
- **The home-screen card,** under the balance. This is the whole product: every state, option and question.
- **A push notification,** only when a payment is likely to bounce (at most 2 a month). It opens the home card.

Everywhere else there's only a shortcut that opens the home card: a one-line warning on the Pay screen before a big payment, and a "Payday Buddy" link in the Money tab.

## What it does
1. **Learns each person's own spending pattern:** how much they spend in each week of their salary cycle and at weekends, and places small monthly bills (electricity, broadband) on their due dates.
2. **Shows "Safe to spend till payday".** That's your balance, minus the payments already coming, minus ₹500 extra just in case. It sits on the home screen, under the balance.
3. **Checks at the right time:**
   - before you send a big payment: "Send ₹6,600 now, the rest after payday";
   - right after a big spend: "That ₹9,000 payment leaves your ₹2,000 SIP short".
4. **Is honest about what it knows.** Every card is one of: *covered*, *heads up*, or *depends on something*. For example:
   - "depends on Rahul's ₹6,000";
   - "depends on a ₹2,500 refund";
   - "make sure your insurance is really cancelled";
   - "you're covered, unless you owe someone".

   If your salary date jumps around, it doesn't guess. It checks the worst case: "Covered, even without your next salary".
5. **Gives free options first, cheapest first.** Every money move needs your tap.
   - Borrow from your own Pot until payday. It moves back on salary day.
   - Redeem Jewels as Instant Cash (small amounts).
   - Redeem a liquid fund, only when there are 3+ days, since it usually lands the next working day.
   - Skip one SIP instalment.
   - Send less now.
   - Ask the lender for a new date.

## Where the AI helps
AI handles messy, human things. Code handles the maths.
- **Reading your transactions.** It tells "rent share" apart from "udhaar, return by 5th". It labels transactions correctly 98% of the time, and 100% of the time on the ones that change a decision.
- **Finding payments with no mandate.** For example, house-help salary paid by UPI. Without this, one test user was wrongly told "covered".
- **Writing the card in your app's language, and answering questions about it.** Up to 10 questions a month.
  - "Can I spend ₹2,000?" is worked out by code; the AI only explains the answer.
  - Typed replies work in any language. "He'll pay on Sunday" becomes 29 Nov, which is the EMI day, so too late.
- **Making a salary-day plan.** "Reserve ₹27,300 for this month's payments." The money stays in the account (nothing moves, so debits still go through); it just stops counting as safe to spend.

Every AI sentence is checked by code before you see it. If it has a number the engine didn't produce, says "don't worry", or mentions a loan, you see the reviewed text instead. Model: Gemini 3.1 Flash-Lite.

## What we chose not to build
1. **An open chatbot.** Someone worried about money needs one clear answer. A chatbot drifts into financial advice and can make up numbers. Our questions stay about your card.
2. **Moving money automatically.** If our forecast is wrong, we'd have caused the problem. A tap is cheap insurance.
3. **Checking other banks' accounts and cards.** That data arrives late, and "covered" based on late data is exactly the mistake we must not make. We only use your Jupiter account, and we say so.

## Where we draw the line on credit
Hiding credit completely sounds good, but a 0% advance can cost less than a ₹795 bounce plus a hit to your credit score. So: **credit is never the message, never the first option, and only offered when it's clearly the cheaper choice for you.**

The 0% Mini Loan sits behind "More options", and only if **all** of these are true:
1. The free options don't cover the gap.
2. You haven't borrowed from Jupiter in the last 2 months, or from another app in the last 60 days.
3. This isn't a gap you hit every month. That's a budget problem, and a loan makes it worse.
4. We're sure the payment will bounce, and it's a confirmed EMI or SIP.
5. The gap isn't caused by money you owe a friend, or by a payment you haven't made yet. For those, "send less" is the right answer.

It's never in a notification or in the AI's words. It's never more than the gap: we don't lend the ₹500 extra. The key facts are one tap away, and you can cancel within 1 day. Personal loans and card cash are never shown.

One person we spoke to put it simply: *"the last thing I want is an app pushing a personal loan at me."*

This costs Jupiter some loan revenue at first. We'll measure that openly: credit launches as its own test group, and we stop it if people under money stress start borrowing more ([launch plan](launch-plan.md)).

Related docs: [user research](user-research.md) · [costs](costs.md) · [launch plan](launch-plan.md) · [how we built it with AI](building-with-ai.md) · [all decisions](../decisions/)
