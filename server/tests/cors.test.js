import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';

process.env.CLIENT_URL = ' https://workspace.example/ , https://another-workspace.example/// ';
const { default: app } = await import('../app.js');

const productionOrigin = 'https://accessaudit-9cbn.vercel.app';

test('allows the production frontend origin', async () => {
  const response = await request(app).get('/api/health').set('Origin', productionOrigin);

  assert.equal(response.status, 200);
  assert.equal(response.headers['access-control-allow-origin'], productionOrigin);
});

test('allows localhost and configured comma-separated origins after normalization', async () => {
  for (const origin of [
    'http://localhost:5173',
    'https://workspace.example',
    'https://another-workspace.example'
  ]) {
    const response = await request(app).get('/api/health').set('Origin', origin);
    assert.equal(response.status, 200, `${origin} should be allowed`);
    assert.equal(response.headers['access-control-allow-origin'], origin);
  }
});

test('rejects origins not in the allowlist', async () => {
  const response = await request(app).get('/api/health').set('Origin', 'https://malicious.example');

  assert.equal(response.status, 403);
  assert.equal(response.body.error.message, 'Origin is not allowed by CORS.');
  assert.equal(response.headers['access-control-allow-origin'], undefined);
});

test('allows requests without an Origin header', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.equal(response.headers['access-control-allow-origin'], undefined);
});

test('handles allowed OPTIONS preflight requests', async () => {
  const response = await request(app)
    .options('/api/auth/login')
    .set('Origin', productionOrigin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'authorization,content-type');

  assert.equal(response.status, 204);
  assert.equal(response.headers['access-control-allow-origin'], productionOrigin);
  assert.match(response.headers['access-control-allow-methods'], /POST/);
  assert.match(response.headers['access-control-allow-headers'], /authorization/i);
  assert.match(response.headers['access-control-allow-headers'], /content-type/i);
});
