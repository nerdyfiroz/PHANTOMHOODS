import { getDB } from './_db.js';
import { verifyAdmin } from './_auth.js';

function escapeCSVField(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCSV(rows) {
  if (!rows.length) return 'No records found\r\n';
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCSVField).join(','),
    ...rows.map((row) => headers.map((h) => escapeCSVField(row[h])).join(',')),
  ];
  return lines.join('\r\n');
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });

  const type = req.query.type === 'whitelisted' ? 'whitelisted' : 'all';

  let sql;
  try {
    sql = getDB();
  } catch (err) {
    return res.status(503).json({ error: 'Database error: ' + err.message });
  }

  const entries =
    type === 'whitelisted'
      ? await sql`
          SELECT wallet, twitter, comment_link, timestamp, approved
          FROM ph_whitelist
          WHERE approved = TRUE
          ORDER BY timestamp ASC
        `
      : await sql`
          SELECT wallet, twitter, comment_link, timestamp, approved
          FROM ph_whitelist
          ORDER BY timestamp ASC
        `;

  const rows = entries.map((e, i) => ({
    '#': i + 1,
    'Wallet Address': e.wallet,
    'Twitter Handle': `@${e.twitter}`,
    'Comment Link': e.comment_link,
    'Applied At':
      new Date(e.timestamp).toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    Status: e.approved ? 'Whitelisted' : 'Pending',
  }));

  const csv = buildCSV(rows);
  const filename =
    type === 'whitelisted'
      ? 'phantomhoods-whitelisted.csv'
      : 'phantomhoods-all-submissions.csv';

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(csv);
}
