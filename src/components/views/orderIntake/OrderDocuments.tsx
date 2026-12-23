import { formSubtitle } from '../../../lib/formSubtitles';
import { FileScan, Files, FileText, Paperclip } from 'lucide-react';
import { Label, SectionCard } from '../../modals/AddWarehouseModal/fields';
import { LoadMultiSelect } from '../../modals/PostLoadModal/LoadMultiSelect';
import { Button } from '../../ui/Button';
import { IconSelect } from '../../ui/IconSelect';
import { Notice } from '../../ui/Notice';
import { OrderDocumentPicker } from '../OrderDocumentPicker';
import { useOrderCopy } from './useOrderCopy';
import type { IntakeDraft, OrderIntake } from './useOrderIntake';

export function OrderDocuments({ draft, form }: { draft: IntakeDraft; form: OrderIntake }) {
  const { lang, label, copy, search, select } = useOrderCopy();
  const { company, documents, busy, uploading, patch, selectDocuments } = form;
  const ids = draft.document_ids;
  const required = draft.source === 'external';
  const attached = copy('Priloženi dokumenti', 'Attached documents', 'Angehängte Dokumente');
  const placeholder = label('Izaberi postojeći CMR', 'Angehängten CMR auswählen');
  const cmrOptions = documents
    .filter((doc) => ids.includes(Number(doc.id)))
    .map((doc) => ({ value: String(doc.id), label: doc.name, icon: FileText }));

  return (
    <SectionCard
      icon={Files}
      title={label('Dokumenti naloga', 'Auftragsdokumente')}
      subtitle={
        required
          ? copy(
              'Za eksterni nalog priložite najmanje jedan dokument.',
              'Attach at least one document for an external order.',
              'Für externe Aufträge ist mindestens ein Dokument erforderlich.'
            )
          : formSubtitle(lang, 'orderFiles')
      }
    >
      <div className="space-y-3">
        <OrderDocumentPicker
          compactUpload
          company={company}
          order={0}
          documents={documents}
          value={ids}
          onChange={selectDocuments}
          onDocuments={(docs) => form.setDocuments(docs.map((doc) => ({ id: Number(doc.id), name: doc.name })))}
          onBusy={form.setUploading}
          disabled={busy}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <Label required={required}>{attached}</Label>
            <LoadMultiSelect
              label={attached}
              icon={Paperclip}
              searchLabel={search}
              placeholder={documents.length ? select : copy('Nema dokumenata', 'No documents', 'Keine Dokumente')}
              disabled={busy || uploading || (!documents.length && !ids.length)}
              options={documents.map((doc) => ({ id: String(doc.id), label: doc.name }))}
              selected={ids.map(String)}
              onToggle={(id) => {
                const key = Number(id);
                selectDocuments(ids.includes(key) ? ids.filter((value) => value !== key) : [...ids, key]);
              }}
            />
          </div>
          <div className="min-w-0">
            <Label>CMR</Label>
            <IconSelect
              icon={FileText}
              ariaLabel="CMR"
              placeholder={placeholder}
              searchable={cmrOptions.length > 6}
              searchPlaceholder={search}
              noResults={copy('Nema rezultata', 'No results', 'Keine Treffer')}
              value={String(draft.cmr_document_id ?? '')}
              disabled={!ids.length || busy || uploading}
              options={[{ value: '', label: placeholder, icon: FileText }, ...cmrOptions]}
              onChange={(id) => patch({ cmr_document_id: id ? Number(id) : null })}
            />
          </div>
        </div>
        {ids.length > 10 && (
          <Notice static tone="bad">
            {copy(
              'Možete priložiti najviše 10 dokumenata.',
              'Attach up to 10 documents.',
              'Sie können maximal 10 Dokumente anhängen.'
            )}
          </Notice>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={busy || uploading || !ids.length}
          onClick={() => void form.scan()}
        >
          <FileScan className="size-4 shrink-0 text-primary" />
          {label('Povuci podatke iz dokumenta', 'Daten aus Dokument übernehmen')}
        </Button>
        <Notice static tone="info" className="text-xs">
          {label(
            'Pregledajte izvučene podatke prije čuvanja. Upit se mora potvrditi prije početka operacija.',
            'Prüfen Sie die ausgelesenen Daten vor dem Speichern. Bestätigen Sie die Anfrage vor Beginn der Vorgänge.'
          )}
        </Notice>
      </div>
    </SectionCard>
  );
}
