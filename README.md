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


## Client-reply review

Below the questions, paste the client's answers and click "Apply reply". The reply is added to the
original text under a "Client reply N" marker and the whole text is analysed again, so every new
Confirmed item carries a quote taken from the client's own words and is checked like any other.
The page then lists what changed (checklist rows, newly confirmed items, questions answered, new
questions) and keeps a version list so an earlier version can be viewed. Edits you made by hand are
reset when a reply is applied (you are asked first); earlier versions stay in the list.

Samples: law-firm site, online store, gym app, product video, messy email, one-liner and quick store. "Try a sample
reply" fills a matching client answer.

Tests: `node test.js`, `node test_ai.js`, `node test_api.js`, `node test_reply.js`.


## Project-type checklists and export

After a brief is drafted, the "Project checklist" panel shows a fixed checklist for the kind of
project: website, mobile app, design work, video, marketing or other. The type is picked from the
request (and can be changed). Items can be edited, added, removed and ticked. "Save as my default"
keeps the customised list for that type in this browser (localStorage); "Reset to standard" restores
the built-in list.

Export: "Copy brief" and "Download Markdown" include the project checklist. "Save as PDF" opens the
browser's print window with a clean print layout; choose "Save as PDF" there.
