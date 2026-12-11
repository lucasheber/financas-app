import { eq } from 'drizzle-orm';
import { allowedEmails } from '../db/schema';
import type { Database } from '../db/client';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function parseAllowedEmailsEnv(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((item) => normalizeEmail(item))
      .filter((item) => item.length > 0 && item.includes('@'))
  );
}

/**
 * Valida se o e-mail está explicitamente autorizado:
 * 1) Na variável de ambiente `ALLOWED_EMAILS` (fonte primária imutável via secret)
 * 2) OU na tabela `allowed_emails` com `is_active = true` (se fornecida instância do DB)
 */
export async function isEmailAllowed(
  email: string,
  allowedEmailsEnv: string | undefined,
  db?: Database
): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes('@')) return false;

  const envSet = parseAllowedEmailsEnv(allowedEmailsEnv);
  if (envSet.has(normalized)) {
    return true;
  }

  if (!db) return false;

  const rows = await db
    .select({ email: allowedEmails.email, isActive: allowedEmails.isActive })
    .from(allowedEmails)
    .where(eq(allowedEmails.email, normalized))
    .limit(1);

  return rows.length > 0 && rows[0].isActive === true;
}
