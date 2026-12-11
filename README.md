# Finanças App

Aplicativo de controle financeiro pessoal **local-first**, **Web-first / Mobile-first (PWA)** e arquitetado para empacotamento **iOS (Capacitor)**, desenvolvido seguindo **Spec-Driven Development (SDD)**.

## Pilares do Produto

- **Visão Imediata ("Bater o Olho")**: Tela Inicial comparando direto **Saldo Atual** (somando apenas as contas habilitadas em Configurações) × **Dívidas Atuais / Tudo que Devo** (faturas, parcelas futuras e empréstimos — **excluindo despesas fixas/recorrentes**), além do resumo de **Despesas Mensais**.
- **Importação OFX Confiável**: suporte a OFX 1.x (SGML — padrão de bancos brasileiros) e 2.x (XML), decodificação `UTF-8`/`Windows-1252`, deduplicação idempotente em 2 camadas e preview de conciliação.
- **Contas, Caixinhas & Cartões**: múltiplas **Caixinhas/Cofrinhos** dentro da mesma conta (ex: *Nubank → Caixinha Pedaleira*, *Nubank → Reserva*) e controle de limites/faturas futuras de cartão.
- **Metas & Objetivos Visuais**: ícones, barra de progresso, indicação exata da Conta/Caixinha e cálculo automático em meses (*"No ritmo de R$ 150/mês, você conquista em 10 meses"*).
- **Planos Financeiros**: quitação de dívidas (**Avalanche** vs. **Bola de Neve**), orçamento mensal por categoria e projeção de fluxo de caixa.
- **100% Privado & Offline**: dados armazenados localmente em IndexedDB (**Dexie.js**) com backup/restore em JSON.

---

## Documentação (Spec-Driven Development)

Toda regra de negócio, contrato de dados e arquitetura nasce primeiro em [`specs/`](./specs/README.md):

1. [`specs/00-constitution.md`](./specs/00-constitution.md) — Princípios inegociáveis (centavos, idempotência, local-first, iOS-ready)
2. [`specs/01-domain-model.md`](./specs/01-domain-model.md) — Entidades, diagrama ER e fórmulas canônicas
3. [`specs/02-ofx-import-spec.md`](./specs/02-ofx-import-spec.md) — Parser OFX, deduplicação e critérios Gherkin
4. [`specs/03-features-dashboard-debts.md`](./specs/03-features-dashboard-debts.md) — Tela Inicial (*Saldo × Dívidas*), Configurações, Contas/Cartões e Dívidas
5. [`specs/04-features-investments-plans.md`](./specs/04-features-investments-plans.md) — Metas/Objetivos com Caixinhas e Planos Financeiros
6. [`specs/05-architecture-and-ui.md`](./specs/05-architecture-and-ui.md) — Arquitetura frontend e trilha PWA → iOS (Capacitor)
7. [`specs/06-roadmap-tasks.md`](./specs/06-roadmap-tasks.md) — Roadmap executável (M0 a M8)
8. [`specs/08-cloud-api-auth.md`](./specs/08-cloud-api-auth.md) — Arquitetura Cloud Web, API separada (Hono/Workers), Neon PostgreSQL e Auth Google Allowlist

---

## Stack Técnica

- **Frontend**: React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + TanStack Query + Zod
- **API Separada (`api/`)**: Cloudflare Workers + Hono + Drizzle ORM + Zod
- **Banco de Dados**: Neon PostgreSQL (Serverless, plano gratuito $0/mês)
- **Autenticação**: Google OAuth 2.0 + PKCE + Allowlist estrita de Gmails + Sessões SHA-256 em cookie `HttpOnly`
- **Testes**: Vitest + Testing Library (32 testes entre domínio, UI e segurança da API)
- **PWA / iOS-ready**: safe-areas, Bottom Tab Bar mobile-first, proxy same-origin `functions/api/[[path]].ts` e `@capacitor/ios`

---

## Como Rodar Localmente (Frontend + API + Neon)

```bash
# 1. Instalar dependências do frontend e da API
npm install
npm --prefix api install

# 2. Configurar variáveis locais da API
cp api/.dev.vars.example api/.dev.vars
# Preencha DATABASE_URL (Neon), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e ALLOWED_EMAILS

# 3. Criar as tabelas no PostgreSQL (Neon)
DATABASE_URL="sua-url-neon" npm --prefix api run db:push

# 4. Rodar API (porta 8787) e Frontend (porta 5173 com proxy /api -> 8787)
npm --prefix api run dev
npm run dev

# 5. Qualidade (typecheck, testes e build)
npm run typecheck && npm run test:run && npm run build
npm --prefix api run typecheck && npm --prefix api run test:run
```

---

## Deploy Web 100% Gratuito (R$ 0/mês — Cloudflare + Neon)

1. **Banco de Dados (Neon — $0/mês)**:
   - Crie uma conta em [neon.tech](https://neon.tech), crie o projeto `financas-app` e copie a `DATABASE_URL`.
   - Rode `DATABASE_URL="sua-url-neon" npm --prefix api run db:push` para criar todas as tabelas.
2. **Google Cloud OAuth 2.0 ($0)**:
   - No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), configure a **Tela de Consentimento OAuth** em modo **Testing** e adicione seus Gmails em **Test Users**.
   - Crie uma credencial **OAuth Client ID (Web Application)** com Redirect URI autorizado:
     - Produção: `https://<seu-app>.pages.dev/api/auth/google/callback`
     - Local: `http://localhost:5173/api/auth/google/callback`
3. **API Separada (Cloudflare Workers — $0/mês)**:
   ```bash
   cd api
   npx wrangler login
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put ALLOWED_EMAILS   # ex: voce@gmail.com,outro@gmail.com
   npx wrangler secret put WEB_ORIGIN       # ex: https://financas-app.pages.dev
   npm run deploy
   ```
   Copie a URL gerada do Worker (ex: `https://financas-api.<subdominio>.workers.dev`).
4. **Frontend + Proxy Same-Origin (Cloudflare Pages — $0/mês)**:
   - Conecte este repositório no **Cloudflare Pages** com Build command `npm run build` e Output directory `dist`.
   - Em *Settings → Environment variables*, adicione `API_ORIGIN` apontando para a URL do Worker (ou configure um *Service Binding* chamado `API` para `financas-api`).
   - O arquivo [`functions/api/[[path]].ts`](./functions/api/[[path]].ts) faz o proxy same-origin `/api/*`, garantindo cookies `HttpOnly; SameSite=Lax` funcionando perfeitamente no Chrome e no **Safari/iPhone PWA**.

---

## Como Empacotar para iOS (PWA & Capacitor / Xcode)

1. **Uso imediato no iPhone (PWA)**: abra a URL do app no Safari do iPhone → *Compartilhar* → *Adicionar à Tela de Início*.
2. **Build Nativo iOS (App Store / TestFlight via Capacitor)**:
   O arquivo [`capacitor.config.json`](./capacitor.config.json) já está configurado apontando para `dist/`. Com Xcode instalado no Mac:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npm run build && npx cap sync ios
npx cap open ios
```

---

## Estrutura de Pastas

```text
├── specs/                  # Especificações SDD (fonte da verdade)
├── public/                 # Assets estáticos e manifest.webmanifest (PWA/iOS)
├── src/
│   ├── domain/             # Regras puras em TypeScript (money, goals, types, ofx)
│   ├── db/                 # Schema Dexie.js (IndexedDB)
│   ├── components/         # Layout (AppShell) e UI reutilizável
│   ├── features/           # Módulos por domínio (dashboard, ofx, accounts, debts, investments, plans, settings)
│   └── lib/                # Utilitários compartilhados
└── README.md
```

---

## Convenções de Git

Este repositório utiliza **Conventional Commits**:

- `feat(escopo): ...` — nova funcionalidade (ex: `feat(ofx): add SGML 1.x parser`)
- `fix(escopo): ...` — correção de bug
- `docs(escopo): ...` — documentação e especificações SDD
- `test(escopo): ...` — adição ou ajuste de testes
- `refactor(escopo): ...` — refatoração sem mudança de comportamento
- `chore: ...` — manutenção, build e dependências
