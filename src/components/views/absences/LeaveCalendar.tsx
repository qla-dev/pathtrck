import { CalendarDays } from 'lucide-react';
import type { Language } from '../../../types';
import { Card } from '../../ui/Card';
import { StatusBadge } from '../../ui/StatusBadge';
import { PeriodControls } from '../workforce/components';
import { addDays, employeeName, formatMonth, monday, moveMonth, parseDay, type Copy, type Employee } from '../workforce/shared';
import type { LeaveRequest } from './useAbsences';

export function LeaveCalendar({ month, setMonth, requests, employees, lang, t }: {
  month: string;
  setMonth: (month: string) => void;
  requests: LeaveRequest[];
  employees: readonly Employee[];
  lang: Language;
  t: Copy;
}) {
  const first = `${month}-01`;
  const next = `${moveMonth(month, 1)}-01`;
  const start = monday(first);
  const end = addDays(monday(addDays(next, -1)), 7);
  const days: string[] = [];
  for (let day = start; day < end; day = addDays(day, 1)) days.push(day);

  const weekday = new Intl.DateTimeFormat(lang ?? 'en', { weekday: 'short' });
  return (
    <Card className="shadow-none" icon={CalendarDays} title={t('calendar', 'Calendar')}
      headerAction={<PeriodControls label={formatMonth(lang, month)} t={t}
        previous={() => setMonth(moveMonth(month, -1))} next={() => setMonth(moveMonth(month, 1))} />}>
      <div className="overflow-x-auto">
        <div className="grid min-w-[630px] grid-cols-7 gap-1">
          {days.slice(0, 7).map(day => <div key={day} className="p-2 text-xs font-semibold text-slate-500">{weekday.format(parseDay(day))}</div>)}
          {days.map(day => (
            <div key={day} className="min-h-20 min-w-0 space-y-1 rounded-lg border border-slate-200 p-1.5 dark:border-slate-800">
              <div className={day.startsWith(month) ? 'text-xs font-semibold' : 'text-xs text-slate-400'}>{Number(day.slice(-2))}</div>
              {requests.filter(row => row.status === 'approved' && row.start <= day && row.end >= day).map(row => (
                <StatusBadge key={row.id} tone="info" className="max-w-full">
                  <span className="truncate" title={(row.employeeName || employeeName(employees, row.employee))}>{(row.employeeName || employeeName(employees, row.employee))}</span>
                </StatusBadge>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}


