import { documentCopy, useOpsCopy } from '../opsCopy';

export function useOrderCopy() {
  const { lang, t } = useOpsCopy();
  const copy = documentCopy(lang);
  const label = (bs: string, de: string) => copy(bs, t(bs), de);
  const modes: Record<string, string> = {
    road: 'Straßentransport',
    sea: 'Seefracht',
    air: 'Luftfracht',
    rail: 'Schienentransport',
    warehouse: 'Lagerung',
    multimodal: 'Multimodaler Transport',
    customs: 'Zollabfertigung',
  };
  const operations: Record<string, [string, string]> = {
    booking: ['Potvrda naloga', 'Auftragsbestätigung'],
    goods_documents: ['Roba i dokumenti', 'Ware und Dokumente'],
    pickup: ['Koordinacija preuzimanja', 'Abholung koordinieren'],
    transport: ['Izvršenje prevoza', 'Transport durchführen'],
    cmr: ['CMR / tovarni list', 'CMR / Frachtbrief'],
    delivery: ['Isporuka i dokaz isporuke', 'Zustellung und Zustellnachweis'],
    customs_export: ['Izvozna carina', 'Ausfuhrverzollung'],
    customs_import: ['Uvozna carina', 'Einfuhrverzollung'],
    transit: ['Tranzit / NCTS', 'Versandverfahren / NCTS'],
  };
  return {
    lang,
    label,
    copy,
    search: copy('Pretraga', 'Search', 'Suchen'),
    select: copy('Molimo odaberite', 'Please select', 'Bitte auswählen'),
    mode: (id: string, name: string) => copy(id === 'multimodal' ? 'Multimodalni transport' : name, t(name), modes[id] || name),
    operation: (id: string, name: string) => {
      const entry = operations[id];
      return entry ? copy(entry[0], name, entry[1]) : name;
    },
  };
}
