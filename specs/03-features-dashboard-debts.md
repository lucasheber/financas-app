# 03 — Especificação: Tela Inicial, Dívidas, Contas/Cartões e Configurações

Este documento especifica a experiência principal de clareza financeira do app — desenhada para que o usuário **bata o olho na tela inicial e saiba imediatamente seu Saldo Atual versus tudo o que deve**.

---

## 1. Tela Inicial (Dashboard — "Bater o Olho")

### 1.1 Hierarquia Visual (Mobile-First)
Ao abrir o app, acima da dobra (sem precisar rolar no iPhone), o usuário vê:

1. **Bloco Hero: Saldo Atual × Dívidas Atuais**
   - **Saldo Atual (Esquerda / Topo)**:
     - Soma apenas das contas (e caixinhas) com `showInDashboard === true`.
     - Subtítulo discreto indicando quantas contas estão incluídas (ex: *"2 contas ativas • configurar"* com link direto para `/configuracoes`).
   - **Dívidas Atuais — "Tudo que Devo" (Direita / Lado a lado)**:
     - Soma total de todas as dívidas/obrigações já contraídas:
       1. Faturas de cartão em aberto ou fechadas ainda não pagas *(excluindo lançamentos `isRecurring: true`)*.
       2. Parcelas futuras de compras já realizadas no cartão *(excluindo lançamentos `isRecurring: true`)*.
       3. Saldo devedor de empréstimos, financiamentos e dívidas cadastradas (`Debt.status === 'active'`).
     - **NÃO inclui** despesas fixas/recorrentes contínuas (aluguel, internet, luz, streaming, academia).
     - Tocar no valor abre um drawer/modal com o **detalhamento transparente** de onde vem cada centavo da dívida.
   - **Indicador de Cobertura Imediata (`Saldo Atual − Dívidas Atuais`)**:
     - Barra comparativa visual e valor líquido direto:
       - Positivo (verde): *"Sobra R$ X após quitar todas as dívidas atuais"*.
       - Negativo (vermelho/âmbar): *"Faltam R$ Y para cobrir todas as dívidas atuais"*.

2. **Card: Despesas Mensais (Mês Atual)**
   - Mostra o total de saídas do mês corrente (`YYYY-MM`), com barra/chips dividindo claramente:
     - **Fixas / Recorrentes** (ex: aluguel, internet, assinaturas)
     - **Variáveis & Parcelas do Mês**
   - Permite alternar rapidamente entre mês anterior / atual / próximo mês.

3. **Blocos Secundários (Abaixo da Dobra)**
   - **Resumo de Metas / Caixinhas** (top 2–3 metas com barra de progresso e meses restantes).
   - **Próximos Vencimentos** (faturas de cartão e parcelas de dívidas dos próximos 15 dias).
   - **Ação Rápida**: botão flutuante / atalho para *Importar OFX* ou *Novo Lançamento*.

---

## 2. Configurações do Dashboard (`/configuracoes`)

### 2.1 Seleção de Contas no Saldo Inicial
- Lista todas as `Account` e `PiggyBank` não arquivadas agrupadas por instituição (ex: Nubank + suas Caixinhas, Itaú, Carteira).
- Cada item possui um **Switch / Toggle** acessível (`min-height: 44px`): **"Exibir no Saldo da Tela Inicial"** (`showInDashboard`).
- Alteração salva imediatamente no IndexedDB e atualiza o Saldo Atual em tempo real (`useLiveQuery`).

### 2.2 Backup e Privacidade Local-First
- **Exportar Backup JSON**: gera arquivo `financas-backup-YYYY-MM-DD.json` contendo versão do schema + todas as tabelas.
- **Restaurar Backup JSON**: valida o schema via Zod antes de sobrescrever/restaurar de forma atômica.
- **Limpar Dados Locais**: ação destrutiva protegida por confirmação dupla.

---

## 3. Contas, Caixinhas & Cartões (`/contas`)

### 3.1 Contas Bancárias & Caixinhas
- Exibe cada conta com: saldo atual calculado, badge se aparece no Dashboard e lista expansível de suas **Caixinhas (`PiggyBank`)** (ex: *Nubank → Caixinha Pedaleira R$ 500,00*, *Nubank → Reserva R$ 3.000,00*).
- Permite criar, editar, arquivar contas/caixinhas e registrar transferências entre conta e caixinha sem gerar despesa.

### 3.2 Cartões de Crédito & Faturas
- Para cada cartão:
  - Barra de **Limite Usado** (`fatura atual + parcelas futuras`) vs. **Limite Disponível**.
  - Dia de fechamento e dia de vencimento.
  - **Linha do Tempo de Faturas** (mês atual + projeção dos próximos 12 meses com as parcelas já comprometidas).
  - Ação **"Pagar Fatura"**: registra `invoice_payment` na conta pagadora e marca a fatura como `paid` ou `partial`, sem dupla contagem.

---

## 4. Módulo de Dívidas (`/dividas`)

Visão dedicada para sair das dívidas com total clareza:
- **Totalizador Geral** idêntico ao da Tela Inicial, quebrado em 3 pilares:
  1. Faturas atuais de cartão
  2. Parcelamentos futuros no cartão
  3. Empréstimos, financiamentos e outras dívidas (`Debt`)
- Lista de dívidas ativas ordenável por: **Maior taxa de juros**, **Menor saldo restante** ou **Próximo vencimento**.
- Ação **"Registrar Pagamento / Amortização"** que abate o `remainingBalanceCents` e recalcula automaticamente as parcelas restantes e a data estimada de quitação.

---

## 5. Critérios de Aceitação (Gherkin)

```gherkin
Feature: Clareza de Saldo Atual vs Dívidas Atuais na Tela Inicial

  Scenario: Conta desabilitada nas configurações não altera o Saldo Atual do dashboard
    Given uma conta "Nubank" com saldo R$ 3.000,00 e showInDashboard = true
    And uma conta "Corretora XP" com saldo R$ 10.000,00 e showInDashboard = false
    When o usuário abre a Tela Inicial
    Then o Saldo Atual exibido deve ser exatamente "R$ 3.000,00"

  Scenario: Despesa recorrente não entra em Dívidas Atuais ("Tudo que Devo")
    Given uma despesa recorrente "Aluguel" de R$ 2.000,00 (isRecurring = true)
    And uma fatura aberta do cartão com R$ 800,00 em compras comuns
    And um parcelamento futuro de R$ 600,00
    When o usuário abre a Tela Inicial
    Then "Dívidas Atuais" deve exibir "R$ 1.400,00"
    And "Despesas Mensais" deve incluir o Aluguel de R$ 2.000,00
```
