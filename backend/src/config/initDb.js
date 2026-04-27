const mysql = require('mysql2/promise');
require('dotenv').config();

/**
 * Connects to MySQL (without a database) and creates the configured 
 * database if it does not already exist.
 */
const ensureDatabaseExists = async () => {
  const dbName = process.env.DB_NAME || 'ems_db';
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  };

  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.end();
    console.log(`[Database] Verification complete: '${dbName}' exists.`);
  } catch (error) {
    console.error(`[Database] Initialization error: ${error.message}`);
    throw error; // Rethrow to stop server if DB cannot be created
  }
};

module.exports = ensureDatabaseExists;
