import { useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Card } from '../ui/Card';
import { Tabs } from '../ui/Tabs';
import { fleetCopy } from './fleetCopy';

type Props = {
  lang: Language;
  header: Pick<ComponentProps<typeof Card>, 'title' | 'subtitle' | 'headerAction'>;
  command: ReactNode;
  children: ReactNode;
  navigation?: { tab: string; tabs: ReactNode; ref: Ref<HTMLDivElement> };
};

/** Vehicles without operations access still have their public preview and summary. */
export function FleetVehiclePanel({ lang, header, command, children, navigation }: Props) {
  const t = fleetCopy(lang);
  const [previewTab, setPreviewTab] = useState('command');
  const tab = navigation?.tab ?? previewTab;
  const label = t('Pregled vozila');

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-3">
      <div ref={navigation?.ref} className="min-w-0 shrink-0">
        {navigation?.tabs ?? (
          <Tabs variant="pills" label={label} value={previewTab} onChange={setPreviewTab} items={[
            { value: 'command', label: t('Komandni centar') },
            { value: 'overview', label: t('Pregled') },
          ]} />
        )}
      </div>
      <Card {...header} className="flex min-h-0 flex-1 flex-col shadow-none" headerClassName="shrink-0"
        contentClassName="flex min-h-0 flex-1 flex-col p-0">
        <div key={tab} role="tabpanel" aria-label={label}
          className={cn(
            'min-h-0 flex-1 @min-[57rem]:overflow-y-auto @min-[57rem]:overscroll-contain',
            tab === 'command' && 'flex flex-col',
          )}>
          {tab === 'command' ? command : children}
        </div>
      </Card>
    </div>
  );
}
