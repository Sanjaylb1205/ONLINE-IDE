const transporter = require('./transporter');

async function sendOtpEmail(email, otp) {
	const mailOptions = {
		from: `"Online IDE" <${process.env.OTP_EMAIL_USER}>`,
		to: email,
		subject: '🔐 Your OTP Code - Online IDE',
		html: `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 0;">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px 40px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:1px;">🖥️ Online IDE</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">Email Verification</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:40px;">
            <h2 style="margin:0 0 12px;color:#1e1e2e;font-size:22px;">Your One-Time Password</h2>
            <p style="color:#64748b;font-size:15px;line-height:1.6;margin:0 0 28px;">
              Use the OTP below to verify your email address. This code expires in <strong>10 minutes</strong>.
            </p>
            <!-- OTP Box -->
            <div style="background:#f1f0ff;border:2px dashed #6366f1;border-radius:12px;padding:24px;text-align:center;margin-bottom:28px;">
              <span style="font-size:42px;font-weight:800;letter-spacing:10px;color:#6366f1;font-family:monospace;">${otp}</span>
            </div>
            <p style="color:#94a3b8;font-size:13px;text-align:center;margin:0;">
              If you did not request this, please ignore this email. Your account is safe.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 Online IDE · All rights reserved</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
		`,
	};

	// Only use mock mode if email is still the default dummy
	if (process.env.OTP_EMAIL_USER === 'dummy@gmail.com') {
		console.log('\n\n======================================');
		console.log(`[DEVELOPMENT] MOCK EMAIL SENT TO: ${email}`);
		console.log(`[DEVELOPMENT] YOUR LOGIN OTP IS: ${otp}`);
		console.log('======================================\n\n');
		return;
	}

	let timerId;
	const timeout = new Promise((_, reject) => {
		timerId = setTimeout(() => reject(new Error('SMTP timeout')), 10000);
	});
	
	try {
		await Promise.race([transporter.sendMail(mailOptions), timeout]);
		console.log(`[SMTP] OTP email sent successfully to: ${email}`);
	} catch (error) {
		console.error('[SMTP] Failed to send email:', error.message);
		// Log OTP to console as fallback so user is not blocked
		console.log(`\n[FALLBACK] OTP for ${email} is: ${otp}\n`);
	} finally {
		clearTimeout(timerId);
	}
}

module.exports = {
	sendOtpEmail
};