const jwt = require('jsonwebtoken');
const config = require('../config/env');

const generateTokens = (clientId) => {
  const accessToken = jwt.sign(
    { clientId },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiresIn }
  );

  const refreshToken = jwt.sign(
    { clientId, type: 'refresh' },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

const verifyToken = (token, isRefresh = false) => {
  const secret = isRefresh ? config.jwt.refreshSecret : config.jwt.accessSecret;
  return jwt.verify(token, secret);
};

module.exports = { generateTokens, verifyToken };

