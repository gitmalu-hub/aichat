const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'webrelief.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'engineer',
    impact_score INTEGER DEFAULT 0,
    plan TEXT DEFAULT 'free',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS websites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    url TEXT NOT NULL,
    contact_email TEXT,
    status TEXT DEFAULT 'Healthy',
    performance_score INTEGER DEFAULT 85,
    last_scan DATETIME DEFAULT CURRENT_TIMESTAMP,
    issues_found INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS missions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    difficulty TEXT DEFAULT 'Medium',
    reward_points INTEGER DEFAULT 100,
    status TEXT DEFAULT 'open',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS repairs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mission_id INTEGER REFERENCES missions(id),
    user_id INTEGER REFERENCES users(id),
    submission_url TEXT,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    project_description TEXT,
    status TEXT DEFAULT 'in_progress',
    classification TEXT,
    reasoning TEXT,
    data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed initial missions if empty
const missionsCount = db.prepare('SELECT COUNT(*) as count FROM missions').get();
if (missionsCount.count === 0) {
  const insert = db.prepare('INSERT INTO missions (title, description, difficulty, reward_points) VALUES (?, ?, ?, ?)');
  insert.run('Optimize Slow API Endpoint', 'The /api/v1/data endpoint is taking > 2s to respond. Identify the bottleneck and optimize the database query.', 'Hard', 500);
  insert.run('Fix Accessibility in Login Form', 'The login form lacks ARIA labels and keyboard navigation support.', 'Easy', 150);
  insert.run('Patch SQL Injection Vulnerability', 'A potential SQL injection point was found in the search component. Implement parameterized queries.', 'Medium', 350);
}

console.log('SQLite database initialized at', dbPath);

module.exports = db;
