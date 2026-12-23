const transporter = require('./transporter');

/**
 * Sends a 6-digit OTP verification email to the user.
 * 
 * @param {string} email - Recipient email address
 * @param {string} otp - 6-digit OTP string
 * @returns {Promise<boolean>} True if email was sent successfully
 * @throws {Error} If sending fails or SMTP is not configured
 */
async function sendOtpEmail(email, otp) {
	if (!email) {
		throw new Error('Recipient email address is required.');
	}

	const smtpUser = process.env.SMTP_USER || process.env.OTP_EMAIL_USER;
	const smtpPass = process.env.SMTP_PASS || process.env.OTP_EMAIL_PASS;

	const fromAddress = process.env.SMTP_FROM || (smtpUser ? `"Online IDE" <${smtpUser}>` : 'Online IDE <onboarding@resend.dev>');

	const subject = 'Your Online IDE Verification Code';
	const textBody = `Hello,

Your verification code for Online IDE is:

${otp}

This OTP will expire in 5 minutes.

If you did not request this code, please ignore this email.

Regards,
Online IDE Team`;

	const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Online IDE Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 32px 36px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">Online IDE</h1>
              <p style="margin: 6px 0 0; color: #e0e7ff; font-size: 14px;">Account Security & Verification</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 36px 28px;">
              <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.5; color: #334155;">Hello,</p>
              
              <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: #475569;">
                Your verification code for <strong>Online IDE</strong> is:
              </p>

              <!-- OTP Code Box -->
              <div style="background-color: #f1f5f9; border: 2px dashed #6366f1; border-radius: 12px; padding: 20px; text-align: center; margin: 0 0 24px;">
                <span style="display: inline-block; font-size: 38px; font-weight: 800; letter-spacing: 8px; color: #4f46e5; font-family: 'SF Mono', Monaco, Consolas, 'Courier New', monospace;">${otp}</span>
              </div>

              <!-- Expiration Notice -->
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: #64748b;">
                ⏰ <strong>This OTP will expire in 5 minutes.</strong>
              </p>

              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.5; color: #94a3b8;">
                If you did not request this code, please ignore this email. No changes will be made to your account.
              </p>

              <!-- Signature -->
              <div style="border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 20px;">
                <p style="margin: 0; font-size: 14px; color: #475569;">Regards,</p>
                <p style="margin: 4px 0 0; font-size: 15px; font-weight: 600; color: #1e293b;">Online IDE Team</p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 18px 36px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                © ${new Date().getFullYear()} Online IDE. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
		`;

	// 1. Prefer HTTPS Email APIs (port 443 — works on Railway/Render where SMTP ports are blocked)
	const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
	if (resendApiKey) {
		const resendFrom = (process.env.RESEND_FROM || 'Online IDE <onboarding@resend.dev>').trim();
		const res = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${resendApiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				from: resendFrom,
				to: [email],
				subject,
				text: textBody,
				html: htmlBody,
			}),
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			console.error(`[Resend] HTTP ${res.status} sending to ${email}:`, detail);
			throw new Error('Unable to send verification email. Please try again.');
		}
		console.log(`[Resend] Verification code sent successfully to recipient: ${email}`);
		return true;
	}

	const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
	if (brevoApiKey) {
		const senderEmail = (process.env.BREVO_FROM_EMAIL || smtpUser || '').trim();
		const senderName = (process.env.BREVO_FROM_NAME || 'Online IDE').trim();
		const res = await fetch('https://api.brevo.com/v3/smtp/email', {
			method: 'POST',
			headers: {
				'api-key': brevoApiKey,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				sender: { name: senderName, email: senderEmail },
				to: [{ email }],
				subject,
				textContent: textBody,
				htmlContent: htmlBody,
			}),
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			console.error(`[Brevo] HTTP ${res.status} sending to ${email}:`, detail);
			throw new Error('Unable to send verification email. Please try again.');
		}
		console.log(`[Brevo] Verification code sent successfully to recipient: ${email}`);
		return true;
	}

	// 2. Fallback to Nodemailer SMTP (local development / hosts with open SMTP ports)
	if (!smtpUser || !smtpPass) {
		console.error('[SMTP] Email sending failed: neither RESEND_API_KEY/BREVO_API_KEY nor SMTP credentials are configured.');
		throw new Error('Unable to send verification email. Please try again.');
	}

	const mailOptions = {
		from: fromAddress,
		to: email,
		subject,
		text: textBody,
		html: htmlBody,
	};

	let timerId;
	const timeout = new Promise((_, reject) => {
		timerId = setTimeout(() => reject(new Error('SMTP timeout (8s limit exceeded)')), 8000);
	});

	try {
		await Promise.race([transporter.sendMail(mailOptions), timeout]);
		console.log(`[SMTP] Verification code sent successfully to recipient: ${email}`);
		return true;
	} catch (error) {
		console.error('[SMTP] Technical error dispatching email to', email, ':', error.message);
		throw new Error('Unable to send verification email. Please try again.');
	} finally {
		clearTimeout(timerId);
	}
}

module.exports = {
	sendOtpEmail,
};