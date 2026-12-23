import { useState } from 'react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { amazonExportDate, amazonTourColumns, todayLocal, tourImportRows } from '../../lib/fleetTourImport';
import { detectMapping, readTourWorkbook, type TourMapping, type TourWorkbook } from '../../lib/tourWorkbook';
import type { FleetRow } from './FleetOperationsPanel';
import { tourImportCopy } from './tourImportCopy';

export type TourImportProps = {
  lang: Language;
  company: number;
  depots: FleetRow[];
  onClose: () => void;
  onImported: (date: string) => Promise<void>;
};

export type TourPreview = {
  valid: ReturnType<typeof tourImportRows>['rows'];
  invalid: { row: number; reason: string }[];
  duplicates: { row: number; tour_code: string }[];
  skipped: number;
};

const emptyMapping = { id: '', driver: '', date: '' };
const columnNumber = (value: string) => value === '' ? null : Number(value);
const sampleRow = (row: unknown[]) => row.map(value => String(value ?? '').slice(0, 255));

export function useTourImport({ lang, company, depots, onImported }: TourImportProps) {
  const t = tourImportCopy(lang);
  const [date, setDate] = useState(todayLocal);
  const [depot, setDepot] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [amazon, setAmazon] = useState(false);
  const [manual, setManual] = useState('');
  const [book, setBook] = useState<TourWorkbook | null>(null);
  const [sheet, setSheet] = useState('');
  const [mapping, setMapping] = useState<TourMapping>(emptyMapping);
  const [preview, setPreview] = useState<TourPreview | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<'file' | 'recognize' | 'preview' | 'confirm' | null>(null);
  const activeDepots = depots.filter(d => d.active);
  const selectedDepot = activeDepots.find(d => String(d.id) === depot);
  const partner = amazon ? 'Amazon' : partnerName;
  const table = book?.sheets[sheet] ?? [];
  const headers = table[0] ?? [];
  const wrongSheet = !!book && amazon && !amazonTourColumns(headers).isAmazon;
  const canPreview = !!(date && selectedDepot && partner.trim() && !wrongSheet &&
    (book ? mapping.id !== '' : !amazon && manual.trim()));
  const storageKey = `fleet-import-${company}-${partner.trim()}`;

  function resetPreview() {
    setPreview(null);
    setError('');
  }

  function change<T>(setter: (value: T) => void) {
    return (value: T) => { resetPreview(); setter(value); };
  }

  function chooseSheet(workbook: TourWorkbook, name: string) {
    resetPreview();
    const values = workbook.sheets[name]?.[0] ?? [];
    const detected = detectMapping(values);
    setSheet(name);
    setMapping(detected);
    if (amazonTourColumns(values).isAmazon) {
      setAmazon(true);
      const serviceDate = amazonExportDate(workbook.name);
      if (serviceDate) setDate(serviceDate);
      const station = workbook.name.match(/^Strecken_([^_]+)_/i)?.[1]?.toUpperCase();
      if (station) {
        const match = activeDepots.find(d => String(d.code ?? '').trim().toUpperCase() === station);
        // Never carry a previous station into an import with an unrecognised depot code.
        setDepot(match ? String(match.id) : '');
      }
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && JSON.stringify(saved.headers) === JSON.stringify(values)) {
        setMapping({ id: saved.idCol ?? '', driver: saved.driverCol ?? '', date: saved.dateCol ?? '' });
      }
    } catch { /* Mapping preferences are optional. */ }
  }

  function clearFile() {
    resetPreview();
    setBook(null);
    setSheet('');
    setMapping(emptyMapping);
    setAmazon(false);
  }

  async function read(file: File) {
    if (pending) return;
    clearFile();
    if (file.size > 20 * 1024 * 1024) return setError(t('Datoteka ne smije biti veća od 20 MB.'));
    if (!/\.(xlsx?|csv|tsv)$/i.test(file.name)) return setError(t('Datoteku nije moguće pročitati.'));
    setPending('file');
    try {
      const workbook = await readTourWorkbook(file);
      const names = Object.keys(workbook.sheets);
      const name = names.find(n => amazonTourColumns(workbook.sheets[n][0]).isAmazon) ?? names[0];
      if (!name) return setError(t('Datoteka nema podataka.'));
      setBook(workbook);
      setAmazon(amazon);
      chooseSheet(workbook, name);
    } catch {
      setError(t('Datoteku nije moguće pročitati.'));
    } finally {
      setPending(null);
    }
  }

  async function recognize() {
    if (pending || !book || !partner.trim()) return;
    resetPreview();
    setPending('recognize');
    try {
      const { data } = await api.fleetOperations.send(company, 'import-mapping', {
        partner: partner.trim(), headers: sampleRow(headers), sample: table.slice(1, 6).map(sampleRow), recognize: true,
      });
      if (data) setMapping({
        id: String(data.id_column ?? ''), driver: String(data.driver_column ?? ''), date: String(data.date_column ?? ''),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(null);
    }
  }

  async function submit(confirm: boolean) {
    if (pending || !canPreview || (confirm && !preview?.valid.length)) return;
    setPending(confirm ? 'confirm' : 'preview');
    setError('');
    try {
      const columns = {
        idColumn: columnNumber(mapping.id), driverColumn: columnNumber(mapping.driver), dateColumn: columnNumber(mapping.date),
      };
      const parsed = tourImportRows(table, {
        ...columns, date, manual: book ? '' : manual, source: amazon ? 'amazon' : undefined,
      }, t);
      if (parsed.invalid.length) {
        setPreview(null);
        setError(parsed.invalid.join('\n'));
        return;
      }
      const { data } = await api.fleetOperations.send(company, 'tours/import', {
        service_date: date, depot_id: Number(depot), depot_name: selectedDepot?.name,
        partner: partner.trim(), rows: parsed.rows, source: amazon ? 'amazon' : undefined, confirm,
      });
      setPreview({ ...data, skipped: parsed.skipped } as TourPreview);
      if (!confirm) return;
      if (!amazon && book) {
        await api.fleetOperations.send(company, 'import-mapping', {
          partner: partner.trim(), headers: sampleRow(headers),
          mapping: { id_column: columns.idColumn, driver_column: columns.driverColumn, date_column: columns.dateColumn },
        }).catch(() => {});
        try {
          localStorage.setItem(storageKey, JSON.stringify({
            headers, idCol: mapping.id, driverCol: mapping.driver, dateCol: mapping.date,
          }));
        } catch { /* Import already succeeded without local preferences. */ }
      }
      await onImported(date);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(null);
    }
  }

  return {
    t, date, depot, partner, amazon, manual, book, sheet, headers, mapping, activeDepots,
    preview, pending, canPreview, error: error || (wrongSheet ? t('Odaberi radni list s Amazon DSP rutama.') : ''),
    setDate: change<string>(setDate), setDepot: change<string>(setDepot), setPartner: change<string>(setPartnerName),
    setManual: change<string>(setManual), setMapping: change<TourMapping>(setMapping), setAmazon: change<boolean>(setAmazon),
    setSheet: (name: string) => book && chooseSheet(book, name),
    clearFile, read, recognize, submit,
  };
}
