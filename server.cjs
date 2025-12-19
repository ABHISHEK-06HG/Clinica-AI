const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Vitara Medical AI Backend OK');
});

app.get('/api/status', (req, res) => {
  res.json({ twilioConfigured: !!client });
});

// Initialize Twilio Client
// Make sure TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are in your .env file
let client;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
} else {
  console.warn('Twilio credentials missing. SMS functionality will be disabled.');
}

app.post('/api/send-sms', async (req, res) => {
  const { to, body } = req.body;

  if (!to || !body) {
    return res.status(400).json({ success: false, error: 'Missing "to" or "body"' });
  }

  try {
    console.log(`Attempting to send SMS to ${to}...`);

    if (!client) {
      console.log(`[DEMO MODE] SMS to ${to}: ${body}`);
      return res.json({ success: true, sid: 'demo-mode' });
    }

    const message = await client.messages.create({
      body: body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log(`SMS Sent! SID: ${message.sid}`);
    res.json({ success: true, sid: message.sid });
  } catch (error) {
    console.error('Twilio Error:', error.message);
    if (error.code === 21608) {
      console.log("Unverified Twilio Number - Trial Account Limitation");
      return res.status(400).json({ success: false, error: 'Recipient not verified (Trial Account)' });
    }
    // For other errors, still log but maybe return error status to UI so they know it failed
    res.status(500).json({ success: false, error: error.message || 'Twilio Error' });
  }
});

const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  if (!messages) {
    return res.status(400).json({ error: 'Missing messages' });
  }

  // Use Gemini API Key
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    const msg = "Missing Google Gemini API Key";
    console.error(msg);
    fs.appendFileSync('server-error.log', `${new Date().toISOString()} - ${msg}\n`);
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    // Construct prompt from messages
    // Gemini Pro is text-only (mostly), we can format the history or just take the last user message
    // For best context, let's format the history
    let prompt = "You are Vitara AI, a helpful and professional medical assistant. Provide concise and accurate health information. Always advise consulting a doctor for serious issues.\n\n";

    messages.forEach(msg => {
      prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
    });
    prompt += "Assistant:";

    console.log(`Sending Chat request to Gemini Pro...`);

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const content = response.text();

    console.log("Gemini Response received successfully.");
    res.json({ content: content.trim() });

  } catch (error) {
    const errorMsg = `AI Service Interruption: ${error.message}`;
    console.error(errorMsg);

    fs.appendFileSync('server-error.log', `${new Date().toISOString()} - ${errorMsg}\n---\n`);

    // FALLBACK RESPONSE to prevent 500 Error
    res.json({
      content: "I apologize, but I am currently experiencing high traffic and cannot access my medical database. \n\nHowever, I can still advise you to consult a doctor for any serious symptoms. How else can I assist you?"
    });
  }
});

const basePort = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
function start(port) {
  // Avoid Vite dev server default port (3003)
  if (port === 3003) return start(port + 1);
  const server = app.listen(port, () => {
    const msg = `Backend Server running on http://localhost:${port}`;
    console.log(msg);
    if (fs.existsSync('server-error.log')) {
      fs.appendFileSync('server-error.log', `${new Date().toISOString()} - ${msg}\n`);
    } else {
      fs.writeFileSync('server-error.log', `${new Date().toISOString()} - ${msg}\n`);
    }
  });
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      const next = port + 1;
      start(next);
    } else {
      throw err;
    }
  });
}
start(basePort);