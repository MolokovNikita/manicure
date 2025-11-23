const bcrypt = require('bcrypt');
const { Client, ProfileSetting } = require('../models');
const { generateTokens } = require('../utils/jwt');
const logger = require('../config/logger');

const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;

    // Проверка существующего пользователя
    const existingClient = await Client.findOne({ where: { email } });
    if (existingClient) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    // Хеширование пароля
    const passwordHash = await bcrypt.hash(password, 10);

    // Создание клиента
    const client = await Client.create({
      email,
      passwordHash,
      firstName,
      lastName,
      phone,
    });

    // ProfileSettings создается автоматически через триггер, но на всякий случай
    await ProfileSetting.findOrCreate({
      where: { clientId: client.clientId },
      defaults: { clientId: client.clientId },
    });

    const tokens = generateTokens(client.clientId);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        client: {
          clientId: client.clientId,
          email: client.email,
          firstName: client.firstName,
          lastName: client.lastName,
        },
        ...tokens,
      },
    });
  } catch (error) {
    logger.error('Registration error:', error);
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const client = await Client.findOne({ where: { email } });
    if (!client || !client.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isValidPassword = await bcrypt.compare(password, client.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const tokens = generateTokens(client.clientId);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        client: {
          clientId: client.clientId,
          email: client.email,
          firstName: client.firstName,
          lastName: client.lastName,
          role: client.role || 'user',
        },
        ...tokens,
      },
    });
  } catch (error) {
    logger.error('Login error:', error);
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token required',
      });
    }

    const { verifyToken } = require('../utils/jwt');
    const decoded = verifyToken(refreshToken, true);

    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token type',
      });
    }

    const tokens = generateTokens(decoded.clientId);

    res.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    logger.error('Refresh token error:', error);
    return res.status(401).json({
      success: false,
      message: 'Invalid refresh token',
    });
  }
};

module.exports = { register, login, refreshToken };

