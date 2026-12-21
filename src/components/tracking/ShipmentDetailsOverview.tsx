import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity as ActivityIcon, ArrowRight, Building2, CalendarDays, CheckCircle2, CircleDollarSign,
  ClipboardCheck, Clock3, FileText, LayoutDashboard, MapPin, Package as PackageIcon,
  LoaderCircle, Pencil, Plane, Scale, Send, Ship, Train, Truck, Warehouse, UserRound,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Tabs } from '../ui/Tabs';
import type { TransportOrderSection } from './TransportOrderPanel';
import type { Language, Package, Role } from '../../types';
import { ui, trPackageStatus } from '../../i18n';
import { formatDate } from '../../lib/dates';
import { checklistOwner, checklistSentence, countPendingActions } from '../../lib/shipmentChecklist';
import { ShipmentChecklistTable } from './ShipmentChecklistTable';
import { api } from '../../services/api';

export type ShipmentDetailsSubTab = TransportOrderSection | 'overview' | 'notes' | 'activity' | 'charges';
type SubTab = ShipmentDetailsSubTab;

type Props = {
  shipment: Package;
  workspace: Record<string, unknown> | null;
  lang: Language;
  role: Role;
  userId?: number;
  companyIds?: number[];
  /** Opens the per-field editor; with a field key the form opens on that field alone, titled after the task. */
  onEdit: (focusKey?: string, actionTitle?: string) => void;
  /**
   * Opens the full load form in edit mode - the same PostLoadModal the prebook header opens. The
   * header's "Edit load" button uses this; the per-field task edits keep using `onEdit`. Falls back
   * to `onEdit()` when the host does not provide it.
   */
  onEditLoad?: () => void;
  /** Posts a reminder into the shipment conversation; returns whether it was sent. */
  onSendReminder?: (message: string) => Promise<boolean>;
  initialSubTab?: SubTab;
  orderTabs?: { key: TransportOrderSection; label: string; icon: LucideIcon }[];
  renderOrder?: (section: SubTab, openSection: (section: SubTab) => void) => ReactNode;
  notesSlot?: ReactNode;
  /** The booking status control, kept in the header so it reads from every sub-tab. */
  offerStatusSlot?: ReactNode;
};

const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};
const array = (value: unknown): Array<Record<string, unknown>> => Array.isArray(value) ? value as Array<Record<string, unknown>> : [];
const titleCase = (value: unknown) => String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const displayDate = formatDate;

// A route reads faster with the countries on it; a load with no country code simply shows none.
const CountryFlag = ({ code }: { code?: string }) => code
  ? (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt={code}
      className="h-5 w-7 shrink-0 rounded-sm object-cover shadow-sm"
      loading="lazy"
    />
  )
  : null;

const Detail = ({ icon: Icon, label, value, subvalue }: { icon: LucideIcon; label: string; value: string; subvalue?: string }) => (
  <div className="flex min-w-0 gap-2">
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
    <div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p><p className="text-[13px] font-bold leading-4 text-slate-900 [overflow-wrap:anywhere] dark:text-white">{value}</p>{subvalue && <p className="truncate text-[11px] text-slate-500">{subvalue}</p>}</div>
  </div>
);

const Contact = ({ label, party, icon: Icon, lines }: { label: string; party: Record<string, unknown>; icon: LucideIcon; lines?: string[] }) => (
  <div>
    <p className="mb-2 text-xs font-black text-slate-800 dark:text-slate-100">{label}</p>
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <p className="truncate text-sm font-black text-slate-900 dark:text-white">{String(party.name || party.registration_number || '—')}</p>
        {(lines ?? [String(party.email || ''), String(party.phone || '')]).map((line, index) => (
          <p key={`${line}-${index}`} className="truncate text-xs text-slate-500">{line}</p>
        ))}
      </div>
    </div>
  </div>
);

const Panel = ({ title, icon: Icon, children }: { title: string; icon?: LucideIcon; children: ReactNode }) => (
  <Card className="shadow-none" contentClassName="p-3">
    <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">{Icon && <Icon className="h-5 w-5 text-primary" />}{title}</h2>
    {children}
  </Card>
);

export const ShipmentDetailsOverview = ({ shipment, workspace, lang, role, userId, companyIds = [], onEdit, onEditLoad, onSendReminder, initialSubTab = 'overview', orderTabs = [], renderOrder, notesSlot, offerStatusSlot }: Props) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);
  useEffect(() => setSubTab(initialSubTab), [initialSubTab]);
  const tabContainer = useRef<HTMLDivElement>(null);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [chargeDraft, setChargeDraft] = useState({ type: '', condition: '', rate: '', unit: '' });
  const [chargesSaving, setChargesSaving] = useState(false);
  const recovery45=useFormRecovery({module:"expenses",formKey:"ShipmentDetailsOverview",recordKey:String(workspace?.id||'new'),submitFields:{additional_charges:'__present__'},submitPaths:[`^/shipment-workspaces/${workspace?.id}$`]},{chargeDraft},recovered=>{setChargeDraft((previous:any)=>restoreFormValue(previous,recovered.chargeDraft));},{active:true,scopeReady:true});

  const details = new Map((shipment.details || []).map((detail) => [detail.key, detail.value]));
  const parties = record(workspace?.parties_snapshot);
  const customer = record(parties.customer);
  const provider = record(parties.provider);
  const providerContact = record(parties.provider_contact);
  const driver = record(parties.driver);
  const vehicle = record(parties.vehicle);
  const checklist = array(workspace?.operational_checklist);
  const freightLoad = record(workspace?.freight_load);
  const documents = array(freightLoad.documents);
  const customsDocuments = shipment.customsDocuments || [];
  const nextTask = checklist.find((item) => (Number(workspace?.customer_user_id)!==Number(userId)||checklistOwner(item.key)==='customer') && !['completed', 'approved', 'done'].includes(String(item.status || '').toLowerCase())) || (Number(workspace?.customer_user_id)===Number(userId)?undefined:checklist[0]);
  const activity = Object.entries(shipment.statusChange || {}).reverse();
  const canEdit = role === 'user' || role === 'superadmin';
  const price = shipment.totalAmount || details.get('price_insurance') || '—';
  const dueDate = displayDate(details.get('etd_at') || shipment.addedDate, lang);

  // The transport mode reads as a mode, not as a database value: its own icon and a proper name.
  const transportType = String(shipment.transportType || 'road').toLowerCase();
  const TransportIcon = transportType === 'warehouse' ? Warehouse : transportType === 'air' ? Plane : transportType === 'sea' ? Ship : transportType === 'rail' ? Train : Truck;
  const transportLabel = transportType === 'warehouse' ? u('postLoadModal.warehouse', 'Warehouse') : transportType === 'air'
    ? u('postLoadModal.transport.air', 'Air')
    : transportType === 'sea'
      ? u('postLoadModal.transport.sea', 'Sea')
      : transportType === 'rail'
        ? u('postLoadModal.transport.rail', 'Rail')
        : u('postLoadModal.transport.road', 'Road');

  // Only the side that owns the next task can carry it out; the other side can nudge them for it.
  const nextTaskOwner = nextTask ? checklistOwner(nextTask.key) : 'provider';
  const nextTaskOwnerLabel = nextTaskOwner === 'customer'
    ? u('shipmentDetails.customer', 'Customer')
    : u('shipmentDetails.provider', 'Provider');
  const viewerIsCustomer = Boolean(userId) && Number(workspace?.customer_user_id) === Number(userId);
  const viewerIsProvider = (Boolean(userId) && Number(workspace?.provider_user_id) === Number(userId))
    || (Boolean(workspace?.provider_company_id) && companyIds.includes(Number(workspace?.provider_company_id)));
  const viewerOwns = (key: unknown) => role === 'superadmin'
    || (checklistOwner(key) === 'customer' ? viewerIsCustomer : viewerIsProvider);
  const viewerOwnsNextTask = nextTask ? viewerOwns(nextTask.key) : false;
  const charges = array(workspace?.additional_charges);
  const nextTaskSentence = nextTask ? checklistSentence(lang, nextTask.key, nextTaskOwnerLabel) : '';

  const sendReminder = async () => {
    if (!onSendReminder || !nextTask || sendingReminder) return;
    setSendingReminder(true);
    try {
      await onSendReminder(`${u('shipmentDetails.reminderPrefix', 'Reminder')}: ${nextTaskSentence}.`);
    } finally {
      setSendingReminder(false);
    }
  };

  const hasShipmentStatus = orderTabs.some(tab => tab.key === 'operations');
  const subTabs: Array<{ key: SubTab; label: string; icon: LucideIcon; hidden?: boolean; badge?: number }> = [
    { key: 'overview', label: u('shipmentDetails.overview', 'Overview'), icon: LayoutDashboard },
    {
      key: 'operations',
      label: orderTabs.find(tab => tab.key === 'operations')?.label ?? (['bs','hr','sr'].includes(lang) ? 'Status pošiljke' : lang === 'de' ? 'Sendungsstatus' : 'Shipment status'),
      icon: ClipboardCheck,
      hidden: !hasShipmentStatus,
      badge: countPendingActions(checklist),
    },
    { key: 'documents', label: orderTabs.find(tab => tab.key === 'documents')?.label ?? u('shipmentDetails.documents', 'Documents'), icon: FileText },
    ...orderTabs.filter(tab => tab.key !== 'operations' && tab.key !== 'documents'),
    { key: 'notes', label: u('shipmentDetails.notes', 'Notes'), icon: ClipboardCheck },
    { key: 'charges', label: u('shipmentDetails.additionalCharges', 'Additional charges'), icon: CircleDollarSign, badge: charges.filter((charge) => !charge.approved).length || undefined },
    { key: 'activity', label: u('shipmentDetails.recentActivity', 'Recent activity'), icon: ActivityIcon },
  ];

  const visibleTabs = subTabs.filter(tab => !tab.hidden);
  const selectedIndex = visibleTabs.findIndex(tab => tab.key === subTab);
  useEffect(() => {
    const list = tabContainer.current?.querySelector('[role="tablist"]');
    const selected = list?.querySelector('[aria-selected="true"]');
    if (!list || !selected) return;
    const revealSelected = () => {
      const viewport = list.getBoundingClientRect();
      const button = selected.getBoundingClientRect();
      if (button.left < viewport.left) list.scrollLeft += Math.floor(button.left - viewport.left);
      else if (button.right > viewport.right) list.scrollLeft += Math.ceil(button.right - viewport.right);
    };
    revealSelected();
    const observer = new ResizeObserver(revealSelected);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selectedIndex]);

  const documentsList = (
    <div className="space-y-3">
      {documents.length || customsDocuments.length ? (
        <>
          {documents.map((document) => (
            <div key={`workspace-${String(document.id)}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3 dark:border-slate-700">
              <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200"><FileText className="h-4 w-4 shrink-0 text-violet-500" /><span className="truncate">{String(document.name || document.original_name || document.type || 'Document')}</span></span>
              <span className="shrink-0 text-[10px] font-bold text-slate-400">{titleCase(document.status || 'uploaded')}</span>
            </div>
          ))}
          {customsDocuments.map((document) => (
            <div key={`customs-${document.code}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3 dark:border-slate-700">
              <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200"><FileText className="h-4 w-4 shrink-0 text-sky-500" /><span className="truncate">{document.label}</span></span>
              <span className="shrink-0 text-[10px] font-bold text-slate-400">{document.code}</span>
            </div>
          ))}
        </>
      ) : <p className="text-sm text-slate-500">{u('shipmentDetails.noDocuments', 'No documents yet.')}</p>}
    </div>
  );

  const activityList = (
    <div className="space-y-3">
      {activity.length ? activity.map(([status, changedAt]) => (
        <div key={`${status}-${changedAt}`} className="flex gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          <div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{trPackageStatus(lang, status)}</p><p className="text-[11px] text-slate-500">{displayDate(changedAt, lang, true)}</p></div>
        </div>
      )) : <p className="text-sm text-slate-500">{u('shipmentDetails.noActivity', 'No recent activity.')}</p>}
    </div>
  );

  return (
    <div className="@container/shipment mx-auto w-full max-w-[1600px] space-y-3">
      <Card className="shadow-none" contentClassName="px-3 pb-0 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-500">{u('shipmentDetails.shipments', 'Shipments')} <span className="mx-2 text-slate-300">/</span> <span className="font-mono text-primary">{shipment.trackingNumber}</span></p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="flex min-w-0 items-center gap-2 text-base font-black text-slate-950 dark:text-white sm:text-lg">
                {transportType !== 'warehouse' && <>
                <span className="flex min-w-0 items-center gap-2">
                  <CountryFlag code={shipment.originCountryCode} />
                  <span className="truncate">{shipment.origin}</span>
                </span>
                <ArrowRight className="h-6 w-6 shrink-0 text-primary" />
                </>}
                <span className="flex min-w-0 items-center gap-2">
                  <CountryFlag code={shipment.destinationCountryCode} />
                  <span className="truncate">{shipment.destination}</span>
                </span>
              </h1>
            </div>
            <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-slate-500">
              <TransportIcon className="h-4 w-4 shrink-0 text-primary" />
              {[transportLabel, shipment.cargoType, shipment.carrier].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {canEdit && <button type="button" onClick={() => (onEditLoad ? onEditLoad() : onEdit())} className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><Pencil className="h-4 w-4" />{u('shipmentDetails.editLoad', 'Edit load')}</button>}
            {offerStatusSlot}
            {nextTask && (
              <Card
                className="w-full max-w-full rounded-2xl border-violet-200 bg-gradient-to-br from-violet-50 to-sky-50 shadow-none sm:w-auto dark:border-violet-900/50 dark:from-violet-950/30 dark:to-sky-950/30"
                contentClassName="flex min-h-12 flex-wrap items-center justify-between gap-2 px-3 py-1.5"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    {u('shipmentDetails.nextRequiredAction', 'Next required action')}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{nextTaskSentence}</p>
                  {dueDate !== '—' && (
                    <p className="text-xs text-slate-500">
                      {u('shipmentDetails.dueDate', 'Due date')}: <span className="font-bold text-rose-500">{dueDate}</span>
                    </p>
                  )}
                </div>
                {viewerOwnsNextTask ? (
                  hasShipmentStatus && (
                    <Button type="button" size="sm" className="shrink-0 gap-1.5 shadow-none" onClick={() => setSubTab('operations')}>
                      <ArrowRight className="h-4 w-4" />{u('shipmentDetails.openAction', 'Open action')}
                    </Button>
                  )
                ) : (
                  onSendReminder && (
                    <Button type="button" size="sm" className="shrink-0 gap-1.5 shadow-none" onClick={() => void sendReminder()} disabled={sendingReminder}>
                      {sendingReminder ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {u('shipmentDetails.sendReminder', 'Send reminder')}
                    </Button>
                  )
                )}
              </Card>
            )}
          </div>
        </div>

        <div ref={tabContainer}>
          <Tabs<SubTab>
            className="mt-2 overflow-y-hidden border-t border-slate-100 [scrollbar-width:thin] dark:border-slate-800 lg:gap-0.5 lg:[&_button]:px-2.5"
            label={u('shipmentDetails.title', 'Shipment details')}
            value={subTab}
            onChange={setSubTab}
            items={visibleTabs.map(tab => ({ value: tab.key, label: tab.label, icon: tab.icon, count: tab.badge || undefined }))}
          />
        </div>
      </Card>

      {subTab === 'overview' && (
        <div className="grid items-stretch gap-3 @6xl/shipment:grid-cols-[minmax(0,1fr)_minmax(15rem,18%)_minmax(15rem,18%)]">
          <main className="min-w-0 space-y-3">
            <Panel title={u('tracking.shipmentDetails', 'Shipment details')}>
              <div className="grid grid-cols-2 gap-3 @2xl/shipment:grid-cols-4">
                <Detail icon={MapPin} label={u('shipmentDetails.pickup', 'Pickup')} value={shipment.origin || '—'} />
                <Detail icon={MapPin} label={u('shipmentDetails.delivery', 'Delivery')} value={shipment.destination || '—'} />
                <Detail icon={CalendarDays} label={u('shipmentDetails.pickupDate', 'Pickup date')} value={displayDate(details.get('etd_at') || shipment.addedDate, lang)} />
                <Detail icon={Clock3} label="ETA" value={displayDate(details.get('eta_at'), lang)} />
                <Detail icon={PackageIcon} label={u('shipmentDetails.cargo', 'Cargo')} value={details.get('quantity_measure') || shipment.cargoType || '—'} />
                <Detail icon={Scale} label={u('shipmentDetails.weight', 'Weight')} value={details.get('weight_kg') || '—'} />
                <Detail icon={Truck} label={u('shipmentDetails.equipment', 'Equipment')} value={details.get('container_types') || details.get('freight_mode') || '—'} />
                <Detail icon={CircleDollarSign} label={u('shipmentDetails.price', 'Price')} value={String(price)} subvalue={details.get('incoterms')} />
              </div>
            </Panel>

            <ShipmentChecklistTable
              freightLoad={freightLoad}
              role={role}
              checklist={viewerIsCustomer?checklist.filter(item=>checklistOwner(item.key)==='customer'||['booking_confirmation','final_bill_of_lading','arrival_and_release_documents','proof_of_delivery'].includes(String(item.key))):checklist}
              lang={lang}
              dueDate={dueDate}
              renderAction={hasShipmentStatus
                ? () => (
                  // The overview only points at the work; the checklist tab is where it gets done.
                  <button
                    type="button"
                    onClick={() => setSubTab('operations')}
                    className="cursor-pointer rounded-lg border border-primary/40 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/5"
                  >
                    {u('shipmentDetails.view', 'View')}
                  </button>
                )
                : undefined}
            />
          </main>

          <aside className="flex min-h-0 min-w-0 flex-col gap-3">
            {/* Documents absorb the leftover height and scroll inside, so the box below keeps its
                natural height and the column ends level with the main column. */}
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{u('shipmentDetails.documents', 'Documents')}</h2>
                <button type="button" onClick={() => setSubTab('documents')} className="cursor-pointer text-xs font-bold text-primary hover:underline">{u('shipmentDetails.view', 'View')}</button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgb(148_163_184/0.72)_transparent]">
                {documentsList}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{u('shipmentDetails.recentActivity', 'Recent activity')}</h2>
                <button type="button" onClick={() => setSubTab('activity')} className="cursor-pointer text-xs font-bold text-primary hover:underline">{u('shipmentDetails.view', 'View')}</button>
              </div>
              <div className="space-y-3">
                {activity.length ? activity.slice(0, 4).map(([status, changedAt]) => (
                  <div key={`${status}-${changedAt}`} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    <div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{trPackageStatus(lang, status)}</p><p className="text-[11px] text-slate-500">{displayDate(changedAt, lang, true)}</p></div>
                  </div>
                )) : <p className="text-sm text-slate-500">{u('shipmentDetails.noActivity', 'No recent activity.')}</p>}
              </div>
            </section>
          </aside>

          {/* Contacts follow the page down: they are what you reach for while reading anything else. */}
          <aside className="flex min-h-0 min-w-0 flex-col @6xl/shipment:sticky @6xl/shipment:top-0 @6xl/shipment:max-h-[calc(100dvh-5rem)] @6xl/shipment:self-start">
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-2 shrink-0 text-sm font-bold text-slate-900 dark:text-white">{u('shipmentDetails.partiesContacts', 'Parties & contacts')}</h2>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgb(148_163_184/0.72)_transparent]">
                <Contact label={u('shipmentDetails.customer', 'Customer')} party={customer} icon={Building2} />
                <Contact label={transportType === 'warehouse' ? u('tracking.warehouseOperator', 'Warehouse operator') : u('shipmentDetails.provider', 'Provider')} party={{ ...provider, email: providerContact.email || provider.email, phone: providerContact.phone || provider.phone }} icon={transportType === 'warehouse' ? Warehouse : Building2} />
                {transportType !== 'warehouse' && <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Contact
                    label={u('shipmentDetails.assignedDriver', 'Assigned driver')}
                    party={{ name: shipment.assignedDriverName || driver.name }}
                    icon={UserRound}
                    lines={[String(driver.phone || driver.email || '')]}
                  />
                  <Contact
                    label={u('shipmentDetails.assignedVehicle', 'Assigned vehicle')}
                    party={{ name: shipment.vehicleName || vehicle.registration_number }}
                    icon={Truck}
                    lines={[[vehicle.make, vehicle.model].filter(Boolean).join(' ') || String(vehicle.vehicle_type || '')]}
                  />
                </div>}
              </div>
            </section>
          </aside>
        </div>
      )}

      {renderOrder?.(subTab, setSubTab)}

      {subTab === 'documents' && (
        <Panel title={u('shipmentDetails.documents', 'Documents')} icon={FileText}>{documentsList}</Panel>
      )}

      {subTab === 'notes' && notesSlot}

      {subTab === 'charges' && <Panel title={u('shipmentDetails.additionalCharges', 'Additional charges')} icon={CircleDollarSign}>
        <div className="space-y-3">
          {charges.map((charge) => <div key={String(charge.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/45 p-4 shadow-sm shadow-slate-200/20 dark:border-slate-700/70 dark:bg-slate-900/40 dark:shadow-none"><div><p className="font-bold text-slate-900 dark:text-white">{String(charge.type || 'Additional charge')}</p><p className="text-xs text-slate-500">{String(charge.condition || '')}</p></div><div className="flex items-center gap-3"><span className={charge.approved ? 'font-black text-emerald-600' : 'font-black text-amber-600'}>{String(charge.rate || 0)} {String(charge.unit || '')}</span>{charge.approved ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : viewerIsCustomer || role === 'superadmin' ? <button type="button" disabled={chargesSaving} onClick={() => { setChargesSaving(true); void api.shipmentWorkspaces.update(String(workspace?.id), { approve_additional_charge_id: charge.id }).finally(() => setChargesSaving(false)); }} className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm shadow-primary/20">{u('shipmentDetails.approve', 'Approve')}</button> : <span className="text-xs font-bold text-amber-600">{u('shipmentDetails.customerApprovalRequired', 'Customer approval required')}</span>}</div></div>)}
          {!charges.length && <p className="text-sm text-slate-500">{u('shipmentDetails.noAdditionalCharges', 'No additional charges.')}</p>}
          {(viewerIsProvider || role === 'superadmin') && <div className="grid gap-2 border-t border-slate-200/60 pt-4 md:grid-cols-4 dark:border-slate-800"><input value={chargeDraft.type} onChange={(event) => setChargeDraft({ ...chargeDraft, type: event.target.value })} placeholder="Charge" className="h-11 rounded-2xl border border-slate-200/75 bg-slate-50/80 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-primary/40 focus:bg-white focus:ring-4 focus:ring-primary/5 dark:border-slate-700/70 dark:bg-slate-900" /><input value={chargeDraft.condition} onChange={(event) => setChargeDraft({ ...chargeDraft, condition: event.target.value })} placeholder="Reason / condition" className="h-11 rounded-2xl border border-slate-200/75 bg-slate-50/80 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-primary/40 focus:bg-white focus:ring-4 focus:ring-primary/5 dark:border-slate-700/70 dark:bg-slate-900" /><input value={chargeDraft.rate} onChange={(event) => setChargeDraft({ ...chargeDraft, rate: event.target.value })} placeholder="Amount" type="number" className="h-11 rounded-2xl border border-slate-200/75 bg-slate-50/80 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-primary/40 focus:bg-white focus:ring-4 focus:ring-primary/5 dark:border-slate-700/70 dark:bg-slate-900" /><button type="button" disabled={!chargeDraft.type || !chargeDraft.rate || chargesSaving} onClick={() => { setChargesSaving(true); void api.shipmentWorkspaces.update(String(workspace?.id), { additional_charges: [{ ...chargeDraft, rate: Number(chargeDraft.rate) }] }).then(() => setChargeDraft({ type: '', condition: '', rate: '', unit: '' })).finally(() => setChargesSaving(false)); }} className="rounded-2xl bg-primary px-4 text-sm font-bold text-white shadow-sm shadow-primary/20">Add charge</button></div>}
        </div>
      </Panel>}

      {subTab === 'activity' && (
        <Panel title={u('shipmentDetails.recentActivity', 'Recent activity')} icon={ActivityIcon}>{activityList}</Panel>
      )}
    </div>
  );
};
