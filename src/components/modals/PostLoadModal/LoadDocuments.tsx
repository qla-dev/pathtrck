import { useEffect, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { api } from '../../../services/api';
import { formatDocumentSize } from '../../views/LoadDocumentsPanel';
type UploadedDocument = { id: string; name: string; size: number; uploadedAt: string };

// Existing CMR files remain accessible independently of the requirement selection.
export function LoadDocuments({
  type,
  loadId,
  draftId,
  u,
}: {
  type: string;
  loadId?: number | string | null;
  draftId?: number | string | null;
  u: (key: string, fallback: string) => string;
}) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDocuments([]);
    if (!loadId && !draftId) return;
    let cancelled = false;
    setLoading(true);
    void api.documents
      .list({ type, per_page: 50, ...(loadId ? { load_id: loadId } : { load_draft_id: draftId }) })
      .then((response) => {
        if (cancelled) return;
        setDocuments(
          response.data.map((row) => ({
            id: String(row.id),
            name: String(row.name || '—'),
            size: Number(row.size_bytes || 0),
            uploadedAt: String(row.created_at || '')
              .replace('T', ' ')
              .slice(0, 16),
          }))
        );
      })
      .catch(() => {
        // A missing attachment list does not prevent editing the load.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [draftId, loadId, type]);
  if (!documents.length && !loading) return null;
  return (
    <details className="text-xs text-slate-500">
      <summary className="cursor-pointer font-semibold">
        {type} · {u('documents.tab', '')} ({documents.length})
      </summary>
      {documents.length === 0 ? (
        <p className="px-1 py-2 text-[11px] font-semibold text-slate-500">
          {loading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" />
              {u('common.loading', '')}
            </span>
          ) : (
            u('documents.noneAttachedHint', '')
          )}
        </p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {documents.map((document) => (
            <li key={document.id}>
              <button
                type="button"
                onClick={() => void api.documents.open(document.id, document.name, true)}
                title={u('documents.openInNewTab', '')}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-bold text-slate-800 dark:text-white">{document.name}</span>
                  <span className="block text-[10px] text-slate-400">
                    {formatDocumentSize(document.size)} · {document.uploadedAt}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
