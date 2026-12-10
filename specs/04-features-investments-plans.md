# 04 — Especificação: Metas/Objetivos (com Caixinhas), Investimentos e Planos

Este documento especifica os módulos de **Metas/Objetivos & Investimentos** (`/investimentos`) e **Planos Financeiros** (`/planos`).

---

## 1. Metas & Objetivos com Caixinhas (`/investimentos`)

### 1.1 Caso de Uso Principal (Exemplo Canônico)
> *"Quero comprar uma **Pedaleira** de **R$ 2.000,00**. Já tenho **R$ 500,00** guardados na **Caixinha Pedaleira do Nubank** e consigo colocar **R$ 150,00/mês**. Quero ver de forma visual (ícone, barra de progresso, onde está o dinheiro) que continuando nesse ritmo vou conquistar em **10 meses**."*

### 1.2 Estrutura do Card de Meta / Objetivo
Cada meta exibe de forma clara e motivadora:
- **Ícone e Cor** customizáveis (ex: música/guitarra, escudo, avião, carro, casa, gráfico).
- **Título e Categoria** (ex: *Pedaleira* • Compra).
- **Badge de Onde o Dinheiro Está**: exibe a conta e a caixinha vinculadas (ex: `Nubank • Caixinha Pedaleira`), permitindo múltiplas caixinhas dentro da mesma conta bancária.
- **Barra de Progresso**:
  - Percentual concluído (`25%`)
  - Valor atual vs. Valor alvo (`R$ 500,00 de R$ 2.000,00`)
  - Valor restante (`Faltam R$ 1.500,00`)
- **Previsão em Meses (Destaque)**:
  - *"No ritmo de **R$ 150,00/mês**, você conquista em **10 meses** (Out/2027)"*.
  - Caso a caixinha tenha rendimento configurado (ex: `100% CDI`), oferece toggle **"Considerar rendimento estimado"** mostrando a data antecipada com juros compostos.
- **Ações Rápidas no Card**:
  - `+ Aportar` (registra aporte na caixinha/meta e atualiza progresso na hora).
  - `Simular` (slider interativo: *"E se eu colocar R$ 250/mês? Conquisto em 6 meses!"*).

### 1.3 Fórmula de Projeção de Metas
1. **Sem rendimento (`expectedAnnualReturnBps` ausente ou `0`)**:
   - Se `currentAmountCents >= targetAmountCents` → `0 meses` (Concluída!).
   - Se `monthlyContributionCents <= 0` → `null` (exibir *"Defina um aporte mensal para calcular o prazo"*).
   - Caso contrário:
     ```ts
     const remainingCents = targetAmountCents - currentAmountCents;
     const months = Math.ceil(remainingCents / monthlyContributionCents);
     ```
2. **Com rendimento (juros compostos mensais)**:
   - Taxa mensal equivalente: `r = Math.pow(1 + annualRate, 1 / 12) - 1`.
   - Simulação iterativa mês a mês em centavos (limitada a 600 meses / 50 anos) acumulando `balance = Math.round(balance * (1 + r)) + monthlyContributionCents` até atingir `targetAmountCents`.

---

## 2. Planos Financeiros (`/planos`)

O módulo de Planos é dividido em 4 visões organizadas por abas (entregues de forma incremental no roadmap):

### 2.1 Plano de Quitação de Dívidas (Avalanche vs. Bola de Neve)
Usa todas as dívidas ativas (`Debt`) + opcionalmente um aporte mensal extra (`extraMonthlyPaymentCents`) para comparar lado a lado:
- **Estratégia Avalanche**: prioriza a dívida com **maior taxa de juros** (economiza mais dinheiro no total).
- **Estratégia Bola de Neve**: prioriza a dívida com **menor saldo devedor** (gera vitórias rápidas e libera fluxo de caixa).
- **Saída visual**:
  - Data estimada de quitação total em cada estratégia.
  - Total de juros pagos e **economia em R$** da melhor estratégia.
  - Cronograma mês a mês indicando qual dívida atacar primeiro.

### 2.2 Planos de Objetivos / Projetos
Permite agrupar metas relacionadas em um plano (ex: *"Plano 2027: Reserva + Equipamentos"*), mostrando o **aporte mensal total necessário** somando todas as metas ativas vs. a capacidade mensal disponível do usuário.

### 2.3 Orçamento Mensal por Categoria
- Define teto mensal em centavos por categoria (ex: Alimentação R$ 1.200, Lazer R$ 400).
- Compara **Planejado vs. Realizado** no mês com alertas visuais ao atingir **80%** (âmbar) e **100%** (vermelho).

### 2.4 Projeção de Fluxo de Caixa (3, 6 e 12 meses)
Combina automaticamente:
- Receitas recorrentes estimadas
- Despesas fixas/recorrentes (`RecurringExpense`)
- Faturas futuras de cartão (parcelas já assumidas)
- Parcelas de dívidas (`Debt`)
- Aportes planejados nas Metas/Caixinhas

Mostra o **saldo projetado mês a mês** e destaca preventivamente qualquer mês que ficaria no vermelho.

---

## 3. Critérios de Aceitação (Gherkin)

```gherkin
Feature: Projeção de Metas e Caixinhas

  Scenario: Calcular prazo exato da meta da pedaleira sem rendimento
    Given uma meta "Pedaleira" com alvo R$ 2.000,00, saldo atual R$ 500,00 e aporte mensal R$ 150,00
    And vinculada à "Caixinha Pedaleira" na conta "Nubank"
    When o sistema calcula a projeção da meta
    Then o progresso exibido deve ser 25%
    And o valor restante deve ser R$ 1.500,00
    And o prazo estimado deve ser exatamente 10 meses

  Scenario: Múltiplas caixinhas na mesma conta Nubank
    Given uma conta "Nubank" com duas caixinhas: "Caixinha Pedaleira" (R$ 500) e "Caixinha Viagem" (R$ 1.200)
    When o usuário vincula cada caixinha a uma meta diferente
    Then cada card de meta deve exibir seu respectivo saldo e o badge da sua caixinha específica
```
