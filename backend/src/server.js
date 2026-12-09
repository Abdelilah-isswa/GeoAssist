const app = require('./app');
const env = require('./config/env');
const connectDb = require('./config/db');
const Intervention = require('./models/Intervention');
const Site = require('./models/Site');

connectDb()
  .then(() => Promise.all([Intervention.syncIndexes(), Site.syncIndexes()])) // garantit les index 2dsphere
  .then(() => app.listen(env.port, () => console.log(`API sur http://localhost:${env.port}`)))
  .catch((e) => { console.error('Démarrage impossible :', e.message); process.exit(1); });
