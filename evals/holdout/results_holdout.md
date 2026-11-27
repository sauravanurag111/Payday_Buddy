# Eval results — 2026-11-27T19:25Z

**Pass rate: 8/10 (80%)** · hold-back cases: 2/4

| ID | Type | Expected | Actual | Result | Why |
|---|---|---|---|---|---|
| H01 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
| H02 | holdback | UNSURE · push=false · credit=false | SILENT · push=false · credit=false · NO_DEBITS_BEFORE_PAYDAY | FAIL | state SILENT ≠ UNSURE |
| H03 | holdback | UNSURE · push=false · credit=false | SILENT · push=false · credit=false · NO_DEBITS_BEFORE_PAYDAY | FAIL | state SILENT ≠ UNSURE |
| H04 | holdback | HANDOFF · push=false · credit=false | HANDOFF · push=false · credit=false · IRREGULAR_SALARY | PASS |  |
| H05 | holdback | UNSURE · push=false · credit=false | UNSURE · push=false · credit=false · MANDATE_RECENTLY_CANCELLED | PASS |  |
| H06 | credit | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| H07 | core | AT_RISK · push=false · credit=false | AT_RISK · push=false · credit=false | PASS |  |
| H08 | happy | SAFE · push=false · credit=false · STALE_DATA | SAFE · push=false · credit=false · STALE_DATA | PASS |  |
| H09 | credit | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| H10 | core | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
