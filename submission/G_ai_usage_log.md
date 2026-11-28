# G · AI usage log

**What AI did:**
- Researched Jupiter's features and the RBI/NPCI rules; I checked them against the sources cited.
- Drafted the interview guide.
- Wrote the data generator, engine, evals and prototype.
- Benchmarked 3 Gemini models.
- Drafted these docs.

**What I did:** made every product decision from options the AI laid out with trade-offs: user and moment, credit line, the cuts, model, budget. Decisions and starting beliefs are timestamped in git before the interviews.

**Where the AI got it wrong, and how I caught it:**
1. **25/25 and confident.** The AI wrote both the engine and its tests, so I had a separate agent write 10 blind cases from the spec alone. First run: **8/10**. Both misses were silences where it should have said "not sure" (an EMI due on payday, a late salary). We report 8/10.
2. **The credit line leaked in ways no eval caught.** Clicking through the live prototype showed a loan as the *only* option, sized to include our safety cushion (₹1,600 against a ₹901 gap), and an AI explanation saying "you can consider the 0% Mini Loan". All three are now blocked in code.
