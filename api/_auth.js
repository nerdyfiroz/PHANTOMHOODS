import crypto from 'crypto';

/**
 * Creates a deterministic session token from the admin password.
 * Token = HMAC-SHA256(password, 'ph-admin-v1') — safe to store in sessionStorage.
 */
export function createToken(password) {
  return crypto
    .createHmac('sha256', password)
    .update('ph-admin-v1')
    .digest('hex');
}

/**
 * Returns true if the incoming request carries a valid admin Bearer token.
 */
export function verifyAdmin(req) {
  const adminPwd = process.env.ADMIN_PASSWORD;
  if (!adminPwd) return false;

  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return false;

  const expected = createToken(adminPwd);
  try {
    // Timing-safe comparison prevents timing-attack leaks
    return (
      token.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(token, 'hex'), Buffer.from(expected, 'hex'))
    );
  } catch {
    return false;
  }
}
