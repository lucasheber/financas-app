# 05 — Arquitetura Frontend, Persistência Local-First e Trilha iOS

---

## 1. Estrutura de Diretórios (Feature-Based)

```text
financas-app/
├── specs/                        # Fonte da verdade (Spec-Driven Development)
├── public/
│   └── manifest.webmanifest      # Manifesto PWA para iOS / Android / Desktop
├── src/
│   ├── domain/                   # TypeScript puro (0% acoplamento a React/DOM)
│   │   ├── money.ts              # Operações monetárias em centavos + formatação BRL
│   │   ├── money.test.ts         # Testes unitários de precisão monetária
│   │   ├── goals.ts              # Motor de projeção de metas (meses / juros compostos)
│   │   ├── types.ts              # Contratos espelhando specs/01-domain-model.md
│   │   └── ofx/                  # (M2) Parser OFX 1.x SGML & 2.x XML + deduplicação
│   ├── db/
│   │   └── database.ts           # Dexie.js (IndexedDB) + schemas e índices
│   ├── components/
│   │   ├── layout/
│   │   │   └── AppShell.tsx      # Sidebar (Desktop) + Bottom Tab Bar (iOS/Mobile)
│   │   └── ui/                   # Componentes shadcn/ui reutilizáveis
│   ├── features/
│   │   ├── dashboard/            # Tela Inicial (Saldo Atual x Dívidas + Despesas Mensais)
│   │   ├── ofx-import/           # Fluxo de importação e conciliação OFX
│   │   ├── accounts/             # Contas, Caixinhas e Cartões/Faturas
│   │   ├── debts/                # Visão consolidada de Dívidas
│   │   ├── investments/          # Metas/Objetivos com Caixinhas e Investimentos
│   │   ├── plans/                # Quitação Avalanche/Bola de Neve, Orçamento e Fluxo
│   │   └── settings/             # Contas no Dashboard + Backup/Restore JSON
│   ├── lib/
│   │   └── utils.ts              # Helper cn() (clsx + tailwind-merge)
│   ├── App.tsx                   # Roteamento principal
│   └── main.tsx                  # Entrypoint React
└── README.md
```

---

## 2. Camada de Persistência Local-First (Dexie.js)

O banco `FinancasDB` roda no IndexedDB local do navegador/WebView com índices otimizados para consultas reativas (`useLiveQuery`):

| Tabela | Índices |
| --- | --- |
| `accounts` | `id, type, showInDashboard, isArchived` |
| `piggyBanks` | `id, accountId, showInDashboard, isArchived` |
| `creditCards` | `id, paymentAccountId, isArchived` |
| `invoices` | `id, [creditCardId+referenceMonth], creditCardId, status, dueDate` |
| `transactions` | `id, accountId, creditCardId, invoiceId, date, type, categoryId, isRecurring, [accountId+fitId], [creditCardId+fitId], importHash, importBatchId, installmentGroupId` |
| `recurringExpenses` | `id, isActive, dueDay, categoryId` |
| `debts` | `id, status, dueDay` |
| `goals` | `id, status, accountId, piggyBankId, category` |
| `financialPlans` | `id, type, status` |
| `categories` | `id, kind, parentId` |
| `categorizationRules` | `id, priority, isActive` |
| `importBatches` | `id, targetId, importedAt` |

### Versionamento e Migrações
- Toda alteração de schema incrementa `this.version(N)` no Dexie, garantindo que usuários existentes não percam dados.
- Exportação JSON inclui `schemaVersion` e `exportedAt`.

---

## 3. Estratégia Web-First → iOS

### Fase 1: Web + PWA no iPhone (Disponível desde o M0)
- `index.html` configurado com:
  - `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`
  - `<meta name="apple-mobile-web-app-capable" content="yes" />`
  - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
  - `<link rel="manifest" href="/manifest.webmanifest" />`
- CSS respeita `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)` para notch, Dynamic Island e Home Indicator do iPhone.
- Navegação adaptativa:
  - **Mobile / iOS (`< md`)**: Header enxuto + **Bottom Tab Bar** fixa inferior com os 5 acessos mais frequentes (*Início*, *Contas*, *OFX*, *Metas*, *Mais/Planos*) + atalho de Configurações no topo.
  - **Desktop (`>= md`)**: Sidebar lateral completa com todos os 7 módulos.
- Todos os botões e switches interativos seguem o mínimo de **44×44px** (Apple Human Interface Guidelines).

### Fase 2: App Nativo iOS via Capacitor (Marco M6)
Sem reescrever o código React:
1. Instalar `@capacitor/core`, `@capacitor/cli` e `@capacitor/ios`.
2. Apontar `webDir: "dist"` no `capacitor.config.ts`.
3. Adicionar plugins nativos conforme necessidade:
   - **Biometria / Face ID** para proteger a abertura do app.
   - **Share Extension / Document Picker iOS** para clicar em "Compartilhar" no extrato `.ofx` do app do banco e abrir direto no **Finanças App**.
   - **SQLite nativo** (`@capacitor-community/sqlite`) opcional caso queira persistência fora da WebView.

---

## 4. Diretrizes de Design System & Acessibilidade
- **Semântica de cores financeiras**:
  - Saldo / Receitas / Cobertura positiva: `emerald` (verde)
  - Dívidas / Despesas / Alerta crítico: `rose` (vermelho suave)
  - Atenção / 80% do orçamento / Fatura fechando: `amber`
  - Metas / Caixinhas / Planos: `indigo` / `violet`
- **Tipografia tabular**: usar `tabular-nums` em **todos** os valores monetários para alinhamento limpo em listas e cards.
- **Formatação**: sempre `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
