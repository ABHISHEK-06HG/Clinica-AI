const fetch = require('node-fetch'); // Using node-fetch for older node versions if needed, or native fetch
// If node 18+, native fetch is available.

async function verifyServer() {
    console.log("Testing http://localhost:4000/api/chat ...");
    try {
        const response = await fetch('http://localhost:4000/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [{ role: 'user', content: 'Hello, are you working?' }]
            })
        });

        if (!response.ok) {
            console.error(`Server Error: ${response.status} ${response.statusText}`);
            const text = await response.text();
            console.error("Body:", text);
            return;
        }

        const data = await response.json();
        console.log("SUCCESS!");
        console.log("Server Response:", data);
    } catch (error) {
        console.error("Connection Failed:", error.message);
    }
}

verifyServer();
