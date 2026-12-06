export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'The Margin Editorial Platform API',
    version: '2.0.0',
    description:
      'REST API for The Margin — independent digital magazine platform (Auth, 2FA, Active Sessions, Posts, Categories, Tags, Media, Settings, Syndication).',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Admin login (supports optional TOTP 2FA code)',
        responses: {
          '200': { description: 'Access token + refresh cookie issued' },
          '401': { description: 'Invalid credentials or 2FA code' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token pair',
        responses: { '200': { description: 'New token pair issued' } },
      },
    },
    '/posts': {
      get: {
        tags: ['Posts'],
        summary: 'List published posts with pagination & filters',
        responses: { '200': { description: 'Paginated published posts' } },
      },
      post: {
        tags: ['Posts'],
        summary: 'Create a new post (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Post created' } },
      },
    },
    '/posts/slug/{slug}': {
      get: {
        tags: ['Posts'],
        summary: 'Get a published post by slug',
        parameters: [
          { name: 'slug', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '200': { description: 'Post details' },
          '404': { description: 'Post not found' },
        },
      },
    },
    '/categories': {
      get: {
        tags: ['Taxonomy'],
        summary: 'List all categories',
        responses: { '200': { description: 'Categories list' } },
      },
    },
    '/tags': {
      get: {
        tags: ['Taxonomy'],
        summary: 'List all tags',
        responses: { '200': { description: 'Tags list' } },
      },
    },
    '/security/2fa/status': {
      get: {
        tags: ['Security'],
        summary: 'Check Admin 2FA (TOTP) status',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: '2FA status' } },
      },
    },
    '/security/2fa/setup': {
      post: {
        tags: ['Security'],
        summary: 'Generate TOTP secret, otpauth URI, and backup codes',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: '2FA setup payload' } },
      },
    },
    '/security/sessions': {
      get: {
        tags: ['Security'],
        summary: 'List active Admin sessions stored in Redis',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Active sessions list' } },
      },
      delete: {
        tags: ['Security'],
        summary: 'Revoke all active Admin sessions',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'All sessions revoked' } },
      },
    },
  },
} as const;
