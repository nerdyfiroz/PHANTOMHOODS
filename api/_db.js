import { neon } from '@neondatabase/serverless';

/**
 * Returns a tagged-template SQL client connected to the Neon database.
 * Throws a clear error if DATABASE_URL is missing.
 */
export function getDB() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. Add your Neon connection string to your Vercel environment variables.'
    );
  }
  return neon(url);
}

/**
 * Creates tables if they don't exist and seeds the 3 default tasks.
 * Safe to call on every request — uses IF NOT EXISTS and ON CONFLICT DO NOTHING.
 */
export async function initDB(sql) {
  // Tasks table
  await sql`
    CREATE TABLE IF NOT EXISTS ph_tasks (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      url         TEXT NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Whitelist submissions table
  await sql`
    CREATE TABLE IF NOT EXISTS ph_whitelist (
      id           TEXT PRIMARY KEY,
      wallet       TEXT NOT NULL,
      twitter      TEXT NOT NULL,
      comment_link TEXT NOT NULL,
      timestamp    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      approved     BOOLEAN NOT NULL DEFAULT FALSE
    )
  `;

  // Add unique index on wallet (case-insensitive) if it doesn't exist
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS ph_whitelist_wallet_idx
    ON ph_whitelist (LOWER(wallet))
  `;

  // Settings table
  await sql`
    CREATE TABLE IF NOT EXISTS ph_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `;

  // Seed default settings
  await sql`
    INSERT INTO ph_settings (key, value) VALUES ('whitelist_paused', 'false')
    ON CONFLICT (key) DO NOTHING
  `;

  // Seed default tasks — silently skipped if they already exist
  await sql`
    INSERT INTO ph_tasks (id, title, description, url) VALUES
      ('1', 'Follow on X (Twitter)',
       'Follow the official PHANTOMHOODS account on X / Twitter.',
       'https://x.com/Phantom_hoods'),
      ('2', 'Like & Retweet Pinned Post',
       'Like and retweet the pinned post on our X profile.',
       'https://x.com/Phantom_hoods'),
      ('3', 'Comment on the Tweet',
       'Drop a comment on the pinned tweet. Copy your comment link for proof.',
       'https://x.com/Phantom_hoods')
    ON CONFLICT (id) DO NOTHING
  `;
}
