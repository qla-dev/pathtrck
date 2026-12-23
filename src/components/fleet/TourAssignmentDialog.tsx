import { useId } from 'react';
import { Link2, Loader2, Truck, UserRound, UserRoundPlus } from 'lucide-react';
import type { Language } from '../../types';
import { formatDate } from '../../lib/dates';
import { formSubtitle } from '../../lib/formSubtitles';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { workspaceText } from '../workspace/workspaceCopy';
import type { FleetRow, useFleetScope } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';

type Props = {
  lang: Language;
  tour: FleetRow;
  scope: Pick<ReturnType<typeof useFleetScope>, 'context' | 'error'>;
  busy: boolean;
  onChange: (tour: FleetRow) => void;
  onClose: () => void;
  onSave: () => void;
};

export function TourAssignmentDialog({ lang, tour, scope, busy, onChange, onClose, onSave }: Props) {
  const t = fleetCopy(lang);
  const formId = useId();
  const needsReason = tour.status !== 'open' && (
    Number(tour.driver_id || 0) !== Number(tour.originalDriver || 0) ||
    Number(tour.vehicle_id || 0) !== Number(tour.originalVehicle || 0)
  );
  const canSave = !busy && (!needsReason || !!tour.reason?.trim());
  const vehicles = scope.context?.vehicles?.filter((vehicle: FleetRow) =>
    Number(vehicle.id) === Number(tour.originalVehicle) ||
    (Number(vehicle.depot_id) === Number(tour.depot_id) && !vehicle.dispatch_blocked &&
      ['active', 'available', 'idle', 'in_use', 'depot'].includes(vehicle.status))
  );
  const date = tour.service_date && formatDate(tour.service_date + 'T12:00:00', lang);

  return (
    <Dialog size="sm" fullscreen={false} icon={UserRoundPlus} title={`${t('Dodjela')} · ${tour.tour_code}`}
      subtitle={[tour.depot_name, tour.partner, date].filter(Boolean).join(' · ') || formSubtitle(lang, 'assignTour')}
      closeLabel={t('Zatvori')} closeDisabled={busy} onClose={onClose}
      footer={<>
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{workspaceText(lang, 'cancel')}</Button>
        <Button type="submit" form={formId} disabled={!canSave} className="gap-2">
          {busy && <Loader2 className="size-4 animate-spin" />}{t('Sačuvaj')}
        </Button>
      </>}>
      <form id={formId} className="grid gap-3" onSubmit={event => {
        event.preventDefault();
        if (canSave) onSave();
      }}>
        <label>
          <Label>{t('Vozač')}</Label>
          <SelectField icon={UserRound} aria-label={t('Vozač')} disabled={busy} value={tour.driver_id || ''}
            onChange={event => onChange({ ...tour, driver_id: Number(event.target.value) || null })}>
            <option value="">{t('Izaberi vozača')}</option>
            {scope.context?.drivers?.map((driver: FleetRow) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
          </SelectField>
        </label>
        <label>
          <Label>{t('Vozilo')}</Label>
          <SelectField icon={Truck} aria-label={t('Vozilo')} disabled={busy} value={tour.vehicle_id || ''}
            onChange={event => onChange({ ...tour, vehicle_id: Number(event.target.value) || null })}>
            <option value="">{t('Izaberi vozilo')}</option>
            {vehicles?.map((vehicle: FleetRow) => <option key={vehicle.id} value={vehicle.id}>{vehicle.registration_number}</option>)}
          </SelectField>
        </label>
        <label>
          <Label>{t('Link partnera')}</Label>
          <TextField icon={Link2} type="url" disabled={busy} value={tour.partner_url || ''}
            onChange={event => onChange({ ...tour, partner_url: event.target.value })} />
        </label>
        {needsReason && <>
          <Notice static tone="info">{t('Promjena dodjele ponovo otvara turu radi provjere.')}</Notice>
          <label>
            <Label required>{t('Razlog promjene')}</Label>
            <TextField required disabled={busy} value={tour.reason || ''}
              onChange={event => onChange({ ...tour, reason: event.target.value })} />
          </label>
        </>}
        {scope.error && <Notice static tone="bad">{scope.error}</Notice>}
      </form>
    </Dialog>
  );
}
