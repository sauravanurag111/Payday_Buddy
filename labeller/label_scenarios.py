"""
End-to-end L1: relabel EVERY scenario transaction with the real pipeline (rules → shared merchant cache → LLM),
write data_ai/ (same CSVs, category replaced), so the 25 eval cases can be re-run on AI labels instead of
ground truth. Ground truth stays in data/ for comparison.

Usage: python3 labeller/label_scenarios.py gemini-3.1-flash-lite
"""
import csv, json, sys, re
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from label import gemini, SYSTEM, SCHEMA

ROOT = Path(__file__).resolve().parents[1]
SRC, DST = ROOT / "data", ROOT / "data_ai"
# LLM label -> category the engine understands
TO_ENGINE = {"transfer_self_in": "transfer_self", "transfer_self_out": "transfer_self", "utility_bill": "bills_misc", "gift_in": "p2p_in",
             "informal_loan_in": "p2p_in", "other_income": "other_income", "unknown": "unknown"}


def rule(t, mandates):
    """Deterministic step: only things that need no judgement."""
    if t["mandate_id"] and t["mandate_id"] in mandates:
        return mandates[t["mandate_id"]].lower().replace("card_bill", "card_bill")
    if t["narration"].startswith("NACH RTN CHG"):
        return "bank_charge"
    return None


def key_of(narr):
    # shared merchant cache key: strip order numbers / RRNs so the same merchant hits the cache
    return re.sub(r"\d{3,}", "#", narr).strip().upper()


def main(model):
    txns = list(csv.DictReader(open(SRC / "transactions.csv")))
    mand = {m["mandate_id"]: m["type"] for m in csv.DictReader(open(SRC / "mandates.csv"))}
    by_key = defaultdict(list)
    ruled = 0
    for t in txns:
        r = rule(t, mand)
        if r:
            t["_label"] = r; ruled += 1
        else:
            by_key[(key_of(t["narration"]), t["direction"])].append(t)
    # context per cache key, computed by code (what a real pipeline knows): how often, which days, amounts
    items = []
    for i, ((k, direction), group) in enumerate(by_key.items()):
        days = sorted({int(g["date"][8:]) for g in group})
        months = len({g["date"][:7] for g in group})
        amts = sorted({round(float(g["amount"])) for g in group})
        ctx = f"Seen {len(group)} times across {months} month(s) for this user group; days of month {days[:6]}; amounts {amts[:5]}."
        items.append(dict(id=f"K{i:03d}", narration=group[0]["narration"], direction=direction, amount=amts[len(amts) // 2], context=ctx, _key=(k, direction)))
    usage = dict(input=0, output=0, thinking=0, calls=0)
    labels = {}
    for i in range(0, len(items), 30):
        chunk = items[i:i + 30]
        rows = "\n".join(json.dumps({k: c[k] for k in ("id", "narration", "direction", "amount", "context")}, ensure_ascii=False) for c in chunk)
        text, u = gemini(model, SYSTEM, "Label these rows. Return one object per id.\n" + rows, SCHEMA)
        for k in ("input", "output", "thinking"): usage[k] += u[k]
        usage["calls"] += 1
        for p in json.loads(text): labels[p["id"]] = p
    keymap = {c["_key"]: labels.get(c["id"], {"label": "unknown"})["label"] for c in items}
    DST.mkdir(exist_ok=True)
    agree, total, diffs = 0, 0, defaultdict(int)
    for t in txns:
        lab = t.pop("_label", None) or keymap[(key_of(t["narration"]), t["direction"])]
        eng = TO_ENGINE.get(lab, lab)
        total += 1
        if eng == t["category"]: agree += 1
        else: diffs[(t["category"], eng)] += 1
        t["category"] = eng
    with open(DST / "transactions.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(txns[0].keys())); w.writeheader(); w.writerows(txns)
    for name in ("mandates.csv", "personas.csv"):
        (DST / name).write_text((SRC / name).read_text())
    report = dict(model=model, transactions=total, by_rules=ruled, unique_keys_sent_to_llm=len(items), llm_calls=usage["calls"], usage=usage,
                  agreement_with_ground_truth=round(agree / total, 4),
                  disagreements=sorted([dict(truth=a, ai=b, count=c) for (a, b), c in diffs.items()], key=lambda x: -x["count"]))
    (ROOT / "labeller" / "results" / f"scenarios_{model}.json").write_text(json.dumps(report, indent=1))
    print(json.dumps({k: v for k, v in report.items() if k != "disagreements"}, indent=1))
    for d in report["disagreements"][:20]: print("  ", d)


if __name__ == "__main__":
    main(sys.argv[1])
