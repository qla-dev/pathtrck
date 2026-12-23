import { formSubtitle } from '../../lib/formSubtitles';
import { useState, type ReactNode } from 'react';
import { FileText, Upload } from 'lucide-react';
import { Label, SectionCard, SelectField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { IconSelect } from '../ui/IconSelect';
import { StatusBadge } from '../ui/StatusBadge';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { OrderDocumentsCard } from './OrderDocumentsCard';
import { documentCopy, useOpsCopy } from './opsCopy';
import type { CargoReviewState } from './useCargoReview';

export function useDocumentCopy() {
  const { lang } = useOpsCopy();
  return documentCopy(lang);
}

export type DocumentSources = {
  files?: Record<string, unknown>[];
  orderDocuments?: Record<string, unknown>[];
  source?: ReactNode;
};

export function IntakeDocuments({ state, company, order, orderDocuments = [], ...props }: DocumentSources & {
  state: CargoReviewState;
  company?: number;
  order?: number;
}) {
  const { lang } = useOpsCopy();
  const c = useDocumentCopy();
  const [open, setOpen] = useState(false);
  const { data, docs, orderId, documentRole, setDocumentRole, error, busy, setBusy, updateDocuments, load } = state;
  const canUpload = data?.available && data.can_upload;
  const title = c('Dodaj dokument', 'Add document', 'Dokument hinzufügen');
  const type = c('Vrsta dokumenta', 'Document type', 'Dokumenttyp');

  return (
    <>
      <OrderDocumentsCard {...props} lang={lang} orderId={orderId}
        orderDocuments={[...orderDocuments, ...docs]} loading={!data && !error}
        busy={busy} onRefresh={() => void load()} onUpload={canUpload ? () => setOpen(true) : undefined} />
      {canUpload && open && (
        <Dialog icon={Upload} title={title} subtitle={formSubtitle(lang, 'attachFiles')} closeLabel={c('Zatvori', 'Close', 'Schließen')}
          size="sm" fullscreen={false} onClose={() => setOpen(false)} closeDisabled={busy}>
          <SectionCard
            icon={FileText}
            title={c('Dokumenti naloga', 'Order documents', 'Auftragsdokumente')}
            subtitle={formSubtitle(lang, 'documentType')}
          >
            <div className="mb-3">
              <Label>{type}</Label>
              <SelectField icon={FileText} aria-label={type} value={documentRole} disabled={busy}
                onChange={event => setDocumentRole(event.target.value as typeof documentRole)}>
                <option value="ci">{c('Komercijalna faktura (CI)', 'Commercial invoice (CI)', 'Handelsrechnung (CI)')}</option>
                <option value="pl">{c('Pakirna lista (PL)', 'Packing list (PL)', 'Packliste (PL)')}</option>
                <option value="cmr">CMR</option>
                <option value="pod">POD</option>
                <option value="other">{c('Ostalo', 'Other', 'Sonstiges')}</option>
              </SelectField>
            </div>
            <OrderDocumentPicker company={company || 0} order={order || 0} portalOrder={orderId}
              documentRole={documentRole} documents={docs} uploadOnly value={[]} selectable={false}
              onChange={() => {}} onDocuments={updateDocuments} onUploaded={() => setOpen(false)}
              onBusy={setBusy} disabled={busy} />
          </SectionCard>
        </Dialog>
      )}
    </>
  );
}

export function EvidenceFields({ state }: { state: CargoReviewState }) {
  const { docs, ci, pl, setCi, setPl, busy } = state;
  const c = useDocumentCopy();
  const options = docs.map(doc => ({ value: String(doc.id), label: String(doc.name), icon: FileText }));
  const fields = [
    { value: ci, onChange: setCi, label: c('Komercijalna faktura (CI)', 'Commercial invoice (CI)', 'Handelsrechnung (CI)') },
    { value: pl, onChange: setPl, label: c('Pakirna lista (PL)', 'Packing list (PL)', 'Packliste (PL)') },
  ];

  return (
    <div className="grid min-w-0 gap-3 @lg/review:grid-cols-2">
      {fields.map(({ label, value, onChange }) => (
        <div key={label} className="min-w-0">
          <Label>{label}</Label>
          <IconSelect icon={FileText} ariaLabel={label} options={options} value={value} onChange={onChange}
            placeholder={c('Izaberi dokument', 'Select document', 'Dokument auswählen')}
            disabled={busy || !docs.length} searchable={docs.length > 5}
            searchPlaceholder={c('Pretraži dokumente', 'Search documents', 'Dokumente suchen')}
            noResults={c('Nema rezultata.', 'No results.', 'Keine Ergebnisse.')} />
        </div>
      ))}
    </div>
  );
}

export function ReceiptStatus({ state }: { state: CargoReviewState }) {
  const c = useDocumentCopy();
  const intake = state.data?.document_intake;
  if (intake?.review_complete) return <StatusBadge tone="ok">{c('Provjereno', 'Reviewed', 'Geprüft')}</StatusBadge>;
  if (intake?.receipt_valid) return <StatusBadge tone="info">{c('Prijem potvrđen', 'Received', 'Empfang bestätigt')}</StatusBadge>;
  return <StatusBadge tone="warn">{c('Čeka prijem', 'Awaiting receipt', 'Empfang ausstehend')}</StatusBadge>;
}

export function DocumentReceipt({ state }: { state: CargoReviewState }) {
  const c = useDocumentCopy();
  const { data, canReceive, ci, pl } = state;
  if (data?.document_intake?.review_complete) return null;
  if (data?.document_intake?.receipt_valid) {
    return <p className="text-xs text-slate-500">{c('Slijedi provjera podataka o robi i ugovorene cijene.',
      'The cargo details and agreed price are ready for review.', 'Warenangaben und vereinbarten Preis prüfen.')}</p>;
  }

  if (!canReceive) {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {c('Kupac dostavlja komercijalnu fakturu i pakirnu listu. Odgovorna osoba potvrđuje prijem i provjerava podatke.',
          'The customer supplies the commercial invoice and packing list. The assigned operator confirms receipt and reviews the details.',
          'Der Kunde liefert Handelsrechnung und Packliste. Die zuständige Person bestätigt den Empfang und prüft die Angaben.')}
      </p>
    );
  }
  return (
    <>
      <EvidenceFields state={state} />
      {ci && ci === pl && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {c('Izaberite dva različita dokumenta.', 'Choose two different documents.', 'Zwei unterschiedliche Dokumente auswählen.')}
        </p>
      )}
    </>
  );
}
