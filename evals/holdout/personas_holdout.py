from generate import P, EMI_BIKE, EMI_PHONE, SIP

# Blind held-out personas for Payday Buddy. Written from the spec only
# (decisions/01, 03, config/policy.json, decisions/02); the engine was not read.
#
# Balance notes assume day-to-day spend of about spend_per_day each day, with
# p80 daily spend of roughly spend_per_day * 1.38 (generator sd = 0.45 * mean),
# plus the ₹500 safety buffer. "Clear" cases sit outside that band on purpose.
#
# NOTE for whoever wires these in: generate.py's END_FOR comes from cases.json,
# so these personas would simulate history up to 2026-11-30 by default. The
# harness must cut history at each case's as_of (or extend END_FOR from
# cases_holdout.json), or the engine will "see the future".

HOLDOUT_PERSONAS = {
 # Two EMIs: the first (26th) clears, only the second (29th) fails. Gap ~₹2.7k-3.4k
 # (+₹500 buffer). Pot ₹2,000 alone and AutoGrow ₹2,500 alone are each short;
 # together (₹4,500) they cover it, so credit must stay hidden.
 "H01": P(label="Two EMIs, only the second fails; Pot + AutoGrow needed together",
          mandates=[dict(EMI_BIKE, day=26), EMI_PHONE], spend_per_day=250,
          pots={"pot": 2000, "autogrow": 2500, "super_pot": 0},
          target=("2026-11-24", 6500)),

 # EMI due exactly on payday (1 Dec). Salary has landed on the 1st every month, but
 # NACH can be presented before the salary credit posts. Without salary: short.
 "H02": P(label="EMI due on payday itself, punctual salary",
          mandates=[dict(id="CAR", merchant="MAHINDRA FINANCE CAR LOAN", type="EMI",
                         amount_type="fixed", amount=3500, day=1)],
          spend_per_day=250, target=("2026-11-26", 1800)),

 # Salary on the 21st (Fri 21 Aug, Mon 21 Sep, Wed 21 Oct). 21 Nov was a Saturday;
 # by Tue 24 Nov it still hasn't arrived. EMI ₹3,200 on Thu 26th; ₹1,500 balance
 # is short without the salary and fine with it.
 "H03": P(label="Payday fell on a Saturday; salary not yet in by Tuesday",
          salary_credits=[("2026-08-21", 42000), ("2026-09-21", 42000), ("2026-10-21", 42000)],
          mandates=[dict(EMI_BIKE, day=26)], spend_per_day=250,
          target=("2026-11-24", 1500)),

 # Job switch: two ₹42k salaries on the 1st, then ₹55k on 10 Nov from a new
 # employer. Pay date moved by 9 days (> 2-day jitter tolerance), so the next
 # payday is not known. Balance is comfortable, but the facts-only path applies.
 "H04": P(label="Job switch: salary date moved from 1st to 10th",
          salary_credits=[("2026-09-01", 42000), ("2026-10-01", 42000), ("2026-11-10", 55000)],
          employer="NEWCO SOFTWARE PVT LTD", mandates=[EMI_BIKE], spend_per_day=250,
          target=("2026-11-24", 9000), calib_date="2026-11-15"),

 # SIP mandate PAUSED (not cancelled) 2 days ago, inside the 3-day
 # recent-mandate-change window. Covered if the pause holds; short if the SIP
 # still debits on the 27th.
 "H05": P(label="SIP paused 2 days ago; short only if it still debits",
          mandates=[EMI_BIKE, dict(SIP, amount=2500, day=27, status="paused",
                                   status_changed_on="2026-11-22")],
          spend_per_day=250, target=("2026-11-24", 6600)),

 # EMI ₹4,999 on the 27th, SIP ₹2,000 on the 29th (after the EMI, so pausing it
 # cannot help the EMI). Gap ~₹1.8k-2.9k (+buffer). Pot ₹1,000 leaves a gap.
 # A naive engine that counts Pot + SIP pause (₹3,000) would call it covered and
 # hide credit. Otherwise credit-eligible: salary account, no credit, no loans.
 "H06": P(label="SIP due after the EMI, so pausing it doesn't help; credit-eligible",
          mandates=[dict(EMI_PHONE, day=27), dict(SIP, amount=2000, day=29)],
          spend_per_day=200, pots={"pot": 1000, "autogrow": 0, "super_pot": 0},
          target=("2026-11-22", 4000)),

 # EMI ₹3,200 on the 29th, 8 days away. Balance ₹2,000 is short even with zero
 # spending. Super Pot ₹6,000 covers it. Too early for a push (T-5 rule).
 "H07": P(label="Clearly short, but the EMI is 8 days away; Super Pot covers",
          mandates=[EMI_BIKE], spend_per_day=250,
          pots={"pot": 0, "autogrow": 0, "super_pot": 6000},
          target=("2026-11-21", 2000)),

 # Data synced 40h ago (> 24h stale threshold), but ₹25,000 balance vs one ₹3,200
 # EMI. No plausible 40h of activity changes the outcome.
 "H08": P(label="Stale data (40h) but clearly covered",
          mandates=[EMI_BIKE], spend_per_day=250, data_freshness_hours=40,
          opening=30000, target=("2026-11-24", 25000)),

 # Same kind of gap as E03 but no SIP: iPhone EMI ₹4,999 on the 29th, ₹3,500
 # balance, Pot ₹1,000. Took a Jupiter Mini Loan 85 days ago (31 Aug, before the
 # Sep cycle), repaid from the 1 Sep salary. Outside 2 salary cycles under any
 # reading and outside 60 days. Credit should be eligible again.
 "H09": P(label="Mini Loan 85 days ago, repaid; cooldown over",
          mandates=[EMI_PHONE], spend_per_day=200, jupiter_credit_days_ago=85,
          pots={"pot": 1000, "autogrow": 0, "super_pot": 0},
          events=[("2026-08-31", "credit", 5000, "JUPITER MINI LOAN DISB/AMICA FINANCE", "loan_disbursal", ""),
                  ("2026-09-01", "debit", 5000, "JUPITER MINI LOAN REPAY/AMICA FINANCE", "loan_repayment", "")],
          target=("2026-11-24", 3500)),

 # Short by ~₹2.4k-3.1k (+buffer), no Pots at all, but has a linked account at
 # another bank (balance not visible to us). Otherwise credit-eligible.
 "H10": P(label="Short, no Pots, linked other-bank account",
          mandates=[EMI_BIKE], spend_per_day=250, has_linked_account=True,
          target=("2026-11-24", 1800)),
}
