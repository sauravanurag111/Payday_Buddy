# Payday Buddy

**Helps people paid a salary reach payday without a bounced EMI, a late fee or a last-minute loan.** A feature concept for the Jupiter app.

**Try it:** https://payday-buddy.vercel.app/prototype/ (no login, made-up data). Press **▶ Start the 2-minute tour**. A copy is also on [GitHub Pages](https://sauravanurag111.github.io/Payday_Buddy/prototype/).

## Where it lives
The **home-screen card** (the product) and a **push notification** when a payment is at risk. The Pay screen and the Money tab only carry a shortcut to the card.

## What it does
- **Safe to spend till payday:** your balance, minus the payments already coming, minus a little extra just in case.
- **Speaks up at the right moment:** right after a big spend, before a big UPI payment, or 5 days before an EMI if nothing else came up.
- **Honest about what it doesn't know:** "your EMI depends on Rahul's ₹6,000", "make sure your insurance is really cancelled". It asks instead of guessing.
- **Free options first:** borrow from your own Pot until payday, skip one SIP, send less now. Credit only comes last, behind "More options", and only when it's clearly cheaper for you.
- **Your language:** the card follows the app's language, and you can ask questions about it in any language.

## How it works
```
Your transactions
   │
   ├─ AI labels unclear ones ("rent share" vs "udhaar")   ← Gemini, with a shared list of known shops
   ├─ AI finds payments with no mandate (rent, house help)  ← you confirm them
   │
   ▼
Rules engine (plain code, same answer every time)
   works out: covered / heads up / depends on something, safe-to-spend, options, whether a loan may be shown
   │
   ▼
AI writes the card in your language and answers your questions
   → every sentence is checked by code: a number the engine didn't produce, "don't worry", or any loan talk = the reviewed text is shown instead
```
Full design, with the architecture diagrams and every input and output field: [system design](https://payday-buddy.vercel.app/docs/system-design.html).

**Rule:** AI handles messy human things (words, languages, guessing what a payment is). Code handles money and decisions.

## Results
- **25 test cases, each checked twice:**
  - **Rules** (the decision, plain code): 18/25 on the first run, 25/25 now. The 7 failures were fixed (3 repeated cases were later replaced with new situations).
  - **AI** (the AI's words for each card): 20/25 on the first run, 25/25 now. 4 failures were the checker being too strict, 1 was a real wording bug. 12 of them check that the app holds back when it isn't sure. [Details](evals/results.md) · [Spreadsheet](evals/test-results.xlsx)
- **What the AI layer checks in each scenario:** the decision is still right with the payments the AI found (25/25); the card text passes the safety check in English and Hindi (25/25); the AI text agrees with the decision (25/25); "Can I spend ₹X?" answers agree with the engine (12/12). [Details](evals/results.md)
- **AI parts:** [evals/ai_results.md](evals/ai_results.md). Transaction labelling is 98% right, and 100% on the ones that change a decision ([labeller/results](labeller/results/)).
- **Cost:** about ₹1.04 per user per month, ₹1.61 at most, against a limit of ₹2. [docs/costs.md](docs/costs.md)

## What's in here
| Folder | What |
|---|---|
| `docs/` | [System design: HLD, LLD, engine and AI fields](https://payday-buddy.vercel.app/docs/system-design.html) ([file](docs/system-design.html)) · [Product brief](docs/product-brief.md) · [User research](docs/user-research.md) · [Costs](docs/costs.md) · [Launch plan](docs/launch-plan.md) · [How it was built with AI](docs/building-with-ai.md) |
| `research/` | Jupiter's current features and RBI/NPCI rules, the interview guide |
| `decisions/` | Each big decision: the options, the trade-offs, what was chosen |
| `data/` | Made-up 3-month bank histories for 30 people across income levels, plus the script that makes them |
| `engine/` | The rules engine (runs in the browser and in Node) |
| `ai/` | AI calls, the code check, and [all prompts](ai/PROMPTS.md) |
| `api/` | The small server function that keeps the AI key private |
| `labeller/` | Transaction labelling and the model comparison |
| `evals/` | The 25 test cases and the AI tests |
| `prototype/` | The clickable app |
| `config/policy.json` | Every setting in one place (when to warn, limits, loan rules) |
| `CHANGELOG.md` | What changed and when |

## Run it yourself
```bash
python3 data/generate.py            # make the data
node evals/run_evals.js             # run the 25 tests
open prototype/index.html           # or serve the folder and open /prototype/
```
The AI parts need a Gemini key in `.env.local` (`GEMINI_API_KEY=...`).

## Assumptions
- ₹93 = $1. Gemini prices are from Google's pricing page (Nov 2026).
- A bounce costs about ₹295 at the bank (₹250 + GST) plus about ₹500 from the lender.
- The Mini Loan fee isn't published consistently, so the app shows "as per the lender's key facts".
- Not every UPI app shows every mandate yet, so the app also spots repeating payments in your history.
- No real customer data anywhere. Names in the data are made up.
