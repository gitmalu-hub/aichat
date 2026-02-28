const db = require('./db');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tables in database:', tables);

// Check if users exist
const users = db.prepare("SELECT id, username, email FROM users").all();
console.log('Users:', users);

// Check websites
const websites = db.prepare("SELECT id, url, status FROM websites").all();
console.log('Websites:', websites);

// Check support tickets
const tickets = db.prepare("SELECT id, subject, status FROM support_tickets").all();
console.log('Support tickets:', tickets);
