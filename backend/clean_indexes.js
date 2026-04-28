const db = require('./src/config/db');

async function clean() {
  try {
    const [tables] = await db.query('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);
    
    for (const table of tableNames) {
      const [results] = await db.query(`SHOW INDEX FROM \`${table}\``).catch(() => [[]]);
      const indexes = [...new Set(results.filter(r => r.Key_name !== 'PRIMARY').map(r => r.Key_name))];
      
      // Keep only one unique index per field if possible, or just drop all if they have _2, _3 etc.
      const toDrop = indexes.filter(idx => idx.includes('_') && !isNaN(idx.split('_').pop()));
      
      if (toDrop.length > 0) {
        console.log(`Cleaning ${table}:`, toDrop);
        for (const idx of toDrop) {
          await db.query(`ALTER TABLE \`${table}\` DROP INDEX \`${idx}\``).catch(() => {});
        }
      }
    }

    console.log('Global cleanup complete');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

clean();
