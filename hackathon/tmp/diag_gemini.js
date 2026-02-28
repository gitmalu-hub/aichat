require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

const prompt = `Analyze this project and generate the FIRST technical question (Basic Logic): A simple React app with a dashboard.
OUTPUT SCHEMA (JSON ONLY):
{
  "technical_level": "75% | pending",
  "reasoning": "Feedback + encouragement.",
  "questions": [{ "question": "Text", "user_answer": "...", "correct": true|false|null, "timer": 60|90|120 }],
  "next_step": "question | classification"
}`;

async function test() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent(prompt);
        console.log("SUCCESS:", result.response.text());
    } catch (err) {
        console.error("DIAGNOSTIC FAILED:", err.message);
        if (err.response) console.error("RESPONSE ERROR:", err.response.data);
    }
}
test();
