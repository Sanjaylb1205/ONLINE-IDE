const crypto = require('node:crypto');

/**
 * Generates a cryptographically secure 6-digit numeric OTP (100000 - 999999).
 * Uses crypto.randomInt for uniform distribution.
 * 
 * @returns {string} 6-digit string
 */
const generateOtp = () => {
	const otpNumber = crypto.randomInt(100000, 1000000);
	return otpNumber.toString();
};

module.exports = {
	generateOtp,
};