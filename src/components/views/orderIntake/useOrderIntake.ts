import { useEffect, useState } from 'react';
import { restoreFormValue, useFormRecovery } from '../../../hooks/useFormRecovery';
import { api } from '../../../services/api';

export type CustomerOption = { id: number; name: string; type: 'partner' | 'customer' | 'company' };
export type OrderDocument = { id: number; name: string };
type IntakeOptions = {
  customers: CustomerOption[];
  operations: Record<string, string>;
  documents: OrderDocument[];
};
type Scan = {
  title?: string;
  consigneeName?: string;
  transportType?: string;
  reference?: string;
  pickupDate?: string;
  deliveryDate?: string;
  goodsType?: string;
  weightKg?: number;
  volumeM3?: number;
  pallets?: number;
  pickupCity?: string;
  deliveryCity?: string;
};

export type IntakeDraft = {
  kind: 'order' | 'inquiry';
  source: 'manual' | 'external';
  department: string;
  intake_currency: string;
  title: string;
  customer_name: string;
  customer_link_id?: number | null;
  customer_link_type?: CustomerOption['type'];
  external_reference: string;
  planned_start_at: string;
  planned_end_at: string;
  route: { from?: string; to?: string };
  cargo: { goods_type?: string; weight_kg?: string | number; volume_m3?: string | number; pallets?: string | number };
  operations: string[];
  document_ids: number[];
  cmr_document_id: number | null;
};

const emptyOrder = (): IntakeDraft => ({
  kind: 'order',
  source: 'external',
  department: 'road',
  intake_currency: 'EUR',
  title: '',
  customer_name: '',
  external_reference: '',
  planned_start_at: '',
  planned_end_at: '',
  route: {},
  cargo: {},
  operations: ['booking', 'goods_documents', 'pickup', 'transport', 'delivery'],
  document_ids: [],
  cmr_document_id: null,
});

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function useOrderIntake(company: number) {
  const [creating, setCreating] = useState<IntakeDraft | null>(null);
  const [options, setOptions] = useState<CustomerOption[]>([]);
  const [catalog, setCatalog] = useState<IntakeOptions['operations']>({});
  const [documents, setDocuments] = useState<OrderDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadingError, setLoadingError] = useState('');
  const [retry, setRetry] = useState(0);

  useFormRecovery(
    {
      module: 'orders',
      formKey: 'external-intake',
      recordKey: 'new',
      companyId: company || undefined,
      submitPaths: [`^/accounting/${company}/ops/orders$`],
    },
    { creating },
    // Only the user's action opens the dialog. A late draft must not reopen it after closing.
    (recovered) => setCreating((current) => current && restoreFormValue(current, recovered.creating)),
    { scopeReady: !!company && !!creating }
  );

  useEffect(() => {
    setCreating(null);
    setDocuments([]);
    setCatalog({});
    setOptions([]);
    setError('');
    setLoadingError('');
  }, [company]);

  const search = creating?.customer_name;
  useEffect(() => {
    if (search === undefined || !company) return;
    let active = true;
    setOptions([]);
    const timer = setTimeout(
      async () => {
        try {
          const { data } = await api.accounting.get<IntakeOptions>(
            company,
            `ops/intake-options?search=${encodeURIComponent(search.trim().slice(0, 100))}`
          );
          if (!active) return;
          setOptions(data.customers);
          setCatalog(data.operations);
          setDocuments((current) => [
            ...current,
            ...(data.documents || []).filter((doc) => !current.some((existing) => Number(existing.id) === Number(doc.id))),
          ]);
          setLoadingError('');
        } catch (error) {
          if (active) setLoadingError(message(error));
        }
      },
      search ? 250 : 0
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [company, search, retry]);

  const start = () => {
    setDocuments([]);
    setOptions([]);
    setError('');
    setLoadingError('');
    setCreating(emptyOrder());
  };
  const patch = (change: Partial<IntakeDraft>) => setCreating((current) => current && { ...current, ...change });
  const selectDocuments = (ids: number[]) =>
    setCreating(
      (current) =>
        current && {
          ...current,
          document_ids: ids,
          cmr_document_id: current.cmr_document_id && ids.includes(current.cmr_document_id) ? current.cmr_document_id : null,
        }
    );
  const scan = async () => {
    if (!creating?.document_ids.length || busy || uploading) return;
    setBusy(true);
    setError('');
    try {
      const {
        data: { scan: x },
      } = await api.accounting.send<{ scan: Scan }>(company, 'ops/intake-scan', { document_id: creating.document_ids[0] });
      setCreating(
        (current) =>
          current && {
            ...current,
            title: x.title || current.title,
            ...(x.consigneeName && x.consigneeName !== current.customer_name
              ? { customer_name: x.consigneeName, customer_link_id: null, customer_link_type: undefined }
              : {}),
            department: x.transportType || current.department,
            external_reference: x.reference || current.external_reference,
            planned_start_at: x.pickupDate || current.planned_start_at,
            planned_end_at: x.deliveryDate || current.planned_end_at,
            cargo: {
              goods_type: x.goodsType || current.cargo.goods_type,
              weight_kg: x.weightKg ?? current.cargo.weight_kg,
              volume_m3: x.volumeM3 ?? current.cargo.volume_m3,
              pallets: x.pallets ?? current.cargo.pallets,
            },
            route: { from: x.pickupCity || current.route.from, to: x.deliveryCity || current.route.to },
          }
      );
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    !!creating?.title.trim() &&
    !!creating.operations.length &&
    (creating.source !== 'external' || creating.document_ids.length > 0) &&
    creating.document_ids.length <= 10;
  const submit = async (onCreated: (id: number) => void) => {
    if (!creating || busy || uploading || !canSubmit) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        ...creating,
        planned_start_at: creating.planned_start_at || null,
        planned_end_at: creating.planned_end_at || null,
        cargo: Object.fromEntries(Object.entries(creating.cargo).filter(([, v]) => v !== '')),
      };
      const result = await api.accounting.send<{ id: number }>(company, 'ops/orders', payload);
      setCreating(null);
      onCreated(result.data.id);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  };
  return {
    company,
    draft: creating,
    start,
    close: () => setCreating(null),
    patch,
    options,
    catalog,
    documents,
    setDocuments,
    selectDocuments,
    setUploading,
    busy,
    uploading,
    error,
    loadingError,
    retry: () => setRetry((value) => value + 1),
    scan,
    canSubmit,
    submit,
  };
}

export type OrderIntake = ReturnType<typeof useOrderIntake>;
