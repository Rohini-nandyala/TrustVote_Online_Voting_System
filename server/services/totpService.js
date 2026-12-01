const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

/**
 * TOTP (Time-based One-Time Password) Service
 * Uses Google Authenticator compatible TOTP tokens (RFC 6238).
 *
 * Flow:
 *   1. After face verification, server generates a TOTP secret for the user.
 *   2. Server returns a QR code data-URL that the user scans with Google Authenticator.
 *   3. User enters the 6-digit code displayed in Google Authenticator.
 *   4. Server verifies the code against the stored secret.
 */

/**
 * Generates a new TOTP secret and returns it along with a scannable QR code data URL.
 *
 * @param {string} voterId  The voter's unique ID (used as the account label)
 * @param {string} fullName The voter's full name (used in the issuer label)
 * @returns {Promise<{ secret: object, qrCodeDataUrl: string }>}
 */
const generateTOTPSecret = async (voterId, fullName) => {
  // Generate a new TOTP secret
  const secret = speakeasy.generateSecret({
    name: `TrustVote:${voterId}`,
    issuer: 'TrustVote E-Voting System',
    length: 20,
  });

  // Generate a QR code as a data URL that Google Authenticator can scan
  const otpauthUrl = secret.otpauth_url;
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 300,
    margin: 2,
    color: {
      dark: '#06B6D4',  // Cyan QR dots to match TrustVote theme
      light: '#0B0F19', // Dark background
    },
  });

  console.log(`==================================================`);
  console.log(`🔐 TOTP Secret generated for ${fullName} (${voterId})`);
  console.log(`   Base32 Secret: ${secret.base32}`);
  console.log(`   OTPAuth URL:   ${otpauthUrl}`);
  console.log(`==================================================`);

  return {
    secret,
    qrCodeDataUrl,
  };
};

/**
 * Verifies a 6-digit TOTP token against a base32-encoded secret.
 *
 * @param {string} base32Secret The user's stored TOTP secret (base32 encoded)
 * @param {string} token        The 6-digit code entered by the user
 * @returns {{ valid: boolean, message: string }}
 */
const verifyTOTPToken = (base32Secret, token) => {
  const isValid = speakeasy.totp.verify({
    secret: base32Secret,
    encoding: 'base32',
    token: token.trim(),
    window: 2, // Allow 2 time-step windows (±60 seconds) for clock drift
  });

  if (isValid) {
    return { valid: true, message: 'Google Authenticator code verified successfully.' };
  }

  return { valid: false, message: 'Invalid or expired Google Authenticator code. Please try again.' };
};

module.exports = {
  generateTOTPSecret,
  verifyTOTPToken,
};
