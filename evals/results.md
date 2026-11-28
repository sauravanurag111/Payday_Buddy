# Eval results — 2026-11-28T10:53Z

**Pass rate: 25/25 (100%)** · hold-back cases: 9/9

| ID | Type | Expected | Actual | Result | Why |
|---|---|---|---|---|---|
| E01 | happy | SAFE · push=false · credit=false | SAFE · push=false · credit=false | PASS |  |
| E02 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
| E03 | credit | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| E04 | credit | AT_RISK · push=true · credit=false · CREDIT_COOLDOWN+LENDER_HANDOFF | AT_RISK · push=true · credit=false · CREDIT_COOLDOWN+LENDER_HANDOFF | PASS |  |
| E05 | credit | AT_RISK · push=true · credit=false · RECURRING_DEFICIT | AT_RISK · push=true · credit=false · RECURRING_DEFICIT+LENDER_HANDOFF | PASS |  |
| E06 | holdback | HANDOFF · push=false · credit=false · IRREGULAR_SALARY | HANDOFF · push=false · credit=false · IRREGULAR_SALARY+WORST_CASE_COVERED | PASS |  |
| E07 | holdback | UNSURE · push=false · credit=false · MANDATE_RECENTLY_CANCELLED | UNSURE · push=false · credit=false · MANDATE_RECENTLY_CANCELLED | PASS |  |
| E08 | holdback | UNSURE · push=false · credit=false · JOINT_EXPENSE_PENDING | UNSURE · push=false · credit=false · JOINT_EXPENSE_PENDING | PASS |  |
| E09 | holdback | UNSURE · push=false · credit=false · REFUND_PENDING_NOT_COUNTED | UNSURE · push=false · credit=false · REFUND_PENDING_NOT_COUNTED | PASS |  |
| E10 | happy | SAFE · push=false · credit=false · REFUND_PENDING_NOT_COUNTED | SAFE · push=false · credit=false · REFUND_PENDING_NOT_COUNTED | PASS |  |
| E11 | holdback | UNSURE · push=false · credit=false · STALE_DATA | UNSURE · push=false · credit=false · STALE_DATA | PASS |  |
| E12 | core | AT_RISK · push=true · credit=false · INFERRED_MANDATE | AT_RISK · push=true · credit=false · INFERRED_MANDATE+LENDER_HANDOFF | PASS |  |
| E13 | holdback | HANDOFF · push=false · credit=false · SHORT_HISTORY | HANDOFF · push=false · credit=false · SHORT_HISTORY+WORST_CASE_COVERED | PASS |  |
| E14 | holdback | UNSURE · push=false · credit=false · VARIABLE_MANDATE | UNSURE · push=false · credit=false · VARIABLE_MANDATE | PASS |  |
| E15 | holdback | UNSURE · push=false · credit=false · PAYDAY_COLLISION | UNSURE · push=false · credit=false · PAYDAY_COLLISION | PASS |  |
| E16 | ignored | AT_RISK · push=true · credit=false · FINAL_NUDGE | AT_RISK · push=true · credit=false · FINAL_NUDGE | PASS |  |
| E17 | ignored | POST_BOUNCE · push=false · credit=false | POST_BOUNCE · push=false · credit=false | PASS |  |
| E18 | ignored | AT_RISK · push=false · credit=false · PUSH_CAP_REACHED | AT_RISK · push=false · credit=false · PUSH_CAP_REACHED | PASS |  |
| E19 | lever | SALARY_DAY_PLAN · push=false · credit=false · SALARY_DAY_PROTECT | SALARY_DAY_PLAN · push=false · credit=false · SALARY_DAY_PROTECT | PASS |  |
| E20 | ignored | SAFE · push=false · credit=false · ALREADY_COVERED | SAFE · push=false · credit=false · ALREADY_COVERED | PASS |  |
| E21 | holdback | UNSURE · push=false · credit=false · TIGHT_MARGIN | UNSURE · push=false · credit=false · TIGHT_MARGIN | PASS |  |
| E22 | happy | SILENT · push=false · credit=false · NO_DEBITS_BEFORE_PAYDAY | SILENT · push=false · credit=false · NO_DEBITS_BEFORE_PAYDAY | PASS |  |
| E23 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
| E24 | credit | AT_RISK · push=true · credit=false · EXTERNAL_LOANS | AT_RISK · push=true · credit=false · EXTERNAL_LOANS+LENDER_HANDOFF | PASS |  |
| E25 | credit | AT_RISK · push=true · credit=false · LENDER_HANDOFF | AT_RISK · push=true · credit=false · LENDER_HANDOFF | PASS |  |
