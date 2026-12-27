import { formatDate } from '../../../lib/dates';
import { useState } from 'react';
import { Clock3, Gauge, Plus, Truck } from 'lucide-react';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { useWorkforceEmployees, useWorkforceVehicles } from '../workforce/pickers';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { SearchField } from '../workforce/components';
import { durationText, employeeName, numberText, workforceCopy, type PeopleProps, type Vehicle } from '../workforce/shared';
import { EntryDialog } from './EntryDialog';
import { RunningShiftPanel } from './RunningShiftPanel';
import { localTime, minutesOf, useTimeTracking, type EntryDraft, type TimeEntry } from './useTimeTracking';

type Props = PeopleProps & WorkforceScope & { vehicles?: readonly Vehicle[] };
export function TimeTrackingView(props: Props) {
  const companyId = useWorkforceCompany(props.companyId);
  const employees = useWorkforceEmployees(props.preview ? 0 : companyId, props.employees);
  const vehicles = useWorkforceVehicles(props.preview ? 0 : companyId, props.vehicles);
  return <TimeTrackingScreen key={companyId} {...props} companyId={companyId} employees={employees} vehicles={vehicles} />;
}

function TimeTrackingScreen({ lang, employees = [], vehicles = [], companyId, preview = false }: Props & { companyId: number }) {
  const t = workforceCopy(lang, 'timeTracking');
  const data = useTimeTracking(companyId, preview);
  const ready = preview || Boolean(data.data && !data.error);
  const [error, setError] = useState(false);
  const perform = async (action: () => Promise<boolean>) => {
    setError(false);
    if (!(await action())) setError(true);
  };
  const [tab, setTab] = useState('entries');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<{ id: string; initial: EntryDraft; stop?: boolean } | null>(null);
  const label = (id: string) => vehicles.find(vehicle => String(vehicle.id) === id)?.plate ?? data.entries.find(entry => entry.vehicle === id && entry.plate)?.plate ?? id;
  const totalMinutes = data.entries.reduce((sum, entry) => sum + minutesOf(entry), 0);
  const totalKm = data.entries.reduce((sum, entry) => sum + (entry.km ?? 0), 0);
  const personName = (row: TimeEntry) => row.employeeName || employeeName(employees, row.employee);
  const visible = data.entries.filter(row => [personName(row), label(row.vehicle)]
    .some(value => value.toLocaleLowerCase(lang ?? 'en').includes(search.trim().toLocaleLowerCase(lang ?? 'en'))));
  const usedVehicles = [...new Set(data.entries.map(entry => entry.vehicle).filter(Boolean))].map(id => {
    const trips = data.entries.filter(entry => entry.vehicle === id);
    return { id, plate: label(id), trips: trips.length, km: trips.reduce((sum, trip) => sum + (trip.km ?? 0), 0),
      minutes: trips.reduce((sum, trip) => sum + minutesOf(trip), 0) };
  });
  const edit = (row: TimeEntry) => setDialog({ id: row.id, initial: { ...row, km: row.km?.toString() ?? '' } });

  const newEntry = () => {
    const now = new Date();
    setDialog({ id: '', initial: {
      employee: '', vehicle: '', km: '', start: localTime(new Date(now.getTime() - 3600000)), end: localTime(now),
    } });
  };

  const stop = () => {
    if (!data.running) return;
    const unit = 60000;
    const minimumEnd = Math.floor(data.running.start / unit) * unit + unit;
    setDialog({ id: '', stop: true, initial: {
      ...data.running, km: '', start: localTime(new Date(data.running.start)),
      end: localTime(new Date(Math.max(Date.now(), minimumEnd))),
    } });
  };

  return (
    <div className="min-w-0 list-fill space-y-3">
      <PageHeader icon={Clock3} title={t('title', 'Time tracking')}
        subtitle={t('subtitle', 'Work entries, running shifts and fleet usage')}
        actions={<HeaderButton disabled={!ready || !employees.length} onClick={newEntry}><Plus />{t('addEntry', 'Add entry')}</HeaderButton>}
        filters={[{ id: 'entries', label: t('entries', 'Entries') }, { id: 'vehicles', label: t('usage', 'Vehicle usage') }]}
        activeFilter={tab} onFilterChange={value => setTab(String(value))}
        stats={[
          { label: t('entries', 'Entries'), value: data.entries.length, icon: Clock3 },
          { label: t('workDuration', 'Work duration'), value: durationText(totalMinutes), icon: Gauge },
          { label: t('distance', 'Distance (km)'), value: numberText(lang, totalKm), icon: Truck },
        ]} />
      {error && <Notice tone="bad">{t('common.saveError', 'Unable to save changes.')}</Notice>}
      {!ready ? <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} />
        : tab === 'entries' ? (
        <>
          <RunningShiftPanel {...data} start={(employee, vehicle) => void perform(() => data.start(employee, vehicle))}
            discard={() => void perform(data.discard)} employees={employees} vehicles={vehicles} stop={stop} t={t} />
          <Card className="list-fill shadow-none" contentClassName="p-0" title={`${t('entries', 'Entries')} (${visible.length})`}
            headerAction={<SearchField value={search} onChange={setSearch} t={t} />}>
            <RecordTable rows={visible} minWidth="min-w-[720px]" empty={t('noEntries', 'No time entries match these filters.')} columns={[
              { key: 'employee', header: t('common.employee', 'Employee'), render: personName },
              { key: 'start', header: t('start', 'Start'), render: row => row.start ? formatDate(row.start, lang, true) : null },
              { key: 'end', header: t('end', 'End'), render: row => row.end ? formatDate(row.end, lang, true) : null },
              { key: 'duration', header: t('workDuration', 'Work duration'), render: row => durationText(minutesOf(row)), align: 'right' },
              { key: 'vehicle', header: t('vehicle', 'Fleet vehicle'), render: row => label(row.vehicle) },
              { key: 'km', header: t('distance', 'Distance (km)'), align: 'right', render: row => row.km == null ? '—' : numberText(lang, row.km) },
              { key: 'actions', header: t('common.actions', 'Actions'), render: row => (
                <Button size="sm" variant="outline" onClick={() => edit(row)}>{t('common.edit', 'Edit')}</Button>
              ) },
            ]} />
          </Card>
        </>
      ) : (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={t('usage', 'Vehicle usage')} icon={Truck}>
          <RecordTable rows={usedVehicles} empty={t('noUsage', 'No work entries are linked to a fleet vehicle.')} columns={[
            { key: 'plate', header: t('vehicle', 'Fleet vehicle') },
            { key: 'trips', header: t('linkedEntries', 'Linked entries'), align: 'right' },
            { key: 'minutes', header: t('workDuration', 'Work duration'), align: 'right', render: row => durationText(row.minutes) },
            { key: 'km', header: t('distance', 'Distance (km)'), align: 'right', render: row => numberText(lang, row.km) },
          ]} />
        </Card>
      )}
      {dialog && <EntryDialog initial={dialog.initial}
        title={dialog.stop ? t('stopShift', 'Stop shift') : dialog.id ? t('editEntry', 'Edit entry') : t('addEntry', 'Add entry')}
        employees={employees} vehicles={vehicles} lang={lang} preview={preview}
        save={draft => data.save(dialog.id, draft, dialog.stop)} close={() => setDialog(null)} t={t} />}
    </div>
  );
}



