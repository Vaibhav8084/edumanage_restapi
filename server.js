require('dotenv').config();

const express = require('express');
const cors = require('cors');
const {
  verifyDatabaseConnection,
  checkDatabaseHealth,
} = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/errorMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// API root endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Student Management REST API is running',
    endpoints: {
      health: 'GET /api/health',
      students: 'GET /api/students',
      stats: 'GET /api/students/stats',
    },
  });
});

// Health check endpoint (server + MySQL connectivity)
app.get('/api/health', async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.connected ? 200 : 503;

  res.status(statusCode).json({
    success: dbHealth.connected,
    message: dbHealth.connected
      ? 'Server and database are healthy'
      : 'Server is running, but database connection failed',
    data: {
      server: 'UP',
      environment: process.env.NODE_ENV || 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: dbHealth.connected ? 'CONNECTED' : 'DISCONNECTED',
        ...(dbHealth.latencyMs !== undefined && { latencyMs: dbHealth.latencyMs }),
        ...(dbHealth.error && { error: dbHealth.error }),
      },
    },
  });
});

// Student routes
app.use('/api/students', studentRoutes);

// 404 and global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Verify database connectivity before accepting HTTP traffic.
 */
async function startServer() {
  try {
    await verifyDatabaseConnection();
    console.log('MySQL database connection verified successfully.');

    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

    server.on('error', (err) => {
      console.error(`HTTP server error: ${err.message}`);
      process.exit(1);
    });
  } catch (error) {
    console.error(
      `Failed to connect to MySQL database (${error.code || error.message}). Please check your .env configuration and ensure MySQL is running.`
    );
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
