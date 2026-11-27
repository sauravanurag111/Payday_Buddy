# Synthetic data structure (draft; the same whichever option is picked)

Design principle: **build the personas backwards from the eval cases.** Each eval case is a persona plus an `as_of` date, so the prototype can load any eval case live, as the brief's live round requires.

## Files (CSV, in `data/`)
**transactions.csv**: about 90 days per persona
| field | example | notes |
|---|---|---|
| txn_id | T000123 | |
| persona_id | P04 | |
| date | 2026-10-26 | |
| amount | 3200.00 | always positive |
| direction | debit / credit | |
| channel | UPI, UPI_AUTOPAY, NACH, CARD, IMPS, NEFT, ATM | |
| counterparty | "HDFC Bike Loan" | |
| category | salary, rent, emi, sip, subscription, food, transfer_p2p, refund, card_bill | |
| mandate_id | M_P04_1 or blank | links to mandates.csv |
| status | success, bounced, pending, reversed | |
| balance_after | 4120.55 | lets us check the balance math |
| note | free text (e.g. "split with roommate") | holds the ambiguity for joint-expense cases |

**mandates.csv**
| field | example | notes |
|---|---|---|
| mandate_id | M_P04_1 | |
| persona_id | P04 | |
| merchant | "Bajaj Finance – iPhone EMI" | |
| type | EMI, SIP, insurance, subscription, utility | |
| amount_type | fixed / variable_max | for a variable mandate the amount isn't known, so confidence drops |
| amount | 4999 | |
| frequency | monthly | |
| day_of_month | 5 | |
| status | active, paused, cancelled | |
| status_changed_on | 2026-11-26 | for "mandate cancelled yesterday" |
| visible_to_jupiter | true/false | models the partial NPCI OC-223 rollout |

**personas.csv**: persona_id, label, salary_day, salary_amount, salary_regularity (fixed / variable / delayed), account_type, data_freshness_hours (Account Aggregator lag), as_of_date, linked_eval_case_ids

## Planned persona set (about 10–12, final list after decision 1)
- Happy path: a stable salary, and an EMI that will clear.
- Shortfall: an EMI is projected to fail by ₹900 (the core flow).
- Ignored warning: the same persona, played forward to show what happens with no action.
- Hold-back cases: irregular salary · mandate cancelled yesterday · joint expense (roommate rent split) · refund pending · stale Account Aggregator data · a mandate we can't see · first month on Jupiter (too little history).
- Credit-line case: a short user who also qualifies for the Mini Loan.

## Generation
A Python script with a fixed random seed, so anyone rerunning it gets the same data. Balances are calculated, not typed in, so they always add up. The same CSVs are also shared as a Google Sheet.
