import { formSubtitle } from '../../lib/formSubtitles';
import { useState, type ReactNode } from 'react';
import { ClipboardCheck, FileText, ListChecks, Users, Route, CalendarClock } from 'lucide-react';
import { useFormRecovery, restoreFormValue } from '../../hooks/useFormRecovery';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { RecordTable } from '../ui/RecordTable';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Tabs } from '../ui/Tabs';
import { CargoReviewPanel } from '../views/CargoReviewPanel';
import { IntakeShipmentSummary } from '../views/IntakeShipmentSummary';
import { OperationalCompliancePanel } from '../views/OperationalCompliancePanel';
import { OpsStatus } from '../views/OpsLanding';
import { SettlementSummary, TransportFlowPanel, transportModes } from '../views/TransportFlowPanel';
import { useOpsCopy } from '../views/opsCopy';
import { CustomerOrderAccess, SupplyChainAccess } from './TransportOrderAccess';

type Row = Record<string, any>;
const sources: Record<string, string> = { marketplace: 'Berza tereta', external: 'Eksterni nalog', manual: 'Ručni unos' };
const eventLabels: Record<string, string> = {
  booked: 'Booking',
  dispatched: 'Organizovano',
  loaded: 'Preuzeto',
  border: 'Granica',
  customs_cleared: 'Carinski pušteno',
  delivered: 'Isporučeno',
  pod: 'POD',
  damage: 'Šteta',
  note: 'Napomena',
};

export const transportOrderTabs = [
  { value: 'operations', label: 'Status pošiljke', icon: ClipboardCheck },
  { value: 'documents', label: 'Dokumenti', icon: FileText },
  { value: 'compliance', label: 'Transportne obaveze i operacije', icon: ListChecks },
  { value: 'participants', label: 'Učesnici', icon: Users },
  { value: 'flow', label: 'Dionice i posebne usluge', icon: Route },
  { value: 'events', label: 'Historija i raspored', icon: CalendarClock },
] as const;

export type TransportOrderSection = typeof transportOrderTabs[number]['value'];

export type ShipmentOrderTarget = {
  company?: number;
  orderId?: number;
  documentRole?: string;
  assigned?: boolean;
  onChanged?: () => void;
};

type Props = {
  company: number;
  detail: Row;
  files?: Row[];
  members: Row[];
  busy: boolean;
  error: string;
  section: TransportOrderSection;
  setSection: (section: TransportOrderSection) => void;
  statusContent?: ReactNode;
  standaloneTabs?: boolean;
  onBack?: () => void;
  reload: () => void;
  act: (path: string, payload: unknown, method?: string) => void;
  onOpenCrm?: (company: number, id: number) => void;
};

export function TransportOrderPanel({ company, detail, files, members, busy, error, section, setSection, statusContent, standaloneTabs, onBack, reload, act, onOpenCrm }: Props) {
  const { lang, t } = useOpsCopy();
  const order = detail.order;
  const intake = order.intake;
  const inquiry = intake?.kind === 'inquiry';
  const editable = !['closed', 'cancelled'].includes(order.status);
  const [event, setEvent] = useState({ event_type: 'note', note: '' });
  const [reason, setReason] = useState('');
  const [schedule, setSchedule] = useState({
    planned_start_at: order.planned_start_at?.slice(0, 10) || '',
    planned_end_at: order.planned_end_at?.slice(0, 10) || '',
  });

  useFormRecovery({
    module: 'orders',
    formKey: 'order-actions',
    recordKey: String(order.id),
    companyId: company,
    submitPaths: [`^/accounting/${company}/ops/orders/${order.id}(?:/(?:events|reopen))?$`],
  }, { event, reason, schedule }, recovered => {
    setEvent(previous => restoreFormValue(previous, recovered.event));
    setReason(previous => restoreFormValue(previous, recovered.reason));
    setSchedule(previous => restoreFormValue(previous, recovered.schedule));
  }, { active: true, scopeReady: Boolean(company) });

  const content = (
    <div className="min-w-0 space-y-3">
      {error && <Notice tone="bad">{error}</Notice>}
      {section === 'operations' && order.status === 'closed' && (
        <Card className="border-amber-300 shadow-none" contentClassName="space-y-3 p-4">
          <p className="text-sm">{t('Za ispravku dokaza ili dodatnu uslugu ponovo otvorite nalog uz razlog. Ranije potvrde ostaju u historiji.')}</p>
          <label><Label>{t('Razlog ponovnog otvaranja')}</Label>
            <TextField value={reason} onChange={e => setReason(e.target.value)} />
          </label>
          <Button variant="outline" disabled={busy || reason.trim().length < 5}
            onClick={() => act('/reopen', { revision: order.revision, reason })}>
            {t('Ponovo otvori za pregled')}
          </Button>
        </Card>
      )}

      {section === 'operations' && (order.crm_document_id || detail.source_links?.accepted_offer_id) && (
        <div className="flex flex-wrap items-center gap-2">
          {order.crm_document_id && onOpenCrm && (
            <Button size="sm" variant="outline" onClick={() => onOpenCrm(company, Number(order.crm_document_id))}>
              {t('Otvori izvornu CRM ponudu')}
            </Button>
          )}
          {detail.source_links?.accepted_offer_id && (
            <p className="text-xs text-slate-500">{t('Prihvaćena ponuda')} #{detail.source_links.accepted_offer_id}</p>
          )}
        </div>
      )}
      {section === 'operations' && <SettlementSummary state={detail.settlement} />}
      {section === 'participants' && !order.workspace_id && <CustomerOrderAccess company={company} order={order} onChange={reload} />}
      {inquiry && (
        <>
          <Notice tone="info">{t('Ovo je upit. Potvrdite nalog prije početka operacija.')}</Notice>{' '}
          <Button size="sm" disabled={busy} onClick={() => act('/confirm', { revision: order.revision })}>
            {t('Potvrdi transportni nalog')}
          </Button>
        </>
      )}
      {section === 'documents' && (
        <CargoReviewPanel company={company} order={order.id} documentIntake onChange={reload}
          files={files} orderDocuments={detail.documents}
          source={intake && (
            <div className="space-y-1 text-xs text-slate-500 [overflow-wrap:anywhere] dark:text-slate-400">
              <p>{[
                t(sources[intake.source] || intake.source || '—'),
                t(transportModes[intake.department] || detail.flow?.transport_type || '—'),
                intake.external_reference && `${t('Eksterna referenca')} ${intake.external_reference}`,
              ].filter(Boolean).join(' · ')}</p>
              {intake.route && <p>{intake.route.from} &rarr; {intake.route.to}</p>}
              {intake.cargo && <p>{intake.cargo.goods_type} &middot; {intake.cargo.weight_kg || '—'} kg &middot; {intake.cargo.volume_m3 || '—'} m&sup3;</p>}
              {intake.form_data && <IntakeShipmentSummary value={intake.form_data} />}
            </div>
          )}
        />
      )}

      {section === 'operations' && (statusContent || <Notice tone="info"><OpsStatus status={order.status} /></Notice>)}
      {section === 'participants' && <SupplyChainAccess order={order.id} />}
      {section === 'flow' && !inquiry && (
        <TransportFlowPanel company={company} order={order.id} flow={detail.flow} settlement={detail.settlement}
          members={members} readOnly={!editable} canUpdateTransit={order.status === 'closed'} onChange={reload} />
      )}
      {section === 'compliance' && (
        <OperationalCompliancePanel compact documentsInWorkspace onOpenDocuments={() => setSection('documents')}
          company={company} order={order.id} members={members} readOnly={!editable || inquiry} onChange={reload} />
      )}
      {section === 'events' && (
        <Card subtitle={formSubtitle(lang, 'events')} title={t('Operativni događaji')} className="shadow-none" contentClassName="p-0">
            <RecordTable<Row> dense rows={detail.events} empty={t('Nema podataka.')} columns={[
              { key: 'occurred_at', header: t('Datum'), className: 'whitespace-nowrap' },
              { key: 'event_type', header: t('Događaj'), render: entry => t(eventLabels[entry.event_type] || entry.event_type) },
              { key: 'note', header: t('Napomena') },
            ]} />
          <div className="space-y-3 border-t border-slate-100 p-3 dark:border-slate-800">
            {editable && !inquiry && (
              <div className="grid items-end gap-3 sm:grid-cols-2">
                <div><Label>{t('Događaj')}</Label>
                  <SelectField aria-label={t('Događaj')} value={event.event_type}
                    onChange={e => setEvent({ ...event, event_type: e.target.value })}>
                    {Object.entries(eventLabels).filter(([key]) => key !== 'booked').map(([key, label]) => (
                      <option key={key} value={key}>{t(label)}</option>
                    ))}
                  </SelectField>
                </div>
                <label><Label>{t('Napomena')}</Label>
                  <TextField value={event.note} onChange={e => setEvent({ ...event, note: e.target.value })} />
                </label>
                <Button className="justify-self-start" disabled={busy} onClick={() => act('/events', event)}>
                  {t('Sačuvaj događaj')}
                </Button>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label><Label>{t('Planirani početak')}</Label>
                <TextField type="date" value={schedule.planned_start_at} disabled={!editable || inquiry}
                  onChange={e => setSchedule({ ...schedule, planned_start_at: e.target.value })} />
              </label>
              <label><Label>{t('Planirani završetak')}</Label>
                <TextField type="date" value={schedule.planned_end_at} disabled={!editable || inquiry}
                  onChange={e => setSchedule({ ...schedule, planned_end_at: e.target.value })} />
              </label>
            </div>
            {editable && !inquiry && (
              <Button disabled={busy} onClick={() => act('', {
                planned_start_at: schedule.planned_start_at || null,
                planned_end_at: schedule.planned_end_at || null,
              }, 'PATCH')}>
                {t('Sačuvaj raspored')}
              </Button>
            )}
          </div>
        </Card>
      )}
      {section === 'operations' && editable && !inquiry && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <Button size="sm" variant="outline" disabled={busy} onClick={reload}>{t('Osvježi status')}</Button>
          <Button size="sm" disabled={busy || !detail.settlement.can_finish} onClick={() => act('/close', {})}>{t('Završi nalog')}</Button>
        </div>
      )}
    </div>
  );

  if (!standaloneTabs) return content;

  return (
    <Card
      className="shadow-none"
      title={
        <div>
          <p>{order.reference} &middot; {order.title}</p>
          <p className="mt-1 text-xs font-normal text-slate-500">
            {[order.customer_name, detail.workspace && `${t('Pošiljka')} ${detail.workspace.reference}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      }
      headerAction={onBack && <Button size="sm" variant="outline" onClick={onBack}>{t('Zatvori')}</Button>}
      contentClassName="space-y-4 p-3 sm:p-5"
    >
      <Tabs value={section} onChange={setSection} label={t('Transportni nalog')}
          items={transportOrderTabs.map(({ value, label, icon }) => ({ value, label: t(label), icon }))} />
      {content}
    </Card>
  );
}
