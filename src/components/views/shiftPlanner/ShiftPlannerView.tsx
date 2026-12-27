import { useState } from 'react';
import { CalendarDays, Clock3, Plus, UsersRound } from 'lucide-react';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { useWorkforceEmployees } from '../workforce/pickers';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { PeriodControls, SearchField } from '../workforce/components';
import { addDays, formatDay, formatWeekday, parseDay, workforceCopy, type PeopleProps } from '../workforce/shared';
import { AssignmentDialog, ShiftTypeDialog } from './ShiftDialogs';
import { useShiftPlanner, type Assignment, type ShiftType } from './useShiftPlanner';

export function ShiftPlannerView(props: PeopleProps & WorkforceScope) {
  const companyId = useWorkforceCompany(props.companyId);
  const employees = useWorkforceEmployees(props.preview ? 0 : companyId, props.employees);
  return <ShiftPlannerScreen key={companyId} {...props} companyId={companyId} employees={employees} />;
}

function ShiftPlannerScreen({ lang, employees = [], companyId, preview = false }: PeopleProps & { companyId: number; preview?: boolean }) {
  const t = workforceCopy(lang, 'shiftPlanner');
  const data = useShiftPlanner(companyId, preview);
  const ready = preview || Boolean(data.data && !data.error);
  const [tab, setTab] = useState('roster');
  const [search, setSearch] = useState('');
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [typeDialog, setTypeDialog] = useState<ShiftType | null | undefined>(undefined);
  const nameOf = (type: ShiftType) => type.name || ({
    morning: t('morning', 'Morning'), afternoon: t('afternoon', 'Afternoon'), night: t('night', 'Night'),
  }[type.id] ?? type.id);
  const roster = t('roster', 'Weekly roster');
  const types = t('types', 'Shift types');
  const visible = employees.filter(employee => employee.name.toLocaleLowerCase(lang ?? 'en').includes(search.trim().toLocaleLowerCase(lang ?? 'en')));
  const assigned = assignment && data.assignments.some(row => row.employee === assignment.employee && row.day === assignment.day);

  return (
    <div className="min-w-0 list-fill space-y-3">
      <PageHeader icon={CalendarDays} title={t('title', 'Shift planner')}
        subtitle={t('subtitle', 'Weekly assignments and reusable shift types')}
        actions={<>
          <HeaderButton variant="outline" disabled={!ready} onClick={() => setTypeDialog(null)}>
            <Plus />{t('newType', 'New shift type')}
          </HeaderButton>
          <HeaderButton disabled={!ready || !data.types.length || !employees.length}
            onClick={() => setAssignment({ employee: '', day: data.week, type: data.types[0]?.id ?? '' })}>
            <Plus />{t('assign', 'Assign shift')}
          </HeaderButton>
        </>}
        filters={[{ id: 'roster', label: roster }, { id: 'types', label: types }]} activeFilter={tab}
        onFilterChange={value => setTab(String(value))}
        stats={[
          { label: t('scheduled', 'Scheduled shifts'), value: data.assignments.length, icon: CalendarDays },
          { label: t('peopleScheduled', 'Employees scheduled'), value: new Set(data.assignments.map(row => row.employee)).size, icon: UsersRound },
          { label: types, value: data.types.length, icon: Clock3 },
        ]} />
      {!ready ? <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} />
        : tab === 'roster' ? (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={`${roster} (${visible.length})`} icon={CalendarDays}
          headerAction={<div className="flex flex-wrap items-center gap-3">
            <PeriodControls t={t} label={`${formatDay(lang, data.week)} – ${formatDay(lang, data.days[6])}`}
              previous={() => data.setWeek(addDays(data.week, -7))} next={() => data.setWeek(addDays(data.week, 7))} />
            <SearchField value={search} onChange={setSearch} t={t} />
          </div>}>
          <RecordTable rows={visible} fixedLayout minWidth="min-w-[980px]" empty={t('noEmployees', 'No employees match this roster filter.')} columns={[
            { key: 'name', header: t('common.employee', 'Employee'), className: 'w-40' },
            ...data.days.map(day => ({
              key: day, header: `${formatWeekday(lang, day)} ${parseDay(day).getDate()}`,
              render: (employee: typeof visible[number]) => {
                const row = data.assignments.find(item => item.employee === String(employee.id) && item.day === day);
                const shift = row && data.types.find(type => type.id === row.type);
                const label = `${shift ? t('editShift', 'Edit shift') : t('assign', 'Assign shift')} · ${employee.name} · ${formatDay(lang, day)}`;
                return (
                  <Button size="sm" variant={shift ? 'secondary' : 'ghost'} disabled={!data.types.length} aria-label={label}
                    className="max-w-full" title={shift ? nameOf(shift) : undefined}
                    onClick={() => setAssignment(row ?? { employee: String(employee.id), day, type: data.types[0]?.id ?? '' })}>
                    {shift ? <span className="min-w-0 text-left">
                        <span className="block truncate">{nameOf(shift)}</span>
                        <span className="block tabular-nums text-slate-500">{shift.start}–{shift.end}</span>
                      </span>
                      : <Plus size={14} />}
                  </Button>
                );
              },
            })),
          ]} />
        </Card>
      ) : (
        <Card className="list-fill shadow-none" contentClassName="p-0" headerClassName="min-h-[calc(3.5rem+1px)]" title={types} icon={Clock3}>
          <RecordTable rows={data.types} empty={t('noTypes', 'No shift types configured.')} columns={[
            { key: 'name', header: t('common.name', 'Name'), render: nameOf },
            { key: 'start', header: t('startTime', 'Start time') },
            { key: 'end', header: t('endTime', 'End time') },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => (
              <Button size="sm" variant="outline" onClick={() => setTypeDialog(row)}>{t('common.edit', 'Edit')}</Button>
            ) },
          ]} />
        </Card>
      )}
      {assignment && <AssignmentDialog lang={lang} initial={assignment} employees={employees} types={data.types} nameOf={nameOf}
        close={() => setAssignment(null)} save={data.assign}
        remove={assigned ? () => data.remove(assignment.employee, assignment.day) : undefined} t={t} />}
      {typeDialog !== undefined && <ShiftTypeDialog lang={lang} initial={typeDialog} nameOf={nameOf}
        save={data.saveType} close={() => setTypeDialog(undefined)} t={t} />}
    </div>
  );
}


