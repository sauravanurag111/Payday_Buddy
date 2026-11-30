"""Builds shareable files from the docs: out/Payday_Buddy.docx (brief, research, costs, launch, AI notes) and out/Payday_Buddy_Tests.xlsx.
Usage: python3 tools/build_docs.py   (needs pandoc and openpyxl)"""
import csv, json, subprocess
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "out"; OUT.mkdir(exist_ok=True)
REPO = "https://github.com/sauravanurag111/Payday_Buddy"
head = f"""# Payday Buddy

**Try the app:** https://payday-buddy.vercel.app/prototype/ (press ▶ Start the 2-minute tour) · **Tests:** ⟦Google Sheet link⟧ · **Made-up 3-month data:** {REPO}/tree/main/data · **Code:** {REPO}

"""
docs = ["product-brief.md", "user-research.md", "costs.md", "launch-plan.md", "building-with-ai.md"]
md = "\n\n\\newpage\n\n".join([head] + [(ROOT / "docs" / f).read_text() for f in docs])
(OUT / "_all.md").write_text(md)
subprocess.run(["pandoc", str(OUT / "_all.md"), "-o", str(OUT / "Payday_Buddy.docx")], check=True)
(OUT / "_all.md").unlink()

rows = list(csv.DictReader(open(ROOT / "evals/results.csv", encoding="utf-8")))
ai = json.loads((ROOT / "evals/ai_results.json").read_text())
wb = Workbook(); ws = wb.active; ws.title = "Summary"
first = sum(r["first_run"] == "pass" for r in rows); now = sum(r["result_now"] == "PASS" for r in rows)
o = ai.get("obligations", {}); check = ai.get("check", []); rep = ai.get("replies", []); cards = ai.get("cards", {}); ans = ai.get("answers", {})
for r in [["What", "Result", "Note"],
          ["25 test cases: first run", f"{first}/25 ({round(first * 4)}%)", "The 7 failures are listed in the next sheet with what went wrong"],
          ["25 test cases: now", f"{now}/25", "13 of them check that the app holds back when it isn't sure"],
          ["AI: finding payments with no mandate", f"{o.get('found')} found · {o.get('wrong')} wrong · {o.get('missed')} missed", f"House-help case: {o.get('without')} without AI → {o.get('with')} with AI"],
          ["AI: code check blocks bad sentences, allows good ones", f"{sum(c['should'] == c['did'] for c in check)}/{len(check)}", ""],
          ["AI: card text passing the code check", f"{cards.get('passed')}/{cards.get('total')}", "Blocked text is replaced by the reviewed text"],
          ["AI: answers passing the code check", f"{ans.get('passed')}/{ans.get('total')}", ""],
          ["AI: typed replies understood", f"{sum(r['ok'] for r in rep)}/{len(rep)}", "English, Hinglish, Hindi, plus one trick attempt"]]:
    ws.append(r)
w = wb.create_sheet("25 tests"); cols = ["id", "test", "type", "situation", "expected", "first_run", "first_run_note", "result_now", "notification_text", "card_title"]
w.append(cols)
for r in rows: w.append([r.get(c, "") for c in cols])
w = wb.create_sheet("AI replies"); w.append(["reply", "AI understood", "decision", "passed"])
for r in rep: w.append([r["reply"], json.dumps(r["parsed"], ensure_ascii=False), r["decision"], "PASS" if r["ok"] else "FAIL"])
w = wb.create_sheet("Label models"); w.append(["model", "right", "right on decision-critical rows", "mistakes"])
for m in ("gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"):
    d = json.loads((ROOT / f"labeller/results/{m}.json").read_text())
    w.append([m, d["accuracy"], d["critical_accuracy"], "; ".join(f"{e['narration']} → {e['pred']} (should be {e['truth']})" for e in d["errors"])])
for w in wb.worksheets:
    for c in w[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="1D1B19")
    for col in w.columns: w.column_dimensions[col[0].column_letter].width = min(70, max(10, max(len(str(c.value or "")) for c in col) * 0.9))
    for row in w.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
            if c.value in ("PASS", "pass"): c.fill = PatternFill("solid", fgColor="E8F5EE")
            if c.value in ("FAIL", "fail"): c.fill = PatternFill("solid", fgColor="FDEEE8")
wb.save(OUT / "Payday_Buddy_Tests.xlsx")
print("built out/Payday_Buddy.docx and out/Payday_Buddy_Tests.xlsx")
