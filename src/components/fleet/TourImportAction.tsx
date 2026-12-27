import { useState } from 'react';
import { FileUp } from 'lucide-react';
import type { Language } from '../../types';
import { HeaderButton } from '../ui/HeaderButton';
import type { useFleetScope } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';
import { TourImport } from './TourImport';

type Props = {
  lang: Language;
  scope: ReturnType<typeof useFleetScope>;
  onImported: (date: string) => void;
};

export function TourImportAction({ lang, scope, onImported }: Props) {
  const { company, context } = scope;
  const [open, setOpen] = useState(false);
  const canImport = !!company && context?.abilities?.includes('dispatch');
  const t = fleetCopy(lang);

  return (
    <>
      <HeaderButton className="min-w-max whitespace-nowrap" disabled={!canImport} onClick={() => setOpen(true)}>
        <FileUp /><span>{t('Uvezi ture')}</span>
      </HeaderButton>
      {open && canImport && (
        <TourImport
          lang={lang}
          company={company}
          depots={context.depot_records ?? []}
          onClose={() => setOpen(false)}
          onImported={async date => {
            setOpen(false);
            onImported(date);
          }}
        />
      )}
    </>
  );
}
