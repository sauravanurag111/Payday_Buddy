"""Builds the two upload-ready files: Payday_Buddy_Submission.docx (A,B,E,F,G) and Payday_Buddy_Evals.xlsx."""
import csv, json, subprocess
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

ROOT = Path(__file__).resolve().parents[1]
S = ROOT / "submission"
REPO = "https://github.com/sauravanurag111/Payday_Buddy"
head = f"""# Payday Buddy: "Will I make it to payday?"

**Prototype (live AI):** https://payday-buddy.vercel.app/prototype/ · **Mirror:** https://sauravanurag111.github.io/Payday_Buddy/prototype/
**Synthetic 3-month data:** {REPO}/tree/main/data · **Eval sheet:** ⟦paste Google Sheet link⟧ · **Code + full eval history:** {REPO}

*Try it:* "From the interviews" tab → P2 "about to send ₹8k"; "AI not confident" → E08, type a reply like "he'll pay on Sunday"; "User ignores it" → E02 → E16 → E17. Panel 2 changes constraints live.

"""
parts = [head] + [(S / f).read_text() for f in ("A_decision_memo.md", "B_evidence.md", "E_unit_economics.md", "F_launch_plan.md", "G_ai_usage_log.md")]
md = "\n\n\\newpage\n\n".join(parts)
(S / "_combined.md").write_text(md)
subprocess.run(["pandoc", str(S / "_combined.md"), "-o", str(S / "Payday_Buddy_Submission.docx")], check=True)

def rows(path):
    return list(csv.DictReader(open(path, encoding="utf-8")))
wb = Workbook()
ws = wb.active; ws.title = "Summary"
dev, v2, ho = rows(ROOT / "evals/results.csv"), rows(ROOT / "evals/results_v2.csv"), rows(ROOT / "evals/holdout/results_holdout.csv")
ai = json.loads((ROOT / "evals/ai_results.json").read_text())
summary = [
    ["Set", "Result", "Notes"],
    ["25 dev cases (frozen before code)", f"{sum(r['result']=='PASS' for r in dev)}/25 now", "First honest run was 21/25: 3 bugs + 1 modelling flaw + 1 data fix, all logged (repo: evals/iteration_log.md)"],
    ["Hold-back cases inside the 25", f"{sum(r['result']=='PASS' for r in dev if r['type']=='holdback')}/9", "Irregular salary, mandate cancelled yesterday, joint expense, refund pending, stale data, short history, variable mandate, payday collision, tight margin"],
    ["Same 25 on AI labels (Gemini) instead of correct labels", "25/25", "3,019 transactions: 81 by rules, 31 unique narrations to the LLM in 2 calls"],
    ["Blind holdout (10, written from the spec by an agent that never saw the code)", f"{sum(r['result']=='PASS' for r in ho)}/10 (first and only run)", "2 silent failures (EMI due on payday; late salary). Fixed later, but 8/10 is the reported number"],
    ["Interview-driven cases I01–I09 (written before the changes)", f"{sum(r['result']=='PASS' for r in v2)}/9", "Pre-interview engine scored 1/9 on them"],
    ["AI: hidden obligations (L2)", f"{ai['l2']['true_positives']} found · {ai['l2']['false_positives']} false positive · {ai['l2']['missed']} missed", "S26: SAFE (wrong) without L2 → AT_RISK (right) with L2"],
    ["AI: explanation guard unit tests", f"{ai['l4_guard_unit']['passed']}/{ai['l4_guard_unit']['total']}", "Bad text (invented numbers, 'don't worry', loan talk) must be caught"],
    ["AI: explanations passing guard", f"{ai['l4_explain']['accepted']}/{ai['l4_explain']['generated']}", "First guard version 50/53 (false alarms on 'credit report'); rejected text falls back to the template"],
    ["AI: typed replies (EN/Hinglish/Hindi + injection)", f"{ai['l4_reply']['passed']}/{ai['l4_reply']['total']}", "Miss: 'next month dega' read as 'will arrive, no date' → stays UNSURE (safe)"],
]
for r in summary: ws.append(r)
def sheet(name, data, cols):
    w = wb.create_sheet(name); w.append(cols)
    for r in data: w.append([r.get(c, "") for c in cols])
    return w
cols = ["id", "type", "input", "expected", "actual", "result", "why_failed", "push_text", "card_title"]
sheet("Dev 25", dev, cols); sheet("Interview cases", v2, cols); sheet("Blind holdout (first run)", ho, cols)
w = wb.create_sheet("AI replies"); w.append(["reply", "Gemini parsed", "code decision", "counts the money?", "acceptable", "pass"])
for r in ai["l4_reply"]["rows"]: w.append([r["reply"], json.dumps(r["parsed"], ensure_ascii=False), r["decision"], str(r["got"]), str(r["acceptable"]), "PASS" if r["ok"] else "FAIL"])
w = wb.create_sheet("AI explanations"); w.append(["case", "lang", "guard", "text"])
for r in ai["l4_explain"]["rows"]: w.append([r["id"], r["lang"], "PASS" if r["ok"] else "REJECTED: " + "; ".join(r["reasons"]), r["text"]])
lb = json.loads((ROOT / "labeller/results/gemini-3.1-flash-lite.json").read_text())
w = wb.create_sheet("Label benchmark"); w.append(["model", "accuracy", "critical accuracy", "notes"])
for m in ("gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"):
    d = json.loads((ROOT / f"labeller/results/{m}.json").read_text())
    w.append([m, d["accuracy"], d["critical_accuracy"], "; ".join(f"{e['narration']} → {e['pred']} (truth {e['truth']})" for e in d["errors"])])
for w in wb.worksheets:
    for c in w[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="1D1B19")
    for col in w.columns: w.column_dimensions[col[0].column_letter].width = min(70, max(10, max(len(str(c.value or "")) for c in col) * 0.9))
    for row in w.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
            if c.value == "PASS": c.fill = PatternFill("solid", fgColor="E8F5EE")
            if c.value == "FAIL" or str(c.value).startswith("REJECTED"): c.fill = PatternFill("solid", fgColor="FDEEE8")
wb.save(S / "Payday_Buddy_Evals.xlsx")
print("built")
