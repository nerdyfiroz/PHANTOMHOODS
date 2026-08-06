import { createToken } from './_auth.js';

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const adminPwd = process.env.ADMIN_PASSWORD;

  if (!adminPwd) {
    return res.status(503).json({
      error: 'Admin not configured. Add ADMIN_PASSWORD to your Vercel environment variables.',
    });
  }

  const { password } = req.body || {};

  if (!password) {
    return res.status(400).json({ error: 'Password is required.' });
  }

  if (password !== adminPwd) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  const token = createToken(adminPwd);
  return res.status(200).json({ ok: true, token });
}
