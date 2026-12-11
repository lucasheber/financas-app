import type { MiddlewareHandler } from 'hono';
import { createDb } from '../db/client';
import type { AppBindings } from '../types';
import { isEmailAllowed } from './allowlist';
import { resolveSessionUser, revokeCurrentSession } from './session';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const attachDb: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (!c.env.DATABASE_URL) {
    return c.json({ error: 'DATABASE_URL não configurada no servidor' }, 500);
  }
  c.set('db', createDb(c.env.DATABASE_URL));
  await next();
};

export const securityHeaders: MiddlewareHandler<AppBindings> = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (c.env.AUTH_COOKIE_SECURE !== 'false') {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
};

/**
 * Proteção CSRF complementar ao SameSite=Lax:
 * exige que o header Origin (quando enviado pelo navegador em métodos mutáveis)
 * coincida com WEB_ORIGIN ou com o próprio host da requisição.
 */
export const csrfOriginGuard: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (MUTATING_METHODS.has(c.req.method.toUpperCase())) {
    const origin = c.req.header('Origin');
    if (origin) {
      const allowedOrigin = c.env.WEB_ORIGIN?.replace(/\/$/, '');
      const requestOrigin = new URL(c.req.url).origin;
      if (origin !== allowedOrigin && origin !== requestOrigin) {
        return c.json({ error: 'Origem não autorizada (CSRF check)' }, 403);
      }
    }
  }
  await next();
};

export const requireAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  const db = c.get('db');
  const user = await resolveSessionUser(c, db);
  if (!user) {
    return c.json({ error: 'Não autenticado' }, 401);
  }

  const stillAllowed = await isEmailAllowed(user.email, c.env.ALLOWED_EMAILS, db);
  if (!stillAllowed) {
    await revokeCurrentSession(c, db);
    return c.json({ error: 'E-mail não autorizado' }, 403);
  }

  c.set('user', user);
  await next();
};
