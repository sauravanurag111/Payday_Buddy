"""Builds data for the blind holdout personas using the same generator, into evals/holdout/data/."""
import sys, json, csv
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "data"))
import generate as g
from personas_holdout import HOLDOUT_PERSONAS
cases = json.loads((HERE / "cases_holdout.json").read_text())["cases"]
for c in cases:
    g.END_FOR[c["scenario"]] = max(g.END_FOR.get(c["scenario"], c["as_of"]), c["as_of"])
g.PERSONAS = HOLDOUT_PERSONAS
g.OUT = HERE / "data"; g.OUT.mkdir(exist_ok=True)
def main():
    all_txn, all_mand, all_pers = [], [], []
    for pid, p in g.PERSONAS.items():
        txns, opening, calib = g.build(pid, p)
        for i, t in enumerate(txns):
            all_txn.append(dict(txn_id=f"{pid}-{i:04d}", persona_id=pid, date=t["date"].isoformat(), direction=t["direction"], amount=t["amount"], narration=t["narration"], category=t["category"], mandate_id=t["mandate_id"], status=t["status"], balance_after=t["balance_after"], note=t["note"]))
        for mn in p["mandates"]:
            all_mand.append(dict(mandate_id=f"M_{pid}_{mn['id']}", persona_id=pid, merchant=mn["merchant"], type=mn["type"], amount_type=mn["amount_type"], amount=mn["amount"], frequency="monthly", day_of_month=mn["day"], status=mn.get("status", "active"), status_changed_on=mn.get("status_changed_on", ""), visible_to_jupiter=mn.get("visible", True)))
        all_pers.append(dict(persona_id=pid, label=p["label"], account_type=p["account_type"], data_freshness_hours=p["data_freshness_hours"], pot=p["pots"]["pot"], autogrow=p["pots"]["autogrow"], super_pot=p["pots"]["super_pot"], has_linked_account=p["has_linked_account"], jupiter_credit_days_ago=p["jupiter_credit_days_ago"] or "", opening_balance=round(opening, 2), calibration_spend=round(calib, 2), bounces=" ".join(t["date"].isoformat() for t in txns if t["status"] == "bounced")))
        print(pid, p["label"][:50], "calib", round(calib), "bounces", all_pers[-1]["bounces"])
    for name, rows in (("transactions.csv", all_txn), ("mandates.csv", all_mand), ("personas.csv", all_pers)):
        with open(g.OUT / name, "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
main()
