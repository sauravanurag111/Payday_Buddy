# Eval results — 2026-11-28T08:32Z

**Pass rate: 1/9 (11%)** · hold-back cases: 0/1

| ID | Type | Expected | Actual | Result | Why |
|---|---|---|---|---|---|
| I01 | interview P1 | AT_RISK · push=true · credit=false · LARGE_SPEND_TRIGGER | AT_RISK · push=false · credit=false | FAIL | push false ≠ true; missing flag LARGE_SPEND_TRIGGER |
| I02 | interview P1 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | FAIL | card missing "Safe to spend" |
| I03 | interview P5 · holdback | UNSURE · push=false · credit=false · OFF_LEDGER_DUES | SAFE · push=false · credit=false | FAIL | state SAFE ≠ UNSURE; missing flag OFF_LEDGER_DUES |
| I04 | interview P5 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | PASS |  |
| I05 | interview P5 | AT_RISK · push=false · credit=false · MANUAL_IOU | SAFE · push=false · credit=false | FAIL | state SAFE ≠ AT_RISK; missing flag MANUAL_IOU |
| I06 | interview P4 | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | FAIL | card missing "back on salary day" |
| I07 | interview P3 | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | FAIL | credit_collapsed false ≠ true |
| I08 | interview P2 | AT_RISK · push=false · credit=false · PRE_TRANSFER_CHECK | SAFE · push=false · credit=false | FAIL | state SAFE ≠ AT_RISK; missing flag PRE_TRANSFER_CHECK |
| I09 | interview P2 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | FAIL | card missing "Safe to spend" |
