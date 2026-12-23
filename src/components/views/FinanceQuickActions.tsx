import { useMemo, useState } from 'react';
import { ArrowDownToLine, FilePlus2, Loader2, Printer, Upload } from 'lucide-react';

import type { Language } from '../../types';
import { api } from '../../services/api';
import { useApiList } from '../../hooks/useApiList';
import { useWorkspace } from '../workspace/useWorkspace';
import { HeaderButton } from '../ui/HeaderButton';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { LoadSelect, type LoadSelectOption } from '../load/LoadSelect';
import { ARCHIVE, DocumentUploadCard } from './LoadDocumentsPanel';
import { COPY as FINANCE_COPY } from './FinanceView';

/**
 * The three finance quick actions (upload invoice, create A4 invoice, export report),
 * rendered as header buttons so they stay available on every Smart POS tab. Owns its own
 * load/invoice lists and modals so it can live in a header without the full Finance body.
 */
export const FinanceQuickActions = ({ lang }: { lang: Language }) => {
  const copy = FINANCE_COPY[lang === 'bs' || lang === 'de' ? lang : lang === 'hr' || lang === 'sr' ? 'bs' : 'en'];
  const { user, companyId } = useWorkspace();
  const isElevatedAdmin = user?.role?.name === 'superadmin' || user?.role?.name === 'master';
  const selectedCompany = isElevatedAdmin ? undefined : companyId;

  const invoicesResult = useApiList(api.invoices.list, { per_page: 500, company_id: selectedCompany });
  const loadsResult = useApiList(api.loads.list, { per_page: 500, profile_company_id: selectedCompany });
  const invoiceDocuments = useApiList(api.documents.list, { type: 'INVOICE', per_page: 500 });

  const [uploadOpen, setUploadOpen] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [uploadLoadId, setUploadLoadId] = useState<string>(ARCHIVE);
  const [invoiceLoadId, setInvoiceLoadId] = useState('');
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  const scopedLoadRows = useMemo(() => isElevatedAdmin ? loadsResult.items : loadsResult.items.filter((row) => companyId === Number(row.company_id)), [companyId, isElevatedAdmin, loadsResult.items]);
  const scopedInvoiceRows = useMemo(() => isElevatedAdmin ? invoicesResult.items : invoicesResult.items.filter((row) => companyId === Number(row.company_id)), [companyId, isElevatedAdmin, invoicesResult.items]);
  const loadOptions = useMemo<LoadSelectOption[]>(() => scopedLoadRows.map((load) => {
    const stops = Array.isArray(load.stops) ? load.stops as Array<Record<string, unknown>> : [];
    const route = [stops[0]?.city, stops.at(-1)?.city].filter(Boolean).map(String).join(' → ');
    return { id: String(load.id), label: `${String(load.public_id || load.title || `Load ${load.id}`)}${route ? ` · ${route}` : ''}` };
  }), [scopedLoadRows]);

  const openA4Invoice = async (loadId: number | string | null) => {
    if (!loadId || invoiceLoading) return;
    setInvoiceLoading(true); setActionError('');
    try { await api.loadInvoice(loadId, 'a4-faktura'); setGeneratorOpen(false); }
    catch (error) { setActionError(error instanceof Error ? error.message : copy.failed); }
    finally { setInvoiceLoading(false); }
  };
  const showGenerator = () => { setInvoiceLoadId(loadOptions[0]?.id || ''); setActionError(''); setGeneratorOpen(true); };

  const exportInvoices = () => {
    const rows = [
      ['Invoice', 'Company', 'Customer', 'Issued', 'Due', 'Amount', 'Currency', 'Status'],
      ...scopedInvoiceRows.map((row) => {
        const company = (row.company || {}) as Record<string, unknown>;
        const customer = (row.customer || {}) as Record<string, unknown>;
        return [
          String(row.supplier_number || row.number || row.id),
          String(company.name || '—'),
          String(row.partner_name || customer.name || customer.email || '—'),
          String(row.issued_at || '').slice(0, 10) || '—',
          String(row.due_at || '').slice(0, 10) || '—',
          String(row.total ?? 0),
          String(row.currency || 'EUR'),
          String(row.status || 'draft'),
        ];
      }),
    ];
    const blob = new Blob([rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'freightbook-finance.csv'; link.click();
    URL.revokeObjectURL(url);
  };

  return <>
    <HeaderButton variant="outline" onClick={() => { setActionError(''); setUploadOpen(true); }}><Upload />{copy.uploadInvoice}</HeaderButton>
    <HeaderButton variant="outline" onClick={showGenerator}><FilePlus2 />{copy.generate}</HeaderButton>
    <HeaderButton variant="outline" onClick={exportInvoices}><ArrowDownToLine />{copy.reports}</HeaderButton>

    {generatorOpen && <Dialog icon={FilePlus2} title={copy.selectLoad} subtitle={copy.selectLoadSub} closeLabel={copy.close} onClose={() => setGeneratorOpen(false)} size="md"
      footer={<><Button variant="outline" onClick={() => setGeneratorOpen(false)}>{copy.close}</Button><Button disabled={!invoiceLoadId || invoiceLoading} onClick={() => void openA4Invoice(invoiceLoadId)} className="gap-2">{invoiceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}{copy.openInvoice}</Button></>}>
      <div className="space-y-3 p-3">
        <LoadSelect value={invoiceLoadId} onChange={setInvoiceLoadId} options={loadOptions} searchPlaceholder={copy.search} noResults={copy.noInvoices} />
        {actionError && <Notice tone="bad">{actionError}</Notice>}
      </div>
    </Dialog>}

    {uploadOpen && <Dialog icon={Upload} title={copy.uploadTitle} subtitle={copy.uploadTitleSub} closeLabel={copy.close} onClose={() => setUploadOpen(false)} size="md">
      <div className="space-y-3 p-3">
        <LoadSelect value={uploadLoadId} onChange={setUploadLoadId} options={loadOptions} archiveLabel={copy.archive} searchPlaceholder={copy.search} noResults={copy.noInvoices} />
        <DocumentUploadCard lang={lang} attachTo={uploadLoadId} defaultType="INVOICE" lockType onUploaded={async () => { await invoiceDocuments.refresh(); setUploadOpen(false); }} />
      </div>
    </Dialog>}
  </>;
};
