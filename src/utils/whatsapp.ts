import twilio from 'twilio';

// Retrieve credentials
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromWhatsApp = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

let client: any = null;

if (accountSid && authToken) {
  try {
    client = twilio(accountSid, authToken);
    console.log('✅ Twilio WhatsApp client initialized successfully.');
  } catch (err) {
    console.error('❌ Failed to initialize Twilio client:', err);
  }
} else {
  console.warn('⚠️ Twilio credentials missing in environment. WhatsApp alerts will be logged to console.');
}

/**
 * Sends a WhatsApp notification to a member using Twilio API
 * @param toPhoneNumber The recipient phone number (e.g., "+919999999999" or "9999999999")
 * @param body The body message text
 */
export async function sendWhatsAppAlert(toPhoneNumber: string, body: string): Promise<boolean> {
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
  } catch (error: any) {
    console.error(`❌ Twilio WhatsApp send failed:`, error.message || error);
    // Fallback console log so developer doesn't lose credentials
    console.log('--- FALLBACK WHATSAPP LOG ---');
    console.log(`To: ${formattedTo}`);
    console.log(`Body:\n${body}`);
    console.log('------------------------------');
    return false;
  }
}
