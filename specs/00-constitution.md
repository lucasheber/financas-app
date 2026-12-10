# 00 — Constituição do Projeto

Estes são os princípios arquiteturais e de produto **inegociáveis** do **Finanças App**. Qualquer decisão técnica ou de interface deve respeitá-los.

---

## 1. Local-First & Privacidade Absoluta
- Todos os dados financeiros residem **exclusivamente no dispositivo do usuário** (IndexedDB via Dexie.js na Web/PWA; SQLite/IndexedDB no iOS via Capacitor).
- Nenhuma chamada de rede é necessária para operar o app (100% funcional offline).
- O usuário é dono total dos seus dados: o app sempre oferece **Exportação e Restauração em JSON versionado**.
- Arquivos `.ofx` e backups JSON **nunca** devem ser versionados no Git (protegidos via `.gitignore`).

## 2. Precisão Monetária em Centavos (Zero Ponto Flutuante)
- **Proibido** armazenar ou somar dinheiro usando `number` em reais decimais (`0.1 + 0.2 !== 0.3`).
- Todo valor monetário é armazenado e calculado como **inteiro em centavos** (`amountCents: number`, sempre `Number.isInteger`).
  - Exemplo: `R$ 150,00` → `15000`; `-R$ 49,90` → `-4990`.
- Taxas percentuais (juros mensais/anuais, CDI esperado) são armazenadas em **basis points (bps)** (`1% = 100 bps`, `12,5% = 1250 bps`).
- Parcelamentos distribuem o resto de centavos de forma determinística na primeira parcela (a soma das parcelas **sempre** é exatamente igual ao valor total original).

## 3. Clareza Imediata: Saldo Atual × Dívidas Atuais
- Ao abrir o app, o usuário deve enxergar **de imediato ("bater o olho")**:
  1. **Saldo Atual** — considerando **somente as contas (e caixinhas) habilitadas** pelo usuário nas Configurações (`showInDashboard: true`).
  2. **Dívidas Atuais / Despesas Gerais ("Tudo que Devo")** — soma de faturas em aberto/fechadas não pagas + parcelas futuras já assumidas no cartão + saldo devedor de empréstimos/financiamentos.
  3. **Comparativo Direto (`Saldo Atual − Dívidas Atuais`)** — indicando visualmente na hora se o saldo atual cobre tudo o que deve.
- **Regra de Ouro das Dívidas**: despesas **fixas ou recorrentes contínuas** (aluguel, internet, energia, assinaturas, academia) **NUNCA** entram no total de *Dívidas Atuais / Tudo que Devo*. Elas aparecem apenas em **Despesas Mensais** e na **Projeção de Fluxo de Caixa**.

## 4. Sem Dupla Contagem
- **Transferências entre contas próprias** (ex: Conta Corrente → Caixinha Nubank, ou Banco A → Banco B) são do tipo `transfer` e **não** contam como receita nem despesa.
- **Pagamento de fatura de cartão** (`invoice_payment`) reduz o saldo da conta bancária e quita a fatura correspondente, sem contabilizar a despesa duas vezes (a despesa já foi contabilizada nas compras da fatura).

## 5. Idempotência na Importação OFX
- Importar o mesmo arquivo `.ofx` (ou arquivos com períodos sobrepostos) múltiplas vezes **nunca** pode gerar transações duplicadas.
- Toda importação passa obrigatoriamente por uma tela de **Preview & Conciliação** antes de gravar no banco local.

## 6. Domínio Agnóstico de Plataforma (Web-First → iOS)
- Todo código em `src/domain/` (cálculos monetários, parser OFX, motor de projeção de metas, simulador Avalanche/Bola de Neve, agregadores de dashboard) deve ser **TypeScript puro**, sem dependência de `window`, `document` ou APIs exclusivas de navegador.
- A UI segue princípios **Mobile-First e Apple HIG** (alvos de toque >= 44px, Bottom Tab Bar no mobile com `safe-area-inset-bottom`, suporte a PWA e empacotamento direto via `@capacitor/ios`).

## 7. Qualidade, Arquitetura Limpa & Conventional Commits
- Toda regra crítica de negócio deve ter testes automatizados em **Vitest** (`src/domain/**/*.test.ts`).
- **Separação de Camadas**:
  - `src/domain/`: regras puras, cálculos, validadores Zod e agregadores (zero dependência de React ou Dexie).
  - `src/services/` & `src/repositories/`: orquestração de casos de uso, persistência atômica (Dexie) e serviços de infraestrutura (backup JSON, importação OFX).
  - `src/features/*`: componentes de UI enxutos, focados em apresentação e estado de tela, consumindo hooks/services.
- **Auditoria Profunda Periódica (Review Gate)**: ao final dos marcos principais, revisar explicitamente:
  1. Violações de princípios (SOLID, Constituição SDD, acoplamento indevido).
  2. Código duplicado (DRY) e oportunidades de extração de componentes/hooks/services.
  3. Distribuição de pastas e responsabilidades por domínio.
  4. Otimizações de performance (memoização, queries indexadas no Dexie, code-splitting de rotas/gráficos, renderizações desnecessárias no mobile/iOS).
  5. Aplicação pragmática de Design Patterns (Repository, Strategy para Avalanche/Bola de Neve e parsers OFX, Factory/Adapter para fontes de extrato).
- Commits seguem estritamente **Conventional Commits** (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `style`).
