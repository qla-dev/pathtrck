import { useEffect, useRef, useState } from 'react';
import { FileCheck2, FileText, Loader2, LockKeyhole } from 'lucide-react';
import type { Language } from '../../../types';
import { api, type CustomsDocument } from '../../../services/api';
import { Notice } from '../../ui/Notice';
import { Label, SectionCard } from '../AddWarehouseModal/fields';
import { LoadMultiSelect } from './LoadMultiSelect';

type Props = {
  hsCodes: string[];
  documents: CustomsDocument[];
  onChange: (documents: CustomsDocument[]) => void;
  lang: Language;
};

const COPY = {
  en: {
    title: 'Attached documents',
    subtitle: 'Required documents are matched from the selected HS codes.',
    add: 'Add from list',
    matched: 'Matched',
    all: 'All documents',
    search: 'Search by code or description',
    loading: 'Matching documents…',
    error: 'Documents could not be loaded.',
  },
  bs: {
    title: 'Priloženi dokumenti',
    subtitle: 'Neophodni dokumenti se povezuju prema odabranim HS šiframa.',
    add: 'Dodaj sa liste',
    matched: 'Povezano',
    all: 'Svi dokumenti',
    search: 'Pretraži po šifri ili opisu',
    loading: 'Povezivanje dokumenata…',
    error: 'Dokumenti se nisu mogli učitati.',
  },
  de: {
    title: 'Beigefügte Dokumente',
    subtitle: 'Erforderliche Dokumente werden anhand der ausgewählten HS-Codes zugeordnet.',
    add: 'Aus Liste hinzufügen',
    matched: 'Zugeordnet',
    all: 'Alle Dokumente',
    search: 'Nach Code oder Beschreibung suchen',
    loading: 'Dokumente werden zugeordnet…',
    error: 'Dokumente konnten nicht geladen werden.',
  },
} as const;

export function CustomsDocumentsPanel({ hsCodes, documents, onChange, lang }: Props) {
  const text = COPY[lang === 'bs' || lang === 'de' ? lang : lang === 'hr' || lang === 'sr' ? 'bs' : 'en'];
  const [catalog, setCatalog] = useState<CustomsDocument[]>([]);
  const [matching, setMatching] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [error, setError] = useState('');
  const documentsRef = useRef(documents);
  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);
  const codeSignature = hsCodes.join('|');

  useEffect(() => {
    let cancelled = false;
    setMatching(true);
    setError('');
    api.customsDocuments
      .match(hsCodes)
      .then((response) => {
        if (cancelled) return;
        const currentDocuments = documentsRef.current;
        const manual = currentDocuments.filter((document) => document.source === 'manual');
        const matchedCodes = new Set(response.data.map((document) => document.code));
        const next = [
          ...response.data.map((document) => ({ ...document, source: 'matched' as const })),
          ...manual.filter((document) => !matchedCodes.has(document.code)),
        ];
        const currentSignature = currentDocuments.map(({ code, source }) => `${code}:${source}`).join('|');
        const nextSignature = next.map(({ code, source }) => `${code}:${source}`).join('|');
        if (currentSignature !== nextSignature) onChange(next);
      })
      .catch(() => !cancelled && setError(text.error))
      .finally(() => !cancelled && setMatching(false));

    return () => {
      cancelled = true;
    };
    // Re-match only when HS selections change. The manual list is deliberately preserved above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeSignature]);

  const loadCatalog = async () => {
    if (catalogLoading || catalog.length) return;
    setCatalogLoading(true);
    try {
      const response = await api.customsDocuments.catalog();
      setCatalog(response.data);
      setError('');
    } catch {
      setError(text.error);
    } finally {
      setCatalogLoading(false);
    }
  };

  // Pin HS matches first and keep catalog positions stable as manual items are toggled.
  const matched = documents.filter((item) => item.source === 'matched');
  const choices = new Map([...matched, ...catalog, ...documents].map((item) => [item.code, item]));
  const selected = documents.map((item) => item.code);
  const toggle = (code: string) => {
    const item = choices.get(code);
    if (!item || item.source === 'matched') return;
    onChange(
      selected.includes(code)
        ? documents.filter((entry) => entry.code !== code)
        : [...documents, { ...item, source: 'manual' }]
    );
  };

  return (
    <SectionCard
      icon={FileCheck2}
      title={text.title}
      subtitle={text.subtitle}
      action={
        <span role="status" className="size-3.5 shrink-0" title={matching ? text.loading : undefined}>
          {matching && (
            <>
              <Loader2 aria-hidden="true" className="size-full animate-spin text-primary" />
              <span className="sr-only">{text.loading}</span>
            </>
          )}
        </span>
      }
    >
      <Label>{text.all}</Label>
      <LoadMultiSelect
        label={text.all}
        icon={FileText}
        searchable
        placeholder={text.add}
        searchLabel={text.search}
        onOpen={() => void loadCatalog()}
        loading={catalogLoading}
        options={[...choices.values()].map((item) => ({
          id: item.code,
          label: `${item.code} · ${item.label}`,
          icon: item.source === 'matched' ? LockKeyhole : FileText,
          disabled: item.source === 'matched',
          title: item.source === 'matched' ? text.matched : undefined,
        }))}
        selected={selected}
        selectedLabel={selected.join(', ')}
        onToggle={toggle}
      />
      {error && (
        <Notice tone="bad" className="mt-2 text-xs">
          {error}
        </Notice>
      )}
    </SectionCard>
  );
}
