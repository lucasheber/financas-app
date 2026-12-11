<div align="center">

# 💰 Finanças App

**Controle financeiro pessoal moderno, seguro e 100% gratuito na nuvem (R$ 0/mês).**  
Web-first & Mobile-first (PWA instalável no iPhone) • API REST separada • PostgreSQL Serverless • Login Google com Allowlist estrita de Gmails.

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Hono](https://img.shields.io/badge/API-Hono_Workers-E36002?style=flat-square&logo=hono&logoColor=white)
![Neon Postgres](https://img.shields.io/badge/DB-Neon_PostgreSQL-00E599?style=flat-square&logo=postgresql&logoColor=black)
![Vitest](https://img.shields.io/badge/Tests-32_Passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![CI/CD](https://github.com/lucasheber/financas-app/actions/workflows/ci-cd.yml/badge.svg)

</div>

---

## ✨ Pilares do Produto

- **⚡ Visão Imediata ("Bater o Olho")**: Tela Inicial comparando **Saldo Atual** (somando apenas contas/caixinhas habilitadas em Configurações) × **Dívidas Atuais / Tudo que Devo** (faturas, parcelas futuras e empréstimos — **nunca** incluindo despesas fixas/recorrentes) + **Saldo Líquido** e resumo de **Despesas Mensais**.
- **🏦 Contas, Caixinhas & Cartões**: suporte a múltiplas **Caixinhas/Cofrinhos** dentro da mesma conta (ex: *Nubank → Caixinha Pedaleira*, *Nubank → Reserva*) e controle de limites/faturas automáticas por fechamento e vencimento.
- **📄 Motor de Importação OFX**: parser puro para **OFX 1.x (SGML — bancos brasileiros)** e **2.x (XML)**, detecção `UTF-8`/`Windows-1252`, deduplicação idempotente em 2 camadas (`FITID` + hash determinístico), preview de conciliação e **Desfazer importação**.
- **🎯 Metas & Objetivos Visuais**: ícones, cores vivas, barra de progresso, vínculo direto com Conta/Caixinha, previsão exata em meses (*"Em 10 meses você conquista"*) e simulador com slider.
- **📈 Planos Financeiros**: comparação **Avalanche × Bola de Neve** para quitação de dívidas, projeção de fluxo de caixa (3, 6 e 12 meses) e verificação de capacidade mensal de aportes.
- **🔐 Autenticação Google OAuth 2.0 + Allowlist Estrita**: apenas os Gmails explicitamente autorizados por você conseguem acessar o app e a API, com isolamento total de dados por `user_id` e sessões `HttpOnly` (zero tokens no `localStorage`).

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    User["📱 Usuário (Web / iPhone PWA)"] --> Pages["☁️ Cloudflare Pages<br/>React 19 + Vite + TanStack Query"]
    Pages -->|"/api/* (Same-Origin Proxy)<br/>functions/api/[[path]].ts"| Worker["⚡ Cloudflare Worker<br/>API Separada (Hono + Zod)"]
    Worker -->|"OAuth 2.0 + PKCE<br/>+ Allowlist de Gmails"| Google["🔐 Google Identity"]
    Worker -->|"Drizzle ORM<br/>Isolamento por user_id"| Neon[("🐘 Neon PostgreSQL<br/>Centavos inteiros")]
```

> **Por que proxy same-origin em `functions/api/[[path]].ts`?**  
> Permite hospedar o frontend em `*.pages.dev` e a API separada em `*.workers.dev` (ambos **R$ 0/mês**) mantendo cookies `HttpOnly; Secure; SameSite=Lax` funcionando perfeitamente inclusive no **Safari / iPhone PWA** sem bloqueios cross-site (ITP).

---

## 🤖 Guia para Agentes de IA (Onboarding Obrigatório)

> [!IMPORTANT]
> **Se você é um agente de IA (Antigravity, Claude Code, Cursor, Codex, Copilot, etc.) trabalhando neste repositório, LEIA OS DOCUMENTOS ABAIXO ANTES DE ALTERAR QUALQUER CÓDIGO.**

Este projeto segue rigorosamente **Spec-Driven Development (SDD)**. As especificações são a **fonte da verdade** — nenhuma regra de negócio ou contrato de dados deve ser alterado sem antes atualizar a spec correspondente.

### Ordem obrigatória de leitura para agentes
1. **[`GEMINI.md`](./GEMINI.md)** — Memória permanente do projeto, preferências do usuário, regras arquiteturais inegociáveis e estado atual.
2. **[`specs/00-constitution.md`](./specs/00-constitution.md)** — Constituição SDD (precisão monetária em centavos inteiros, taxas em `bps`, domínio puro sem acoplamento com UI/DB, privacidade e testes).
3. **[`specs/01-domain-model.md`](./specs/01-domain-model.md)** — Modelo de domínio, entidades, invariantes e fórmulas canônicas.
4. **[`specs/08-cloud-api-auth.md`](./specs/08-cloud-api-auth.md)** — Contrato da API REST (`api/`), schema PostgreSQL (Drizzle/Neon) e política de segurança Google OAuth 2.0 + Allowlist.
5. **Specs específicas da tarefa** (ler conforme o módulo que você for modificar):
   - Importação OFX → [`specs/02-ofx-import-spec.md`](./specs/02-ofx-import-spec.md)
   - Dashboard, Contas, Cartões & Dívidas → [`specs/03-features-dashboard-debts.md`](./specs/03-features-dashboard-debts.md)
   - Metas, Caixinhas & Planos → [`specs/04-features-investments-plans.md`](./specs/04-features-investments-plans.md)
   - Arquitetura UI & iOS/Capacitor → [`specs/05-architecture-and-ui.md`](./specs/05-architecture-and-ui.md)
   - Roadmap & Milestones → [`specs/06-roadmap-tasks.md`](./specs/06-roadmap-tasks.md)
   - Auditoria de Código & SOLID → [`specs/07-code-audit-report.md`](./specs/07-code-audit-report.md)

### Regras inegociáveis antes de finalizar qualquer entrega
- **Dinheiro sempre em centavos inteiros** (`amountCents: number` / `BIGINT` no Postgres, **zero float**). Taxas sempre em *basis points* (`bps`).
- **Domínio puro**: `src/domain/` não pode importar React, DOM, `fetch` ou Dexie.
- **Segurança & Segredos**: nunca commitar ou imprimir `.env.local`, `.neon` ou `api/.dev.vars`. Toda query na API deve filtrar por `userId` vindo da sessão autenticada.
- **Quality Gate obrigatório**: rodar e garantir verde antes de concluir:
  ```bash
  npm run typecheck && npm run test:run && npm run build
  npm --prefix api run typecheck && npm --prefix api run test:run
  ```
- **Git**: usar sempre **Conventional Commits** (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`).

---

## 📚 Mapa Completo da Documentação

| Documento | O que você encontra lá |
| :--- | :--- |
| [`GEMINI.md`](./GEMINI.md) | Contexto permanente do projeto, preferências visuais e regras para agentes |
| [`specs/README.md`](./specs/README.md) | Índice e fluxo do Spec-Driven Development |
| [`specs/00-constitution.md`](./specs/00-constitution.md) | Princípios inegociáveis, centavos, idempotência e qualidade |
| [`specs/01-domain-model.md`](./specs/01-domain-model.md) | Diagrama ER, 12 entidades financeiras e contratos TypeScript/Zod |
| [`specs/02-ofx-import-spec.md`](./specs/02-ofx-import-spec.md) | Parser OFX 1.x/2.x, encoding BR, deduplicação e cenários Gherkin |
| [`specs/03-features-dashboard-debts.md`](./specs/03-features-dashboard-debts.md) | Tela Inicial (*Saldo × Dívidas*), Configurações, Contas/Cartões e Dívidas |
| [`specs/04-features-investments-plans.md`](./specs/04-features-investments-plans.md) | Metas/Objetivos com Caixinhas, simulador e Planos (Avalanche × Bola de Neve) |
| [`specs/05-architecture-and-ui.md`](./specs/05-architecture-and-ui.md) | Design System mobile-first, paleta viva e empacotamento iOS/Capacitor |
| [`specs/06-roadmap-tasks.md`](./specs/06-roadmap-tasks.md) | Backlog e status dos marcos M0 a M8 |
| [`specs/07-code-audit-report.md`](./specs/07-code-audit-report.md) | Relatório de auditoria SOLID, DRY e otimização de bundle |
| [`specs/08-cloud-api-auth.md`](./specs/08-cloud-api-auth.md) | API REST separada, schema Neon Postgres e Auth Google Allowlist em 3 camadas |

---

## 🛠️ Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend (Web & PWA)** | React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, TanStack Query, React Router 7, Lucide Icons, Recharts, Zod |
| **API Separada (`api/`)** | Cloudflare Workers, Hono 4, Drizzle ORM, Zod, Web Crypto API (PKCE + SHA-256) |
| **Banco de Dados** | Neon PostgreSQL Serverless (`@neondatabase/serverless`) |
| **Autenticação** | Google OAuth 2.0 (Authorization Code + PKCE) + Allowlist estrita de Gmails + Cookie `HttpOnly; SameSite=Lax` |
| **Testes & Qualidade** | Vitest + Testing Library (9 suítes / 32 testes cobrindo domínio, UI e segurança da API) |
| **Mobile / iOS** | PWA com safe-areas + [`capacitor.config.json`](./capacitor.config.json) pronto para Xcode |

---

## 📁 Estrutura de Pastas

```text
financas-app/
├── specs/                        # Especificações SDD (fonte da verdade)
├── api/                          # API REST separada (Cloudflare Workers + Hono + Drizzle)
│   ├── src/
│   │   ├── auth/                 # Google OAuth 2.0 + PKCE, Allowlist, Sessões SHA-256 e Middlewares
│   │   ├── db/                   # Schema PostgreSQL (Drizzle) e client Neon
│   │   ├── routes/               # Endpoints REST isolados por user_id
│   │   └── utils/                # Helpers monetários e de faturas em centavos
│   ├── wrangler.toml             # Config de deploy Cloudflare Workers
│   └── .dev.vars.example         # Template de variáveis locais da API
├── functions/
│   └── api/[[path]].ts           # Proxy Same-Origin do Cloudflare Pages -> Worker API
├── src/
│   ├── domain/                   # Regras de negócio puras + testes Vitest (zero React/DB)
│   ├── features/                 # Telas modulares (auth, dashboard, accounts, debts, investments, ofx-import, plans, settings)
│   ├── hooks/                    # Hook central reativo (useFinanceOverview via TanStack Query)
│   ├── services/                 # Facades de mutação HTTP (finance, debt, goal, ofxImport)
│   └── lib/                      # apiClient, queryClient, tema claro/escuro e utilitários
├── neon.ts                       # Configuração declarativa do projeto Neon
├── capacitor.config.json         # Empacotamento nativo iOS (Capacitor)
├── GEMINI.md                     # Memória e regras permanentes para agentes de IA
└── README.md
```

---

## 🚀 Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- Banco gratuito no [Neon](https://neon.tech)
- Credencial OAuth 2.0 (Web Application) no [Google Cloud Console](https://console.cloud.google.com/apis/credentials)

### Passo a passo
```bash
# 1. Instalar dependências do frontend e da API
npm install
npm --prefix api install

# 2. Configurar variáveis locais da API
cp api/.dev.vars.example api/.dev.vars
# Preencha DATABASE_URL (Neon), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e ALLOWED_EMAILS

# 3. Criar as tabelas no PostgreSQL (Neon)
DATABASE_URL="sua-url-neon" npm --prefix api run db:push

# 4. Rodar a API (porta 8787) em um terminal
npm --prefix api run dev

# 5. Rodar o Frontend (porta 5173 com proxy automático /api -> 8787) em outro terminal
npm run dev
```

Acesse **`http://localhost:5173`** e faça login com um dos Gmails listados em `ALLOWED_EMAILS`.

### Verificação de qualidade
```bash
# Frontend + Domínio + Suíte completa de testes
npm run typecheck && npm run test:run && npm run build

# API isolada
npm --prefix api run typecheck && npm --prefix api run test:run
```

---

## ☁️ Deploy Web 100% Gratuito (R$ 0/mês)

| Serviço | Papel | Plano |
| :--- | :--- | :--- |
| **Neon** | PostgreSQL Serverless (1 GB, nunca pausa definitivamente) | **$0/mês** |
| **Cloudflare Workers** | API REST separada (100k req/dia, 0 ms cold start) | **$0/mês** |
| **Cloudflare Pages** | Frontend SPA/PWA + Proxy `/api/*` (banda ilimitada) | **$0/mês** |
| **Google Cloud OAuth** | Autenticação segura com lista de Test Users | **$0/mês** |

### 1. Banco de Dados (Neon)
Crie o projeto no [Neon Console](https://console.neon.tech) e aplique o schema:
```bash
DATABASE_URL="sua-url-neon" npm --prefix api run db:push
```

### 2. Google Cloud OAuth 2.0 (Allowlist Camada 1)
No [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
- Configure a **Tela de Consentimento OAuth** em modo **Testing** e adicione apenas os Gmails permitidos em **Test Users**.
- Crie um **OAuth Client ID (Web Application)** com as **URIs de redirecionamento autorizadas**:
  - Produção: `https://<seu-app>.pages.dev/api/auth/google/callback`
  - Local: `http://localhost:5173/api/auth/google/callback`

### 3. API Separada (Cloudflare Workers)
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

### 4. Frontend + Service Binding (Cloudflare Workers)
```bash
npm run build
api/node_modules/.bin/wrangler deploy --config wrangler.toml
```

### 5. CI/CD Automático (GitHub Actions)
O workflow [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) roda o quality gate completo (`typecheck`, 32 testes e `build`) em todo **Pull Request** e faz **deploy automático** de `financas-api` + `financas-app` + smoke test `/api/health` sempre que houver **push na `main`**.

Para ativar, cadastre apenas **2 secrets** no GitHub (*Settings → Secrets and variables → Actions*):
- `CLOUDFLARE_API_TOKEN`: crie em [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) usando o template **Edit Cloudflare Workers**.
- `CLOUDFLARE_ACCOUNT_ID`: ID da sua conta Cloudflare (obtido no dashboard ou via `npx wrangler whoami`).

---

## 📱 Uso no iPhone (PWA & Capacitor iOS)

1. **PWA imediato**: abra a URL `https://<seu-app>.pages.dev` no Safari do iPhone → *Compartilhar* → *Adicionar à Tela de Início*.
2. **Build Nativo iOS (Xcode / TestFlight)**:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   npx cap add ios
   npm run build && npx cap sync ios
   npx cap open ios
   ```

---

## 📝 Convenções de Git

Este repositório utiliza [**Conventional Commits**](https://www.conventionalcommits.org/):

- `feat(escopo): ...` — nova funcionalidade (ex: `feat(api): add Google OAuth allowlist`)
- `fix(escopo): ...` — correção de bug
- `docs(escopo): ...` — documentação e especificações SDD
- `test(escopo): ...` — adição ou ajuste de testes
- `refactor(escopo): ...` — refatoração sem mudança de comportamento
- `chore(escopo): ...` — manutenção, build, deploy e dependências
