require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // The SDK doesn't have a direct listModels call easily accessible on genAI instance usually, 
        // it uses the client. Let's try to list by iterating some common ones or checking the API.
        console.log("Checking common model names...");
        const models = [
            "gemini-1.5-flash",
            "gemini-1.5-pro",
            "gemini-1.0-pro",
            "gemini-2.0-flash-exp",
            "gemini-2.0-flash",
            "gemini-flash-latest"
        ];

        for (const m of models) {
            try {
                const model = genAI.getGenerativeModel({ model: m });
                // Just a tiny prompt to see if it's found (not necessarily quota)
                await model.generateContent("hi");
                console.log(`[FOUND] ${m}`);
            } catch (err) {
                if (err.message.includes("404")) {
                    console.log(`[NOT FOUND] ${m}`);
                } else if (err.message.includes("429")) {
                    console.log(`[FOUND BUT QUOTA] ${m}`);
                } else {
                    console.log(`[ERROR ${m}] ${err.message.substring(0, 50)}...`);
                }
            }
        }
    } catch (err) {
        console.error("Fatal list error:", err.message);
    }
}

listModels();
