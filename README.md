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
Open http://localhost:3000 (set `PORT` if that is taken). The server accepts connections from this computer only.

The default model is `gemini-3.8-flash`; set `GEMINI_MODEL` to use another.

Run the tests with `npm test` (they use a stand-in for Gemini, so no key or cost).

## Known limitations
- The tests do not call the real Gemini API.
- Uses Google's older `@google/generative-ai` library; Google has replaced it with `@google/genai`.
- At most 5 papers per minute in total, counted in memory.
