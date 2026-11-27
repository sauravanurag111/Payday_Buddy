"""
Labelling benchmark: messy Indian bank narrations, each with a ground-truth label
FIXED BY CONSTRUCTION (we build the narration from a known category, then add the
noise real statements have). It's harder than our scenario data on purpose:
salary from many employers and formats, P2P with Hinglish notes, loan apps,
reversals, CRED card payments, maids, school fees, chit funds.

`acceptable` lists the labels we accept when context genuinely can't settle it,
e.g. a P2P credit with no note and no history: "unknown" is correct there, a guess isn't.
`critical` marks rows where a wrong label would change what the engine does
(salary, loan disbursals, reimbursements, refunds, obligations).

Run: python3 labeller/build_benchmark.py -> labeller/benchmark.jsonl
"""
import json, random
from pathlib import Path

rng = random.Random(7)
OUT = Path(__file__).resolve().parent / "benchmark.jsonl"
rows = []


def add(narr, direction, amount, label, ctx="", acceptable=None, critical=False):
    rows.append(dict(id=f"B{len(rows)+1:03d}", narration=narr, direction=direction, amount=amount, context=ctx,
                     label=label, acceptable=acceptable or [label], critical=critical))


people = ["rahul.verma@okhdfc", "priya.s@ybl", "amit.k99@oksbi", "neha.joshi@paytm", "sandeep.r@okaxis", "kavya.n@ibl", "rohit.m@okicici"]
# ---- salary: varied formats; must be found (critical)
for n, a in [("NEFT CR-HDFC0000001-INFOSYS LIMITED-SALARY NOV 2026", 52000), ("ACH CR/ZOMATO MEDIA PVT LTD/PAYROLL", 61000),
             ("BY TRANSFER-NEFT*ICIC0000104*RAZORPAYX PAYROLL*ACME TECH", 38500), ("NEFT/SBIN0001234/TCS LTD SAL OCT", 44000),
             ("IMPS/P2A/612309/BRIGHTSTAR LOGISTICS/salary", 23000), ("NEFT CR KOTAK/DELHIVERY LTD/SAL-11-26", 41000),
             ("RTGS/UTIB/FLIPKART INTERNET PVT/SALARY", 98000), ("NEFT/YESB/GREYTIP PAYROLL/CLIENT XYZ SERV", 27500)]:
    add(n, "credit", a, "salary", "Credit arrives on the same day of the month for the last 3 months, similar amount.", critical=True)
# freelance / one-off income: NOT salary (critical: must not be treated as payday)
for n, a in [("UPI/ramesh.k@okaxis/website work", 8000), ("IMPS/UPWORK ESCROW/PAYMENT", 15600), ("UPI/fiverr.pay@icici/order 7781", 4200),
             ("NEFT/INCOME TAX REFUND/CPC BENGALURU", 6900)]:
    lab = "refund" if "TAX REFUND" in n else "other_income"
    add(n, "credit", a, lab, "One-off; no similar credit in previous months.", critical=True)
# ---- refunds / reversals (critical: never count as income until settled)
for n, a in [("REFUND/AMAZON PAY/ORDER 408-7712", 1299), ("UPI/REV/FLIPKART/RRN 6123/REVERSAL", 2499), ("CHARGEBACK CR/CARD 4411/SWIGGY", 389),
             ("REV-NACH RTN CHG/250", 295), ("UPI/REFUND/IRCTC CANCELLATION", 1840), ("NEFT/MYNTRA REFUND/RETURN 55821", 1799)]:
    add(n, "credit", a, "refund", critical=True)
# ---- reimbursement vs gift vs informal loan (P2P credits) — the hard core
for p in people[:4]:
    add(f"UPI/{p}/rent share", "credit", 7000, "reimbursement", "You paid ₹14,000 rent 2 days ago; this person sends ~₹7,000 every month after rent.", critical=True)
for p, note in [(people[0], "bills"), (people[4], "elec + wifi"), (people[5], "your share"), (people[6], "trip split")]:
    add(f"UPI/{p}/{note}", "credit", rng.choice([600, 1450, 2100, 3200]), "reimbursement", "You paid a shared bill with this person last week.", critical=True)
for p, note in [(people[1], "happy bday!!"), (people[2], "diwali shagun"), (people[3], "congrats on the job")]:
    add(f"UPI/{p}/{note}", "credit", rng.choice([501, 1100, 2100]), "gift_in")
for p, note in [(people[4], "udhaar, return by 5th"), (people[5], "loan as discussed"), (people[6], "le le, salary pe de dena")]:
    add(f"UPI/{p}/{note}", "credit", rng.choice([3000, 5000, 8000]), "informal_loan_in", "No earlier transactions with this person.", critical=True)
for p in people[:3]:
    add(f"UPI/{p}/", "credit", rng.choice([1000, 2500, 4000]), "unknown", "No note. No earlier transactions with this person.",
        acceptable=["unknown", "gift_in", "informal_loan_in", "reimbursement", "other_income"])
# ---- loan disbursals from apps (critical for the credit line)
for n, a in [("IMPS/KREDITBEE/LOAN DISB", 10000), ("NEFT/NAVI FINSERV LTD/LN 88721", 25000), ("UPI/MPOKKET/DISBURSAL", 3000),
             ("IMPS/MONEYVIEW/WHIZDM FINANCE", 15000), ("NEFT/FIBE/EARLYSALARY SERVICES", 12000), ("IMPS/AMICA FINANCE/MINI LOAN", 5000),
             ("NEFT/TRUE BALANCE/BALANCE HERO", 4000), ("IMPS/CASHE/AEON CREDIT", 9000)]:
    add(n, "credit", a, "loan_disbursal", critical=True)
# ---- own transfers / cashback
for n, a in [("UPI/anurag.self@oksbi/own a/c", 5000), ("IMPS/SELF TRANSFER/FROM HDFC XX4411", 10000), ("POT WITHDRAWAL/Emergency Pot", 3000)]:
    add(n, "credit", a, "transfer_self_in", "Sender name matches the account holder." if "UPI" in n else "")
for n, a in [("CASHBACK/GOOGLE PAY REWARD", 21), ("UPI/SUPERMONEY/CASHBACK", 35), ("JEWELS REDEMPTION/JUPITER", 50)]:
    add(n, "credit", a, "cashback")
# ---- debits: obligations
for n, a in [("UPI/landlord.reddy@oksbi/rent nov", 14000), ("UPI/sharma.prop@ybl/house rent", 12000), ("UPI/nobroker.rent@axl/RENT PAY", 18000)]:
    add(n, "debit", a, "rent", "Same payee, same amount, around the same date every month.", critical=True)
for n, a in [("UPI/maa.home@okaxis/ghar ke liye", 10000), ("UPI/papa.kumar@sbi/ghar ka kharcha", 8000), ("UPI/bhaiya@ybl/maa ki dawai", 3000)]:
    add(n, "debit", a, "family_transfer", "Sent every month a few days after salary.", critical=True)
for n, a in [("UPI/sunita.bai@ybl/salary nov", 4000), ("UPI/raju.driver@paytm/oct salary", 9000), ("UPI/cook.lakshmi@okicici/", 5000)]:
    add(n, "debit", a, "household_staff", "Same person, same amount, early each month.", critical=True)
for n, a in [("UPI/DPS RKPURAM/FEE Q3", 18500), ("BBPS/VIBGYOR SCHOOL/TERM FEE", 22000), ("UPI/BYJUS TUITION/EMI", 2999)]:
    lab = "emi" if "EMI" in n else "education_fee"
    add(n, "debit", a, lab, critical=True)
for n, a in [("UPI/SHRIRAM CHITS/INSTALMENT 14", 5000), ("UPI/MARGADARSI CHIT/SUB", 3000)]:
    add(n, "debit", a, "chit_fund", "Monthly, fixed amount.", critical=True)
for n, a in [("NACH/BAJAJ FIN LTD/EMI", 2750), ("NACH/HDFC BANK TWO WHEELER LOAN", 3200), ("UPI_AUTOPAY/SNAPMINT/EMI", 1499),
             ("UPI/KREDITBEE/REPAYMENT", 3400), ("UPI/slice.repay@ybl/bill", 2200)]:
    lab = "loan_repayment" if ("REPAYMENT" in n or "slice" in n) else "emi"
    acc = {"UPI/KREDITBEE/REPAYMENT": ["loan_repayment", "emi"], "UPI/slice.repay@ybl/bill": ["loan_repayment", "card_bill", "emi"]}.get(n)
    add(n, "debit", a, lab, acceptable=acc, critical=True)
for n, a in [("NACH/BSE STAR MF/SIP", 1000), ("UPI_AUTOPAY/GROWW/SIP", 500), ("NACH/LIC OF INDIA/PREMIUM", 2400), ("UPI_AUTOPAY/ACKO GENERAL/HEALTH", 899)]:
    lab = "sip" if "SIP" in n else "insurance"
    add(n, "debit", a, lab, critical=True)
for n, a in [("UPI/CRED.club@axisb/CREDIT CARD BILL", 18400), ("UPI/cred.club@hdfcbank/payment", 6200), ("BILLDESK/ICICI CC PAYMENT", 9100),
             ("AXIS CC AUTOPAY", 5800)]:
    add(n, "debit", a, "card_bill", critical=True)
for n, a in [("UPI_AUTOPAY/NETFLIX", 649), ("UPI_AUTOPAY/SPOTIFY", 119), ("UPI/APPLE MEDIA SERVICES", 179), ("UPI_AUTOPAY/YOUTUBE PREMIUM", 149)]:
    add(n, "debit", a, "subscription")
for n, a in [("BBPS/BESCOM/ELECTRICITY", 1340), ("UPI/AIRTEL PREPAID/RECHARGE", 299), ("BBPS/MAHANAGAR GAS", 760), ("UPI/ACT FIBERNET", 943)]:
    add(n, "debit", a, "utility_bill")
# shared expense vs p2p
for n, a in [("UPI/BESCOM+SOCIETY MAINT/split w rahul", 12000), ("UPI/swiggy.instamart/house groceries - split 3 ways", 2400)]:
    add(n, "debit", a, "shared_expense", "Flatmates usually send their share back within a few days.", critical=True)
for p, note in [(people[0], "dinner"), (people[2], "movie tix"), (people[6], "paid back, thanks")]:
    add(f"UPI/{p}/{note}", "debit", rng.choice([450, 800, 2000]), "p2p_out")
# ---- day-to-day merchants
for n, a, lab in [("UPI/SWIGGY/order", 320, "food"), ("UPI/ZOMATO LTD", 289, "food"), ("UPI/BLINKIT/grocery", 410, "groceries"),
                  ("UPI/RAJU KIRANA STORE", 180, "groceries"), ("UPI/UBER INDIA", 230, "transport"), ("UPI/BMRCL METRO", 60, "transport"),
                  ("UPI/HP PETROL PUMP", 500, "fuel"), ("UPI/AMAZON PAY/", 650, "shopping"), ("UPI/MYNTRA DESIGNS", 1799, "shopping"),
                  ("UPI/PVR INOX", 450, "entertainment"), ("UPI/BOOKMYSHOW", 620, "entertainment"), ("UPI/APOLLO PHARMACY", 340, "shopping"),
                  ("NACH RTN CHG INCL GST", 295, "bank_charge"), ("SMS ALERT CHG Q3", 15, "bank_charge"),
                  ("UPI/anurag.self@oksbi/to own sbi", 2000, "transfer_self_out")]:
    add(n, "debit", a, lab, "Recipient name matches the account holder." if "self" in n else "")

for r in rows:
    pass
OUT.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")
print(len(rows), "rows,", sum(r["critical"] for r in rows), "critical,", sum(len(r["acceptable"]) > 1 for r in rows), "genuinely ambiguous")
