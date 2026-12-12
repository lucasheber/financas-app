import { describe, expect, it } from 'vitest';
import {
  decodeOfxBuffer,
  detectInvoiceReferenceMonthFromOfx,
  parseOfxText,
  reconcileOfxTransactions,
} from './parser';
import type { CategorizationRule, Transaction } from '@/domain/types';

const SAMPLE_SGML_BR = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<BANKACCTFROM>
<BANKID>0260
<ACCTID>123456-7
</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261205120000[-3:BRT]
<TRNAMT>-32.50
<FITID>FIT-001
<MEMO>PADARIA PÃO QUENTE
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261206120000[-3:BRT]
<TRNAMT>-55.90
<FITID>FIT-002
<MEMO>NETFLIX.COM
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261205080000[-3:BRT]
<TRNAMT>4500.00
<FITID>FIT-003
<MEMO>SALARIO EMPRESA
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>4411.60
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

const SAMPLE_XML_CREDIT_CARD = `<?xml version="1.0" encoding="UTF-8"?>
<OFX>
  <CREDITCARDMSGSRSV1>
    <CCSTMTTRNRS>
      <CCSTMTRS>
        <CCACCTFROM>
          <ACCTID>9988</ACCTID>
        </CCACCTFROM>
        <BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>DEBIT</TRNTYPE>
            <DTPOSTED>20261202</DTPOSTED>
            <TRNAMT>-200.00</TRNAMT>
            <FITID>CC-100</FITID>
            <MEMO>LOJA MUSICAL 02/10</MEMO>
          </STMTTRN>
        </BANKTRANLIST>
      </CCSTMTRS>
    </CCSTMTTRNRS>
  </CREDITCARDMSGSRSV1>
</OFX>`;

describe('OFX Parser & Reconciliation (spec 02)', () => {
  it('decodes Windows-1252 Brazilian accents properly', () => {
    // "CHARSET:1252\n<MEMO>PADARIA PÃO QUENTE" where Ã is 0xC3 in Windows-1252
    const bytes = new Uint8Array([
      ...Array.from('CHARSET:1252\n<MEMO>PADARIA P').map((c) => c.charCodeAt(0)),
      0xc3,
      ...Array.from('O QUENTE').map((c) => c.charCodeAt(0)),
    ]);

    const decoded = decodeOfxBuffer(bytes);
    expect(decoded).toContain('PADARIA PÃO QUENTE');
  });

  it('parses OFX 1.x SGML bank statement with cents precision', () => {
    const doc = parseOfxText(SAMPLE_SGML_BR);
    expect(doc.targetType).toBe('account');
    expect(doc.bankCode).toBe('0260');
    expect(doc.accountNumber).toBe('123456-7');
    expect(doc.reportedBalanceCents).toBe(441160);
    expect(doc.transactions).toHaveLength(3);

    expect(doc.transactions[0]).toMatchObject({
      fitId: 'FIT-001',
      date: '2026-12-05',
      amountCents: 3250,
      suggestedType: 'expense',
      description: 'PADARIA PÃO QUENTE',
    });

    expect(doc.transactions[2]).toMatchObject({
      amountCents: 450000,
      suggestedType: 'income',
    });
  });

  it('parses OFX 2.x XML credit card statement and detects installments (02/10)', () => {
    const doc = parseOfxText(SAMPLE_XML_CREDIT_CARD);
    expect(doc.targetType).toBe('credit_card');
    expect(doc.accountNumber).toBe('9988');
    expect(doc.transactions[0]).toMatchObject({
      amountCents: 20000,
      installmentNumber: 2,
      totalInstallments: 10,
    });
  });

  it('classifies "Pagamento recebido" on credit card statements as invoice_payment (not income)', () => {
    const nubankCardOfx = `
      <OFX>
        <CREDITCARDMSGSRSV1>
          <CCSTMTTRNRS>
            <CCSTMTRS>
              <BANKTRANLIST>
                <STMTTRN>
                  <TRNTYPE>CREDIT</TRNTYPE>
                  <DTPOSTED>20261210</DTPOSTED>
                  <TRNAMT>2476.86</TRNAMT>
                  <FITID>PAY-001</FITID>
                  <MEMO>Pagamento recebido</MEMO>
                </STMTTRN>
              </BANKTRANLIST>
            </CCSTMTRS>
          </CCSTMTTRNRS>
        </CREDITCARDMSGSRSV1>
      </OFX>
    `;
    const doc = parseOfxText(nubankCardOfx);
    expect(doc.targetType).toBe('credit_card');
    expect(doc.transactions[0]).toMatchObject({
      amountCents: 247686,
      suggestedType: 'invoice_payment',
      description: 'Pagamento recebido',
    });
  });

  it('detects invoice referenceMonth from Nubank OFX filename or DTEND fallback', () => {
    expect(detectInvoiceReferenceMonthFromOfx('Nubank_2027-01-10.ofx')).toBe('2027-01');
    expect(detectInvoiceReferenceMonthFromOfx('Nubank_2026-12-10.ofx')).toBe('2026-12');
    expect(
      detectInvoiceReferenceMonthFromOfx('fatura.ofx', '<OFX><DTEND>20270103120000</DTEND></OFX>')
    ).toBe('2027-01');
  });

  it('guarantees idempotent reimport via FITID and applies recurring rules', () => {
    const doc = parseOfxText(SAMPLE_SGML_BR);
    const rules: CategorizationRule[] = [
      {
        id: 'rule-netflix',
        pattern: 'NETFLIX',
        matchType: 'contains',
        categoryId: 'cat-subscriptions',
        markAsRecurring: true,
        priority: 1,
        isActive: true,
      },
    ];

    const firstPass = reconcileOfxTransactions({
      targetId: 'acc-nu',
      parsed: doc.transactions,
      existingTransactions: [],
      rules,
    });

    expect(firstPass.every((i) => !i.isDuplicate && i.selected)).toBe(true);
    expect(firstPass[1].isRecurring).toBe(true);
    expect(firstPass[1].categoryId).toBe('cat-subscriptions');

    // Simula banco já contendo as transações importadas na primeira passada
    const existing: Transaction[] = firstPass.map((item, idx) => ({
      id: `tx-${idx}`,
      accountId: 'acc-nu',
      type: item.suggestedType,
      amountCents: item.amountCents,
      date: item.date,
      description: item.description,
      status: 'cleared',
      isRecurring: item.isRecurring,
      fitId: item.fitId,
      importHash: item.importHash,
      createdAt: '2026-12-09T00:00:00Z',
      updatedAt: '2026-12-09T00:00:00Z',
    }));

    const secondPass = reconcileOfxTransactions({
      targetId: 'acc-nu',
      parsed: doc.transactions,
      existingTransactions: existing,
      rules,
    });

    expect(secondPass.every((i) => i.isDuplicate && !i.selected)).toBe(true);
    expect(secondPass[0].duplicateReason).toBe('fitId');
  });

  it('distinguishes two identical legitimate purchases on the same day via occurrence index', () => {
    const twoCoffees = `<OFX><BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261209<TRNAMT>-8.00<FITID>DUP<MEMO>CAFE</STMTTRN>
      <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261209<TRNAMT>-8.00<FITID>DUP<MEMO>CAFE</STMTTRN>
    </BANKTRANLIST></OFX>`;

    const doc = parseOfxText(twoCoffees);
    const items = reconcileOfxTransactions({
      targetId: 'acc-1',
      parsed: doc.transactions,
      existingTransactions: [],
      rules: [],
    });

    expect(items).toHaveLength(2);
    expect(items[0].importHash).not.toBe(items[1].importHash);
    expect(items[0].isDuplicate).toBe(false);
    expect(items[1].isDuplicate).toBe(false);
  });

  it('throws friendly error for invalid non-OFX files', () => {
    expect(() => parseOfxText('%PDF-1.7 invalid content')).toThrow(/Arquivo inválido/i);
  });
});
