import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../../services/api';
import type { ShipmentOrderTarget } from './TransportOrderPanel';

type Row = Record<string, any>;
type OrderData = { detail: Row; company?: number };
type Lookup = { key: string; data: OrderData | null; error: string };

const unavailable = (error: unknown) => error instanceof ApiError && [403, 404].includes(error.status);
const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error);

export function useShipmentTransportOrder(loadId: string, providerCompany?: number, target?: ShipmentOrderTarget) {
  const company = target?.company || providerCompany;
  const orderId = target?.orderId;
  const key = [loadId, company, orderId].join('/');
  const [lookup, setLookup] = useState<Lookup>();
  const [revision, setRevision] = useState(0);
  const mutationLock = useRef(false);
  const [mutation, setMutation] = useState<{ key: string; busy: boolean; error: string }>();
  const reload = useCallback(() => setRevision(current => current + 1), []);

  useEffect(() => {
    let active = true;
    const fetchOrder = async (): Promise<OrderData | null> => {
      if (company) {
        const path = orderId && target?.company ? `ops/orders/${orderId}` : `ops/loads/${encodeURIComponent(loadId)}/order`;
        try {
          const { data } = await api.accounting.get<Row>(company, path);
          return String(data.order?.load_id) === loadId ? { detail: data, company } : null;
        } catch (error) {
          if (!unavailable(error)) throw error;
        }
      }
      try {
        const { data } = await (orderId ? api.transportOrders.get(orderId) : api.transportOrders.forLoad(loadId));
        return !data.supplier && String(data.order?.load_id) === loadId ? { detail: data } : null;
      } catch (error) {
        if (unavailable(error)) return null;
        throw error;
      }
    };

    void fetchOrder().then(data => {
      if (active) setLookup({ key, data, error: '' });
    }).catch(error => {
      if (active) setLookup(current => ({ key, data: current?.key === key ? current.data : null, error: errorMessage(error) }));
    });
    return () => { active = false; };
  }, [company, key, loadId, orderId, revision, target?.company]);

  const data = lookup?.key === key ? lookup.data : null;
  const act = async (path: string, payload: unknown, method = 'POST', onChanged?: () => Promise<void>) => {
    if (!data?.company || mutationLock.current) return;
    mutationLock.current = true;
    setMutation({ key, busy: true, error: '' });
    let error = '';
    try {
      await api.accounting.send(data.company, `ops/orders/${data.detail.order.id}${path}`, payload, method);
      reload();
      await onChanged?.();
    } catch (exception) {
      error = errorMessage(exception);
    } finally {
      mutationLock.current = false;
      setMutation(current => current?.key === key ? { key, busy: false, error } : current);
    }
  };

  return {
    data, reload, act,
    loading: lookup?.key !== key,
    busy: mutation?.key === key && mutation.busy,
    error: (mutation?.key === key ? mutation.error : '') || (lookup?.key === key ? lookup.error : ''),
  };
}
