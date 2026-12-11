# 08 — Arquitetura Cloud, API Separada, PostgreSQL e Autenticação Google (Allowlist)

## 1. Visão Geral
O **Finanças App** passa a suportar persistência na nuvem com **API REST separada** (`api/`) e banco de dados **PostgreSQL Serverless (Neon)**, mantendo custo mensal de **R$ 0/mês** para uso pessoal/familiar na stack:

- **Frontend (SPA/PWA)**: Cloudflare Pages (`*.pages.dev`), com proxy same-origin `/api/*` via Cloudflare Pages Functions (`functions/api/[[path]].ts`) encaminhando para o Worker da API.
- **API REST Separada**: Cloudflare Workers com **Hono** + **Drizzle ORM** + **Zod** (`api/`).
- **Banco de Dados**: **Neon PostgreSQL** (`@neondatabase/serverless`) com centavos inteiros (`INTEGER`/`BIGINT`), taxas em basis points (`bps`) e isolamento estrito por `user_id`.

---

## 2. Política de Autenticação e Segurança (3 Camadas)

O acesso ao aplicativo é restrito **exclusivamente** aos endereços Gmail explicitamente autorizados pelo administrador.

### Camada 1 — Google Cloud Console
- OAuth 2.0 Web Application com **OAuth Consent Screen** em modo *Testing* e lista explícita de *Test Users* (Gmails permitidos).

### Camada 2 — Allowlist no Servidor da API
- Fluxo **OAuth 2.0 Authorization Code + PKCE (S256) + `state` anti-CSRF** em cookie temporário `HttpOnly`.
- No callback (`GET /api/auth/google/callback`), a API troca o `code` diretamente com o Google via HTTPS backchannel, obtém `userinfo` (`sub`, `email`, `email_verified`, `name`, `picture`) e exige:
  1. `email_verified === true`
  2. `email.trim().toLowerCase()` presente na variável de ambiente `ALLOWED_EMAILS` (lista separada por vírgula) **ou** na tabela `allowed_emails` com `is_active = true`.
- Caso contrário, retorna redirecionamento para `/login?error=unauthorized` (ou `403 Forbidden`), **sem criar usuário nem sessão**.

### Camada 3 — Sessão Blindada e Isolamento por Usuário
- Sessões opacas de 32 bytes aleatórios (`crypto.getRandomValues`), persistidas na tabela `sessions` apenas como **hash SHA-256** (`token_hash`).
- Cookie de sessão: `financas_session=<token>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800` (7 dias). Zero tokens em `localStorage`.
- Middleware `requireAuth` aplicado em **todas** as rotas `/api/*` (exceto `/api/health` e `/api/auth/google/*`):
  - Valida existência e expiração da sessão no PostgreSQL.
  - Revalida se o e-mail do usuário ainda está permitido na allowlist (revogação imediata).
  - Injeta `userId` no contexto da requisição.
- **Isolamento estrito (`user_id`)**: todas as consultas `SELECT`, `UPDATE` e `DELETE` nas tabelas financeiras filtram obrigatoriamente por `user_id = ctx.user.id`.
- **Proteção CSRF**: métodos mutáveis (`POST`, `PUT`, `PATCH`, `DELETE`) exigem cabeçalho `Origin` (quando presente) compatível com `WEB_ORIGIN` ou mesmo host.

---

## 3. Modelo de Dados PostgreSQL

Todas as tabelas financeiras espelham [`01-domain-model.md`](./01-domain-model.md) acrescidas de `user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE`:

- **Auth**: `users`, `sessions`, `allowed_emails`.
- **Domínio**: `accounts`, `piggy_banks`, `credit_cards`, `invoices`, `transactions`, `recurring_expenses`, `debts`, `goals`, `financial_plans`, `categories`, `categorization_rules`, `import_batches`.
- **Dinheiro**: sempre em centavos inteiros (`INTEGER` / `BIGINT`), nunca `FLOAT`/`DOUBLE`.
- **Deduplicação OFX**: índices parciais/compostos por `(user_id, account_id, fit_id)` e `(user_id, credit_card_id, fit_id)`.

---

## 4. Contrato da API REST (`/api`)

### 4.1 Saúde & Autenticação
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Healthcheck público (`{ ok: true }`) |
| `GET` | `/api/auth/google/start` | Inicia login OAuth 2.0 + PKCE |
| `GET` | `/api/auth/google/callback` | Callback do Google, valida allowlist e emite cookie `HttpOnly` |
| `GET` | `/api/auth/me` | Retorna usuário autenticado ou `401` |
| `POST` | `/api/auth/logout` | Revoga sessão no banco e remove cookie |

### 4.2 Dados Financeiros (Todas exigem `requireAuth`)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/overview` | Snapshot completo do usuário (contas, caixinhas, cartões, faturas, lançamentos, dívidas, fixas, metas, categorias, regras, lotes OFX) |
| `POST` / `PATCH` / `DELETE` | `/api/accounts` · `/api/accounts/:id` · `/api/accounts/:id/dashboard` | CRUD de contas, atualização de saldo e flag `showInDashboard` |
| `POST` / `PATCH` / `DELETE` | `/api/piggy-banks` · `/api/piggy-banks/:id/dashboard` · `/api/piggy-banks/:id` | CRUD de caixinhas e flag `showInDashboard` |
| `POST` / `DELETE` | `/api/credit-cards` · `/api/credit-cards/:id` | CRUD de cartões de crédito |
| `POST` | `/api/invoices/:id/pay` | Marca fatura como paga |
| `POST` / `DELETE` | `/api/transactions` · `/api/transactions/:id` | Lançamento manual (à vista ou parcelado) e exclusão com recálculo de fatura |
| `POST` / `PATCH` / `DELETE` | `/api/recurring-expenses` · `/api/recurring-expenses/:id/toggle` · `/api/recurring-expenses/:id` | CRUD de despesas fixas/recorrentes |
| `POST` / `POST` / `DELETE` | `/api/debts` · `/api/debts/:id/payments` · `/api/debts/:id` | CRUD de dívidas e registro de pagamento/amortização |
| `POST` / `POST` / `DELETE` | `/api/goals` · `/api/goals/:id/contribute` · `/api/goals/:id` | CRUD de metas e aporte sincronizado com caixinha |
| `POST` / `DELETE` | `/api/ofx/import` · `/api/ofx/batches/:id` | Commit de lote OFX e desfazer importação com recálculo de faturas |
| `GET` / `POST` | `/api/backup/export` · `/api/backup/import` | Exportação e restauração JSON versionado (compatível com backups locais v1) |

---

## 5. Variáveis de Ambiente & Deploy

### API (`api/` — Cloudflare Workers)
- `DATABASE_URL`: Connection string PostgreSQL do Neon (`postgresql://...`)
- `GOOGLE_CLIENT_ID`: Client ID OAuth 2.0 do Google Cloud
- `GOOGLE_CLIENT_SECRET`: Client Secret OAuth 2.0 do Google Cloud
- `ALLOWED_EMAILS`: Lista de Gmails permitidos separados por vírgula (ex: `lucas@gmail.com`)
- `WEB_ORIGIN`: URL do frontend (ex: `https://financas-app.pages.dev` ou `http://localhost:5173`)
- `AUTH_COOKIE_SECURE`: `'true'` em produção HTTPS, `'false'` em `http://localhost`

### Frontend (Cloudflare Workers com Static Assets)
- Arquivo [`wrangler.toml`](../wrangler.toml) + [`worker/index.ts`](../worker/index.ts) servindo `dist/` como SPA e encaminhando `/api/*` para o Worker `financas-api` via **Service Binding** (`API`), garantindo cookies `HttpOnly; SameSite=Lax` em same-origin.

---

## 6. Pipeline CI/CD (GitHub Actions)
- Workflow definido em [`.github/workflows/ci-cd.yml`](../.github/workflows/ci-cd.yml):
  - **Em Pull Requests e Pushes (`ci`)**: executa `typecheck`, suíte Vitest completa e `build` no frontend e na API.
  - **Em Push na `main` ou `workflow_dispatch` (`deploy`)**: após `ci` verde, faz deploy ordenado de `financas-api` → `financas-app` via `cloudflare/wrangler-action@v3` e executa smoke test em `GET /api/health`.
  - **Secrets no GitHub**: apenas `CLOUDFLARE_API_TOKEN` (escopo *Edit Cloudflare Workers*) e `CLOUDFLARE_ACCOUNT_ID`. Os secrets de runtime da API permanecem salvos no Worker na Cloudflare.
  - **Migrações de banco (`db:push`)**: executadas manualmente via CLI ao alterar `api/src/db/schema.ts`, evitando alterações destrutivas acidentais em produção.
