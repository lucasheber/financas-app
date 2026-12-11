import { describe, expect, it } from 'vitest';
import { isEmailAllowed, normalizeEmail, parseAllowedEmailsEnv } from './allowlist';

describe('Allowlist de Gmails (Camada 2 de Segurança)', () => {
  it('normaliza espaços e maiúsculas corretamente', () => {
    expect(normalizeEmail('  Lucas.Heber@Gmail.COM  ')).toBe('lucas.heber@gmail.com');
  });

  it('interpreta lista separada por vírgula ignorando entradas vazias/inválidas', () => {
    const set = parseAllowedEmailsEnv(' A@gmail.com , , invalido, B@gmail.com ');
    expect(set.has('a@gmail.com')).toBe(true);
    expect(set.has('b@gmail.com')).toBe(true);
    expect(set.has('invalido')).toBe(false);
    expect(set.size).toBe(2);
  });

  it('permite apenas e-mails explicitamente cadastrados em ALLOWED_EMAILS', async () => {
    const envList = 'lucas@gmail.com, esposa@gmail.com';
    expect(await isEmailAllowed('LUCAS@GMAIL.COM', envList)).toBe(true);
    expect(await isEmailAllowed('  esposa@gmail.com ', envList)).toBe(true);
    expect(await isEmailAllowed('intruso@gmail.com', envList)).toBe(false);
    expect(await isEmailAllowed('', envList)).toBe(false);
  });

  it('bloqueia tudo quando ALLOWED_EMAILS está vazio (fail-closed)', async () => {
    expect(await isEmailAllowed('lucas@gmail.com', '')).toBe(false);
    expect(await isEmailAllowed('lucas@gmail.com', undefined)).toBe(false);
  });
});
