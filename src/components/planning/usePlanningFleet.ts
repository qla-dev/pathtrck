import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { FleetVehicle } from './garageFleet';

export function usePlanningFleet(companyId?: number | null, userId?: number) {
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    setVehicles([]);
    setState('loading');
    const load = async () => {
      try {
        const rows: FleetVehicle[] = [];
        for (let page = 1; active; page++) {
          const response = await api.vehicles.list({ page, per_page: 100 });
          if (!active) return;
          rows.push(...response.data);
          if (!response.data.length || !(page < Number(response.meta?.last_page))) break;
        }
        setVehicles(rows.filter(v => (!v.transport_type || v.transport_type === 'road')
          && (!companyId || Number(v.company_id) === companyId || (!v.company_id && Number(v.owner_user_id) === userId))));
        setState('ready');
      } catch {
        if (active) setState('error');
      }
    };
    void load();
    return () => { active = false; };
  }, [companyId, userId]);

  return { vehicles, state };
}
