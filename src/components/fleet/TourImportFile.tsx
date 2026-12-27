import { useRef, useState } from 'react';
import { CalendarDays, Columns3, FileSpreadsheet, Hash, LoaderCircle, Sheet, Sparkles, UploadCloud, UserRound, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Label, SectionCard } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { IconSelect } from '../ui/IconSelect';
import type { useTourImport } from './useTourImport';

type Props = { form: ReturnType<typeof useTourImport> };

export function TourImportFile({ form }: Props) {
  const { t, book, pending, amazon } = form;
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <SectionCard icon={FileSpreadsheet} title={t('Uvoz tura')} fill
      action={book && <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5 text-rose-600"
        onClick={form.clearFile}><X className="h-3.5 w-3.5" />{t('Ukloni datoteku')}</Button>}
      subtitle={t(amazon ? 'Učitaj izvoz ruta iz sistema Amazon DSP.' : 'Učitaj datoteku s turama.')}>
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex flex-1 items-stretch gap-2">
          <input type="file" ref={input} className="hidden" aria-label={t('Uvezi datoteku')}
            accept=".xlsx,.xls,.csv,.tsv" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void form.read(file);
            }} />
          <Button type="button" variant="outline" disabled={!!pending}
            className={cn('h-auto min-h-16 min-w-0 flex-1 gap-2 rounded-field border-dashed px-3 py-2 text-left hover:border-primary hover:bg-primary/5',
              (amazon || book) && 'flex-col text-center', dragging && 'border-primary bg-primary/5')}
            onClick={() => input.current?.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void form.read(file);
            }}>
            {pending === 'file' ? <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
              : <UploadCloud className="h-5 w-5 shrink-0 text-primary" />}
            <span className="pointer-events-none min-w-0 max-w-full">
              <span className="block truncate text-[13px] font-semibold text-primary" title={book?.name}>
                {book?.name ?? t('Odaberi ili prevuci datoteku')}
              </span>
              <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                {book ? t('Odaberi ili prevuci datoteku') : 'XLSX, XLS, CSV, TSV · 20 MB'}
              </span>
            </span>
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}

const columns = [
  { key: 'id', label: 'Kolona ID ture', empty: 'Odaberi kolonu', icon: Hash },
  { key: 'driver', label: 'Kolona vozača', empty: 'Bez vozača', icon: UserRound },
  { key: 'date', label: 'Kolona datuma', empty: 'Koristi odabrani datum', icon: CalendarDays },
] as const;

export function TourColumnMapping({ form }: Props) {
  const { t, book, sheet, headers, mapping, pending } = form;
  if (!book) return null;
  const search = { searchPlaceholder: t('Pretraga'), noResults: t('Nema rezultata.') };
  const names = Object.keys(book.sheets);
  return (
    <SectionCard icon={Columns3} title={t('Kolone datoteke')} subtitle={t('Provjeri odabrani radni list i kolone prije uvoza.')}
      action={!form.amazon && <Button type="button" size="sm" variant="outline"
        className="shrink-0 gap-1.5 px-2 text-primary" disabled={!!pending || !form.partner.trim()} onClick={() => void form.recognize()}
        aria-label={`LenaAI · ${t('Prepoznaj kolone')}`}>
        {pending === 'recognize' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        LenaAI<span className="hidden sm:inline"> · {t('Prepoznaj kolone')}</span>
      </Button>}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <Label>{t('Radni list')}</Label>
          <IconSelect {...search} icon={Sheet} value={sheet} ariaLabel={t('Radni list')} searchable={names.length > 5}
            options={names.map(name => ({ value: name, label: name, icon: Sheet }))}
            placeholder={t('Radni list')} onChange={form.setSheet} disabled={pending === 'confirm'} />
        </div>
        {columns.map(({ key, label, icon, empty }) => (
          <div className="min-w-0" key={key}>
            <Label required={key === 'id'}>{t(label)}</Label>
            <IconSelect {...search} icon={icon} value={mapping[key]} ariaLabel={t(label)} searchable
              placeholder={t(empty)} disabled={pending === 'confirm'}
              options={[
                ...(key === 'id' ? [] : [{ value: '', label: t(empty), icon }]),
                ...headers.map((header, index) => ({ value: String(index), label: `${index + 1} · ${String(header || '—')}`, icon })),
              ]}
              onChange={value => form.setMapping({ ...mapping, [key]: value })} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
