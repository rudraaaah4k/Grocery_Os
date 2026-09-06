import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { load } from 'js-yaml';
import fs from 'fs';
import path from 'path';

const router = Router();

try {
  const docPath = path.resolve(process.cwd(), 'openapi.yaml');
  const fileContents = fs.readFileSync(docPath, 'utf8');
  const swaggerDocument = load(fileContents) as object;
  
  router.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
} catch (error) {
  console.error('Failed to load openapi.yaml', error);
  router.use('/', (_req, res) => {
    res.status(500).send('API Documentation is currently unavailable.');
  });
}

export default router;
