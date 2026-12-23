import { useEffect, useRef } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { SectionCard } from '../modals/AddWarehouseModal/fields';
import { Notice } from '../ui/Notice';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import type { TourPreview } from './useTourImport';

export function TourImportPreview({ preview, amazon, t }: {
  preview: TourPreview;
  amazon: boolean;
  t: (key: string) => string;
}) {
  const { valid, invalid, duplicates, skipped } = preview;
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = panel.current;
    if (element && element.getBoundingClientRect().top > window.innerHeight - 220) {
      element.scrollIntoView({ block: 'start' });
    }
  }, [preview]);
  const columns: RecordColumn<TourPreview['valid'][number]>[] = [
    { key: 'tour_code', header: t('ID ture'), className: 'font-semibold' },
    { key: 'driver_name', header: t('Prijedlog vozača') },
  ];
  if (amazon) columns.push(
    { key: 'progress', header: t('Napredak rute'), render: row => row.source_data?.progress },
    { key: 'departure', header: t('Planirani polazak'), render: row => row.source_data?.departure },
  );
  const summary = [
    `${t('Spremno za uvoz')} (${valid.length})`,
    `${t('Duplikati')} (${duplicates.length})`,
    `${t('Neispravni redovi')} (${invalid.length})`,
  ];
  if (skipped) summary.push(`${t('Drugi datumi')} (${skipped})`);
  return (
    <div ref={panel} className="scroll-mt-24">
    <SectionCard icon={ClipboardCheck} title={t('Pregled uvoza')} subtitle={summary.join(' · ')}>
      {!!invalid.length && <Notice static tone="warn" className="mb-3">
        {invalid.map(({ row, reason }) => <p key={row}>{t('Red')} {row} · {reason === 'Missing tour ID' ? t('Nedostaje ID ture.') : reason}</p>)}
      </Notice>}
      {!!duplicates.length && <details className="mb-3 text-xs text-slate-500">
        <summary className="cursor-pointer font-semibold">{t('Duplikati')} ({duplicates.length})</summary>
        <div className="mt-1 max-h-32 overflow-y-auto">
          {duplicates.map(item => <p key={item.row}>{t('Red')} {item.row} · {item.tour_code}</p>)}
        </div>
      </details>}
      <RecordTable dense rows={valid} empty={t('Nema tura za uvoz.')} rowKey={row => row.tour_code} columns={columns} />
    </SectionCard>
    </div>
  );
}
