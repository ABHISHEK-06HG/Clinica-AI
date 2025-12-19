const twilio = require('twilio');
require('dotenv').config();

async function testSMS() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    // Use a generic test number if you don't have a reliable one to test with, 
    // but for trial accounts, it MUST be a verified number.
    // We'll try to send to the user's number if we knew it, or a dummy valid one to check auth at least.
    // Ideally, the user should put their own number here or we Prompt them.
    // For now, let's just inspect the credentials and try to Initialize.

    // NOTE: REPLACE THIS WITH YOUR REAL VERIFIED PHONE NUMBER TO TEST DELIVERY
    // User provided verified number: +91 80735 49903
    const toNumber = '+918073549903';

    console.log("Testing Twilio Configuration...");
    console.log("Account SID:", accountSid ? accountSid.substring(0, 6) + "..." : "MISSING");
    console.log("Auth Token:", authToken ? "PRESENT" : "MISSING");
    console.log("From Number:", fromNumber);

    if (!accountSid || !authToken || !fromNumber) {
        console.error("Missing Twilio Credentials in .env");
        return;
    }

    const client = twilio(accountSid, authToken);

    try {
        console.log("Attempting to send test SMS (Magic Number: Valid)...");
        const message = await client.messages.create({
            body: 'Test SMS from Vitara Medical AI Diagnosis Script',
            from: fromNumber,
            to: toNumber
        });
        console.log("SUCCESS! Message SID:", message.sid);
        console.log("Twilio credentials are VALID.");
    } catch (error) {
        console.error("Twilio Error:", error.message);
        if (error.code === 21608) {
            console.error(">>> This is a TRIAL account issue. You can only send SMS to Verified Caller IDs.");
        } else if (error.code === 20003) {
            console.error(">>> Authentication Failed. Check SID and Auth Token.");
        }
    }
}

testSMS();
