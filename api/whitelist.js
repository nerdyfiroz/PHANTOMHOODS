import { getDB, initDB } from './_db.js';
import { verifyAdmin } from './_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  let sql;
  try {
    sql = getDB();
    await initDB(sql);
  } catch (err) {
    return res.status(503).json({ error: 'Database error: ' + err.message });
  }

  // Public: submit application
  if (req.method === 'POST') {
    const { wallet = '', twitter = '', commentLink = '' } = req.body || {};

    const cleanWallet  = wallet.trim();
    const cleanTwitter = twitter.trim().replace(/^@/, '');
    const cleanComment = commentLink.trim();

    // Check if whitelist is paused
    try {
      const [setting] = await sql`SELECT value FROM ph_settings WHERE key = 'whitelist_paused' LIMIT 1`;
      if (setting && setting.value === 'true') {
        return res.status(403).json({ error: 'Whitelist applications are currently paused by admin.' });
      }
    } catch { /* proceed if table query fails */ }

    if (!cleanWallet || !/^0x[0-9a-fA-F]{40}$/.test(cleanWallet))
      return res.status(400).json({ error: 'Invalid EVM wallet address.' });
    if (!cleanTwitter || !/^[A-Za-z0-9_]{1,50}$/.test(cleanTwitter))
      return res.status(400).json({ error: 'Invalid Twitter username.' });
    if (!cleanComment || !/^https?:\/\//.test(cleanComment))
      return res.status(400).json({ error: 'Invalid comment link URL.' });

    // Duplicate wallet check (case-insensitive via index)
    const dup = await sql`
      SELECT id FROM ph_whitelist WHERE LOWER(wallet) = LOWER(${cleanWallet}) LIMIT 1
    `;
    if (dup.length > 0)
      return res.status(409).json({ error: 'This wallet address has already applied.' });

    const id = Date.now().toString();
    await sql`
      INSERT INTO ph_whitelist (id, wallet, twitter, comment_link)
      VALUES (${id}, ${cleanWallet}, ${cleanTwitter}, ${cleanComment})
    `;

    return res.status(201).json({ ok: true, message: 'Application submitted successfully!' });
  }

  // Admin: get all entries
  if (req.method === 'GET') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });
    const entries = await sql`
      SELECT id, wallet, twitter,
             comment_link AS "commentLink",
             timestamp, approved
      FROM ph_whitelist
      ORDER BY timestamp DESC
    `;
    return res.status(200).json(entries);
  }

  // Admin: approve / reject
  if (req.method === 'PATCH') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });
    const { id, approved } = req.body || {};
    if (!id) return res.status(400).json({ error: 'id is required.' });

    const [entry] = await sql`
      UPDATE ph_whitelist
      SET approved = ${Boolean(approved)}
      WHERE id = ${id}
      RETURNING id, wallet, twitter,
                comment_link AS "commentLink",
                timestamp, approved
    `;
    if (!entry) return res.status(404).json({ error: 'Entry not found.' });
    return res.status(200).json(entry);
  }

  // Admin: delete entry
  if (req.method === 'DELETE') {
    if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'id is required.' });
    await sql`DELETE FROM ph_whitelist WHERE id = ${id}`;
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
