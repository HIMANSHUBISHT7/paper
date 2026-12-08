const express = require('express');
const bodyParser = require('body-parser');
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Setup Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
app.locals.generate = async (prompt) => { // on app.locals so tests can replace it
    const model = genAI.getGenerativeModel({ model: MODEL });
    const result = await model.generateContent({ contents: [{ parts: [{ text: prompt }] }] });
    return result.response.text();
};

// Middleware
app.use(bodyParser.urlencoded({ extended: true, limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public'))); // only public/, never the source or .env

// shortcut: one in-memory limit shared by all visitors; use express-rate-limit if many people use this
const recent = [];
function overLimit() {
    const now = Date.now();
    while (recent.length && now - recent[0] > 60000) recent.shift();
    if (recent.length >= 5) return true;
    recent.push(now);
    return false;
}

// Model output and error text go into HTML, so escape them (prevents script injection)
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Routes
app.post('/generate', async (req, res) => {
    const { syllabus, difficulty, description } = req.body ?? {};
    const valid = [syllabus, difficulty, description]
        .every((v) => typeof v === 'string' && v.trim() && v.length <= 4000);
    if (!valid) return res.status(400).send('<h1>Fill in all three fields (4000 characters at most)</h1><a href="/">Back</a>');
    if (overLimit()) return res.status(429).send('<h1>Too many requests, try again in a minute</h1><a href="/">Back</a>');

    const prompt = `You are an expert question paper generator. 
Based on the following syllabus: "${syllabus}" 
with a difficulty level of "${difficulty}", 
and according to these paper details: "${description}",
generate a full question paper accordingly. 
Make sure to format it cleanly with proper numbering and marks.`; 

    try {
        const text = await app.locals.generate(prompt);

        res.send(`
            <html>
                <head>
                    <title>Generated Question Paper</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; background-color: #f0f0f0; }
                        h1 { color: #333; }
                        pre { background: white; padding: 15px; border-radius: 8px; }
                        a { display: inline-block; margin-top: 20px; text-decoration: none; color: #007bff; }
                        a:hover { text-decoration: underline; }
                    </style>
                </head>
                <body>
                    <h1>Generated Question Paper</h1>
                    <pre>${escapeHtml(text)}</pre>
                    <a href="/">Generate Another</a>
                </body>
            </html>
        `);
    } catch (error) {
        console.error(error);
        res.status(502).send(`
            <h1>Error generating questions</h1>
            <p>${escapeHtml(error.message)}</p>
            <a href="/">Try Again</a>
        `);
    }
});

// Start server (this computer only, so others on the network cannot spend your API key)
if (require.main === module) {
    app.listen(port, '127.0.0.1', () => {
        console.log(`✅ Server running at http://localhost:${port}`);
    });
}

module.exports = app;
