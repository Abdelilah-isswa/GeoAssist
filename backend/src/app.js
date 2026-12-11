const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const mountSwagger = require('./config/swagger');

const app = express();
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '100kb' }));
mountSwagger(app); // documentation Swagger : /api/docs
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
