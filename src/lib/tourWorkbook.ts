import { amazonTourColumns, normalizeTourDate } from './fleetTourImport';

export type TourWorkbook = { name: string; sheets: Record<string, unknown[][]> };
export type TourMapping = { id: string; driver: string; date: string };

// German and Central European spreadsheets may be exported as UTF-8 or Windows-1250.
function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1250').decode(bytes);
  }
}

export async function readTourWorkbook(file: File): Promise<TourWorkbook> {
  const XLSX = await import('xlsx');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const book = /\.(csv|tsv)$/i.test(file.name)
    ? XLSX.read(decodeText(bytes), { type: 'string', raw: true })
    : XLSX.read(bytes, { type: 'array', cellDates: true });
  const sheets: TourWorkbook['sheets'] = Object.create(null);
  for (const name of book.SheetNames) {
    const sheet = book.Sheets[name];
    if (!sheet['!ref']) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
    const start = XLSX.utils.decode_range(sheet['!ref']).s;
    // Retain the formatted text of identifiers (including initial zeroes) and ISO dates.
    for (const address of Object.keys(sheet)) {
      if (address.startsWith('!')) continue;
      const value = sheet[address]?.v;
      if (!(value instanceof Date)) continue;
      const { r, c } = XLSX.utils.decode_cell(address);
      const row = rows[r - start.r];
      if (row) row[c - start.c] = normalizeTourDate(value) ?? '';
    }
    if (rows.length) sheets[name] = rows;
  }
  return { name: file.name, sheets };
}

export function detectMapping(headers: unknown[]): TourMapping {
  const amazon = amazonTourColumns(headers);
  const names = headers.map(x => String(x).toLowerCase().replace(/[\s_-]/g, ''));
  const column = (index: number) => index < 0 ? '' : String(index);
  return {
    id: column(amazon.isAmazon ? amazon.id : names.findIndex(x =>
      ['tourid', 'tour', 'routeid', 'routecode', 'tourcode', 'id', 'idture', 'šifrature', 'sifrature', 'routencode'].includes(x))),
    driver: column(amazon.isAmazon ? amazon.driver : names.findIndex(x => /driver|fahrer|voza/.test(x))),
    date: amazon.isAmazon ? '' : column(names.findIndex(x => /date|datum|day/.test(x))),
  };
}
