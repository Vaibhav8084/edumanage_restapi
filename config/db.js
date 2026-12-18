const mysql = require('mysql2/promise');

/**
 * Validate that required database environment variables are present.
 * Credentials are never hardcoded in source code.
 */
function getDbConfig() {
  const missingVars = ['DB_HOST', 'DB_USER', 'DB_NAME'].filter(
    (key) => !process.env[key]
  );

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required database environment variable(s): ${missingVars.join(', ')}`
    );
  }

  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    dateStrings: ['DATE'],
  };
}

const pool = mysql.createPool(getDbConfig());

/**
 * Verify MySQL connectivity using a pooled connection.
 * Throws an error with a safe diagnostic message if the connection fails.
 */
async function verifyDatabaseConnection() {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.ping();
    return true;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

/**
 * Check database health for the /api/health endpoint.
 * @returns {Promise<{connected: boolean, latencyMs?: number, error?: string}>}
 */
async function checkDatabaseHealth() {
  const start = Date.now();
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.query('SELECT 1 AS ok');
    return {
      connected: true,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      connected: false,
      error: error.code || 'DB_CONNECTION_ERROR',
    };
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  pool,
  verifyDatabaseConnection,
  checkDatabaseHealth,
};
