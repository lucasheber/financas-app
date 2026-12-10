# 02 — Especificação de Importação OFX

Esta especificação define o motor de leitura, normalização, deduplicação e conciliação de extratos bancários e faturas de cartão no formato **OFX (Open Financial Exchange)**.

---

## 1. Formatos e Bancos Suportados

### 1.1 Versões OFX
- **OFX 1.x (SGML)**: cabeçalho de metadados (`OFXHEADER:100`, `CHARSET:1252` ou `UTF-8`, `ENCODING:USASCII`) seguido de tags SGML sem fechamento explícito nas folhas (ex: `<TRNAMT>-45.90`). Padrão da maioria dos bancos brasileiros (Nubank, Itaú, Bradesco, Banco do Brasil, Santander, Inter, BTG, Caixa).
- **OFX 2.x (XML)**: prólogo XML (`<?xml version="1.0" encoding="UTF-8"?>` + `<?OFX ...?>`) com tags devidamente fechadas.

### 1.2 Detecção de Encoding
Bancos brasileiros frequentemente exportam OFX em `Windows-1252` / `ISO-8859-1` mesmo quando o cabeçalho omite ou declara incorretamente o charset.
- Ler o arquivo como `ArrayBuffer`.
- Inspecionar os primeiros 512 bytes para detectar `CHARSET:1252` / `ISO-8859-1` vs `UTF-8`.
- Caso `UTF-8` produza caracteres de substituição (`\uFFFD`), fazer fallback automático para `windows-1252` via `TextDecoder('windows-1252')`.

### 1.3 Compatibilidade iOS / Safari / PWA
- O input de arquivo deve aceitar: `accept=".ofx,.OFX,application/x-ofx,text/plain,*/*"` (o iOS Safari pode desabilitar arquivos `.ofx` no seletor do app *Arquivos / iCloud Drive* se o `accept` for restrito apenas a MIME types não registrados no iOS).
- Validar o conteúdo do arquivo após a leitura (presença de `<OFX>` ou `OFXHEADER`), exibindo mensagem amigável caso não seja um OFX válido.

---

## 2. Mapeamento de Campos OFX

| Tag OFX | Campo Interno | Regra de Parsing |
| --- | --- | --- |
| `BANKACCTFROM > BANKID` | `bankCode` | Usado para sugerir automaticamente a conta destino |
| `BANKACCTFROM > ACCTID` | `accountNumber` | Usado para sugerir automaticamente a conta destino |
| `CCACCTFROM > ACCTID` | `creditCardLastFour` | Indica extrato de cartão de crédito (`targetType = 'credit_card'`) |
| `STMTTRN > TRNTYPE` | `rawType` | `CREDIT`, `DEBIT`, `PIX`, `PAYMENT`, `XFER`, etc. |
| `STMTTRN > DTPOSTED` | `date` | Extrair `YYYYMMDD` (ignorar sufixo de timezone `[-3:BRT]` / `000000`) → `"YYYY-MM-DD"` |
| `STMTTRN > TRNAMT` | `amountCents` + `type` | Converter string decimal (aceitando `.` ou `,`) para inteiro em centavos sem float. Negativo → `expense`, Positivo → `income` |
| `STMTTRN > FITID` | `fitId` | Trim; identificador único fornecido pelo banco |
| `STMTTRN > NAME` / `MEMO` | `description` | Preferir `MEMO` quando mais descritivo; combinar `NAME - MEMO` se ambos forem distintos e úteis |
| `LEDGERBAL > BALAMT` | `reportedBalanceCents` | Exibido no preview para conferência de saldo |

---

## 3. Deduplicação Idempotente em 2 Camadas

Ao importar um arquivo para uma conta/cartão (`targetId`):
1. **Camada 1 (`FITID`)**: se `fitId` estiver presente e não for vazio, verificar se já existe uma transação em `transactions` com o mesmo `(targetId, fitId)`.
   - *Atenção*: alguns bancos BR repetem o mesmo `FITID` em lançamentos distintos no mesmo arquivo. O parser detecta `FITID` duplicado **dentro do mesmo arquivo** e, nesses casos, delega para a Camada 2.
2. **Camada 2 (Fingerprint Determinístico)**: calcular `importHash` (SHA-256 hex) de:
   ```
   `${targetId}|${date}|${signedAmountCents}|${normalizeText(description)}|${occurrenceIndexInDay}`
   ```
   onde `occurrenceIndexInDay` diferencia compras idênticas legítimas feitas no mesmo dia (ex: dois cafés de R$ 8,00 no mesmo dia terão índices `0` e `1`).

---

## 4. Detecções Inteligentes no Preview

Antes de salvar, o motor aplica heurísticas editáveis pelo usuário:
1. **Auto-categorização**: aplica `CategorizationRule` por prioridade (`contains` ou `regex`). Se a regra tiver `markAsRecurring: true`, já marca a transação como recorrente (ex: "VIVO FIBRA", "NETFLIX", "SPOTIFY") para não inflar o total de dívidas.
2. **Detecção de Parcelas**: regex `(\d{1,2})\s*[/de]+\s*(\d{1,2})` na descrição (ex: `LOJA X 02/10`) preenche `installmentNumber = 2`, `totalInstallments = 10` e permite projetar automaticamente as parcelas futuras (`03/10` a `10/10`) nas faturas seguintes do cartão!
3. **Detecção de Pagamento de Fatura / Transferência**: descrições como `PAGAMENTO FATURA`, `PAGTO CARTAO` ou valores espelhados em outra conta própria na mesma data (±1 dia) são sugeridas como `invoice_payment` ou `transfer` para evitar dupla contagem.

---

## 5. Fluxo de UX (4 Etapas)

```mermaid
flowchart LR
    S1["1. Selecionar .ofx"] --> S2["2. Vincular Conta/Cartão"]
    S2 --> S3["3. Preview & Conciliação"]
    S3 --> S4["4. Confirmar & Resumo"]
```

1. **Selecionar `.ofx`**: drag & drop no desktop ou botão grande (44px+) compatível com *Arquivos / iCloud* no iOS.
2. **Vincular Conta/Cartão**: sugere conta/cartão pelo `BANKID`/`ACCTID`, ou permite escolher/criar rapidamente.
3. **Preview & Conciliação**:
   - Contadores no topo: `X novas`, `Y duplicadas (ignoradas)`, `Z alertas`.
   - Lista revisável onde o usuário pode alterar categoria, marcar/desmarcar `Recorrente`, marcar como `Transferência` ou desmarcar um item específico.
4. **Confirmar**: gravação **atômica** em transação Dexie (`db.transaction('rw', ...)`) criando o registro `ImportBatch` e todas as `Transaction` aprovadas.

---

## 6. Critérios de Aceitação (Gherkin)

```gherkin
Feature: Importação de Extrato OFX

  Scenario: Importar OFX 1.x SGML de banco brasileiro com acentuação Windows-1252
    Given um arquivo OFX 1.x codificado em Windows-1252 contendo "PADARIA PÃO QUENTE" e valor "-32.50"
    When o usuário importa o arquivo para a conta "Nubank"
    Then o parser deve decodificar a descrição corretamente como "PADARIA PÃO QUENTE"
    And o valor deve ser armazenado como amountCents = 3250 e type = "expense"

  Scenario: Reimportar o mesmo arquivo OFX (Idempotência)
    Given que o arquivo "extrato-dezembro.ofx" com 25 transações já foi importado na conta "Nubank"
    When o usuário importa novamente o mesmo arquivo "extrato-dezembro.ofx"
    Then o preview deve indicar 0 novas transações e 25 duplicadas ignoradas
    And nenhuma transação duplicada deve ser gravada no banco local

  Scenario: Detectar despesa recorrente via regra e excluir do total de dívidas
    Given uma regra de categorização com padrão "NETFLIX" e markAsRecurring = true
    When o OFX contém um lançamento "NETFLIX.COM" de "-55.90"
    Then o lançamento deve ser sugerido com isRecurring = true
    And ele deve somar em Despesas Mensais mas não em Dívidas Atuais

  Scenario: Arquivo inválido
    Given que o usuário seleciona um arquivo PDF renomeado para ".ofx"
    When o parser tenta ler o arquivo
    Then uma mensagem clara de erro deve ser exibida sem alterar o banco de dados
```
