const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const transporter = require('./smtp/transporter');
const { sendOtpEmail } = require('./smtp/sendMail');

async function runEmailDiagnostic() {
	console.log('\n=========================================');
	console.log('📧 Online IDE - Email Service Diagnostic');
	console.log('=========================================\n');

	const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
	const smtpPort = process.env.SMTP_PORT || '587';
	const smtpUser = process.env.SMTP_USER || process.env.OTP_EMAIL_USER;
	const smtpPass = process.env.SMTP_PASS || process.env.OTP_EMAIL_PASS;
	const smtpFrom = process.env.SMTP_FROM || `"Online IDE" <${smtpUser}>`;

	console.log('📋 Current Configuration:');
	console.log(`  SMTP Host   : ${smtpHost}`);
	console.log(`  SMTP Port   : ${smtpPort}`);
	console.log(`  SMTP User   : ${smtpUser || '(NOT SET)'}`);
	console.log(`  SMTP Pass   : ${smtpPass ? '******** (' + smtpPass.length + ' chars)' : '(NOT SET)'}`);
	console.log(`  SMTP From   : ${smtpFrom}`);

	if (!smtpUser || !smtpPass) {
		console.error('\n❌ ERROR: SMTP credentials missing.');
		console.error('Please configure SMTP_USER and SMTP_PASS in Backend/Login/.env\n');
		process.exit(1);
	}

	console.log('\n⏳ Step 1: Testing SMTP Connection & Authentication...');
	try {
		await transporter.verify();
		console.log('✅ Step 1 SUCCESS: SMTP connection established and authenticated successfully!');
	} catch (err) {
		console.error('\n❌ Step 1 FAILED: Could not authenticate with SMTP server.');
		console.error(`Technical Error: ${err.message}`);
		console.error('\n🔍 Troubleshooting Tips:');
		console.error('1. If using Gmail, make sure 2-Step Verification is ON in your Google Account.');
		console.error('2. Generate a dedicated App Password at: https://myaccount.google.com/apppasswords');
		console.error('3. Set SMTP_PASS=your_16_char_password without spaces in Backend/Login/.env');
		console.error('4. Ensure your firewall or network allows outbound connections on port 587 or 465.\n');
		process.exit(1);
	}

	const recipient = process.argv[2];
	if (recipient) {
		console.log(`\n⏳ Step 2: Sending a test OTP email to: ${recipient}...`);
		try {
			const dummyOtp = Math.floor(100000 + Math.random() * 900000).toString();
			await sendOtpEmail(recipient, dummyOtp);
			console.log(`✅ Step 2 SUCCESS: Test OTP email was accepted by SMTP server for delivery to ${recipient}!`);
			console.log(`Please check the inbox and spam folder of: ${recipient}\n`);
		} catch (sendErr) {
			console.error(`\n❌ Step 2 FAILED: Could not send test email to ${recipient}`);
			console.error(`Technical Error: ${sendErr.message}\n`);
			process.exit(1);
		}
	} else {
		console.log('\n💡 Tip: To send a real test email to an inbox, run:');
		console.log('  node test-email.js your-email@gmail.com\n');
	}

	console.log('=========================================');
	console.log('Diagnostic finished.');
	console.log('=========================================\n');
	process.exit(0);
}

runEmailDiagnostic().catch((err) => {
	console.error('Fatal diagnostic error:', err);
	process.exit(1);
});
