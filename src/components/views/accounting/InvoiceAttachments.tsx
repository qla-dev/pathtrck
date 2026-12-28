import { useState } from 'react';
import { api } from '../../../services/api';
import { DocumentUploadField } from '../../ui/DocumentUploadField';
import type { Accounting, Row } from './shared';

type Props = {
  acc: Accounting;
  selected: number[];
  documents: Row[];
  deliveryId?: number;
  onChange: (ids: number[]) => void;
};

export function InvoiceAttachments({ acc, selected, documents, deliveryId, onChange }: Props) {
  const { t, lang, busy, run, send } = acc;
  // The invoice payload only needs IDs. Keep names for newly uploaded documents until the invoice refreshes.
  const [added, setAdded] = useState<Row[]>([]);
  const available = new Map([...added, ...documents].map(doc => [doc.id, doc]));
  const upload = (file: File) => void run(async () => {
    const doc = await api.documents.upload({ file, type: deliveryId ? 'OTHER' : 'INVOICE' });
    if (deliveryId) await send(`invoices/${deliveryId}/documents`, { document_ids: [doc.id] });
    setAdded(previous => [...previous, { id: doc.id, name: file.name, size_bytes: file.size }]);
    onChange([...selected, Number(doc.id)]);
  });

  return (
    <div className="space-y-2">
      <DocumentUploadField lang={lang} label={t('upload')} disabled={busy}
        accept={deliveryId ? '' : '.pdf,.png,.jpg,.jpeg'} onFiles={([file]) => upload(file)}
        files={selected.map(id => {
          const doc = available.get(id);
          const name = doc?.name || t('document') + ' #' + id;
          return {
            id, name, size: doc?.size_bytes,
            open: () => void run(() => api.documents.open(id, name, true)),
            remove: deliveryId ? () => onChange(selected.filter(item => item !== id)) : undefined,
          };
        })}>
        {t('upload')}
      </DocumentUploadField>
      {deliveryId && [...available.values()].filter(doc => !selected.includes(doc.id)).map(doc => (
        <label className="flex items-center gap-2 text-sm" key={doc.id}>
          <input type="checkbox" checked={false} disabled={busy} onChange={() => onChange([...selected, doc.id])} />
          <span className="truncate">{doc.name}</span>
        </label>
      ))}
    </div>
  );
}
