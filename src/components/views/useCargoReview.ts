import { useCallback, useEffect, useState } from 'react';
import { restoreFormValue, useFormRecovery } from '../../hooks/useFormRecovery';
import { api } from '../../services/api';

type Row = Record<string, any>;
type Role = 'ci' | 'pl' | 'cmr' | 'pod' | 'other';
export type CargoReviewOptions = {
  company?: number;
  order?: number;
  workspace?: number;
  portalOrder?: number;
  documentIntake?: boolean;
  initialDocumentRole?: 'ci' | 'pl';
  onChange?: () => void;
};

export function useCargoReview({
  company, order, workspace, portalOrder, documentIntake, initialDocumentRole = 'ci', onChange,
}: CargoReviewOptions) {
  const [data, setData] = useState<Row | null>(null);
  const [actual, setActual] = useState<Row>({});
  const [total, setTotal] = useState('');
  const [basis, setBasis] = useState('');
  const [reason, setReason] = useState('');
  const [documentRole, setDocumentRole] = useState<Role>(initialDocumentRole);
  const [ci, setCi] = useState('');
  const [pl, setPl] = useState('');
  const [received, setReceived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const orderId = Number(portalOrder || order || data?.order_id);

  useFormRecovery({
    module: 'orders', formKey: 'CargoReviewContent', recordKey: String(order || workspace || portalOrder),
    companyId: company || undefined,
    submitPaths: [`^/transport-orders/${portalOrder || order}/(?:cargo-review|receive)$`, `^/shipment-workspaces/${workspace}/cargo-review$`],
  }, { actual, total, basis, reason, documentRole, ci, pl, received }, recovered => {
    setActual(previous => restoreFormValue(previous, recovered.actual));
    setTotal(previous => restoreFormValue(previous, recovered.total));
    setBasis(previous => restoreFormValue(previous, recovered.basis));
    setReason(previous => restoreFormValue(previous, recovered.reason));
    setDocumentRole(previous => restoreFormValue(previous, recovered.documentRole));
    setCi(previous => restoreFormValue(previous, recovered.ci));
    setPl(previous => restoreFormValue(previous, recovered.pl));
    setReceived(previous => restoreFormValue(previous, recovered.received));
  }, { active: true, scopeReady: true });

  const request = useCallback(async (body?: Row) => {
    if (portalOrder || (documentIntake && order)) return api.transportOrders.review(Number(portalOrder || order), body);
    if (workspace) return api.shipmentWorkspaces.cargoReview(workspace, body);
    if (!company || !order) throw new Error('Missing shipment reference.');
    const path = `ops/orders/${order}/cargo-review`;
    return body ? api.accounting.send<Row>(company, path, body) : api.accounting.get<Row>(company, path);
  }, [company, order, workspace, portalOrder, documentIntake]);

  const apply = useCallback((next: Row) => {
    setData(next);
    setActual(next.current || {});
    setTotal(next.agreed_total ?? '');
    const ids = next.document_intake?.receipt?.document_ids;
    if (ids) {
      setCi(String(ids[0]));
      setPl(String(ids[1]));
    }
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      apply((await request()).data);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : String(exception));
    }
  }, [apply, request]);
  useEffect(() => { void load(); }, [load]);

  const updateDocuments = (documents: Row[]) => {
    setData(current => current && { ...current, documents });
    if (documentIntake) {
      void load();
      onChange?.();
    }
  };

  const docs: Row[] = data?.documents || [];
  const canReceive = Boolean(documentIntake && data?.can_receive && !data.document_intake?.receipt_valid && docs.length >= 2);
  const validPair = ci !== pl && [ci, pl].every(id => id && docs.some(doc => String(doc.id) === id));
  const run = async (action: 'receive' | 'report' | 'approve' | 'reject') => {
    if (!data || busy) return;
    setBusy(true);
    setError('');
    try {
      const pair = { ci_document_id: Number(ci), pl_document_id: Number(pl) };
      if (action === 'receive') {
        await api.transportOrders.action(orderId, action, { revision: data.intake_revision, ...pair });
        await load();
      } else {
        const body: Row = { action, revision: data.revision, load_fingerprint: data.load_fingerprint, reason };
        if (action === 'report') {
          Object.assign(body, {
            ...pair, documents_received: received,
            actual: Object.fromEntries(Object.entries(actual).map(([key, value]) => [key, value === '' ? null : value])),
            proposed_total: total, pricing_basis: basis,
          });
        }
        apply((await request(body)).data);
        setReason('');
        setReceived(false);
        setExpanded(false);
      }
      onChange?.();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : String(exception));
    } finally {
      setBusy(false);
    }
  };

  return {
    data, docs, orderId, error, busy, setBusy, load, run, updateDocuments,
    ci, setCi, pl, setPl, canReceive, validPair, documentRole, setDocumentRole,
    expanded, setExpanded, actual, setActual, total, setTotal, basis, setBasis,
    reason, setReason, received, setReceived,
  };
}

export type CargoReviewState = ReturnType<typeof useCargoReview>;
