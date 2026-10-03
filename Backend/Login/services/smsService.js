const axios = require('axios');

/**
 * Send an OTP via SMS to a mobile phone number using Fast2SMS or Twilio.
 * If credentials are not yet configured in .env, logs a clear message and falls back safely.
 * 
 * @param {string} phone - Target mobile number (e.g., "9876543210" or "+919876543210")
 * @param {string} otp - The 6-digit OTP code
 * @returns {Promise<{success: boolean, provider: string, message?: string}>}
 */
async function sendOtpSms(phone, otp) {
  if (!phone) {
    return { success: false, message: 'No phone number provided' };
  }

  // Clean phone number (strip whitespace, hyphens)
  const cleanPhone = phone.toString().replace(/[\s-]/g, '');

  console.log(`\n=========================================`);
  console.log(`📱 [SMS] Dispatching OTP ${otp} to mobile: ${cleanPhone}`);
  console.log(`=========================================\n`);

  // 1. Try Fast2SMS (popular in India)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY;
  if (fast2SmsKey && fast2SmsKey !== 'your_fast2sms_api_key_here') {
    try {
      // Fast2SMS expects 10-digit number for India
      const numbers = cleanPhone.replace(/^\+91/, '');
      const response = await axios.post(
        'https://www.fast2sms.com/dev/bulkV2',
        {
          route: 'otp',
          variables_values: otp,
          numbers: numbers,
        },
        {
          headers: {
            authorization: fast2SmsKey,
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        }
      );

      if (response.data && response.data.return) {
        console.log(`[Fast2SMS] OTP sent successfully to mobile: ${numbers}`);
        return { success: true, provider: 'fast2sms' };
      } else {
        console.warn('[Fast2SMS] Response:', response.data);
      }
    } catch (err) {
      console.error('[Fast2SMS] Failed to send SMS:', err.response?.data || err.message);
    }
  }

  // 2. Try Twilio (International)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

  if (twilioSid && twilioToken && twilioFrom && twilioSid !== 'your_twilio_sid') {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const params = new URLSearchParams();
      params.append('To', cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`);
      params.append('From', twilioFrom);
      params.append('Body', `Your Online IDE OTP verification code is: ${otp}. It expires in 10 minutes.`);

      const response = await axios.post(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        params.toString(),
        {
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 8000,
        }
      );

      console.log(`[Twilio] OTP SMS sent successfully to mobile: ${cleanPhone} (SID: ${response.data?.sid})`);
      return { success: true, provider: 'twilio' };
    } catch (err) {
      console.error('[Twilio] Failed to send SMS:', err.response?.data || err.message);
    }
  }

  // 3. Fallback notice if neither provider has valid credentials
  console.log(`[SMS Gateway] Notice: To deliver live SMS to mobile phones, add FAST2SMS_API_KEY or Twilio credentials in Backend/Login/.env.`);
  return { success: false, provider: 'console-fallback', message: 'SMS logged to console. Configure API keys in .env to deliver live SMS.' };
}

module.exports = {
  sendOtpSms,
};
