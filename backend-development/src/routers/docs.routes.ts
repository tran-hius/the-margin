import { Request, Response, Router } from 'express';
import { env } from '../config/env.js';
import { openApiSpec } from '../docs/openapi.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>The Margin API Docs (OpenAPI 3.1)</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/api/v1/docs/openapi.json',
        dom_id: '#swagger-ui',
      });
    };
  </script>
</body>
</html>`;

export function createDocsRouter(): Router {
  const router = Router();

  if (env.isProduction) {
    router.use(authenticate, authorize('ADMIN'));
  }

  router.get('/openapi.json', (_req: Request, res: Response) => {
    res.status(200).json(openApiSpec);
  });

  router.get('/', (_req: Request, res: Response) => {
    res.status(200).type('html').send(SWAGGER_HTML);
  });

  return router;
}
