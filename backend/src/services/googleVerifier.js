const { OAuth2Client } = require("google-auth-library");
const config = require("../config/env");

let client;

// Verifies a Google ID token (signature, expiry, audience = GOOGLE_WEB_CLIENT_ID) and returns its payload.
// Replaceable in tests via authService.setGoogleVerifier().
module.exports = async (idToken) => {
  const audience = config.auth.googleWebClientId;
  client = client || new OAuth2Client(audience);
  const ticket = await client.verifyIdToken({ idToken, audience });
  return ticket.getPayload();
};
