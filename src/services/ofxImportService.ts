import type { ReconciledOfxItem } from '@/domain/ofx/parser';
import type { ImportBatch } from '@/domain/types';
import { apiFetch } from '@/lib/apiClient';
import { invalidateFinanceData } from '@/lib/queryClient';

export async function commitOfxImport(params: {
  fileName: string;
  targetType: 'account' | 'credit_card';
  targetId: string;
  invoiceReferenceMonth?: string;
  items: ReconciledOfxItem[];
}): Promise<ImportBatch> {
  const batch = await apiFetch<ImportBatch>('/api/ofx/import', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  await invalidateFinanceData();
  return batch;
}

export async function undoImportBatch(batchId: string): Promise<void> {
  await apiFetch(`/api/ofx/batches/${encodeURIComponent(batchId)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
}
