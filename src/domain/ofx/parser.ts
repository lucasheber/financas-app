import { parseCurrencyToCents } from '@/domain/money';
import type { CategorizationRule, Transaction, TransactionType } from '@/domain/types';

export interface ParsedOfxTransaction {
  fitId: string;
  rawType: string;
  date: string; // YYYY-MM-DD
  signedAmountCents: number; // negativo = saída, positivo = entrada
  amountCents: number; // sempre positivo
  suggestedType: TransactionType;
  description: string;
  installmentNumber?: number;
  totalInstallments?: number;
}

export interface ParsedOfxDocument {
  targetType: 'account' | 'credit_card';
  bankCode?: string;
  accountNumber?: string;
  reportedBalanceCents?: number;
  transactions: ParsedOfxTransaction[];
}

export interface ReconciledOfxItem extends ParsedOfxTransaction {
  tempId: string;
  importHash: string;
  isDuplicate: boolean;
  duplicateReason?: 'fitId' | 'fingerprint';
  selected: boolean;
  isRecurring: boolean;
  categoryId?: string;
}

/**
 * Decodifica bytes de um arquivo OFX detectando UTF-8 vs Windows-1252 / ISO-8859-1
 * (muito comum em bancos brasileiros como Itaú, Bradesco, BB e Santander).
 */
export function decodeOfxBuffer(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const headerSlice = bytes.slice(0, Math.min(bytes.length, 512));
  const asciiHeader = new TextDecoder('latin1').decode(headerSlice);

  const declaresLatin1 = /CHARSET\s*:\s*(1252|ISO-8859-1)|ENCODING\s*:\s*ISO-8859-1/i.test(
    asciiHeader
  );
  if (declaresLatin1) {
    return new TextDecoder('windows-1252').decode(bytes);
  }

  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (utf8Text.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(bytes);
  }
  return utf8Text;
}

function extractTag(block: string, tagName: string): string | undefined {
  // Suporta tanto OFX 2.x (<TAG>valor</TAG>) quanto OFX 1.x SGML (<TAG>valor\n)
  const xmlRegex = new RegExp(`<${tagName}>\\s*([^<]+?)\\s*</${tagName}>`, 'i');
  const xmlMatch = block.match(xmlRegex);
  if (xmlMatch) return xmlMatch[1].trim();

  const sgmlRegex = new RegExp(`<${tagName}>\\s*([^<\\r\\n]+)`, 'i');
  const sgmlMatch = block.match(sgmlRegex);
  if (sgmlMatch) return sgmlMatch[1].trim();

  return undefined;
}

function parseOfxDate(rawDate: string): string {
  const digits = rawDate.replace(/\D/g, '');
  if (digits.length < 8) {
    throw new Error(`Data OFX inválida: "${rawDate}"`);
  }
  const yyyy = digits.slice(0, 4);
  const mm = digits.slice(4, 6);
  const dd = digits.slice(6, 8);
  return `${yyyy}-${mm}-${dd}`;
}

function detectInstallments(description: string): {
  installmentNumber?: number;
  totalInstallments?: number;
} {
  const match = description.match(/(?:^|\s|\()(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})(?:\)|\s|$)/i);
  if (!match) return {};
  const current = Number(match[1]);
  const total = Number(match[2]);
  if (current >= 1 && total >= 2 && current <= total && total <= 60) {
    return { installmentNumber: current, totalInstallments: total };
  }
  return {};
}

function inferTransactionType(
  signedAmountCents: number,
  description: string,
  rawType: string,
  isCreditCard: boolean
): TransactionType {
  const upper = description.toUpperCase();
  if (
    /PAGAMENTO\s*(DE\s*)?FATURA|PAGTO\s*CARTAO|PGTO\s*CARTAO/.test(upper) ||
    (isCreditCard && /PAGAMENTO\s+RECEBIDO/.test(upper))
  ) {
    return 'invoice_payment';
  }
  if (rawType.toUpperCase() === 'XFER' || /TRANSF(ERENCIA)?\s*(ENTRE|PROPRIA)/.test(upper)) {
    return 'transfer';
  }
  return signedAmountCents < 0 ? 'expense' : 'income';
}

export function normalizeTextForHash(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Hash determinístico síncrono (FNV-1a 64-bit hex) em TypeScript puro — funciona em qualquer
 * ambiente (Browser, iOS WebView, Node/Vitest) sem depender de crypto.subtle assíncrono.
 */
export function computeDeterministicFingerprint(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Faz o parse de um texto OFX (1.x SGML ou 2.x XML).
 */
export function parseOfxText(ofxText: string): ParsedOfxDocument {
  if (!/<OFX>/i.test(ofxText) && !/OFXHEADER\s*:/i.test(ofxText)) {
    throw new Error('Arquivo inválido: não contém cabeçalho ou estrutura <OFX>.');
  }

  const isCreditCard = /<CCACCTFROM>|<CREDITCARDMSGSRSV1>/i.test(ofxText);
  const bankCode = extractTag(ofxText, 'BANKID');
  const accountNumber = extractTag(ofxText, 'ACCTID');

  const rawLedgerBal = extractTag(ofxText, 'BALAMT');
  let reportedBalanceCents: number | undefined;
  if (rawLedgerBal) {
    try {
      reportedBalanceCents = parseCurrencyToCents(rawLedgerBal);
    } catch {
      reportedBalanceCents = undefined;
    }
  }

  // Extrai cada bloco <STMTTRN>...</STMTTRN> (ou até o próximo <STMTTRN> / </BANKTRANLIST>)
  const trnBlocks = ofxText.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi) ?? [];

  const transactions: ParsedOfxTransaction[] = [];

  for (const block of trnBlocks) {
    const rawDate = extractTag(block, 'DTPOSTED');
    const rawAmt = extractTag(block, 'TRNAMT');
    if (!rawDate || !rawAmt) continue;

    const date = parseOfxDate(rawDate);
    const signedAmountCents = parseCurrencyToCents(rawAmt);
    const amountCents = Math.abs(signedAmountCents);
    const rawType = extractTag(block, 'TRNTYPE') ?? (signedAmountCents < 0 ? 'DEBIT' : 'CREDIT');
    const fitId = extractTag(block, 'FITID') ?? '';
    const name = extractTag(block, 'NAME') ?? '';
    const memo = extractTag(block, 'MEMO') ?? '';

    let description = memo || name || 'Lançamento OFX';
    if (name && memo && memo.toLowerCase() !== name.toLowerCase()) {
      description = memo.toLowerCase().includes(name.toLowerCase()) ? memo : `${name} - ${memo}`;
    }

    const { installmentNumber, totalInstallments } = detectInstallments(description);
    const suggestedType = inferTransactionType(
      signedAmountCents,
      description,
      rawType,
      isCreditCard
    );

    transactions.push({
      fitId,
      rawType,
      date,
      signedAmountCents,
      amountCents,
      suggestedType,
      description,
      installmentNumber,
      totalInstallments,
    });
  }

  return {
    targetType: isCreditCard ? 'credit_card' : 'account',
    bankCode,
    accountNumber,
    reportedBalanceCents,
    transactions,
  };
}

/**
 * Detecta automaticamente o mês de referência da fatura (YYYY-MM) a partir do nome do arquivo
 * (ex: "Nubank_2027-01-10.ofx" -> "2027-01") ou das tags <DTEND>/<DTASOF> do OFX.
 */
export function detectInvoiceReferenceMonthFromOfx(
  fileName: string,
  ofxText?: string
): string | undefined {
  const fileMatch = /(\d{4})-(\d{2})(?:-\d{2})?/.exec(fileName);
  if (fileMatch) {
    return `${fileMatch[1]}-${fileMatch[2]}`;
  }

  if (ofxText) {
    const dtEnd = extractTag(ofxText, 'DTEND') ?? extractTag(ofxText, 'DTASOF');
    if (dtEnd) {
      const iso = parseOfxDate(dtEnd);
      if (iso) return iso.slice(0, 7);
    }
  }

  return undefined;
}

const DEFAULT_RECURRING_PATTERNS = [
  'NETFLIX',
  'SPOTIFY',
  'AMAZON PRIME',
  'DISNEY',
  'HBO',
  'APPLE.COM/BILL',
  'VIVO FIBRA',
  'CLARO',
  'TIM',
  'ALUGUEL',
  'CONDOMINIO',
  'ENERGIA',
  'ENEL',
  'SABESP',
  'ACADEMIA',
  'SMART FIT',
];

/**
 * Concilia transações parseadas contra o histórico existente da conta/cartão:
 * - Deduplicação em 2 camadas (FITID + Fingerprint com occurrenceIndexInDay)
 * - Auto-categorização via regras + marcação inteligente de despesas recorrentes
 */
export function reconcileOfxTransactions(params: {
  targetId: string;
  parsed: ParsedOfxTransaction[];
  existingTransactions: Transaction[];
  rules: CategorizationRule[];
}): ReconciledOfxItem[] {
  const { targetId, parsed, existingTransactions, rules } = params;

  const existingFitIds = new Set(
    existingTransactions
      .filter((tx) => (tx.accountId === targetId || tx.creditCardId === targetId) && tx.fitId)
      .map((tx) => tx.fitId as string)
  );

  const existingHashes = new Set(
    existingTransactions
      .filter((tx) => (tx.accountId === targetId || tx.creditCardId === targetId) && tx.importHash)
      .map((tx) => tx.importHash as string)
  );

  // Detecta FITIDs duplicados dentro do próprio arquivo (bug comum em alguns bancos BR)
  const fitIdCountsInFile = new Map<string, number>();
  for (const item of parsed) {
    if (item.fitId) {
      fitIdCountsInFile.set(item.fitId, (fitIdCountsInFile.get(item.fitId) ?? 0) + 1);
    }
  }

  const activeRules = [...rules].filter((r) => r.isActive).sort((a, b) => a.priority - b.priority);
  const occurrenceCounters = new Map<string, number>();

  return parsed.map((item, idx) => {
    const baseKey = `${targetId}|${item.date}|${item.signedAmountCents}|${normalizeTextForHash(
      item.description
    )}`;
    const occurrenceIndex = occurrenceCounters.get(baseKey) ?? 0;
    occurrenceCounters.set(baseKey, occurrenceIndex + 1);

    const importHash = computeDeterministicFingerprint(`${baseKey}|${occurrenceIndex}`);

    const fitIdReliable = Boolean(item.fitId) && (fitIdCountsInFile.get(item.fitId) ?? 0) === 1;

    let isDuplicate = false;
    let duplicateReason: 'fitId' | 'fingerprint' | undefined;

    if (fitIdReliable && existingFitIds.has(item.fitId)) {
      isDuplicate = true;
      duplicateReason = 'fitId';
    } else if (existingHashes.has(importHash)) {
      isDuplicate = true;
      duplicateReason = 'fingerprint';
    }

    // Regras de categorização
    let categoryId: string | undefined;
    let isRecurring = false;

    for (const rule of activeRules) {
      const matched =
        rule.matchType === 'regex'
          ? new RegExp(rule.pattern, 'i').test(item.description)
          : item.description.toLowerCase().includes(rule.pattern.toLowerCase());

      if (matched) {
        categoryId = rule.categoryId;
        if (rule.markAsRecurring) isRecurring = true;
        break;
      }
    }

    if (!isRecurring && item.suggestedType === 'expense') {
      const upper = item.description.toUpperCase();
      if (DEFAULT_RECURRING_PATTERNS.some((p) => upper.includes(p))) {
        isRecurring = true;
      }
    }

    return {
      ...item,
      tempId: `ofx-${idx}-${importHash.slice(0, 6)}`,
      importHash,
      isDuplicate,
      duplicateReason,
      selected: !isDuplicate,
      isRecurring,
      categoryId,
    };
  });
}
