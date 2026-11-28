> **Early working note (27 Nov, before the interviews).** Written when only one call (P5) had happened, using sketches of typical users as stand-ins. It's kept for the record; the interviews in [docs/user-research.md](../docs/user-research.md) replace it.

# Problem map: what goes wrong in the week before payday

Sources:
- P5: one real 13-minute call, 27 Nov 2026.
- Composite user archetypes A1–A4, built from the profiles of people Anurag knows. **These are not interviews.** They are inputs for the design and the eval set, not evidence.
- Public research (`jupiter_context.md`).

| # | Problem | Seen in | What it means for the design |
|---|---|---|---|
| 1 | **Money is in the wrong place.** The mandate account is short while money sits in another bank, a Pot or a liquid fund. | A1 (other bank), A4 (emergency fund) | First answer is to move your own money: Pot → account, Account Aggregator–visible account → account. Credit comes last. |
| 2 | **A one-off big payment breaks the month.** Medical bill, contractor cash, tuition. The user *knows* the EMI date but doesn't connect it at the moment of paying. | A1, A2, A3 | Check at the moment of a large debit ("this leaves ₹1,100 for a ₹6,850 EMI on the 28th"), not only a reminder 3 days out. |
| 3 | **NACH runs at 3–6 AM.** Fixing it on the morning of the due date is too late. | A1, A3 | The real deadline is the **evening before** the due date. Every message states a concrete act-by time. |
| 4 | **Penalties stack and bounces cascade.** Bank fee + lender fee, then the next mandate bounces too. | A1 | Show the cost of doing nothing in ₹ (e.g. ₹940). Rank at-risk debits by penalty plus credit-score impact. |
| 5 | **Pay date moves around** (foreign wire lag, salary on the "last working day"). | A2, A4 | Forecast payday as a *window*. Lower confidence; plan for the late end. |
| 6 | **Debts the bank can't see:** friend's card, family bills, splits with a roommate. | P5, A1, A3 | Hold back. Ask the user ("anything you owe that we can't see?") instead of saying "you're fine". |
| 7 | **People don't trust "0%" credit** and prefer their own money. People with their own money don't want loans. | A1, A3, A4 (P5 open to it) | Credit is shown only when the user's own options can't cover the gap, with all costs stated and no push. |
| 8 | **People keep money in mental buckets.** They won't break the emergency fund for small gaps. | A4 | Offer a small, limited sweep (move only the shortfall), not "redeem your fund". |
| 9 | **People hope instead of plan** ("maybe salary comes early"). | P5 | Never project salary arriving early. Assume the late end of the window. |

## Real evidence vs synthetic
- **Real:** P5. Quote: "Dost ke card se discount milta hai toh woh use kar lete hain, par payback delay hone se awkward lagta hai." This is the source for problem 6.
- **Synthetic:** A1–A4. They feed the personas and eval cases only. They must not appear in deliverable B as conversations.
