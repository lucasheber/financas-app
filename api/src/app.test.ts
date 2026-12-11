import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import type { Env } from './types';

const TEST_ENV: Env = {
  DATABASE_URL: 'postgresql://fake:fake@localhost:5432/fake',
  GOOGLE_CLIENT_ID: 'test-client-id',
  GOOGLE_CLIENT_SECRET: 'test-client-secret',
  ALLOWED_EMAILS: 'permitido@gmail.com',
  WEB_ORIGIN: 'https://financas-app.pages.dev',
  AUTH_COOKIE_SECURE: 'true',
};

describe('Segurança HTTP da API (financas-api)', () => {
  const app = createApp();

  it('responde 200 no healthcheck com headers de segurança', async () => {
    const res = await app.request('/api/health', {}, TEST_ENV);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, service: 'financas-api' });
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    expect(res.headers.get('Strict-Transport-Security')).toContain('max-age=');
  });

  it('bloqueia acesso sem sessão em rotas protegidas (/api/overview)', async () => {
    const res = await app.request('/api/overview', {}, TEST_ENV);
    expect(res.status).toBe(401);
  });

  it('bloqueia atualização de saldo de conta sem sessão (PATCH /api/accounts/:id)', async () => {
    const res = await app.request(
      '/api/accounts/acc-1',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initialBalanceCents: 250000 }),
      },
      TEST_ENV
    );
    expect(res.status).toBe(401);
  });

  it('bloqueia CSRF quando Origin não coincide com WEB_ORIGIN em método mutável', async () => {
    const res = await app.request(
      '/api/accounts',
      {
        method: 'POST',
        headers: {
          Origin: 'https://site-malicioso.evil',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Teste' }),
      },
      TEST_ENV
    );
    expect(res.status).toBe(403);
  });

  it('inicia fluxo Google OAuth 2.0 com PKCE e cookie HttpOnly de state', async () => {
    const res = await app.request('/api/auth/google/start', {}, TEST_ENV);
    expect(res.status).toBe(302);
    const location = res.headers.get('Location') ?? '';
    expect(location).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(location).toContain('code_challenge_method=S256');
    expect(location).toContain('client_id=test-client-id');
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('financas_oauth_state=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
  });

  it('rejeita callback Google sem state cookie válido (proteção anti-CSRF)', async () => {
    const res = await app.request('/api/auth/google/callback?code=abc&state=forged', {}, TEST_ENV);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe(
      'https://financas-app.pages.dev/login?error=invalid_state'
    );
  });
});
