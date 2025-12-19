const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

async function testGemini() {
    const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    console.log("Testing Gemini API Key:", apiKey ? apiKey.substring(0, 5) + "..." : "MISSING");

    if (!apiKey) {
        console.error("No API key found in .env");
        return;
    }

    // Debug: List models via raw fetch
    console.log("Listing models via API...");
    try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        if (!resp.ok) {
            console.error(`ListModels Failed ${resp.status}:`, await resp.text());
        } else {
            const data = await resp.json();
            console.log("Available Models:");
            data.models.forEach(m => console.log(` - ${m.name}`));
        }
    } catch (e) {
        console.error("ListModels Fetch Error:", e);
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelsToTry = ["gemini-flash-latest"];

    for (const modelName of modelsToTry) {
        console.log(`\nTesting ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const prompt = "Hello";
            const result = await model.generateContent(prompt);
            const response = await result.response;
            console.log("SUCCESS with", modelName);
            console.log("Response:", response.text());
            return;
        } catch (error) {
            console.error(`Failed ${modelName}:`, error.message);
        }
    }
}

testGemini();
