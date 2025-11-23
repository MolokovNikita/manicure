require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const sequelize = require('./db');
const logger = require('./config/logger');
const config = require('./config/env');

const app = express();
const PORT = config.port;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));

// Статическая раздача файлов
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Импорт моделей для инициализации связей
require('./models');

// Импорт роутов
const apiRoutes = require('./routes');
app.use('/api', apiRoutes);

// Базовый маршрут
app.get('/', (req, res) => {
  res.json({ message: 'Manikur API Server is running!' });
});

// Error handler middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Инициализация базы данных и запуск сервера
async function startServer() {
  try {
    // Проверка подключения к БД
    await sequelize.authenticate();
    logger.info('Database connection established');

    // В development режиме можно использовать sync, но лучше использовать миграции
    if (config.nodeEnv === 'development') {
      // await sequelize.sync({ alter: true });
      logger.info('Database models loaded');
    }

    app.listen(PORT, () => {
      logger.info(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Unable to start server:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  await sequelize.close();
  process.exit(0);
});
