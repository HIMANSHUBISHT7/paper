# Question Paper Generator

A small web app that asks Google's Gemini API to write an exam question paper from a syllabus,
a difficulty level and a description of the paper.

**Tech:** Node.js, Express 5, `@google/generative-ai`, HTML.

## Run
```bash
npm install
cp .env.example .env   # then put your own Gemini API key in .env
node server.js
```
Open http://localhost:3000.

## Known limitations
- The model name in `server.js` (`gemini-1.5-pro`) may no longer be available.
- The server publishes the whole project folder as static files.
- No input length limit or rate limit, so a public deployment could run up API costs.
- No tests.
