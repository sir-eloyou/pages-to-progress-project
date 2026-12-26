# Pages to Progress

A React reading challenge dashboard: set a target, discover books, record reading, review chapter checklists, track weekly activity and earn a reading certificate.

## Run locally

Use Node.js 24.

```sh
npm ci
npm run dev
npm test
npm run build
```

Book discovery, reading tools and certificate progress stay locked until Start Challenge is pressed. The same browser-origin local-storage keys (`ptp_reading_challenge` and `ptp_books`) are preserved; no data reset is needed. A different site address or browser profile has separate storage.

## AI chapter research (optional)

Select a book, open its details, then press **Use AI to search for the chapters**. The research service uses the selected book's edition metadata, searches with Gemini, and shows suggested chapter titles and links to sources. Review the sources and select chapters before importing. Manual chapter entry and a copy/paste research prompt are also available. AI never runs automatically, and uncertain titles should not be imported.

Copy `.env.example` to `.env.local` for development, or configure these server-side environment variables on a compatible deployment with the `/api/research-chapters` server function:

- `GEMINI_API_KEY`: your own Gemini API key.
- `GEMINI_MODEL`: a supported model with Google Search grounding.
- `CHAPTER_RESEARCH_TOKEN`: a private random access code of at least 16 characters, shared only with authorized readers.

Do not put secrets into browser code, version control, or VITE-prefixed variables. No provider key is configured by this project. Set a provider-side budget/quota before allowing public use. Serverless per-instance throttling is not a global usage limit. Static hosting alone cannot execute the server function; manual research remains available.

## Checks

The automated suite covers challenge locking, existing local data, progress, chapter validation, and authenticated server requests. The browser suite uses simulated Open Library and AI responses to test the complete UI without paid provider calls. Run `npx playwright install chromium`, start the dev server on port 4178, then run `node tests/browser.spec.mjs`. Live Gemini production integration should be verified once an owner-configured key and model are available.

The old vanilla JS/Bootstrap UI is superseded by React. Git history and existing certificate image assets remain intact.
