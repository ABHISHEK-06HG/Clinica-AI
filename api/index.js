const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const app = express();

// Vercel specific: allow requests from your deployment URL
app.use(cors({
    origin: '*', // For production, replace with your specific domain
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Initialize Clients
let client;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

app.get('/api/status', (req, res) => {
    res.json({ status: 'OK', twilioConfigured: !!client, backend: 'Vercel Serverless' });
});

// Twilio SMS Endpoint
app.post('/api/send-sms', async (req, res) => {
    const { to, body } = req.body;
    if (!to || !body) return res.status(400).json({ success: false, error: 'Missing to/body' });

    try {
        if (!client) {
            console.log(`[DEMO] SMS to ${to}: ${body}`);
            return res.json({ success: true, sid: 'demo-mode' });
        }

        const message = await client.messages.create({
            body: body,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: to
        });
        res.json({ success: true, sid: message.sid });
    } catch (error) {
        console.error('Twilio Error:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Gemini Chat Endpoint
app.post('/api/chat', async (req, res) => {
    const { messages } = req.body;
    if (!messages) return res.status(400).json({ error: 'Missing messages' });

    const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Missing API Key' });

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

        let prompt = "You are Vitara AI, a helpful and professional medical assistant. Provide concise and accurate health information. Always advise consulting a doctor for serious issues.\n\n";
        messages.forEach(msg => {
            prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
        });
        prompt += "Assistant:";

        const result = await model.generateContent(prompt);
        const response = await result.response;
        res.json({ content: response.text().trim() });
    } catch (error) {
        console.error('Gemini Error:', error.message);
        res.json({
            content: "I apologize, but I am currently experiencing high traffic. Please try again later or consult a doctor."
        });
    }
});

// Export the app for Vercel Serverless
module.exports = app;
