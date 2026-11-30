const express = require('express');
const bodyParser = require('body-parser');
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();
const path = require('path');

const app = express();
const port = 3000;

// Setup Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname)); // Serve static files like index.html

// Model output and error text go into HTML, so escape them (prevents script injection)
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/generate', async (req, res) => {
    const { syllabus, difficulty, description } = req.body;

    const prompt = `You are an expert question paper generator. 
Based on the following syllabus: "${syllabus}" 
with a difficulty level of "${difficulty}", 
and according to these paper details: "${description}",
generate a full question paper accordingly. 
Make sure to format it cleanly with proper numbering and marks.`; 

    try {
        const model = genAI.getGenerativeModel({ model: "models/gemini-1.5-pro" });

        const result = await model.generateContent({
            contents: [{ parts: [{ text: prompt }] }]
        });

        const response = result.response;
        const text = response.text();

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
        res.send(`
            <h1>Error generating questions</h1>
            <p>${escapeHtml(error.message)}</p>
            <a href="/">Try Again</a>
        `);
    }
});

// Start server
app.listen(port, () => {
    console.log(`✅ Server running at http://localhost:${port}`);
});
