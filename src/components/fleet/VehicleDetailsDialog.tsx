import type { Language } from '../../types';
import type { ReactNode } from 'react';
import { Truck } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { Tabs } from '../ui/Tabs';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';
import { VehicleCommandCenter } from './VehicleCommandCenter';
import { VehicleCouplingsPanel } from './VehicleCouplingsPanel';
import { VehicleDocumentsPanel } from './VehicleDocumentsPanel';
import { VehicleShowcase } from './VehicleShowcase';
import { VehicleSpecifications } from './VehicleSpecifications';
import { VehicleWorkflowPanel } from './VehicleWorkflowPanel';
import { formatVehicleServiceDate } from './vehicleFormOptions';

type Props = {
  lang: Language;
  company: number;
  context: FleetRow | null;
  detail: FleetRow;
  tab: string;
  onTabChange: (tab: string) => void;
  can: (ability: string) => boolean;
  onEdit: () => void;
  onHandover: () => void;
  onStatus: () => void;
  onDepot: () => void;
  onService: () => void;
  onOpenLog: (section: 'handovers' | 'damages') => void;
  onChanged: () => Promise<void>;
  onListChanged: () => void;
};

export function VehicleDetailTabs({ vehicle, lang, tab, onTabChange, can, className }: {
  vehicle: FleetRow;
  className?: string;
} & Pick<Props, 'lang' | 'tab' | 'onTabChange' | 'can'>) {
  const t = fleetCopy(lang);
  const hasCouplings = vehicle.transport_type === 'road' || vehicle.features?.resource_type;
  const tabs = [
    ['command', 'Komandni centar'], ['overview', 'Pregled'], ['workflow', 'Rokovi i provjere'],
    ...(hasCouplings ? [['couplings', 'Prikolice i povezivanje']] : []),
    ['history', 'Primopredaje'], ...(can('damage') ? [['damages', 'Štete']] : []),
    ['documents', 'Dokumenti'], ['service', 'Servis'], ['gps', 'GPS i telematika'],
  ].map(([value, label]) => ({ value, label: t(label) }));
  return <Tabs variant="pills" className={className} value={tab} items={tabs} onChange={onTabChange} label={t('Pregled vozila')} />;
}

export function VehicleDetailBody({
  lang, company, context, detail, tab, can, onEdit, onService, onOpenLog, onChanged, onListChanged, basics,
}: Props & { basics?: ReactNode }) {
  const t = fleetCopy(lang);
  const vehicle = detail.vehicle;
  const damages: FleetRow[] = detail.damages ?? [];
  const handovers: FleetRow[] = detail.handovers ?? [];
  const location = vehicle.latest_location;

  return <div className="space-y-3 p-3 sm:p-4">
    {tab === 'command' && <VehicleShowcase vehicle={vehicle} lang={lang} />}
    {tab === 'overview' && <>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="text-slate-500">{t('Tablice')}</dt><dd className="font-semibold">{vehicle.registration_number}</dd></div>
        <div><dt className="text-slate-500">{t('Model')}</dt><dd className="font-semibold">{vehicle.model || '—'}</dd></div>
      </dl>
      {basics && <>
        {basics}
        <VehicleSpecifications vehicle={vehicle} lang={lang} showMileage />
      </>}
      {vehicle.registry_warnings?.length > 0 &&
        <Notice tone="warn">{t('Provjerite raniju klasifikaciju, kategoriju i kapacitete prije operativne upotrebe.')}</Notice>}
      {!basics && can('service') && context?.role !== 'workshop' &&
        <Button variant="outline" onClick={onEdit}>{t('Uredi podatke vozila')}</Button>}
    </>}
    {tab === 'workflow' && <VehicleWorkflowPanel company={company} vehicle={vehicle} lang={lang}
      canReview={can('create')} canService={can('service')} onChanged={onListChanged} />}
    {tab === 'couplings' && <VehicleCouplingsPanel lang={lang} company={company} vehicle={vehicle}
      candidates={context?.vehicles ?? []} canManage={can('dispatch')} onChanged={onChanged} />}
    {tab === 'history' && <>
      {handovers.map(h => <p key={h.id} className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
        #{h.id} · {new Date(h.effective_at).toLocaleString()} · {t(h.review_status === 'pending' ? 'Čeka pregled' : 'Završena')} · {h.mileage_km} km
      </p>)}
      {!handovers.length && <p className="text-sm text-slate-500">{t('Nema zapisa.')}</p>}
      {context?.role !== 'workshop' && <Button variant="outline" onClick={() => onOpenLog('handovers')}>{t('Otvori evidenciju')}</Button>}
    </>}
    {tab === 'damages' && <>
      {damages.map(d => <p key={d.id} className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
        #{d.id} · {d.description} · {t(({ reported: 'Prijavljeno', in_progress: 'U obradi', closed: 'Zatvoreno' } as FleetRow)[d.status] || d.status)}
      </p>)}
      {!damages.length && <p className="text-sm text-slate-500">{t('Nema zapisa.')}</p>}
      <Button variant="outline" onClick={() => onOpenLog('damages')}>{t('Otvori evidenciju')}</Button>
    </>}
    {tab === 'documents' && <VehicleDocumentsPanel vehicle={vehicle} lang={lang} canManage={can('service')} />}
    {tab === 'service' && <div className="space-y-2 text-sm">
      <p>{t('Sljedeći servis')} · {formatVehicleServiceDate(vehicle.features?.next_service, lang)}</p>
      <p>{t('Posljednji servis')} · {formatVehicleServiceDate(vehicle.features?.last_service, lang)}</p>
      {can('service') && <Button variant="outline" onClick={onService}>{t('Uredi servis')}</Button>}
    </div>}
    {tab === 'gps' && <div className="space-y-2 text-sm">
      {location ? <>
        <p>{location.latitude}, {location.longitude}</p>
        <p>{location.recorded_at}</p>
        <a className="font-bold text-primary underline" target="_blank" rel="noreferrer"
          href={`https://www.openstreetmap.org/?mlat=${Number(location.latitude)}&mlon=${Number(location.longitude)}`}>{t('Otvori mapu')}</a>
      </> : <p>{t('Nema GPS podataka.')}</p>}
    </div>}
  </div>;
}

export function VehicleDetailActions({ detail, lang, can, onHandover, onStatus, onDepot, onTabChange, compact }: Props & { compact?: boolean }) {
  return <Card className="shadow-none">
    <VehicleCommandCenter detail={detail} lang={lang} can={can} compact={compact}
      onHandover={onHandover} onStatus={onStatus} onDepot={onDepot} onHistory={() => onTabChange('history')}
      onDamages={() => onTabChange('damages')} onService={() => onTabChange('service')} />
  </Card>;
}

export function VehicleDetailsDialog({ onClose, ...props }: Props & { onClose: () => void }) {
  const t = fleetCopy(props.lang);
  const label = t('Pregled vozila');
  const vehicle = props.detail.vehicle;
  return <Dialog fullscreen icon={Truck} title={vehicle.registration_number}
    subtitle={label} closeLabel={t('Zatvori')} onClose={onClose}>
    <div className="isolate mx-auto grid max-w-[1800px] items-start gap-4 xl:grid-cols-12">
      <Card className="min-w-0 shadow-none xl:col-span-8" contentClassName="p-0">
        <VehicleDetailTabs vehicle={vehicle} {...props} className="p-3 pb-0 sm:px-4" />
        <div role="tabpanel" aria-label={label}><VehicleDetailBody {...props} /></div>
      </Card>
      <aside className="min-w-0 xl:col-span-4" aria-label={label}>
        <VehicleDetailActions {...props} />
      </aside>
    </div>
  </Dialog>;
}
