# Payday Buddy: "Will I make it to payday?"

An AI feature concept for Jupiter: it helps a salaried user get to the next payday **without a bounce, a late fee or a panic loan**.

**Live prototype (with live AI):** https://payday-buddy.vercel.app/prototype/ · mirror: https://sauravanurag111.github.io/Payday_Buddy/prototype/ (calls the same rate-limited AI function)

## How it works
```
transactions ──► L1 label (rules → shared merchant cache → Gemini 3.1 Flash-Lite, "unknown" allowed)
             ──► L2 find hidden obligations (code finds recurring patterns, Gemini judges commitment vs habit; user confirms)
             ──► L3 forecast (stats baseline here; a trained model in production must beat it in shadow mode)
             ──► DECISION ENGINE (code, deterministic): SAFE / AT_RISK / UNSURE / HANDOFF / SALARY_DAY_PLAN / POST_BOUNCE / SILENT,
                 options ranked by ₹ cost to the user, credit gate, push caps
             ──► L4 explain in EN / Hinglish / हिंदी + understand free-text replies (Gemini), CHECKED BY CODE:
                 any number not in the engine output, reassurance or credit talk means the reviewed template is shown instead
```
**Rule of thumb:** AI where the problem is ambiguity, code where the problem is correctness. The LLM never produces a state, an amount or a credit decision.

## Repo map
| Path | What |
|---|---|
| `submission/` | Memo (A), unit economics (E), launch plan (F), AI log (G) |
| `interviews/` | Interview kit, starting beliefs (locked before calls), notes |
| `decisions/` | Each decision with options, trade-offs and who decided |
| `data/generate.py` → `data/*.csv` | Synthetic 3-month histories, fixed random seed (same data every run), 23 personas built backwards from eval cases |
| `engine/engine.js` | Deterministic decision engine (runs in the browser and in Node) |
| `ai/core.js`, `api/ai.js` | AI layers L2/L4 + code guard; Vercel function that holds the key |
| `labeller/` | L1 labeller, 104-row labelling benchmark, model comparison |
| `evals/` | 25 frozen cases + runner, blind holdout (10), AI-layer eval, honest iteration log |
| `prototype/` | Clickable demo: stories, live constraint toggles, engine trace |

## Results (honest)
- **25 dev cases:** first run 21/25 (bugs found). Now 25/25. Also 25/25 when the engine runs on **AI labels** instead of correct ones.
- **10 blind holdout cases**, written from the spec by an agent that never saw the code: **8/10 on the first and only run.** Two silent failures, since fixed (see `evals/iteration_log.md`).
- **Labelling benchmark** (104 rows): Gemini 3.1 Flash-Lite 98.1% overall, 100% on decision-critical rows. 3.5 Flash-Lite 95.2%. 3.5 Flash 99.0%, but it uses 7k "thinking" tokens and runs 5× slower. Caveat: we wrote the benchmark, so its notes are cleaner than real statements.
- **AI-layer eval** (`evals/ai_results.md`, live Gemini calls):
  - Hidden obligations: 27 found, 1 debatable false positive, 0 missed. **S26 goes from SAFE (wrong) to AT_RISK (right) with L2.**
  - Explanation guard: 12/12 unit tests. Explanations: 53/53 pass the final guard; the history of its versions is in the file.
  - Typed replies (English, Hinglish, Hindi, plus one prompt injection): 19/20. The one miss stays UNSURE, which is safe.

## Reproduce
```bash
python3 data/generate.py                 # synthetic data + prototype bundle
node evals/run_evals.js                  # 25 cases
node evals/run_evals.js evals/holdout/data evals/holdout/cases_holdout.json evals/holdout/results_holdout_v2
python3 labeller/label.py bench gemini-3.1-flash-lite      # needs GEMINI_API_KEY in .env.local
NODE_USE_ENV_PROXY=1 node evals/run_ai_evals.js            # AI layers (live)
```

## Assumptions (written down, per the brief)
- ₹88 = $1. Gemini prices from aistudio.google.com/docs/pricing (Nov 2026).
- Bounce cost = ₹295 bank charge (₹250 + GST, Federal Bank first bounce) + ~₹500 lender fee (varies by lender).
- The Mini Loan processing fee isn't consistently published; the prototype shows "as per lender KFS".
- Jupiter sees the mandates it can see. NPCI OC-223 rollout is partial, hence the "detected from history" path.
- No real customer data anywhere. Interview notes are anonymised.
