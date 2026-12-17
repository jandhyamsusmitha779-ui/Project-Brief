# BriefReady

Paste a vague project request. Get an editable draft brief that separates what is **Confirmed**, what is **Unclear** and what is **Missing**, with the client's own words quoted, a deliverables checklist and prioritised client questions.

Team: Clarity Crew (J. Susmitha, B. Rishitha, M. Hasini, C. Keerthi), TryHackingMe Round 2.

## Run it
Open `index.html` in any browser. No install, no build, no sign-in, no server, no API key.

## Files
- `index.html`: the complete app (engine and interface in one file)
- `engine.js`: the analysis engine (also inlined into `index.html`)
- `template.html`: interface source; `engine.js` is inserted at `/*ENGINE*/`
- `build.py`: rebuilds `index.html`
- `test.js`: engine tests (`node test.js`)

## How it works
1. Deliverables and features are matched with patterns; each match keeps the exact slice of the original text as its quote.
2. A curated list flags vague wording ("modern", "quickly", "easy", "budget is low", "like Zomato", "if possible"). Negations ("no delivery tracking") are never confirmed; they become a question.
3. A fixed checklist is applied every time: deliverable, pages, features, design, content, deadline, budget, definition of done and approver, audience, platform and hosting. Each topic is Confirmed (with a quote), Unclear (vague wording) or Missing.
4. Context questions appear only as questions (for example payment methods for an online store).
5. Every Confirmed quote is re-verified against the original text. A failure is downgraded to Unclear and tagged "Unverified".
6. The result is editable (text, group, order, priority, checklist, questions) and can be copied or downloaded.

## Privacy
Everything runs in the browser. Pasted requests are never sent or stored. Accounts (email and a salted password hash) are kept only in the browser's local storage.

## Limits
Rule-based English only. A matching quote proves the words exist, not that they were understood correctly, so a person must review every draft. AI-assisted analysis is planned for Round 3.


## AI-assisted analysis (optional)

`api/analyze.js` is a Vercel serverless function that sends the request to Google's Gemini API
with schema-constrained JSON output. The browser then re-checks every AI quote against the
original text: an AI "Confirmed" item without a matching quote is downgraded to Unclear. If the
AI is unavailable, the built-in rule engine runs instead.

Deploy: keep `api/analyze.js` at the repo root, then in Vercel > Project > Settings >
Environment Variables add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, default
`gemini-flash-latest`). Redeploy. Never put the key in the frontend or in Git.

Privacy: with AI mode on, the pasted text goes to Google's Gemini API. With it off, nothing
leaves the browser.

Tests: `node test.js`, `node test_ai.js`, `node test_api.js`.
