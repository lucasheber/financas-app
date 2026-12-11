import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sessions, users } from '../db/schema';
import type { Database } from '../db/client';
import type { AppBindings, AuthUser } from '../types';
import { generateId, randomTokenBase64Url, sha256Hex } from './crypto';

export const SESSION_COOKIE_NAME = 'financas_session';
export const OAUTH_STATE_COOKIE_NAME = 'financas_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export function isSecureCookie(c: Context<AppBindings>): boolean {
  return c.env.AUTH_COOKIE_SECURE !== 'false';
}

export async function createSession(
  c: Context<AppBindings>,
  db: Database,
  userId: string
): Promise<string> {
  const rawToken = randomTokenBase64Url(32);
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

  await db.insert(sessions).values({
    id: generateId(),
    tokenHash,
    userId,
    expiresAt,
    createdAt: now.toISOString(),
  });

  setCookie(c, SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isSecureCookie(c),
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return rawToken;
}

export async function resolveSessionUser(
  c: Context<AppBindings>,
  db: Database
): Promise<AuthUser | null> {
  const rawToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const rows = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (rows.length === 0) return null;

  const row = rows[0];
  if (new Date(row.expiresAt).getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, row.sessionId));
    return null;
  }

  return {
    id: row.userId,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatarUrl,
  };
}

export async function revokeCurrentSession(
  c: Context<AppBindings>,
  db: Database
): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE_NAME);
  if (rawToken) {
    const tokenHash = await sha256Hex(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  deleteCookie(c, SESSION_COOKIE_NAME, {
    path: '/',
    secure: isSecureCookie(c),
    sameSite: 'Lax',
  });
}
