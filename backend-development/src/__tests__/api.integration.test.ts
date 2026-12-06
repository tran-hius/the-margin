import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { App } from '../app.js';

describe('API Integration Smoke Tests', () => {
  const { app } = new App();

  it('GET /health responds with structured health status', async () => {
    const res = await request(app).get('/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('success');
  });

  it('GET /api/v1/docs serves interactive Swagger UI HTML', async () => {
    const res = await request(app).get('/api/v1/docs');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('GET /api/v1/docs/openapi.json returns OpenAPI 3.1 schema', async () => {
    const res = await request(app).get('/api/v1/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.1.0');
    expect(res.body.paths['/security/sessions']).toBeDefined();
  });

  it('GET /api/v1/security/sessions requires Admin authentication', async () => {
    const res = await request(app).get('/api/v1/security/sessions');
    expect(res.status).toBe(401);
  });
});
