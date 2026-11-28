# How it was built with AI

**What AI helped with:**
- Looking up Jupiter's features and the RBI/NPCI rules (every fact checked against its source).
- Drafting the interview guide.
- Writing code: the data, the rules engine, the test cases and the app.
- Comparing 3 Gemini models.
- First drafts of these docs.

**What I decided:** who it's for, the moment, the line on credit, what not to build, the model and the budget. AI laid out options and trade-offs; I chose. See [decisions](../decisions/).

**Where AI got it wrong, and how I caught it:**

Clicking through the app myself turned up problems the tests had missed, all of them in the credit line I care most about:
- a loan offered as the *only* option;
- a loan sized to include the ₹500 extra (₹1,600 for a ₹901 gap);
- the AI writing "you can consider the 0% Mini Loan".

All three are now blocked in code.

Two more things caught on review:
- Explanations started with "we can't predict…" because an old line in the prompt told the AI to say that.
- AI-found payments went stale after I changed the salary data.

Both are fixed. All prompts: [ai/PROMPTS.md](../ai/PROMPTS.md).
