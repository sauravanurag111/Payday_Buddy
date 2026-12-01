"""
Synthetic 3-month transaction history for Payday Buddy.

- Fixed random seed per persona, so every rerun produces the same CSVs.
- Balances are simulated, not typed in. A mandate debit that the balance
  can't cover BOUNCES automatically (bank charge ₹295; the user pays the EMI
  manually on the 3rd of the next month, plus a ₹500 lender fee).
- Each persona is built backwards from one or more eval cases (evals/cases.json).
- A calibration debit (festive / one-off) puts the balance on target_date at
  target_balance, so the eval scenario is exactly what the case describes.

Run: python3 data/generate.py   ->  data/*.csv and prototype/data.js
"""
import csv, json, random, calendar
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parent
HIST_START = date(2026, 8, 28)
DEFAULT_END = date(2026, 11, 30)
BANK_BOUNCE_CHG = 295   # ₹250 + 18% GST
LENDER_BOUNCE_FEE = 500

MERCHANTS = [  # (narration, category, typical amount)
    ("UPI/SWIGGY/order", "food", 320), ("UPI/ZOMATO/order", "food", 290),
    ("UPI/BLINKIT/grocery", "groceries", 410), ("UPI/ZEPTO/grocery", "groceries", 360),
    ("UPI/RAJU KIRANA STORE/", "groceries", 180), ("UPI/UBER INDIA/ride", "transport", 230),
    ("UPI/OLA/ride", "transport", 210), ("UPI/BMRCL METRO/", "transport", 60),
    ("UPI/HP PETROL PUMP/", "fuel", 500), ("UPI/AMAZON PAY/", "shopping", 650),
    ("UPI/CHAI POINT/", "food", 90), ("UPI/PVR CINEMAS/", "entertainment", 450),
]
CALIB_MERCHANTS = [("UPI/AMAZON/DIWALI SALE", "shopping"), ("UPI/MYNTRA/", "shopping"),
                   ("UPI/TANISHQ/", "shopping"), ("UPI/CROMA/", "shopping")]


def d(s):
    return date.fromisoformat(s)


def month_days(start, end):
    """Yield (year, month) pairs overlapping [start, end]."""
    y, m = start.year, start.month
    while date(y, m, 1) <= end:
        yield y, m
        m += 1
        if m == 13:
            y, m = y + 1, 1


def clamp_day(y, m, day):
    return date(y, m, min(day, calendar.monthrange(y, m)[1]))


# --------------------------------------------------------------------------
# Personas. Every field is used by the engine or explained in the README.
# --------------------------------------------------------------------------
BASE = dict(salary_amount=42000, salary_day=1, account_type="salary", spend_per_day=300,
            rent=None, pots={"pot": 0, "liquid_fund": 0, "jewels": 0, "super_pot": 0}, has_linked_account=False,
            jupiter_credit_days_ago=None, data_freshness_hours=2, mandates=[], events=[],
            fixed_days={}, bills=[], calib_date="2026-11-08", hist_start=None, salary_credits=None,
            employer="ACMETECH PVT LTD", surplus=1500)


def P(**kw):
    p = json.loads(json.dumps(BASE))
    p.update(kw)
    return p


EMI_BIKE = dict(id="BIKE", merchant="HDFC BANK TWO WHEELER LOAN", type="EMI", amount_type="fixed", amount=3200, day=29)
EMI_PHONE = dict(id="IPHONE", merchant="BAJAJ FINANCE IPHONE EMI", type="EMI", amount_type="fixed", amount=4999, day=29)
SIP = dict(id="SIP", merchant="GROWW MF SIP", type="SIP", amount_type="fixed", amount=1000, day=28)

PERSONAS = {
 "S01": P(name="Arjun", city="Pune", bills=[("BBPS/MSEDCL ELECTRICITY", 27, [1180, 1420, 1310, 1265]), ("UPI/ACT FIBERNET", 12, [943])], label="Stable, comfortable", mandates=[EMI_BIKE], target=("2026-11-24", 14800), rent=("UPI/landlord.sharma@okicici/rent", 12000, 3)),
 "S02": P(name="Vikram", city="Bengaluru", salary_amount=32000, label="Core shortfall (P4-like: rent drains account)", mandates=[EMI_BIKE], pots={"pot": 3000, "liquid_fund": 0, "jewels": 0, "super_pot": 0},
          spend_per_day=250, rent=("UPI/landlord.reddy@oksbi/rent", 14000, 3), target=("2026-11-24", 4100),
          fixed_days={"2026-11-25": 260, "2026-11-26": 240, "2026-11-27": 270, "2026-11-28": 250, "2026-11-29": 230, "2026-11-30": 210}),
 "S03": P(name="Sneha", city="Hyderabad", salary_amount=38000, label="Shortfall, SIP + iPhone EMI, no Pot, credit-eligible", mandates=[EMI_PHONE, SIP], spend_per_day=200,
          rent=("UPI/pg.owner@ybl/rent", 9000, 3), target=("2026-11-24", 3500)),
 "S04": P(name="Rohan", city="Hyderabad", salary_amount=38000, label="Same as S03 but took Mini Loan 20 days ago", mandates=[EMI_PHONE, SIP], spend_per_day=200, jupiter_credit_days_ago=20,
          rent=("UPI/pg.owner@ybl/rent", 9000, 3), target=("2026-11-24", 3500),
          events=[("2026-11-04", "credit", 5000, "JUPITER MINI LOAN DISB/AMICA FINANCE", "loan_disbursal", "")]),
 "S05": P(name="Imran", city="Lucknow", label="Recurring deficit (bounced 2 cycles)", salary_amount=30000, mandates=[EMI_BIKE], spend_per_day=400,
          rent=("UPI/landlord.khan@okaxis/rent", 12000, 3), target=("2026-11-24", 3000), calib_mode="opening", surplus=-150),
 "S06": P(name="Meera", city="Kochi", label="Irregular salary (contract)", salary_credits=[("2026-09-03", 38000), ("2026-10-09", 51000), ("2026-11-16", 29000)],
          employer="BRIGHTWORK CONSULTING", mandates=[EMI_BIKE], target=("2026-11-24", 6000)),
 "S07": P(name="Karan", city="Noida", salary_amount=65000, label="Mandate cancelled yesterday", mandates=[EMI_BIKE, dict(id="INS", merchant="ACKO HEALTH INSURANCE", type="insurance",
          amount_type="fixed", amount=2499, day=27, status="cancelled", status_changed_on="2026-11-23")],
          spend_per_day=250, target=("2026-11-24", 6600)),
 "S08": P(name="Ankit", city="Bengaluru", salary_amount=35000, label="Joint expense, reimbursement pending", mandates=[EMI_BIKE], spend_per_day=200, target=("2026-11-24", 3100),
          events=[(f"2026-{m:02d}-21", "debit", 12000, "UPI/BESCOM+SOCIETY MAINT/split w rahul", "shared_expense", "shared with roommate") for m in (9, 10, 11)]
                 + [(f"2026-{m:02d}-23", "credit", 6000, "UPI/rahul.verma@okhdfc/bills share", "reimbursement", "") for m in (9, 10)],
          calib_date="2026-11-10"),
 "S09": P(name="Pooja", city="Indore", salary_amount=28000, label="Refund pending, needed", mandates=[EMI_BIKE], spend_per_day=100, target=("2026-11-24", 3800),
          events=[("2026-11-20", "credit", 2500, "REFUND/AMAZON/ORDER 408-77", "refund", "pending")]),
 "S10": P(name="Neha", city="Mumbai", salary_amount=72000, label="Refund pending, not needed", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 9000),
          events=[("2026-11-21", "credit", 1800, "REFUND/MYNTRA/RETURN 55821", "refund", "pending")]),
 "S11": P(name="Rahul", city="Jaipur", salary_amount=34000, label="Stale data (AA sync 50h old)", mandates=[EMI_BIKE], spend_per_day=250, data_freshness_hours=50, target=("2026-11-24", 3600)),
 "S12": P(name="Aditi", city="Mumbai", salary_amount=210000, label="Mandate not in list, seen in history", spend_per_day=250, target=("2026-11-24", 3200),
          mandates=[dict(id="BAJAJ", merchant="NACH/BAJAJ FIN LTD/EMI", type="EMI", amount_type="fixed", amount=2750, day=28, visible=False)]),
 "S13": P(name="Dev", city="Chennai", label="New user, one salary credit", hist_start="2026-10-15", salary_credits=[("2026-11-01", 42000)],
          mandates=[EMI_BIKE], target=("2026-11-24", 5000), opening=8000),
 "S14": P(name="Farhan", city="Bengaluru", salary_amount=140000, label="Variable card AutoPay", spend_per_day=250, target=("2026-11-24", 9000),
          mandates=[dict(id="CARD", merchant="AXIS CC AUTOPAY", type="card_bill", amount_type="variable_max", amount=15000, day=27,
                         history_amounts=[6000, 7500, 5800])]),
 "S15": P(name="Suresh", city="Ahmedabad", label="Salary near month end, EMI on the 1st", salary_credits=[("2026-08-31", 80000), ("2026-09-30", 80000), ("2026-11-02", 80000)],
          mandates=[dict(id="CAR", merchant="TATA CAPITAL CAR LOAN", type="EMI", amount_type="fixed", amount=3500, day=1)],
          target=("2026-11-26", 2000), calib_date="2026-11-12"),
 "S19": P(name="Ritika", city="Gurugram", bills=[("BBPS/DHBVN ELECTRICITY", 20, [1650, 1890, 1720, 1560]), ("UPI/AIRTEL POSTPAID", 8, [599])], salary_amount=90000, label="Salary day (lever B)", mandates=[dict(SIP, amount=2000, day=10), dict(EMI_BIKE, amount=4000, day=28)],
          target=("2026-10-31", 3000), calib_date="2026-10-20", pots={"pot": 0, "liquid_fund": 0, "jewels": 0, "super_pot": 0}),
 "S20": P(name="Siddharth", city="Bengaluru", salary_amount=240000, label="Acted on warning (moved Pot money)", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 4000),
          pots={"pot": 0, "liquid_fund": 0, "jewels": 0, "super_pot": 0},
          events=[("2026-11-25", "credit", 3000, "POT WITHDRAWAL/Emergency Pot", "transfer_self", "")]),
 "S21": P(name="Tanvi", city="Pune", salary_amount=55000, label="Tight margin", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 4850)),
 "S22": P(name="Nikhil", city="Delhi", salary_amount=125000, label="All payments done; money runs out before payday", mandates=[dict(EMI_BIKE, day=5), dict(SIP, day=10)], spend_per_day=250,
          target=("2026-11-24", 900), calib_date="2026-11-15", pots={"pot": 1500, "liquid_fund": 0, "jewels": 0, "super_pot": 0}),
 "S23": P(name="Ayesha", city="Kolkata", salary_amount=36000, label="Short, money in a liquid fund and Jewels", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 2700),
          pots={"pot": 0, "liquid_fund": 8000, "jewels": 400, "super_pot": 0}),
 "S24": P(name="Manoj", city="Patna", salary_amount=31000, label="Short, recent loan from another app", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 3000),
          events=[("2026-10-30", "credit", 10000, "IMPS/KREDITBEE/LOAN DISB", "loan_disbursal", "")]),
 "S26": P(name="Kavya", city="Bengaluru", salary_amount=40000, label="House-help salary by plain UPI before the EMI (L2)", mandates=[EMI_BIKE], spend_per_day=250, target=("2026-11-24", 9000),
          events=[(f"2026-{m:02d}-28", "debit", 5000, "UPI/sunita.bai@ybl/salary", "household_staff", "") for m in (8, 9, 10)], calib_date="2026-11-10"),
 "S27": P(name="Kunal", city="Bengaluru", salary_amount=45000, label="Owes flatmate off-ledger (P5)", mandates=[dict(EMI_BIKE, day=27)], spend_per_day=250, target=("2026-11-25", 6000),
          events=[(f"2026-{m:02d}-02", "debit", 4500, "UPI/aditya.flat@okaxis/splitwise settle", "p2p_out", "") for m in (9, 10, 11)]
                 + [(f"2026-{m:02d}-{d:02d}", "debit", 600, "UPI/kunal.s@ybl/dinner split", "p2p_out", "") for m in (9, 10, 11) for d in (8, 15, 22)],
          calib_date="2026-11-12"),
 "S28": P(name="Shruti", city="Gurugram", salary_amount=85000, label="Big one-off purchase before SIPs (P1)", mandates=[dict(SIP, day=28), dict(SIP, id="SIP2", merchant="ZERODHA COIN SIP", amount=2000, day=30)],
          spend_per_day=300, target=("2026-11-21", 13000),
          events=[("2026-11-22", "debit", 9000, "UPI/IKEA INDIA/ergonomic chair", "shopping", "")]),
 "S29": P(name="Sourav", city="Bardhaman", salary_amount=40000, label="Lump transfers for home build + iPhone EMI (P2)", mandates=[dict(EMI_PHONE, day=28)], spend_per_day=200, target=("2026-11-23", 13000)),
 "S30": P(name="Harish", city="Nashik", label="EMI due on payday itself", salary_amount=48000,
          mandates=[dict(id="CAR", merchant="MAHINDRA FINANCE CAR LOAN", type="EMI", amount_type="fixed", amount=3500, day=1)],
          spend_per_day=250, target=("2026-11-26", 1800)),
 "S31": P(name="Divya", city="Coimbatore", label="Salary late (due on a Saturday)", salary_credits=[("2026-08-21", 42000), ("2026-09-21", 42000), ("2026-10-21", 42000)],
          mandates=[dict(EMI_BIKE, day=26)], spend_per_day=250, target=("2026-11-24", 1500)),
 "S32": P(name="Arnav", city="Bhopal", label="SIP paused 2 days ago", salary_amount=58000,
          mandates=[EMI_BIKE, dict(SIP, amount=2500, day=27, status="paused", status_changed_on="2026-11-22")],
          spend_per_day=250, target=("2026-11-24", 6600)),
 "S33": P(name="Farhan", city="Indore", label="Irregular salary, worst case not covered", salary_credits=[("2026-09-05", 34000), ("2026-10-12", 47000), ("2026-11-18", 26000)],
          employer="PIXELCRAFT STUDIO", mandates=[EMI_BIKE], target=("2026-11-24", 2500), pots={"pot": 1500, "liquid_fund": 0, "jewels": 0, "super_pot": 0}),
 "S25": P(name="Prakash", city="Chennai", salary_amount=160000, label="Big gap, not a salary account", account_type="regular", mandates=[dict(EMI_BIKE, merchant="SBI HOME LOAN EMI", amount=9000)],
          spend_per_day=250, target=("2026-11-24", 3500), pots={"pot": 1000, "liquid_fund": 0, "jewels": 0, "super_pot": 0}, opening=16000),
}

# The furthest "today" any eval case uses for each persona (history stops there).
CASES = json.loads((OUT.parent / "evals" / "cases.json").read_text())["cases"]
END_FOR = {}
for c in CASES:
    END_FOR[c["scenario"]] = max(END_FOR.get(c["scenario"], c["as_of"]), c["as_of"])


def simulate(pid, p, opening, calib_amount):
    rng = random.Random(f"payday-{pid}")
    start = d(p["hist_start"]) if p["hist_start"] else HIST_START
    end = d(END_FOR.get(pid, "2026-11-30"))
    raw = []  # (date, order, dict) — order: credits first within a day, then mandates, then spends

    def add(dt, direction, amount, narration, category, note="", mandate_id="", status="success", order=5):
        if start <= dt <= end:
            raw.append((dt, order, dict(date=dt, direction=direction, amount=round(amount, 2), narration=narration,
                                        category=category, note=note, mandate_id=mandate_id, status=status)))

    # salary
    credits = p["salary_credits"] or [(clamp_day(y, m, p["salary_day"]).isoformat(), p["salary_amount"]) for y, m in month_days(start, end)]
    for ds, amt in credits:
        add(d(ds), "credit", amt, f"NEFT/{p['employer']}/SALARY", "salary", order=0)
    # rent (recurring P2P to the same payee)
    if p["rent"]:
        narr, amt, day = p["rent"]
        for y, m in month_days(start, end):
            add(clamp_day(y, m, day), "debit", amt, narr, "rent", order=3)
    # money sent home / to family on the 5th: sized so the month nets to ~`surplus`
    # (keeps balances realistic: most salaried users spend most of their salary)
    sal = (sum(a for _, a in p["salary_credits"]) / len(p["salary_credits"])) if p["salary_credits"] else p["salary_amount"]
    if True:
        fixed = (p["rent"][1] if p["rent"] else 0) + sum(mn["amount"] if mn["amount_type"] == "fixed" else 6500 for mn in p["mandates"])
        fam = sal - fixed - p["spend_per_day"] * 30.4 * 1.16 - p["surplus"]  # 1.16: busier weekends + post-salary spike
        if fam > 500:
            # How the rest of the salary leaves, by income band (all early in the cycle, all non-discretionary)
            if sal >= 80000:
                split = [(0.45, "UPI/CRED.club@axisb/CREDIT CARD BILL", "card_bill"), (0.30, "UPI/ZERODHA BROKING/fund transfer", "invest_out"),
                         (0.25, "UPI/maa.home@okaxis/ghar ke liye", "family_transfer")]
            else:
                split = [(1.0, "UPI/maa.home@okaxis/ghar ke liye", "family_transfer")]
            for ds, _ in credits:
                for k, (share_, narr, cat) in enumerate(split):
                    add(d(ds) + timedelta(days=3 + k), "debit", round(fam * share_, -2), narr, cat, order=3)
    # mandates (bounces resolved during the balance pass)
    for mn in p["mandates"]:
        hist = list(mn.get("history_amounts", []))
        for y, m in month_days(start, end):
            dt = clamp_day(y, m, mn["day"])
            if mn.get("status") == "cancelled" and dt >= d(mn["status_changed_on"]):
                continue
            amt = hist.pop(0) if hist else mn["amount"]
            chan = "NACH" if mn["type"] in ("EMI", "insurance") else "UPI_AUTOPAY"
            add(dt, "debit", amt, f"{chan}/{mn['merchant']}", mn["type"].lower(), mandate_id=f"M_{pid}_{mn['id']}", order=1)
    # small monthly bills paid by BBPS/UPI, no mandate
    for narr, day_, amts in p.get("bills", []):
        for i, (y, m) in enumerate(month_days(start, end)):
            add(clamp_day(y, m, day_), "debit", amts[i % len(amts)], narr, "bills_misc", order=4)
    # one-off events
    for ds, direction, amt, narr, cat, note in p["events"]:
        status = "pending" if note == "pending" else "success"
        add(d(ds), direction, amt, narr, cat, note="" if note == "pending" else note, status=status, order=0 if direction == "credit" else 4)
    # calibration (festive / one-off spend)
    if calib_amount > 0:
        cd = d(p["calib_date"])
        parts = max(1, int(calib_amount // 2500) + 1)
        for i in range(parts):
            narr, cat = CALIB_MERCHANTS[i % len(CALIB_MERCHANTS)]
            add(cd + timedelta(days=i % 2), "debit", calib_amount / parts, narr, cat, note="festive", order=4)
    # daily discretionary spend
    day = start
    while day <= end:
        fixed = p["fixed_days"].get(day.isoformat())
        if fixed is not None:
            add(day, "debit", fixed, "UPI/SWIGGY/order", "food", order=6)
        else:
            base = p["spend_per_day"] * (1.3 if day.weekday() >= 5 else 1.0)
            if any(0 <= (day - d(ds)).days <= 3 for ds, _ in credits):
                base *= 1.6  # people spend more right after salary
            budget = max(0, rng.gauss(base, base * 0.45))
            while budget > 40:
                narr, cat, typ = rng.choice(MERCHANTS)
                amt = min(budget, max(40, rng.gauss(typ, typ * 0.3)))
                add(day, "debit", round(amt), narr, cat, order=6)
                budget -= amt
        day += timedelta(days=1)

    # Single balance pass in date order. A mandate the balance can't cover bounces
    # (bank charge now; manual EMI + lender fee on the 3rd of next month). A UPI
    # spend the balance can't cover is declined, so it never appears and the
    # balance never goes negative.
    import heapq
    heap = [(dt, order, i, t) for i, (dt, order, t) in enumerate(raw)]
    heapq.heapify(heap)
    seq = len(heap)
    bal, out = opening, []
    while heap:
        dt, order, _, t = heapq.heappop(heap)
        t = dict(t)
        if t["status"] == "pending":
            t["balance_after"] = round(bal, 2); out.append(t); continue
        if t["direction"] == "credit":
            bal += t["amount"]
        elif bal < t["amount"]:
            if not t["mandate_id"]:
                continue  # declined UPI spend
            t["status"] = "bounced"; t["balance_after"] = round(bal, 2); out.append(t)
            chg = min(BANK_BOUNCE_CHG, max(bal, 0))
            bal -= chg
            out.append(dict(date=dt, direction="debit", amount=chg, narration="NACH RTN CHG INCL GST", category="bank_charge",
                            note="", mandate_id="", status="success", balance_after=round(bal, 2)))
            pay_day = clamp_day(dt.year + (dt.month == 12), dt.month % 12 + 1, 3)
            if pay_day <= end:
                seq += 1
                heapq.heappush(heap, (pay_day, 2, seq, dict(date=pay_day, direction="debit", amount=t["amount"] + LENDER_BOUNCE_FEE,
                               narration=f"UPI/{t['narration'].split('/', 1)[1]}/MANUAL EMI+BOUNCE FEE", category="emi",
                               note="manual repayment after bounce", mandate_id="", status="success")))
            continue
        else:
            bal -= t["amount"]
        t["balance_after"] = round(bal, 2)
        out.append(t)
    return out


def sal_of(p):
    return (sum(a for _, a in p["salary_credits"]) / len(p["salary_credits"])) if p["salary_credits"] else p["salary_amount"]


def balance_on(txns, day, opening):
    b = opening
    for t in txns:
        if t["date"] <= day:
            b = t["balance_after"]
    return b


def build(pid, p):
    opening = p.get("opening", 9000)
    tdate, tbal = d(p["target"][0]), p["target"][1]
    calib = 0.0
    for _ in range(12):
        txns = simulate(pid, p, opening, calib)
        diff = balance_on(txns, tdate, opening) - tbal
        if abs(diff) < 1:
            break
        if p.get("calib_mode") == "opening":
            opening -= diff
        elif calib + diff >= 0:
            calib += diff
        else:
            opening -= diff + calib; calib = 0
    return txns, opening, calib


def main():
    all_txn, all_mand, all_pers = [], [], []
    for pid, p in PERSONAS.items():
        txns, opening, calib = build(pid, p)
        for i, t in enumerate(txns):
            all_txn.append(dict(txn_id=f"{pid}-{i:04d}", persona_id=pid, date=t["date"].isoformat(), direction=t["direction"],
                                amount=t["amount"], narration=t["narration"], category=t["category"], mandate_id=t["mandate_id"],
                                status=t["status"], balance_after=t["balance_after"], note=t["note"]))
        for mn in p["mandates"]:
            all_mand.append(dict(mandate_id=f"M_{pid}_{mn['id']}", persona_id=pid, merchant=mn["merchant"], type=mn["type"],
                                 amount_type=mn["amount_type"], amount=mn["amount"], frequency="monthly", day_of_month=mn["day"],
                                 status=mn.get("status", "active"), status_changed_on=mn.get("status_changed_on", ""),
                                 visible_to_jupiter=mn.get("visible", True)))
        bounces = [t["date"].isoformat() for t in txns if t["status"] == "bounced"]
        band = "< ₹50k" if sal_of(p) < 50000 else "₹50k–1L" if sal_of(p) < 100000 else "₹1L–2L" if sal_of(p) < 200000 else "₹2L+"
        all_pers.append(dict(persona_id=pid, label=p["label"], name=p.get("name", ""), city=p.get("city", ""), monthly_salary=round(sal_of(p)), income_band=band, account_type=p["account_type"], data_freshness_hours=p["data_freshness_hours"],
                             pot=p["pots"]["pot"], liquid_fund=p["pots"]["liquid_fund"], jewels_inr=p["pots"]["jewels"], super_pot=p["pots"]["super_pot"],
                             has_linked_account=p["has_linked_account"], jupiter_credit_days_ago=p["jupiter_credit_days_ago"] or "",
                             opening_balance=round(opening, 2), calibration_spend=round(calib, 2), bounces=" ".join(bounces)))
        print(f"{pid} {p['label'][:42]:42} txns={len(txns):4} opening={opening:9.0f} calib={calib:8.0f} bounces={bounces}")

    def write(name, rows):
        with open(OUT / name, "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader(); w.writerows(rows)
    write("transactions.csv", all_txn); write("mandates.csv", all_mand); write("personas.csv", all_pers)

    # Bundle for the browser prototype (no server needed)
    bundle = dict(personas=all_pers, mandates=all_mand, transactions=all_txn,
                  policy=json.loads((OUT.parent / "config" / "policy.json").read_text()), cases=CASES)
    (OUT.parent / "prototype").mkdir(exist_ok=True)
    (OUT.parent / "prototype" / "data.js").write_text("window.PAYDAY_DATA = " + json.dumps(bundle) + ";\n")


if __name__ == "__main__":
    main()
