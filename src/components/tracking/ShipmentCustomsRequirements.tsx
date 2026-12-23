import { IconTile } from '../ui/IconTile';
import { Scale } from 'lucide-react';
import type { Language, Package } from '../../types';
import { Card } from '../ui/Card';
import { documentCopy } from '../views/opsCopy';

type Props = {
  documents: NonNullable<Package['customsDocuments']>;
  lang: Language;
  compact?: boolean;
};

export function ShipmentCustomsRequirements({ documents, lang, compact }: Props) {
  const copy = documentCopy(lang);
  const title = copy('Carinski zahtjevi', 'Customs requirements', 'Zollanforderungen');
  const heading = (
    <h3 className="flex min-h-8 items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
      <IconTile><Scale className="h-4 w-4" /></IconTile>
      {title}
      <span className="text-xs font-semibold tabular-nums text-slate-500">{documents.length}</span>
    </h3>
  );
  const list = (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {documents.map(({ code, label, source }) => (
        <li key={code} className="flex items-start gap-2.5 py-2.5 text-xs leading-5">
          <span className="w-12 shrink-0 break-all rounded-md bg-slate-100 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {code}
          </span>
          <div className="min-w-0 pt-0.5 font-medium text-slate-700 [overflow-wrap:anywhere] dark:text-slate-200">
            {label}
            {source === 'manual' && (
              <p className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                {copy('Ručno dodano', 'Added manually', 'Manuell hinzugefügt')}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  if (compact) return <div><div className="border-b border-slate-200 pb-2 dark:border-slate-800">{heading}</div>{list}</div>;

  return (
    <aside aria-label={title} className="min-w-0">
      <Card className="shadow-none" title={heading} contentClassName="px-3 pb-1 pt-2.5">
        <p className="pb-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {documents.length
            ? copy('Dokumenti za carinjenje prema katalogu i HS šiframa robe.',
              'Customs documents based on the customs catalogue and the goods’ HS codes.',
              'Zollunterlagen gemäß Zollkatalog und HS-Codes der Waren.')
            : copy('Za ovu pošiljku nema podataka o carinskim zahtjevima.',
              'Customs requirements are unavailable for this shipment.',
              'Für diese Sendung liegen keine Angaben zu den Zollanforderungen vor.')}
        </p>
        {list}
      </Card>
    </aside>
  );
}
