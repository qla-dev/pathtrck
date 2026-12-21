import { useState, type ReactNode } from 'react';
import { Download, Files, FileText, RefreshCw, Search, Upload, X } from 'lucide-react';
import { ui } from '../../i18n';
import { api } from '../../services/api';
import type { Language } from '../../types';
import { TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { RecordTable } from '../ui/RecordTable';
import { documentCopy } from './opsCopy';
import { documentTypeLabel, documentTypeTone } from './documentTypes';

type DocumentData = Record<string, unknown>;
type Props = {
  lang: Language;
  files?: DocumentData[];
  orderDocuments?: DocumentData[];
  orderId?: number;
  source?: ReactNode;
  busy?: boolean;
  loading?: boolean;
  onRefresh?: () => void;
  onUpload?: () => void;
  uploadOpen?: boolean;
};

const roleTypes: Record<string, string> = {
  ci: 'INVOICE', pl: 'PACKING_LIST', cmr: 'CMR', pod: 'PROOF_OF_DELIVERY',
};

// The same document can appear on the load, order and review. Keep the order download
// route for linked documents, including when viewed through the customer portal.
function useOrderDocuments({ files = [], orderDocuments = [], orderId, lang }: Props) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');
  const byId = new Map<string, { doc: DocumentData; order?: number }>();
  const add = (doc: DocumentData, order?: number) => {
    if (doc.id == null) return;
    const id = String(doc.id);
    byId.set(id, { doc: { ...byId.get(id)?.doc, ...doc }, order });
  };
  files.forEach(file => add(file));
  orderDocuments.forEach(file => add(file, orderId));
  const copy = documentCopy(lang);
  const rows = Array.from(byId, ([id, { doc, order }]) => {
    const type = roleTypes[String(doc.role)] || String(doc.type || 'OTHER').toUpperCase();
    const name = String(doc.name || doc.original_name || doc.type || '#' + id);
    const label = type === 'PACKING_LIST' ? copy('Pakirna lista', 'Packing list', 'Packliste')
      : type === 'TRANSPORT_DOCUMENT' || type === 'OTHER' ? copy('Ostalo', 'Other', 'Sonstiges')
      : copy(documentTypeLabel('bs', type), documentTypeLabel('en', type), documentTypeLabel('de', type));
    return { id, name, type, label, order };
  });
  const download = async ({ id, name, order }: typeof rows[number]) => {
    if (downloading) return;
    setError('');
    setDownloading(id);
    try {
      if (order) await api.transportOrders.document(order, Number(id), name);
      else await api.documents.open(id, name, false);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : String(exception));
    } finally {
      setDownloading('');
    }
  };

  const needle = query.trim().toLowerCase();
  return {
    rows: rows.filter(row => [row.name, row.label, row.type].some(text => text.toLowerCase().includes(needle))),
    count: rows.length, query, setQuery, error, downloading, download,
  };
}

export function OrderDocumentsCard(props: Props) {
  const { lang, busy, loading, onRefresh, onUpload, uploadOpen, source } = props;
  const { rows, count, query, setQuery, error, downloading, download } = useOrderDocuments(props);
  const copy = documentCopy(lang);
  const refresh = copy('Osvježi', 'Refresh', 'Aktualisieren');
  const search = copy('Pretraži po nazivu ili vrsti', 'Search by name or type', 'Nach Name oder Typ suchen');
  const downloadLabel = ui(lang, 'documents.download', 'Download');

  return (
    <Card className="@container/files min-w-0 shadow-none" contentClassName="p-0"
      title={
        <h2 className="flex min-h-8 items-center gap-2 font-bold">
          <Files className="h-4 w-4 text-primary" />
          {ui(lang, 'shipmentDetails.documents', 'Documents')}
          <span className="text-xs font-semibold tabular-nums text-slate-500">{count}</span>
        </h2>
      }
      headerAction={
        <div className="flex max-w-full flex-wrap items-center gap-1.5">
          {(count > 5 || query) && (
            <TextField type="search" icon={Search} aria-label={search} placeholder={search}
              value={query} onChange={event => setQuery(event.target.value)} className="h-8" />
          )}
          {onRefresh && (
            <Button size="sm" type="button" variant="ghost" title={refresh} aria-label={refresh}
              className="h-8 w-8 p-0 text-slate-500" onClick={onRefresh} disabled={busy || loading}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
          {onUpload && (
            <Button size="sm" type="button" className="gap-1.5 shadow-none" onClick={onUpload} disabled={busy}
              aria-expanded={uploadOpen} variant={uploadOpen ? 'outline' : 'primary'}>
              {uploadOpen ? <X className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
              {uploadOpen ? copy('Zatvori', 'Close', 'Schließen') : copy('Dodaj dokument', 'Add document', 'Dokument hinzufügen')}
            </Button>
          )}
        </div>
      }
    >
      {error && <Notice tone="bad">{error}</Notice>}
      <RecordTable dense rows={rows} loading={loading && count === 0}
        empty={query ? copy('Nema rezultata.', 'No results.', 'Keine Ergebnisse.') : ui(lang, 'shipmentDetails.noDocuments', 'No documents yet.')}
        columns={[
          { key: 'name', header: ui(lang, 'documents.column.name', 'Document name'), render: row => (
            <div className="flex min-w-0 items-center gap-2 py-2">
              <FileText className="h-4 w-4 shrink-0 text-rose-500" />
              <div className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
                <button type="button" className="cursor-pointer text-left font-semibold text-slate-800 hover:text-primary dark:text-white"
                  disabled={!!downloading} onClick={() => void download(row)}>{row.name}</button>
                <p className="text-[11px] text-slate-500 @lg/files:hidden">{row.label}</p>
              </div>
            </div>
          ) },
          { key: 'type', header: ui(lang, 'documents.column.type', 'Type'), className: 'hidden @lg/files:table-cell', render: row => (
            <span className={`inline-block max-w-44 whitespace-normal rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${documentTypeTone(row.type)}`}>
              {row.label}
            </span>
          ) },
          { key: 'download', header: <span className="sr-only">{downloadLabel}</span>, align: 'right', className: 'w-12', render: row => (
            <Button size="sm" variant="ghost" type="button" className="h-8 w-8 p-0 text-slate-500 hover:text-primary"
              aria-label={downloadLabel + ' ' + row.name} title={downloadLabel} disabled={!!downloading}
              onClick={() => void download(row)}>
              <Download className="h-4 w-4" />
            </Button>
          ) },
        ]}
      />
      {source && <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-800">{source}</div>}
    </Card>
  );
}
