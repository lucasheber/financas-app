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
6. [`specs/05-architecture-and-ui.md`](./specs/05-architecture-and-ui.md) — Arquitetura frontend, Dexie.js e trilha PWA → iOS (Capacitor)
7. [`specs/06-roadmap-tasks.md`](./specs/06-roadmap-tasks.md) — Roadmap executável (M0 a M7)

---

## Stack Técnica

- **React 19 + TypeScript (strict) + Vite**
- **Tailwind CSS v4** + estrutura pronta para **shadcn/ui** + **Lucide Icons** + **Recharts**
- **Dexie.js** (IndexedDB) + **Zod**
- **Vitest** + **Testing Library**
- **PWA / iOS-ready** (safe-areas, Bottom Tab Bar mobile-first, preparado para `@capacitor/ios`)

---

## Como Rodar Localmente

```bash
# Instalar dependências
npm install

# Rodar servidor de desenvolvimento
npm run dev

# Verificar tipos TypeScript
npm run typecheck

# Executar testes unitários
npm run test:run

# Build de produção
npm run build
```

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
