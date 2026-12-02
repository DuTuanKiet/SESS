const mongoose = require('mongoose');

const health = async (_req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  res.status(mongoReady ? 200 : 503).json({
    success: mongoReady,
    data: { mongo: { readyState: mongoose.connection.readyState, ok: mongoReady } },
  });
};

module.exports = { health };
