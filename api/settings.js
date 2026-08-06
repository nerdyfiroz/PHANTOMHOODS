import { getDB, initDB } from './_db.js';
import { verifyAdmin } from './_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  let sql;
  try {
    sql = getDB();
    await initDB(sql);
  } catch (err) {
    return res.status(503).json({ error: 'Database error: ' + err.message });
  }

  // Public & Admin: get settings status
  if (req.method === 'GET') {
    try {
      const rows = await sql`SELECT key, value FROM ph_settings`;
      const settings = {};
      rows.forEach(r => { settings[r.key] = r.value; });
      return res.status(200).json({
        whitelistPaused: settings.whitelist_paused === 'true'
      });
    } catch {
      return res.status(200).json({ whitelistPaused: false });
    }
  }

  // Admin only: update settings status
  if (req.method === 'POST') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });
    const { whitelistPaused } = req.body || {};
    const valStr = whitelistPaused === true ? 'true' : 'false';

    try {
      await sql`
        INSERT INTO ph_settings (key, value)
        VALUES ('whitelist_paused', ${valStr})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `;
      return res.status(200).json({
        ok: true,
        whitelistPaused: whitelistPaused === true,
        message: whitelistPaused ? 'Whitelist paused.' : 'Whitelist is live.'
      });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to update settings: ' + err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
