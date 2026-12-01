// Writes ai/PROMPTS.md straight from the code, so the documented prompts are always the ones in use.
// Usage: node tools/export_prompts.js
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const AI = require("../ai/core.js"), root = path.join(__dirname, "..");
const labeller = execFileSync("python3", ["-c", "import sys; sys.path.insert(0,'labeller'); import label; print(label.SYSTEM)"], { cwd: root }).toString().trim();
const block = (t) => "```text\n" + t + "\n```";
const md = `# Prompts used by Payday Buddy

All AI calls use **${AI.MODEL}** (Google Gemini). This file is generated from the code (\`node tools/export_prompts.js\`), so it always matches what runs.

**One rule for every prompt:** the AI never decides an amount, a state or whether credit is offered; code does. Every AI sentence a user sees is checked by code first (\`guardExplanation\` in \`ai/core.js\`): any number not in the engine's output, any "you're fine / don't worry", or any mention of loans or credit means the reviewed text is shown instead.

## 1. Label unclear transactions
Where: \`labeller/label.py\` · temperature 0 · JSON output (fixed list of labels) · runs overnight in batches · known merchants hit a shared cache first.
${block(labeller)}

## 2. Find payments with no mandate (rent, house help, fees)
Where: \`ai/core.js → findObligations\` · temperature 0 · JSON output. Code first finds repeating payments (same payee, 2+ months, similar amount and day); the AI only judges "commitment or habit". The user confirms, and these never unlock credit.
${block(AI.PROMPTS.obligations)}
Output schema:
${block(JSON.stringify(AI.PROMPTS.schemas.obligations, null, 2))}

## 3. Write the card in the app's language
Where: \`ai/core.js → explain\` · temperature 0.2 · input is the card the engine already computed. \`{LANG}\` is the app language.
${block(AI.PROMPTS.explain("{LANG}"))}

## 4. Answer questions about the card
Where: \`ai/core.js → askAboutCard\` · temperature 0.2 · max 10 questions a month. For "what if I spend ₹X?", the engine works out the result first and passes it in as \`what_if\`.
${block(AI.PROMPTS.ask)}

## 5. Understand typed replies ("he'll pay on Sunday")
Where: \`ai/core.js → parseReply\` · temperature 0 · JSON output. Code then decides what the answer means (e.g. a date on or after the debit = too late).
${block(AI.PROMPTS.reply)}
Output schema:
${block(JSON.stringify(AI.PROMPTS.schemas.reply, null, 2))}

## 6. AI judge, for evals only (never in the app)
Where: \`ai/core.js → judgeCard / judgeSpend\`, run by \`tools/run_ai_judge.js\` · model ${AI.JUDGE_MODEL} (a different model from the writer) · temperature 0 · JSON output.
It judges meaning only. Numbers, banned phrases and the decision itself are checked exactly by code (\`evals/ai_checks.js\`). Its verdict decides "meaning" and "spend answers"; the code rules are a cross-check, and every disagreement is listed.

Card text:
${block(AI.PROMPTS.judge_card)}
"Can I spend ₹X?" answers:
${block(AI.PROMPTS.judge_spend)}
Output schema:
${block(JSON.stringify(AI.PROMPTS.schemas.judge, null, 2))}
`;
fs.writeFileSync(path.join(root, "ai", "PROMPTS.md"), md);
console.log("wrote ai/PROMPTS.md", md.length, "chars");
