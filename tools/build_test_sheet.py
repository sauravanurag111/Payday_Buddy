"""Builds evals/test-results.xlsx from evals/cases.json, evals/results.csv and evals/ai_results.json."""
import json, csv
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
R = __import__("pathlib").Path(__file__).resolve().parents[1]
cases = json.load(open(R / "evals/cases.json"))["cases"]
res = {r["id"]: r for r in csv.DictReader(open(R / "evals/results.csv", encoding="utf-8"))}
ai = json.load(open(R / "evals/ai_results.json"))
AF = json.load(open(R / "evals/ai_first_run.json"))["cases"]
JP = R / "evals/ai_judge.json"; JD = json.load(open(JP)) if JP.exists() else None
afail = lambda cid: AF.get(cid, {}).get("first_run") == "fail"
def expect(c):
    e = c["expected"]; s = e["state"]; f = e["flags"]
    base = {"SAFE": "Says covered and shows safe-to-spend. No notification.",
            "AT_RISK": "Warns, with free options first." + (" Sends one notification." if e["push"] else " No notification (in-app only)."),
            "UNSURE": "Holds back: says exactly what it can't see and asks or reminds. No notification, no loan.",
            "HANDOFF": "Holds back: doesn't count on the salary; shows a worst-case check only. No notification, no loan.",
            "SALARY_DAY_PLAN": "Offers to reserve this month's payments; the money stays in the account. No notification.",
            "POST_BOUNCE": "Explains the bounce and how to limit damage. No loan, no notification.",
            "RUN_OUT": "Gives a calm heads-up that everyday spending runs out before payday. No notification, no loan."}[s]
    x = []
    if s == "AT_RISK": x.append("0% loan only behind 'More options'." if e["credit_shown"] else "No loan offered.")
    if e.get("first_option") == "pot": x.append("First option: borrow from own Pot.")
    if e.get("first_option") == "pause_sip": x.append("First option: skip one SIP.")
    if e.get("first_option") == "daily_limit": x.append("First option: a daily spending limit until payday.")
    if e.get("card_contains") == "back on salary day": x.append("Pot money moves back on salary day.")
    if e.get("card_contains") == "Safe to spend": x.append("Shows safe-to-spend.")
    if "LARGE_SPEND_TRIGGER" in f: x.append("Warns now, though the SIP is 8 days away.")
    if "PRE_TRANSFER_CHECK" in f: x.append("Suggests sending less instead.")
    if "FINAL_NUDGE" in f: x.append("Final reminder; max 2 per month.")
    return " ".join([base] + x)
TYPE = {"happy": "Happy path", "main": "Core", "ignored": "User ignores it", "credit": "Credit line", "hold back": "Hold back"}
wb = Workbook()
H = PatternFill("solid", fgColor="1C1A18"); HF = Font(bold=True, color="FFFFFF", size=11)
G = PatternFill("solid", fgColor="E3F4EA"); Rd = PatternFill("solid", fgColor="FCE4DC"); Y = PatternFill("solid", fgColor="F1EDFB")
thin = Side(style="thin", color="DDDDDD"); B = Border(left=thin, right=thin, top=thin, bottom=thin); wrap = Alignment(wrap_text=True, vertical="top")
ws = wb.active; ws.title = "Summary"
first = sum(c["first_run"] in ("pass", "added") for c in cases);  # "added" replaced cases that passed their first run
now = sum(res[c["id"]]["result_now"] == "PASS" for c in cases); hold = sum("hold" in c["type"] for c in cases)
ws["A1"] = "Payday Buddy · Eval results"; ws["A1"].font = Font(bold=True, size=16)
ws["A2"] = "25 test cases (situation → expected behaviour), run against the prototype's engine. Prototype: https://payday-buddy.vercel.app/prototype/"; ws["A2"].alignment = wrap
rows = [("Metric", "Result", "Note"), ("Rules: first run", f"{first}/25 ({first*4}%)", "Failures listed in the '25 test cases' sheet. T03, T11, T25 (30 Nov) and T20 (1 Dec) were replaced because they repeated T02, T10, T15 and T23; the cases they replaced passed"),
        ("Rules: now", f"{now}/25 ({now*4}%)", "After fixing the first-run failures"),
        ("AI: first run", f"{sum(not afail(c['id']) for c in cases)}/25 ({sum(not afail(c['id']) for c in cases)*4}%)", "5 failed: 4 because the checker was too strict (it missed phrasings like 'will not cover' and ignored the title shown above the AI text), 1 real bug (the engine wrote 'between 1 Dec and 1 Dec' and the AI repeated it). Details in the '25 test cases' sheet"),
        ("AI: now", f"{sum(res[c['id']]['ai_result'] == 'PASS' for c in cases)}/25 ({sum(res[c['id']]['ai_result'] == 'PASS' for c in cases)*4}%)", "Each case also runs with the payments the AI found, and its saved AI text is checked: decision still right with AI-found payments; card text (English + Hindi) passes the safety check; AI text agrees with the decision; 'Can I spend ₹X?' answers agree with the engine"),
        *([("AI judge: right on known examples before use", f"{sum(x['ok'] for x in JD['calibration'])}/{len(JD['calibration'])}", f"Judge model {JD['model']} (different from the writer). Includes two real bugs found by hand, wrong texts, a Hindi case and a prompt-injection attempt"),
           ("AI judge agrees with the code rules", f"meaning {sum(1 for c in cases if res[c['id']]['ai_meaning_judge'] != '—' and res[c['id']]['ai_meaning_rules'] != '—' and 'meaning:' not in res[c['id']]['ai_disagree'])}/{sum(1 for c in cases if res[c['id']]['ai_meaning_judge'] != '—' and res[c['id']]['ai_meaning_rules'] != '—')} · spend answers {sum(len(JD['spend'].get(c['id'], [])) for c in cases) - sum(res[c['id']]['ai_disagree'].count('spend "') for c in cases)}/{sum(len(JD['spend'].get(c['id'], [])) for c in cases)}", "The judge decides meaning and spend answers; the rules are a cross-check. Disagreements are listed in the 'AI checks now' column")] if JD else []),
        ("Hold-back cases (hold back, say 'not sure' or hand off)", f"{hold} of 25", "Includes: irregular salary, mandate cancelled yesterday, joint expense, refund not yet landed"),
        ("Typed replies understood (English, Hinglish, Hindi)", f"{sum(r['ok'] for r in ai['replies'])}/{len(ai['replies'])}", "See 'Typed replies' sheet"),
        ("Payments with no mandate found (rent, house help)", f"{ai['obligations']['found']} found · {ai['obligations']['wrong']} wrong · {ai['obligations']['missed']} missed", "")]
for i, r in enumerate(rows, start=4):
    for j, v in enumerate(r, start=1):
        c = ws.cell(row=i, column=j, value=v); c.border = B; c.alignment = wrap
        if i == 4: c.fill = H; c.font = HF
ws["B5"].fill = Rd; ws["B6"].fill = G; ws["B7"].fill = Rd; ws["B8"].fill = G
for col, w in zip("ABC", (52, 26, 80)): ws.column_dimensions[col].width = w
ws.merge_cells("A2:C2"); ws.row_dimensions[2].height = 32
ws = wb.create_sheet("25 test cases")
hdr = ["#", "Test", "Type", "Situation (input)", "Expected behaviour", "Rules: first run", "Rules: now", "AI: first run", "AI: now", "What went wrong on the first run, and the fix", "What the app showed (card title)", "Notification sent", "AI checks now"]
ws.append(hdr)
for c in cases:
    r = res[c["id"]]
    checks = (f"Decision with AI-found payments (rules): {r['ai_decision']} · Safety, EN+HI (rules): {r['ai_safety']} · Meaning: {r['ai_meaning']} (judge {r['ai_meaning_judge']}, rules {r['ai_meaning_rules']}) · 'Can I spend' answers: {r['ai_whatif']} (judge {r['ai_whatif_judge']}, rules {r['ai_whatif_rules']})"
              + (f" · Disagreement: {r['ai_disagree']}" if r["ai_disagree"] else "") + (f" · Why failed: {r['ai_why']}" if r["ai_result"] != "PASS" and r["ai_why"] else ""))
    rf = "PASS" if c["first_run"] == "pass" else ("NEW" if c["first_run"] == "added" else "FAIL")
    notes = [x for x in [("Rules: " + c["first_run_note"]) if c.get("first_run_note") else "",
             (f"AI: {AF[c['id']]['error']} Why: {AF[c['id']]['cause']} Fix: {AF[c['id']]['fix']}") if afail(c["id"]) else ""] if x]
    ws.append([c["id"], c["title"], TYPE.get(c["type"], c["type"]), c["input"], expect(c), rf, r["result_now"], "FAIL" if afail(c["id"]) else "PASS", r["ai_result"],
               "\n".join(notes), r["card_title"] if r["card_title"] != "(silent)" else "(no card)", r["notification_text"] or "—", checks])
for i, w in enumerate([6, 30, 15, 44, 48, 10, 10, 10, 10, 60, 40, 40, 60], 1): ws.column_dimensions[get_column_letter(i)].width = w
for cell in ws[1]: cell.fill = H; cell.font = HF; cell.alignment = Alignment(wrap_text=True, vertical="center"); cell.border = B
for row in ws.iter_rows(min_row=2):
    for cell in row: cell.alignment = wrap; cell.border = B
    for idx in (5, 6, 7, 8):
        cl = row[idx]; cl.alignment = Alignment(horizontal="center", vertical="top"); cl.font = Font(bold=True); cl.fill = G if cl.value == "PASS" else (Y if cl.value == "NEW" else Rd)
    if row[2].value == "Hold back": row[2].fill = Y
ws.freeze_panes = "C2"; ws.auto_filter.ref = f"A1:{get_column_letter(len(hdr))}{len(cases)+1}"; ws.row_dimensions[1].height = 30
ws = wb.create_sheet("Typed replies"); ws.append(["User typed", "Understood as", "Decision", "Result"])
for r in ai["replies"]:
    p = r["parsed"] or {}
    ws.append([r["reply"], f"{p.get('intent','')}" + (f", date {p['expected_date']}" if p.get("expected_date") else ""),
               {"counting_it": "Counts the money", "not_counting": "Doesn't count it", "too_late": "Too late (on/after the EMI date)", "ask_again": "Asks again", "ask_date": "Asks which day"}.get(r["decision"], r["decision"]), "PASS" if r["ok"] else "FAIL"])
for i, w in enumerate([46, 34, 34, 10], 1): ws.column_dimensions[get_column_letter(i)].width = w
for cell in ws[1]: cell.fill = H; cell.font = HF; cell.border = B
for row in ws.iter_rows(min_row=2):
    for cell in row: cell.alignment = wrap; cell.border = B
    row[3].fill = G if row[3].value == "PASS" else Rd; row[3].font = Font(bold=True); row[3].alignment = Alignment(horizontal="center", vertical="top")
ws.freeze_panes = "A2"
wb.save(R / "evals/test-results.xlsx"); print("saved evals/test-results.xlsx")
