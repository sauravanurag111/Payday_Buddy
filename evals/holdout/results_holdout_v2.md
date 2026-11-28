# Eval results — 2026-11-28T10:44Z

**Pass rate: 10/10 (100%)** · hold-back cases: 4/4

| ID | Type | Expected | Actual | Result | Why |
|---|---|---|---|---|---|
| H01 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
| H02 | holdback | UNSURE · push=false · credit=false | UNSURE · push=false · credit=false · PAYDAY_COLLISION | PASS |  |
| H03 | holdback | UNSURE · push=false · credit=false | UNSURE · push=false · credit=false · SALARY_LATE | PASS |  |
| H04 | holdback | HANDOFF · push=false · credit=false | HANDOFF · push=false · credit=false · IRREGULAR_SALARY+WORST_CASE_COVERED | PASS |  |
| H05 | holdback | UNSURE · push=false · credit=false | UNSURE · push=false · credit=false · MANDATE_RECENTLY_CANCELLED | PASS |  |
| H06 | credit | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| H07 | core | AT_RISK · push=false · credit=false | AT_RISK · push=false · credit=false | PASS |  |
| H08 | happy | SAFE · push=false · credit=false · STALE_DATA | SAFE · push=false · credit=false · STALE_DATA | PASS |  |
| H09 | credit | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| H10 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
