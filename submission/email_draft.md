Subject: AI PM take-home: Payday Buddy (Anurag)

Hi team,

Here's my submission for "Will I make it to payday?". Every link opens without a login.

- Decision memo, evidence, unit economics, launch plan, AI log (A, B, E, F, G): ⟦Google Doc link⟧
- Prototype, with the live AI running on the synthetic data: https://payday-buddy.vercel.app/prototype/ (mirror: https://sauravanurag111.github.io/Payday_Buddy/prototype/)
- Eval sheet, with all cases and failures included: ⟦Google Sheet link⟧
- Synthetic 3-month data, engine, eval runner and full history: https://github.com/sauravanurag111/Payday_Buddy

In one line: a feature that finds the first moment an EMI or SIP is likely to bounce (usually right after a big payment), shows a "safe to spend till payday" number, and says "not sure" when it can't see something. Credit is never the message.

On the eval:
- The 25 cases were frozen before any code. The first run scored 21/25; it's 25/25 now.
- A blind set written by an agent that never saw the code scored 8/10 on its only run. That 8/10 is the number I'd quote.

Happy to run any case live.

Thanks,
Anurag
