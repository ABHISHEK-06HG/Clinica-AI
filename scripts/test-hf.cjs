const { HfInference } = require('@huggingface/inference');
require('dotenv').config();

async function test() {
    const apiKey = process.env.VITE_HUGGINGFACE_API_KEY || process.env.HUGGINGFACE_API_KEY;
    console.log("Testing API Key:", apiKey ? apiKey.substring(0, 5) + "..." : "MISSING");

    if (!apiKey) {
        console.error("No API key found in .env");
        return;
    }

    // Verify Key/User first
    const hf = new HfInference(apiKey);

    // Fallback to Mistral v0.2
    const model = "mistralai/Mistral-7B-Instruct-v0.2";
    console.log(`Testing textGeneration with ${model} (Explicit Provider: hf-inference)...`);

    try {
        const response = await hf.textGeneration({
            model: model,
            inputs: "Hello",
            provider: "hf-inference", // FORCE THIS
            parameters: { max_new_tokens: 10 }
        });
        console.log("SDK SUCCESS!");
        console.log("Response:", response.generated_text);
    } catch (error) {
        console.error("SDK Failed with forced provider:", error.message);
    }

    console.log("\nTesting Manual Fetch to Router...");
    try {
        const res = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ inputs: "Hello" })
        });
        if (res.ok) {
            console.log("Fetch SUCCESS!");
            console.log(await res.json());
        } else {
            console.error(`Fetch Failed ${res.status}: ${await res.text()}`);
        }
    } catch (e) { console.error("Fetch Error:", e); }

}

test();
