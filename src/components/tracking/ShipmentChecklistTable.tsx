import { IconTile } from '../ui/IconTile';
import { Card } from '../ui/Card';
import { DataTable } from '../ui/DataTable';
import { nextInput } from '../../lib/enterNavigation';
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ClipboardCheck } from 'lucide-react';

import type { Language, Role } from '../../types';
import { cn } from '../../lib/cn';
import { ui } from '../../i18n';
import { opsTaskLabel } from '../views/opsCopy';
import { CHECKLIST_ORDER, checklistCategory, checklistCategoryLabel, checklistHint, checklistLabel, checklistOwner, checklistStatusLabel, type ChecklistCategory } from '../../lib/shipmentChecklist';
import { TransportDetails } from './TransportDetails';
import { ProfileModal } from '../views/ProfileModal';

type Props = {
  checklist: Array<Record<string, unknown>>;
  lang: Language;
  dueDate?: string;
  /** Extra controls rendered between the card header and the table (e.g. the offer status picker). */
  toolbar?: ReactNode;
  renderAction?: (item: Record<string, unknown>, index: number) => ReactNode;
  /** Replaces the read-only due date with an editable control, where the task has a date to set. */
  renderDueDate?: (item: Record<string, unknown>) => ReactNode;
  renderCategory?: (item: Record<string, unknown>) => ReactNode;
  /** The plain-language hint column, worth the width only where the work is actually done. */
  showInstruction?: boolean;
  onRetryAircraft?: () => void;
  freightLoad?: Record<string, unknown>;
  /** The load's own status, when the caller tracks a fresher one than the snapshot carries. */
  loadStatus?: string;
  /** Blocks the action of a task the load has not reached yet - set where the actions do the work. */
  disableUnavailableActions?: boolean;
  role?: Role;
  className?: string;
  endDivider?: boolean;
};

// The status a task stays closed until. The server only marks the proof of delivery, so the two
// tasks that belong to the end of the trip name their own: the vehicle comes back once the load
// has been received.
const waitingForStatus = (item: Record<string, unknown>): ChecklistCategory | null => {
  const status = String(item.waiting_for_status || '')
    || (item.key === 'proof_of_delivery' ? 'in_delivery' : item.key === 'vehicle_return' ? 'received' : '');
  return (CHECKLIST_ORDER as string[]).includes(status) ? status as ChecklistCategory : null;
};

const waitingHeading = (lang: Language) => lang === 'bs' ? 'Čeka status' : lang === 'de' ? 'Wartet auf Status' : 'Waiting for status';

// How far the load has travelled along the delivery ladder. Statuses before it (posted, booked)
// rank below every task, so a task that waits for one of them is not open yet.
const statusRank = (value: unknown) =>
  CHECKLIST_ORDER.indexOf(String(value || '').toLowerCase().replaceAll(' ', '_') as ChecklistCategory);

const titleCase = (value: unknown) => String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const ShipmentChecklistTable = ({ checklist, lang, dueDate = '—', toolbar, renderAction, renderDueDate, renderCategory, showInstruction, onRetryAircraft, freightLoad = {}, loadStatus, disableUnavailableActions = false, role = 'user', className, endDivider = false }: Props) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [trackedDetails, setTrackedDetails] = useState<{ kind: 'aircraft' | 'vessel' | 'vehicle'; id: string } | null>(null);
  const [driverProfile, setDriverProfile] = useState<Record<string, unknown> | null>(null);
  const vehicle = (freightLoad.vehicle || {}) as Record<string, unknown>;
  const driver = (freightLoad.assigned_driver || {}) as Record<string, unknown>;
  const driverRecord = (driver.driver || {}) as Record<string, unknown>;

  return (
    <Card className={cn('flex flex-col shadow-none', className)} contentClassName="flex min-h-0 flex-1 flex-col p-0" onKeyDown={(event) => {
      if (event.defaultPrevented || event.key !== 'Enter' || event.nativeEvent.isComposing || event.shiftKey) return;
      if (!(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLSelectElement)) return;
      if (['button', 'submit', 'checkbox', 'radio', 'file'].includes((event.target as HTMLInputElement).type)) return;
      event.preventDefault();
      const advance = nextInput(event.target);
      event.target.blur(); advance();
    }}>
      <div className="shrink-0 border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <IconTile><ClipboardCheck className="h-5 w-5" /></IconTile>
          {u('shipmentOperations.title', 'Transport responsibilities and operations')}
        </h2>
      </div>
      {toolbar && <div className="shrink-0 border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">{toolbar}</div>}
      {checklist.length ? (
        <div className="min-h-0 overflow-auto">
          <DataTable dense className={cn('min-w-[540px]', endDivider && 'border-b border-slate-100 dark:border-slate-800')}>
            <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:bg-slate-950">
              <tr>
                <th>{u('shipmentDetails.task', 'Task')}</th>
                {showInstruction && <th>{u('shipmentDetails.instruction', 'What to do')}</th>}
                <th>{u('shipmentDetails.owner', 'Owner')}</th>
                <th>{waitingHeading(lang)}</th>
                <th>{lang === 'bs' ? 'Uslov za status' : lang === 'de' ? 'Voraussetzung für Status' : 'Required for status'}</th>
                <th>{u('shipmentDetails.dueDate', 'Due date')}</th>
                <th>{u('shipmentDetails.status', 'Status')}</th>
                {renderAction && <th className="text-right">{u('shipmentDetails.action', 'Action')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {checklist.map((item, index) => {
                // A finished task trades its number for a tick, so the done ones read at a glance.
                const done = ['completed', 'approved', 'done'].includes(String(item.status || '').toLowerCase());
                const waiting = waitingForStatus(item);
                // The load has not reached the status this task opens at, so it is shown as waiting.
                const locked = waiting !== null && statusRank(loadStatus ?? freightLoad.status) < statusRank(waiting);
                let vesselConnected = false;
                let vesselName = '';
                // The matched transport, whichever kind the task tracks, so the
                // status line can open its detail view.
                let tracked: { kind: 'aircraft' | 'vessel'; id: string } | null = null;
                if (['vessel_and_voyage', 'flight_details'].includes(String(item.key)) && done) {
                  try {
                    const vessel = JSON.parse(String(item.action_value || ''));
                    const isAircraft = item.key === 'flight_details';
                    vesselConnected = vessel?.matched === true && (isAircraft ? /^[a-f0-9]{6}$/i.test(String(vessel.hex)) : /^\d{9}$/.test(String(vessel.mmsi)));
                    if (vesselConnected) {
                      vesselName = String(vessel.name || vessel.mmsi || vessel.hex);
                      tracked = isAircraft
                        ? { kind: 'aircraft', id: String(vessel.hex).toLowerCase() }
                        : { kind: 'vessel', id: String(vessel.mmsi) };
                    }
                  } catch { /* Plain vessel names use the ordinary completed status. */ }
                }

                return (
                  <tr key={String(item.key)} className={cn(locked && 'opacity-60')}>
                    <td className="whitespace-nowrap font-bold text-slate-800 dark:text-slate-100">
                      <span className={cn(
                        'mr-3 inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs',
                        done
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                          : 'border-primary text-primary'
                      )}>
                        {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                      </span>
                      {opsTaskLabel(lang,item)}
                    </td>
                    {showInstruction && (
                      <td className="max-w-[260px] text-xs font-medium text-slate-500">
                        <span title={checklistHint(lang, item.key)} className="block max-w-60 truncate">{checklistHint(lang, item.key)}</span>
                      </td>
                    )}
                    <td className="text-slate-600 dark:text-slate-300">
                      {checklistOwner(item.key) === 'customer'
                        ? u('shipmentDetails.customer', 'Customer')
                        : u('shipmentDetails.provider', 'Provider')}
                    </td>
                    <td className="text-xs font-semibold text-slate-600 dark:text-slate-300">{waiting ? checklistCategoryLabel(lang, waiting) : '—'}</td>
                    <td className="text-xs font-semibold text-slate-600 dark:text-slate-300">{renderCategory?.(item) ?? checklistCategoryLabel(lang, checklistCategory(item))}</td>
                    <td className={cn('font-semibold', done ? 'text-slate-400' : 'text-rose-500')}>{renderDueDate?.(item) ?? dueDate}</td>
                    <td>
                      <span className={cn(
                        'inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black uppercase',
                        vesselConnected
                          ? 'bg-primary/10 text-primary'
                          : done
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      )}>
                        {vesselConnected
                          ? (item.key === 'flight_details'
                            ? (lang === 'bs' ? 'Avion povezan' : lang === 'de' ? 'Flugzeug zugeordnet' : 'Aircraft matched')
                            : (lang === 'bs' ? 'Brod povezan' : lang === 'de' ? 'Schiff zugeordnet' : 'Vessel matched'))
                          : waiting && locked && !done
                            // Until the load gets there, the status the task waits for says more
                            // than "pending": nobody can act on it yet.
                            ? `${waitingHeading(lang)}: ${checklistCategoryLabel(lang, waiting)}`
                            : checklistStatusLabel(lang, item.status)}
                      </span>
                      {item.key === 'flight_details' && done && !vesselConnected && <p className="mt-0.5 text-xs text-slate-500">
                        {lang === 'bs' ? 'Avion trenutno nije pronađen i praćenje je onemogućeno.' : lang === 'de' ? 'Das Flugzeug wurde derzeit nicht gefunden und Tracking ist deaktiviert.' : 'The aircraft was not found and tracking is disabled.'}
                        {onRetryAircraft && <> <button type="button" onClick={onRetryAircraft} className="cursor-pointer font-bold text-primary underline">{lang === 'bs' ? 'Pokušaj ponovo' : lang === 'de' ? 'Erneut versuchen' : 'Try again'}</button></>}
                      </p>}
                      {item.key === 'vehicle_registrations' && Boolean(freightLoad.vehicle_id) && <button type="button" onClick={() => setTrackedDetails({ kind: 'vehicle', id: String(freightLoad.vehicle_id) })}
                        className="mt-0.5 flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md text-left text-xs text-slate-500 underline-offset-2 hover:underline focus-visible:outline-primary">
                        <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span><strong className="font-semibold text-primary">{lang === 'bs' ? 'Vozilo dodijeljeno' : lang === 'de' ? 'Fahrzeug zugewiesen' : 'Vehicle assigned'}: </strong>{String(vehicle.registration_number || freightLoad.vehicle_id)}</span>
                      </button>}
                      {item.key === 'assign_driver_and_vehicle' && Boolean(driverRecord.id) && <button type="button" onClick={() => setDriverProfile({ ...driverRecord, user: driver })}
                        className="mt-0.5 flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md text-left text-xs text-slate-500 underline-offset-2 hover:underline focus-visible:outline-primary">
                        <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span><strong className="font-semibold text-primary">{lang === 'bs' ? 'Vozač dodijeljen' : lang === 'de' ? 'Fahrer zugewiesen' : 'Driver assigned'}: </strong>{String(driver.name || driver.id)}</span>
                      </button>}
                      {vesselConnected && (tracked ? <button type="button" onClick={() => setTrackedDetails(tracked)}
                        className="mt-0.5 flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md text-left text-xs text-slate-500 underline-offset-2 hover:underline focus-visible:outline-primary">
                        <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span><strong className="font-semibold text-primary">{lang === 'bs' ? 'Tracking omogućen' : lang === 'de' ? 'Tracking aktiviert' : 'Tracking enabled'}: </strong>{vesselName}</span>
                      </button> : <p className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-xs text-slate-500">
                        <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span><strong className="font-semibold text-primary">{lang === 'bs' ? 'Tracking omogućen' : lang === 'de' ? 'Tracking aktiviert' : 'Tracking enabled'}: </strong>{vesselName}</span>
                      </p>)}
                    </td>
                    {renderAction && <td className="text-right" title={locked && waiting ? `${waitingHeading(lang)}: ${checklistCategoryLabel(lang, waiting)}` : undefined}>
                      {locked && disableUnavailableActions
                        ? <fieldset disabled className="pointer-events-none inline-flex justify-end">{renderAction(item, index)}</fieldset>
                        : renderAction(item, index)}
                    </td>}
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        </div>
      ) : <p className="p-6 text-sm text-slate-500">{u('shipmentDetails.noTasks', 'No operational tasks yet.')}</p>}
      {trackedDetails && <TransportDetails kind={trackedDetails.kind} id={trackedDetails.id} lang={lang} variant="modal" onClose={() => setTrackedDetails(null)} />}
      {driverProfile && createPortal(<div className="fixed inset-0 z-[1000]">
        <ProfileModal open kind="driver" record={driverProfile} role={role} lang={lang} onClose={() => setDriverProfile(null)} />
      </div>, document.body)}
    </Card>
  );
};
