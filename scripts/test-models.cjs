const https = require('https');
const fs = require('fs');

const models = [
    { name: "gpt2 (Old)", host: "api-inference.huggingface.co", path: "/models/gpt2" },
    { name: "openai-community/gpt2", host: "api-inference.huggingface.co", path: "/models/openai-community/gpt2" },
    { name: "facebook/opt-125m (Standard)", host: "api-inference.huggingface.co", path: "/models/facebook/opt-125m" },
    { name: "facebook/opt-125m (Router)", host: "router.huggingface.co", path: "/hf-inference/models/facebook/opt-125m" }
];

const apiKey = process.env.HUGGINGFACE_API_KEY;

function testModel(config) {
    return new Promise((resolve) => {
        const data = JSON.stringify({ inputs: "Hello" });
        const options = {
            hostname: config.host,
            path: config.path,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                resolve({ name: config.name, status: res.statusCode, body: body.substring(0, 300) });
            });
        });

        req.on('error', (e) => {
            resolve({ name: config.name, status: 'ERR', body: e.message });
        });

        req.write(data);
        req.end();
    });
}

async function runTests() {
    const logFile = 'model_results.txt';
    fs.writeFileSync(logFile, "Starting Tests...\n");

    console.log("Testing models...");
    for (const config of models) {
        console.log(`Testing ${config.name}...`);
        const result = await testModel(config);
        const line = `[${result.status}] ${result.name}\nResponse: ${result.body}\n---\n`;
        fs.appendFileSync(logFile, line);
        console.log(`[${result.status}] ${result.name}`);
    }
}

runTests();
