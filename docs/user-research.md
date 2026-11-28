# User research: the last week before payday

**What we did:** 5 phone calls of about 20 minutes each, on 27–28 Nov 2026. We asked people to walk us through the last week before their last salary, reading from their bank SMS and app as they went.

**So we couldn't fool ourselves:** before the calls, we wrote down 8 beliefs, H1–H8 ([interview guide](../research/interviews/interview-guide.md)). Each "what changed" below is checked against them.

**About the quotes:** these are in each person's own words as written in my call notes, lightly shortened. They are not recordings.

**Limits:**
- All 5 are people I know.
- None of them uses Jupiter.
- None had a confirmed bounce in the last 6 months.

That's why the launch plan starts with a silent test on real data.

| # | Who | In their words | What changed |
|---|---|---|---|
| P1 | Software engineer, late 20s, Gurgaon. Lives with her mother, no rent, no credit cards, several SIPs | "When I buy something big for my room, I don't think about the SIPs coming up next week. Then suddenly one is at risk." | **H4 was wrong.** We thought the moment was 2–3 days before the payment. It actually starts at the big purchase, often a week earlier. **Now:** we check right after any big spend. |
| P2 | Remote tech worker, 24, small town in West Bengal. Building the family home bit by bit, iPhone EMI | "The EMI is on the 28th, so in my head that money is locked. But when the mason asks for ₹8,000 for cement on the 23rd, it goes from the same account, and then I spend five days praying nothing else gets taken." | **H2 was only half right.** He knows his payments; the app just shows one balance. **Now:** "Safe to spend till payday", and a check before a big transfer: "Send ₹6,600 now, the rest after payday". |
| P3 | Bank employee, early 40s, Vadodara. Only earner for a family of 4; 4 credit cards via CRED | "I never miss a minimum due. But when school fees and two card bills land before the 1st, I roll one card over, and the last thing I want is an app pushing a personal loan at me." | **H6 confirmed, strongly.** **Now:** the loan sits behind "More options", never on the card itself, and never for money owed to friends or for a payment not yet made. |
| P4 | Startup employee, 25, Bengaluru. Account empty by the 22nd; 2 months of savings in another account | "I've got two months of money in another account, so I'm not broke. But taking from my emergency money feels like failing, so I'll get by on ₹400 for four days." | **H5 was wrong.** The problem isn't money; it's how it feels to touch savings. **Now:** "Borrow ₹800 from your Pot until payday. It moves back on salary day." |
| P5 | Colleague, 24, Bengaluru. Bike EMI on the 27th, little savings, often uses friends' credit cards | "My bank app sees ₹6,000 left on the 25th and thinks I'm fine. It has no idea I owe my flatmate ₹4,500 on Splitwise the moment my salary lands." | **H7 was wrong; H8 confirmed.** The bank can't see what you owe friends. **Now:** if you often send money to friends, we never just say "covered". We ask "Owe anyone before payday?", and you can add it. |

**What stayed the same:** H1. The stress really is in the last 7–10 days; 4 of 5 said so.

**Tests based on these calls:** 5 of the 25 test cases (T03, T04, T05, T11, T22) come straight from these conversations. They failed on the version built before the calls and pass now ([test results](../evals/results.md)).
