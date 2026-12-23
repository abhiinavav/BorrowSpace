Two-session browser test of the borrowing lifecycle.
Needs: backend on :5000, frontend (`next build && next start -p 3000`) proxying to it, and
`npm i playwright-core @sparticuz/chromium` in this folder (or use `playwright install chromium` and a normal launch).
Run: `node lifecycle.mjs`
