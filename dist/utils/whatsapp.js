"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendWhatsAppAlert = sendWhatsAppAlert;
const twilio_1 = __importDefault(require("twilio"));
// Retrieve credentials
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromWhatsApp = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
let client = null;
if (accountSid && authToken) {
    try {
        client = (0, twilio_1.default)(accountSid, authToken);
        console.log('✅ Twilio WhatsApp client initialized successfully.');
    }
    catch (err) {
        console.error('❌ Failed to initialize Twilio client:', err);
    }
}
else {
    console.warn('⚠️ Twilio credentials missing in environment. WhatsApp alerts will be logged to console.');
}
/**
 * Sends a WhatsApp notification to a member using Twilio API
 * @param toPhoneNumber The recipient phone number (e.g., "+919999999999" or "9999999999")
 * @param body The body message text
 */
async function sendWhatsAppAlert(toPhoneNumber, body) {
    // Format target phone number
    let formattedTo = toPhoneNumber.trim();
    if (!formattedTo.startsWith('whatsapp:')) {
        // Ensure it starts with plus sign
        if (!formattedTo.startsWith('+')) {
            // Default to country prefix or assume user provided it
            formattedTo = '+' + formattedTo;
        }
        formattedTo = `whatsapp:${formattedTo}`;
    }
    console.log(`[WhatsApp Queue] Attempting to send alert to ${formattedTo}...`);
    if (!client) {
        console.log('--- TWILIO WHATSAPP MOCK SIMULATION ---');
        console.log(`To: ${formattedTo}`);
        console.log(`Body:\n${body}`);
        console.log('----------------------------------------');
        return true; // Return true as simulation success
    }
    try {
        const response = await client.messages.create({
            from: fromWhatsApp,
            to: formattedTo,
            body: body
        });
        console.log(`✅ WhatsApp notification sent via Twilio! SID: ${response.sid}`);
        return true;
    }
    catch (error) {
        console.error(`❌ Twilio WhatsApp send failed:`, error.message || error);
        // Fallback console log so developer doesn't lose credentials
        console.log('--- FALLBACK WHATSAPP LOG ---');
        console.log(`To: ${formattedTo}`);
        console.log(`Body:\n${body}`);
        console.log('------------------------------');
        return false;
    }
}
