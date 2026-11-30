import { useEffect, useState } from 'react';
import { api } from '../../services/api';

export type DepotOption = { id: number; name: string; companyId: number };
type DepotRecord = { id: number; name: string };

export function useFleetDepotOptions(companies: { id: number }[], company: number, companyDepots?: DepotRecord[]) {
  const [directory, setDirectory] = useState<DepotOption[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    if (!companies.length) {
      setDirectory([]);
      return;
    }

    void Promise.allSettled(companies.map(async ({ id }) => {
      const { data } = await api.fleetOperations.get<{ depots: DepotRecord[] }>(id, 'depots', { signal: controller.signal });
      return data.depots.map(depot => ({ id: depot.id, name: depot.name, companyId: id }));
    })).then(results => {
      if (controller.signal.aborted) return;
      setDirectory(results.flatMap(result => result.status === 'fulfilled' ? result.value : []));
    });

    return () => controller.abort();
  }, [companies]);

  if (!companyDepots) return directory;
  return [
    ...directory.filter(depot => depot.companyId !== company),
    ...companyDepots.map(depot => ({ id: depot.id, name: depot.name, companyId: company })),
  ];
}
