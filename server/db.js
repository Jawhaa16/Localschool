const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to SQLite file
const dbPath = path.resolve(__dirname, 'localschool.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Could not connect to database', err);
  } else {
    console.log('Connected to SQLite database');
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');
  }
});

// Wrapper to mimic pg pool.query structure somewhat, 
// ensuring promises for async/await
const query = (text, params = []) => {
  return new Promise((resolve, reject) => {
    // Check if it's a SELECT query
    const isSelect = text.trim().toUpperCase().startsWith('SELECT');

    // SQLite uses ? for placeholders, Postgres uses $1, $2
    // We need to convert $1, $2 -> ? and ensure params are in order
    // But simplistic replacement works if params match index. 
    // Usually pg params are $1, $2... matching params[0], params[1]...
    // Let's replace $n with ?
    const sql = text.replace(/\$\d+/g, '?');

    if (isSelect || text.includes('RETURNING')) {
      // Note: SQLite standard doesn't support RETURNING in older versions, 
      // but we will rely on standard methods. 
      // This wrapper might fail for RETURNING if using standard sqlite3 run.
      // We will handle specific RETURNING logic in routes or here if possible.
      // For compatible SELECTs:
      db.all(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve({ rows });
      });
    } else {
      // INSERT, UPDATE, DELETE
      db.run(sql, params, function (err) {
        if (err) return reject(err);
        // Mimic pg result
        resolve({
          rows: [],
          rowCount: this.changes,
          lastID: this.lastID // Custom field for SQLite
        });
      });
    }
  });
};

module.exports = {
  query,
  getDB: () => db // Access raw db if needed
};
