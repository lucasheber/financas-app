import { ShieldCheck, Wallet } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized:
    'Acesso negado: este Gmail não está na lista de e-mails autorizados pelo administrador.',
  email_unverified: 'Sua conta Google precisa ter o e-mail verificado para acessar.',
  invalid_state: 'Sessão de autenticação expirada ou inválida. Tente entrar novamente.',
  oauth_cancelled: 'Login com Google cancelado.',
  google_exchange_failed: 'Não foi possível validar seu login com o Google. Tente novamente.',
};

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const errorCode = searchParams.get('error');
  const errorMessage = errorCode
    ? ERROR_MESSAGES[errorCode] ?? 'Erro ao autenticar com o Google.'
    : null;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-violet-500/5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30">
            <Wallet className="h-7 w-7" />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Finanças App
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Controle financeiro pessoal na nuvem com acesso restrito a contas Google autorizadas.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {errorMessage}
          </div>
        )}

        <a
          href="/api/auth/google/start"
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition-all hover:brightness-110 active:scale-[0.99]"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.2 14.69 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.28s4.01 8.98 8.97 8.98c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.14-1.39z"
            />
          </svg>
          Entrar com Google
        </a>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Autenticação OAuth 2.0 + PKCE • Allowlist estrita no servidor</span>
        </div>
      </div>
    </div>
  );
}
