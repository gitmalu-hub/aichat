const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'webrelief.db');
const db = new Database(dbPath);

console.log('Verifying Database Schema...');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name);
const expectedTables = ['users', 'websites', 'support_tickets', 'missions', 'repairs'];

expectedTables.forEach(table => {
    if (tables.includes(table)) {
        console.log(`[OK] Table '${table}' exists.`);
    } else {
        console.error(`[ERROR] Table '${table}' is missing!`);
    }
});

console.log('\nChecking Missions Data...');
const missions = db.prepare('SELECT * FROM missions').all();
if (missions.length > 0) {
    console.log(`[OK] Found ${missions.length} missions.`);
    missions.forEach(m => console.log(` - ${m.title} (${m.difficulty})`));
} else {
    console.error('[ERROR] No missions found!');
}

console.log('\nChecking Users Column for plan...');
const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
if (userCols.includes('plan')) {
    console.log('[OK] Column \'plan\' exists in users table.');
} else {
    console.error('[ERROR] Column \'plan\' is missing in users table!');
}

console.log('\nVerification Complete.');
db.close();
