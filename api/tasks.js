import { getDB, initDB } from './_db.js';
import { verifyAdmin } from './_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  let sql;
  try {
    sql = getDB();
    await initDB(sql);
  } catch (err) {
    return res.status(503).json({ error: 'Database error: ' + err.message });
  }

  // Public: fetch tasks
  if (req.method === 'GET') {
    const tasks = await sql`
      SELECT id, title, description AS desc, url
      FROM ph_tasks
      ORDER BY created_at ASC
    `;
    return res.status(200).json(tasks);
  }

  // Admin-only writes
  if (!verifyAdmin(req)) return res.status(401).json({ error: 'Unauthorized.' });

  if (req.method === 'POST') {
    const { title = '', desc = '', url = '' } = req.body || {};
    if (!title.trim() || !url.trim())
      return res.status(400).json({ error: 'Title and URL are required.' });

    const id = Date.now().toString();
    const [task] = await sql`
      INSERT INTO ph_tasks (id, title, description, url)
      VALUES (${id}, ${title.trim()}, ${desc.trim()}, ${url.trim()})
      RETURNING id, title, description AS desc, url
    `;
    return res.status(201).json(task);
  }

  if (req.method === 'PUT') {
    const { id = '', title = '', desc = '', url = '' } = req.body || {};
    if (!id || !title.trim() || !url.trim())
      return res.status(400).json({ error: 'id, title, and URL are required.' });

    const [task] = await sql`
      UPDATE ph_tasks
      SET title=${title.trim()}, description=${desc.trim()}, url=${url.trim()}
      WHERE id=${id}
      RETURNING id, title, description AS desc, url
    `;
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    return res.status(200).json(task);
  }

  if (req.method === 'DELETE') {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'Task id is required.' });
    await sql`DELETE FROM ph_tasks WHERE id = ${id}`;
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
