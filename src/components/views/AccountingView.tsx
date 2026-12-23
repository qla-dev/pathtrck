import { HeaderButton } from '../ui/HeaderButton';
import { workspaceText } from '../workspace/workspaceCopy';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useMemo, useState } from 'react';
import { BookCheck, BookOpen, Clock3, FilePlus2, HandCoins, Plus, ReceiptText, Truck, WalletCards } from 'lucide-react';

import type { Language } from '../../types';
import { Card } from '../ui/Card';
import { InlineDataState } from '../ui/InlineDataState';
import { Notice } from '../ui/Notice';
import { PageHeader, type PageHeaderStat } from '../ui/PageHeader';
import { AccountingForm } from './accounting/AccountingForm';
import { InvoiceDetail } from './accounting/InvoiceDetail';
import { InvoiceEditor } from './accounting/InvoiceEditor';
import { InvoiceList } from './accounting/InvoiceList';
import { AccountsPanel, AdvancesPanel, BankPanel, JournalPanel, MarginsPanel, NotConfigured, PartnersPanel, PeriodsPanel, PermissionsPanel, ReportsPanel, RulesPanel, SettingsPanel, VatPanel } from './accounting/LedgerPanels';
import { CatalogPanel } from './CatalogPanel';
import { FinanceView } from './FinanceView';
import { FinanceQuickActions } from './FinanceQuickActions';
import { PosTerminal } from './accounting/PosTerminal';
import { StatusBadge } from '../ui/StatusBadge';
import { money, type Row, today, useAccounting } from './accounting/shared';
import { SmartPosReports } from './SmartPosReports';

const sumBy = (rows: Row[], pick: (r: Row) => unknown) => Object.entries(rows.reduce<Record<string, number>>((acc, r) => { acc[r.currency] = (acc[r.currency] || 0) + Number(pick(r) || 0); return acc; }, {})).map(([c, v]) => money(v, c)).join(' · ') || money(0);

// Smart POS (mode="pos") owns outgoing invoices and fiscalisation; Accounting keeps incoming invoices and the books.
export function AccountingView({ lang, mode = 'accounting' }: { lang: Language; mode?: 'accounting' | 'pos' }) {
  const pos = mode === 'pos';
  const acc = useAccounting(lang);
  const { t, company, displayName, context, data, loading, busy, error, can, run, refresh, send } = acc;
  const [tab, setTab] = useState(pos ? 'finance' : 'incoming');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formName, setFormName] = useState(''); const [form, setForm] = useState<Row>({});
  const [draft, setDraft] = useState<Row | null>(null);
  const [terminal, setTerminal] = useState(false);
  const recovery5=useFormRecovery({module:"accounting",formKey:'accounting-action',recordKey:String(formName||'new'),companyId:company||undefined,submitPaths:[`^/accounting/${company}/(?:settings|accounts|periods|partners|rules|bank|allocations|advances|estimates|journal|entries|jobs/invoice|invoices/[^/]+/(?:corrective|deliver)|pos/invoices/[^/]+/(?:fiscalise|refund|confirm))(?:/[^?]*)?$`]},{formName,form},recovered=>{setFormName((previous:any)=>restoreFormValue(previous,recovered.formName));setForm((previous:any)=>restoreFormValue(previous,recovered.form));},{active:!!formName,scopeReady:!!(company)});

  // Only recover an incoming draft after the user opens the invoice editor.
  const invoiceRecoveryReady = Boolean(company && (pos || draft));
  useFormRecovery({
    module: 'invoices',
    formKey: pos ? 'outgoing-invoice' : 'incoming-invoice',
    recordKey: String(draft?.id || 'new'),
    companyId: company || undefined,
    resource: 'invoices',
    resourceId: Number(draft?.id) || undefined,
    baseVersion: draft?.draft_record_hash,
    submitPaths: [`^/accounting/${company}/invoices(?:/${draft?.id})?$`],
  }, { draft, tab }, recovered => {
    if (!invoiceRecoveryReady) return;
    setDraft(previous => restoreFormValue(previous, recovered.draft));
    setTab(previous => restoreFormValue(previous, recovered.tab));
  }, { active: !!draft, scopeReady: invoiceRecoveryReady });

  const selected = data.invoices.find(i => i.id === selectedId);
  const openForm = (name: string, defaults: Row = {}) => { acc.setError(''); setForm(defaults); setFormName(name); };
  const editInvoice = (invoice?: Row) => { acc.setError(''); setDraft(invoice
    ? { ...invoice, document_ids: invoice.documents.map((d: Row) => d.id), items: invoice.items.map((i: Row) => ({ ...i, allocations: invoice.allocations.filter((a: Row) => a.invoice_item_id === i.id) })) }
    : { direction: tab, currency: data.settings?.base_currency || 'BAM', document_ids: [], items: [], issued_at: today(), event_date: today(), tax_date: today(), posting_date: today() }); };
  const saveInvoice = () => draft && void run(async () => {
    const payload = { ...draft, items: draft.items.map((i: Row) => ({ ...i, account_id: i.account_id || null, tax_rule_id: i.tax_rule_id || null, workspace_id: i.workspace_id || null,
      ...(i.allocations?.length ? { allocations: i.allocations.map((a: Row) => ({ ...a, workspace_id: a.workspace_id || null, estimate_id: a.estimate_id || null })) } : { allocations: undefined }) })) };
    const r = await send(draft.id ? `invoices/${draft.id}` : 'invoices', payload, draft.id ? 'PUT' : 'POST'); setSelectedId(Number(r.data.id)); setDraft(null);
  });

  const posOn = !pos || context?.pos_enabled !== false;
  const tabs = pos
    ? (posOn ? [...(can('view') ? ['finance', 'outgoing', 'catalog'] : []), ...(can('pos') ? ['fiscalReports'] : [])] : [])
    : [...(can('view') ? ['incoming', 'journal', 'bank', 'advances', 'vat', 'accounts', 'periods', 'rules', 'margins', 'partners', 'reports', 'catalog'] : []), ...(can('setup') ? ['settings'] : [])];
  if (context?.can_manage_permissions && posOn) tabs.push('permissions');
  const activeTab = tabs.includes(tab) ? tab : tabs[0];

  const stats = useMemo<PageHeaderStat[]>(() => {
    const own = data.invoices.filter(i => i.direction === (pos ? 'outgoing' : 'incoming') && !i.corrects_invoice_id);
    if (pos) {
      const todays = own.filter(i => context?.personal
        ? i.issuance_status === 'issued' && String(i.issued_at ?? '').slice(0, 10) === today()
        : i.fiscal_status === 'fiscalised' && String(i.fiscalised_at ?? '').slice(0, 10) === today());
      return [
        { label: t('kpi_today'), value: sumBy(todays, i => i.total), icon: HandCoins, tone: 'bg-emerald-500/10 text-emerald-500' },
        { label: t('kpi_receipts'), value: todays.length, icon: ReceiptText, tone: 'bg-violet-500/10 text-violet-500' },
        ...(!context?.personal ? [{ label: t('kpi_unfiscalised'), value: own.filter(i => i.issuance_status === 'issued' && ['none', 'failed', null, undefined].includes(i.fiscal_status)).length, icon: Clock3, tone: 'bg-amber-500/10 text-amber-500' }] : []),
        { label: t('kpi_receivable'), value: sumBy(own.filter(i => i.posting_status === 'posted'), i => i.remaining_amount), icon: WalletCards, tone: 'bg-sky-500/10 text-sky-500' },
      ];
    }
    return [
      { label: t('kpi_pending'), value: own.filter(i => i.approval_status === 'pending').length, icon: Clock3, tone: 'bg-amber-500/10 text-amber-500' },
      { label: t('kpi_unposted'), value: own.filter(i => i.approval_status === 'approved' && i.posting_status === 'unposted').length, icon: BookCheck, tone: 'bg-sky-500/10 text-sky-500' },
      { label: t('kpi_payable'), value: sumBy(own.filter(i => i.posting_status === 'posted'), i => i.remaining_amount), icon: WalletCards, tone: 'bg-rose-500/10 text-rose-500' },
      { label: t('kpi_receivable'), value: sumBy(data.invoices.filter(i => i.direction === 'outgoing' && i.posting_status === 'posted'), i => i.remaining_amount), icon: HandCoins, tone: 'bg-emerald-500/10 text-emerald-500' },
    ];
  }, [data.invoices, pos, context?.personal, t]);

  const invoiceTab = ['incoming', 'outgoing'].includes(activeTab);
  const canCreate = invoiceTab && can('prepare') && context?.configured;
  const actions = <>
    {pos && can('view') && <FinanceQuickActions lang={lang} />}
    {canCreate && activeTab === 'outgoing' && <HeaderButton variant="outline" onClick={() => openForm('fromJob')}><Truck />{t('fromJob')}</HeaderButton>}
    {(pos ? (can('prepare') && context?.configured) : canCreate) && <HeaderButton onClick={() => pos ? setTerminal(true) : editInvoice()}>{pos ? <Plus /> : <FilePlus2 />}{t(pos ? 'newReceipt' : 'newIncoming')}</HeaderButton>}
  </>;

  const panelProps = { acc, openForm };
  return <div className="space-y-3">
    <PageHeader icon={pos ? ReceiptText : BookOpen} tone={pos ? 'violet' : 'emerald'} title={t(pos ? 'smartPos' : 'title')} subtitle={displayName ? `${displayName} · ${t(pos ? (context?.personal ? 'pos_personal_subtitle' : 'smartPosSubtitle') : 'subtitle')}` : t(pos ? 'smartPosSubtitle' : 'subtitle')}
      badge={context?.personal && pos ? <StatusBadge tone="muted">{t('pos_device_unavailable')}</StatusBadge> : undefined}
      actions={posOn ? actions : undefined} filters={tabs.map(k => ({ id: k, label: t(k) }))} activeFilter={activeTab} onFilterChange={id => { setTab(String(id)); setSelectedId(null); }}
      stats={can('view') && invoiceTab && !selected ? stats : undefined} />

    {error && !formName && !draft && !terminal && <Notice tone="bad">{error}</Notice>}
    {loading ? <Card className="shadow-none" contentClassName="p-0"><InlineDataState loading empty="" /></Card>
      : !company ? null
      : !posOn ? <Notice static tone="warn">{t('posDisabled')}</Notice>
      : <>
        {context && !can('view') && !(pos && can('pos')) && <Notice tone="warn">
          {context.can_manage_permissions ? t('noAccess') : workspaceText(lang, 'requestAccess')}
        </Notice>}
        {can('view') && !context?.configured && activeTab !== 'catalog' && activeTab !== 'finance' && <NotConfigured {...panelProps} />}
        {activeTab === 'finance' && pos && can('view') && <FinanceView lang={lang} embedded displayCurrency={data.settings?.pos_currency || data.settings?.base_currency} />}
        {activeTab === 'catalog' && can('view') &&
          <CatalogPanel lang={lang} key={company} company={company} t={t} canEdit={can('prepare') || can('setup')} personal={context?.personal} />}
        {activeTab === 'permissions' && context?.can_manage_permissions && <PermissionsPanel acc={acc} />}
        {activeTab === 'fiscalReports' && pos && can('pos') && <SmartPosReports acc={acc} />}
        {/* The PANTHEON connection moved to company details -> Integracije (CompanyIntegrations). */}
        {!pos && activeTab === 'settings' && can('setup') && <SettingsPanel {...panelProps} />}
        {can('view') && invoiceTab && (selected
          ? <InvoiceDetail key={selected.id} acc={acc} invoice={selected} onBack={() => setSelectedId(null)} onEdit={editInvoice} openForm={openForm} />
          : <InvoiceList acc={acc} direction={activeTab as 'incoming' | 'outgoing'} onSelect={i => setSelectedId(i.id)} />)}
        {can('view') && activeTab === 'accounts' && <AccountsPanel {...panelProps} />}
        {can('view') && activeTab === 'journal' && <JournalPanel {...panelProps} />}
        {can('view') && activeTab === 'bank' && <BankPanel {...panelProps} />}
        {can('view') && activeTab === 'advances' && <AdvancesPanel {...panelProps} />}
        {can('view') && activeTab === 'vat' && <VatPanel acc={acc} />}
        {can('view') && activeTab === 'periods' && <PeriodsPanel {...panelProps} />}
        {can('view') && activeTab === 'rules' && <RulesPanel {...panelProps} />}
        {can('view') && activeTab === 'margins' && <MarginsPanel {...panelProps} />}
        {can('view') && activeTab === 'partners' && <PartnersPanel {...panelProps} />}
        {can('view') && activeTab === 'reports' && <ReportsPanel acc={acc} />}
      </>}

    {posOn && formName && <AccountingForm acc={acc} name={formName} form={form} setForm={setForm} onClose={() => setFormName('')} />}
    {posOn && draft && <InvoiceEditor acc={acc} draft={draft} setDraft={next => setDraft(current => current && (typeof next === 'function' ? next(current) : next))} onSave={saveInvoice} onClose={() => setDraft(null)} />}
    {posOn && terminal && <PosTerminal acc={acc} onClose={() => setTerminal(false)} />}
  </div>;
}
