import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { isEmailAllowed, normalizeEmail } from '../auth/allowlist';
import { generateId, randomTokenBase64Url } from '../auth/crypto';
import { buildGoogleAuthUrl, exchangeGoogleCodeForUser } from '../auth/google';
import {
  createSession,
  isSecureCookie,
  OAUTH_STATE_COOKIE_NAME,
  resolveSessionUser,
  revokeCurrentSession,
} from '../auth/session';
import { categories, users } from '../db/schema';
import type { AppBindings } from '../types';

const DEFAULT_CATEGORIES = [
  { key: 'cat-food', name: 'Alimentação', kind: 'expense', icon: 'utensils', color: '#f97316' },
  { key: 'cat-housing', name: 'Moradia', kind: 'expense', icon: 'home', color: '#6366f1' },
  { key: 'cat-transport', name: 'Transporte', kind: 'expense', icon: 'car', color: '#0ea5e9' },
  { key: 'cat-health', name: 'Saúde', kind: 'expense', icon: 'heart', color: '#ec4899' },
  { key: 'cat-leisure', name: 'Lazer', kind: 'expense', icon: 'gamepad-2', color: '#8b5cf6' },
  { key: 'cat-subscriptions', name: 'Assinaturas', kind: 'expense', icon: 'repeat', color: '#f59e0b' },
  { key: 'cat-shopping', name: 'Compras', kind: 'expense', icon: 'shopping-bag', color: '#f43f5e' },
  { key: 'cat-salary', name: 'Salário', kind: 'income', icon: 'briefcase', color: '#10b981' },
  { key: 'cat-extra', name: 'Renda Extra', kind: 'income', icon: 'sparkles', color: '#14b8a6' },
];

export const authRoutes = new Hono<AppBindings>();

function getRedirectUri(c: { req: { url: string }; env: { WEB_ORIGIN: string } }): string {
  const base = c.env.WEB_ORIGIN?.replace(/\/$/, '') || new URL(c.req.url).origin;
  return `${base}/api/auth/google/callback`;
}

authRoutes.get('/google/start', async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID || !c.env.GOOGLE_CLIENT_SECRET) {
    return c.json({ error: 'Google OAuth não configurado no servidor' }, 500);
  }

  const state = randomTokenBase64Url(24);
  const codeVerifier = randomTokenBase64Url(32);

  setCookie(c, OAUTH_STATE_COOKIE_NAME, JSON.stringify({ state, codeVerifier }), {
    httpOnly: true,
    secure: isSecureCookie(c),
    sameSite: 'Lax',
    path: '/',
    maxAge: 600, // 10 minutos
  });

  const authUrl = await buildGoogleAuthUrl({
    clientId: c.env.GOOGLE_CLIENT_ID,
    redirectUri: getRedirectUri(c),
    state,
    codeVerifier,
  });

  return c.redirect(authUrl, 302);
});

authRoutes.get('/google/callback', async (c) => {
  const webOrigin = c.env.WEB_ORIGIN?.replace(/\/$/, '') || '';
  const loginFail = (reason: string) => c.redirect(`${webOrigin}/login?error=${reason}`, 302);

  const errorParam = c.req.query('error');
  if (errorParam) {
    return loginFail('oauth_cancelled');
  }

  const code = c.req.query('code');
  const returnedState = c.req.query('state');
  const rawStateCookie = getCookie(c, OAUTH_STATE_COOKIE_NAME);

  deleteCookie(c, OAUTH_STATE_COOKIE_NAME, {
    path: '/',
    secure: isSecureCookie(c),
    sameSite: 'Lax',
  });

  if (!code || !returnedState || !rawStateCookie) {
    return loginFail('invalid_state');
  }

  let parsedCookie: { state?: string; codeVerifier?: string };
  try {
    parsedCookie = JSON.parse(rawStateCookie) as { state?: string; codeVerifier?: string };
  } catch {
    return loginFail('invalid_state');
  }

  if (!parsedCookie.state || !parsedCookie.codeVerifier || parsedCookie.state !== returnedState) {
    return loginFail('invalid_state');
  }

  let googleUser;
  try {
    googleUser = await exchangeGoogleCodeForUser({
      code,
      clientId: c.env.GOOGLE_CLIENT_ID,
      clientSecret: c.env.GOOGLE_CLIENT_SECRET,
      redirectUri: getRedirectUri(c),
      codeVerifier: parsedCookie.codeVerifier,
    });
  } catch {
    return loginFail('google_exchange_failed');
  }

  // Camada 2: Exigir e-mail verificado pelo Google + Allowlist estrita
  if (!googleUser.email_verified) {
    return loginFail('email_unverified');
  }

  const db = c.get('db');
  const email = normalizeEmail(googleUser.email);
  const allowed = await isEmailAllowed(email, c.env.ALLOWED_EMAILS, db);
  if (!allowed) {
    return loginFail('unauthorized');
  }

  const now = new Date().toISOString();
  const existingUsers = await db
    .select()
    .from(users)
    .where(eq(users.googleSub, googleUser.sub))
    .limit(1);

  let userId: string;
  if (existingUsers.length > 0) {
    userId = existingUsers[0].id;
    await db
      .update(users)
      .set({
        email,
        name: googleUser.name?.trim() || existingUsers[0].name,
        avatarUrl: googleUser.picture ?? existingUsers[0].avatarUrl,
        updatedAt: now,
      })
      .where(eq(users.id, userId));
  } else {
    userId = generateId();
    await db.insert(users).values({
      id: userId,
      googleSub: googleUser.sub,
      email,
      name: googleUser.name?.trim() || email.split('@')[0],
      avatarUrl: googleUser.picture ?? null,
      createdAt: now,
      updatedAt: now,
    });

    // Seed das categorias padrão apenas para o novo usuário
    await db.insert(categories).values(
      DEFAULT_CATEGORIES.map((cat) => ({
        id: `${userId}_${cat.key}`,
        userId,
        name: cat.name,
        kind: cat.kind,
        icon: cat.icon,
        color: cat.color,
        parentId: null,
      }))
    );
  }

  await createSession(c, db, userId);
  return c.redirect(`${webOrigin}/`, 302);
});

authRoutes.get('/me', async (c) => {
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

  return c.json({ user });
});

authRoutes.post('/logout', async (c) => {
  const db = c.get('db');
  await revokeCurrentSession(c, db);
  return c.json({ ok: true });
});
