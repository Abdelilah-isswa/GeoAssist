const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');

// Lit le fichier openapi.yaml et publie la documentation sur /api/docs
function mountSwagger(app) {
  const file = path.join(__dirname, '..', 'docs', 'openapi.yaml');
  const spec = yaml.load(fs.readFileSync(file, 'utf8'));

  app.get('/api/openapi.json', (req, res) => res.json(spec)); // même contenu, au format JSON
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'GeoAssist API' }));
}

module.exports = mountSwagger;
