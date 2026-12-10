import { ModulePlaceholder } from '@/components/ui/ModulePlaceholder';

export function OfxImportPage() {
  return (
    <ModulePlaceholder
      title="Importar OFX"
      description="Importe extratos bancários e faturas de cartão (.ofx 1.x SGML e 2.x XML) com deduplicação idempotente e preview antes de salvar."
      specFile="specs/02-ofx-import-spec.md"
      milestone="Marco M2"
    />
  );
}
