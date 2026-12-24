import { useState } from 'react';
import { Clock3, Play, Square } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { StatusBadge } from '../../ui/StatusBadge';
import { EmployeeField } from '../workforce/components';
import { durationText, employeeName, type Copy, type Employee, type Vehicle } from '../workforce/shared';
import { VehicleField } from './EntryDialog';
import type { RunningShift } from './useTimeTracking';

export function RunningShiftPanel({ employees, vehicles, running, now, start, stop, discard, t }: {
  employees: readonly Employee[];
  vehicles: readonly Vehicle[];
  running: RunningShift | null;
  now: number;
  start: (employee: string, vehicle: string) => void;
  stop: () => void;
  discard: () => void;
  t: Copy;
}) {
  const [employee, setEmployee] = useState('');
  const [vehicle, setVehicle] = useState('');
  const seconds = running ? Math.floor(Math.max(0, now - running.start) / 1000) : 0;

  return (
    <Card className="shadow-none" title={t('runningShift', 'Running shift')} icon={Clock3}
      headerAction={running && <StatusBadge tone="ok">{t('running', 'Running')}</StatusBadge>}>
      {running ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xl font-black tabular-nums">{durationText(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
            <p className="text-sm text-slate-500">{employeeName(employees, running.employee)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={discard}>{t('discardShift', 'Discard shift')}</Button>
            <Button className="gap-1.5" onClick={stop}><Square size={14} />{t('stopShift', 'Stop shift')}</Button>
          </div>
        </div>
      ) : (
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <EmployeeField employees={employees} value={employee} onChange={setEmployee} t={t} />
          <VehicleField vehicles={vehicles} value={vehicle} onChange={setVehicle} t={t} />
          <Button className="gap-1.5" disabled={!employee} onClick={() => start(employee, vehicle)}>
            <Play size={14} />{t('startShift', 'Start shift')}
          </Button>
        </div>
      )}
    </Card>
  );
}


