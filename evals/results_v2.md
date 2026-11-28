# Eval results — 2026-11-28T08:34Z

**Pass rate: 9/9 (100%)** · hold-back cases: 1/1

| ID | Type | Expected | Actual | Result | Why |
|---|---|---|---|---|---|
| I01 | interview P1 | AT_RISK · push=true · credit=false · LARGE_SPEND_TRIGGER | AT_RISK · push=true · credit=false · LARGE_SPEND_TRIGGER | PASS |  |
| I02 | interview P1 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | PASS |  |
| I03 | interview P5 · holdback | UNSURE · push=false · credit=false · OFF_LEDGER_DUES | UNSURE · push=false · credit=false · OFF_LEDGER_DUES | PASS |  |
| I04 | interview P5 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | PASS |  |
| I05 | interview P5 | AT_RISK · push=false · credit=false · MANUAL_IOU | AT_RISK · push=false · credit=false · MANUAL_IOU+LENDER_HANDOFF | PASS |  |
| I06 | interview P4 | AT_RISK · push=true · credit=false | AT_RISK · push=true · credit=false | PASS |  |
| I07 | interview P3 | AT_RISK · push=true · credit=true | AT_RISK · push=true · credit=true | PASS |  |
| I08 | interview P2 | AT_RISK · push=false · credit=false · PRE_TRANSFER_CHECK | AT_RISK · push=false · credit=false · PRE_TRANSFER_CHECK+LENDER_HANDOFF | PASS |  |
| I09 | interview P2 | SAFE · push=false · credit=false | SAFE · push=false · credit=false | PASS |  |
