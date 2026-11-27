# G · AI usage log (a few lines)

**What AI did:** researched Jupiter's features and RBI/NPCI rules (cross-checked against the cited sources), drafted the interview guide, wrote the data generator, engine, eval runner and prototype, and drafted the docs. **I made every product decision** (user and moment, credit line, the three things we won't build, channel) from options with trade-offs that the AI laid out. Decisions and beliefs are timestamped in git before the interviews.

**Where the AI got it wrong, and how I caught it:**
- The AI wrote both the engine and the 25 eval cases. After fixes, it reported **25/25**. I didn't trust a score where the same author wrote the test and the code, so I had a separate AI agent write 10 blind cases from the written spec only, never seeing the code. First run: **8/10**. Both misses were the worst kind of failure: the engine stayed **silent** when it should have said "not sure" (an EMI due *on* payday, and a salary that was late). We report 8/10 and fixed both.
- The first eval run also turned up a bug in AI-written code: CSV line endings made every mandate look "invisible". There was also a modelling flaw that the AI's numbers hid until I read the traces: Diwali shopping split into several ₹2.5k payments inflated "daily spend" to ₹450.

- Reviewing the live prototype turned up 3 credit-line breaks that every eval had missed: credit shown as the *only* option, a loan sized to include our safety buffer (₹1,600 against a ₹901 shortfall), and the AI explanation saying "you can consider the 0% Mini Loan". The guard allowed that last one because a credit option existed. All three are now fixed and enforced in code. Lesson: evals check what you thought to test; looking at the real product finds the rest.

[Anurag: add one example of your own, e.g. an interview-guide question you rewrote, or a bland memo line you cut.]
