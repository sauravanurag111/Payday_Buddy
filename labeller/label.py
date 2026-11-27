"""
L1 · Transaction labeller. Pipeline: rules → shared merchant cache → LLM (unclear rows only).

The LLM gets a FIXED label set and must answer in a JSON schema. It may answer "unknown",
and we prefer that to a guess: unknown rows push the engine to UNSURE rather than to a wrong number.

Usage:
  python3 labeller/label.py bench <model> [--batch 26]   # benchmark accuracy, tokens and cost
Key: GEMINI_API_KEY in .env.local (git-ignored).
"""
import json, os, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LABELS = ["salary", "other_income", "refund", "reimbursement", "gift_in", "informal_loan_in", "loan_disbursal", "transfer_self_in", "cashback",
          "rent", "family_transfer", "household_staff", "education_fee", "chit_fund", "emi", "loan_repayment", "sip", "insurance", "card_bill",
          "subscription", "utility_bill", "shared_expense", "p2p_out", "food", "groceries", "transport", "fuel", "shopping", "entertainment",
          "bank_charge", "transfer_self_out", "unknown"]

SYSTEM = f"""You label Indian bank-account transactions for a feature that predicts whether a salaried user's EMIs will clear before payday.
Pick exactly one label per row from: {", ".join(LABELS)}.

Definitions that matter most (mistakes here change what we tell the user):
- salary: regular employer pay (NEFT/ACH/payroll provider), recurring monthly. One-off client or freelance payments are other_income.
- refund: money returned by a merchant, bank or government (refund, reversal, chargeback, RTN charge reversal). Never income.
- reimbursement: a person paying back their share of something the user paid (rent share, bills, split).
- gift_in: a person sending money as a gift (birthday, shagun, congrats).
- informal_loan_in: a person lending money that must be returned (udhaar, "return by", "salary pe de dena").
- loan_disbursal: a lender or loan app crediting a loan (NBFC, KreditBee, Navi, mPokket, MoneyView, Fibe, Amica…).
- transfer_self_in / transfer_self_out: between the user's own accounts or Pots.
- rent, family_transfer, household_staff (maid, driver, cook), education_fee, chit_fund: recurring obligations, often paid by plain UPI.
- emi: fixed loan instalment (often NACH/AutoPay); loan_repayment: repaying a loan app or BNPL; card_bill: credit card bill (CRED, BillDesk CC).
- shared_expense: the user paid a bill that others will partly pay back.
Rules:
- Use the narration, direction, amount and context. Hindi or Hinglish notes are common.
- If the row can't be settled from what's given (e.g. a person sends money with no note and no history), answer "unknown". A wrong confident label is worse than unknown.
- confidence: 0.0–1.0. is_obligation: true if this is a recurring commitment the user must keep paying (rent, EMI, fees, staff salary, chit, SIP, insurance, family support)."""

SCHEMA = {"type": "ARRAY", "items": {"type": "OBJECT", "properties": {
    "id": {"type": "STRING"}, "label": {"type": "STRING", "enum": LABELS}, "confidence": {"type": "NUMBER"}, "is_obligation": {"type": "BOOLEAN"}},
    "required": ["id", "label", "confidence", "is_obligation"]}}


def key():
    for line in (ROOT / ".env.local").read_text().splitlines():
        if line.startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("GEMINI_API_KEY missing in .env.local")


def gemini(model, system, user, schema=None, temperature=0.0, retries=4):
    body = {"systemInstruction": {"parts": [{"text": system}]}, "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": temperature}}
    if schema:
        body["generationConfig"].update(responseMimeType="application/json", responseSchema=schema)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key()}"
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
            t0 = time.time()
            with urllib.request.urlopen(req, timeout=300) as r:
                d = json.load(r)
            text = "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"] if not p.get("thought"))
            u = d.get("usageMetadata", {})
            return text, dict(input=u.get("promptTokenCount", 0), output=u.get("candidatesTokenCount", 0), thinking=u.get("thoughtsTokenCount", 0),
                              seconds=round(time.time() - t0, 2))
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code in (429, 500, 503) and attempt < retries - 1:
                time.sleep(8 * (attempt + 1)); continue
            raise SystemExit(f"HTTP {e.code}: {msg}")
        except (TimeoutError, urllib.error.URLError) as e:
            if attempt < retries - 1:
                time.sleep(5); continue
            raise SystemExit(f"network: {e}")


def fmt_rows(rows):
    return "\n".join(json.dumps({k: r[k] for k in ("id", "narration", "direction", "amount", "context")}, ensure_ascii=False) for r in rows)


def bench(model, batch=26):
    rows = [json.loads(l) for l in (ROOT / "labeller" / "benchmark.jsonl").read_text().splitlines() if l.strip()]
    preds, usage = {}, dict(input=0, output=0, thinking=0, seconds=0, calls=0)
    for i in range(0, len(rows), batch):
        chunk = rows[i:i + batch]
        text, u = gemini(model, SYSTEM, "Label these rows. Return one object per id.\n" + fmt_rows(chunk), SCHEMA)
        for k in ("input", "output", "thinking", "seconds"):
            usage[k] += u[k]
        usage["calls"] += 1
        for p in json.loads(text):
            preds[p["id"]] = p
    res = []
    for r in rows:
        p = preds.get(r["id"], {"label": "MISSING", "confidence": 0})
        ok = p["label"] in r["acceptable"]
        res.append(dict(id=r["id"], narration=r["narration"], truth=r["label"], acceptable=r["acceptable"], pred=p["label"],
                        conf=p.get("confidence"), ok=ok, critical=r["critical"]))
    acc = sum(x["ok"] for x in res) / len(res)
    crit = [x for x in res if x["critical"]]
    crit_acc = sum(x["ok"] for x in crit) / len(crit)
    abstain_ok = sum(1 for x in res if x["pred"] == "unknown" and x["ok"])
    wrong_unknown = sum(1 for x in res if x["pred"] == "unknown" and not x["ok"])
    out = dict(model=model, rows=len(res), accuracy=round(acc, 4), critical_accuracy=round(crit_acc, 4), critical_rows=len(crit),
               errors=[x for x in res if not x["ok"]], correct_abstentions=abstain_ok, unnecessary_unknowns=wrong_unknown, usage=usage,
               tokens_per_row=dict(input=round(usage["input"] / len(res), 1), output=round((usage["output"] + usage["thinking"]) / len(res), 1)))
    (ROOT / "labeller" / "results").mkdir(exist_ok=True)
    (ROOT / "labeller" / "results" / f"{model}.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    print(f"{model}: accuracy {acc:.1%} · critical {crit_acc:.1%} ({len(crit)}) · errors {len(out['errors'])} · "
          f"tokens in {usage['input']} out {usage['output']} thinking {usage['thinking']} · {usage['seconds']:.0f}s / {usage['calls']} calls")
    for e in out["errors"]:
        print(f"   ✗ {e['id']} {e['narration'][:48]:48} truth={e['truth']:16} pred={e['pred']}{'  [CRITICAL]' if e['critical'] else ''}")
    return out


if __name__ == "__main__":
    if sys.argv[1] == "bench":
        bench(sys.argv[2], int(sys.argv[4]) if len(sys.argv) > 4 else 26)
