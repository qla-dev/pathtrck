import { HeaderButton } from '../ui/HeaderButton';
import { useWorkspace } from '../workspace/useWorkspace';
import { useMemo, useState } from 'react';
import { Boxes, Check, MapPin, Plus, Search, Warehouse as WarehouseIcon, X } from 'lucide-react';

import { api } from '../../services/api';
import { Language, Role } from '../../types';
import { isCompanyOperationsRole } from '../../lib/roles';
import { ui } from '../../i18n';
import { useApiList } from '../../hooks/useApiList';
import { Button } from '../ui/Button';
import { PageHeader } from '../ui/PageHeader';
import { Card } from '../ui/Card';
import { DataTable } from '../ui/DataTable';
import { showError, showSuccess } from '../../lib/swal';
import { cn } from '../../lib/cn';
import { AddWarehouseModal } from '../modals/AddWarehouseModal/AddWarehouseModal';

// 'verified' is what onboarding and the admin console write for a live facility; legacy rows that
// predate the pending/verified flow carry 'active'. Anything else (pending, suspended) is off.
const isEnabled = (status: string) => status === 'verified' || status === 'active';

const statusClass = (status: string) => {
  if (isEnabled(status)) return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  if (status === 'suspended') return 'bg-red-500/10 text-red-500';
  return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
};

// The warehouse directory every non-warehouse role reaches from the sidebar. Warehouse-role users
// get their own facility dashboard instead (WarehouseOverviewView), so this stays a browse +
// create surface rather than an operations screen.
export const WarehousesView = ({ lang, role }: { lang: Language; role: Role }) => {
  const { companyId } = useWorkspace();
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const warehouses = useApiList(api.warehouses.list, { per_page: 100 });
  // Warehouses belong to users, so every operational role that may own one gets the create action.
  const canCreate = role === 'superadmin' || role === 'master' || role === 'user' || role === 'driver' || role === 'warehouse' || isCompanyOperationsRole(role);
  // The backend drops status writes from anyone else, so only admins get the enable/disable control.
  const canVerify = role === 'superadmin' || role === 'master';

  const setStatus = async (id: string, status: 'verified' | 'suspended') => {
    setSavingId(id);
    try {
      await api.warehouses.update(id, { status });
      await warehouses.refresh();
      const enabled = status === 'verified';
      void showSuccess(
        enabled ? u('warehouses.enabled', 'Warehouse enabled') : u('warehouses.disabled', 'Warehouse disabled'),
        enabled
          ? u('warehouses.enabledText', 'The facility is verified and live in the network.')
          : u('warehouses.disabledText', 'The facility is suspended and no longer bookable.'),
      );
    } catch (error) {
      void showError(u('warehouses.statusFailed', 'Could not update the warehouse status'), error instanceof Error ? error.message : undefined);
    } finally {
      setSavingId(null);
    }
  };

  const visible = useMemo(
    () => warehouses.items.filter((row) => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())),
    [warehouses.items, query],
  );
  const totalCapacity = warehouses.items.reduce((sum, row) => sum + Number(row.total_capacity_pallets || 0), 0);
  const countries = new Set(warehouses.items.map((row) => String(row.country_code || '')).filter(Boolean));

  return <>
    <div className="space-y-3" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <PageHeader
        icon={WarehouseIcon}
        tone="orange"
        title={u('nav.warehouse', 'Warehouse')}
        subtitle={u('warehouses.subtitle', 'Browse storage facilities, capacity and coverage.')}
        actions={canCreate && (
          <HeaderButton onClick={() => setCreateOpen(true)}>
            <Plus />{u('warehouses.create', 'Create Warehouse')}
          </HeaderButton>
        )}
        stats={[
          { label: u('warehouses.total', 'Warehouses'), value: warehouses.total, icon: WarehouseIcon, tone: 'bg-orange-500/10 text-orange-500' },
          { label: u('warehouses.capacity', 'Total capacity'), value: `${totalCapacity.toLocaleString()} pal.`, icon: Boxes, tone: 'bg-sky-500/10 text-sky-500' },
          { label: u('warehouses.countries', 'Countries'), value: countries.size, icon: MapPin, tone: 'bg-emerald-500/10 text-emerald-500' },
        ]}
      />
      <Card className="shadow-none">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={u('warehouses.search', 'Search warehouses...')} className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
        </div>
        <div className="mt-3 overflow-x-auto">
          <DataTable stickyActions className="min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-3">{u('warehouses.colName', 'Warehouse')}</th>
                <th className="py-2 pr-3">{u('warehouses.colLocation', 'Location')}</th>
                <th className="py-2 pr-3">{u('warehouses.colCapacity', 'Capacity')}</th>
                <th className="py-2 pr-3">{u('warehouses.colStorageTypes', 'Storage types')}</th>
                <th className="py-2 pr-3">{u('warehouses.colStatus', 'Status')}</th>
                {canVerify && <th className="py-2 text-right">{u('warehouses.colActions', 'Actions')}</th>}
              </tr>
            </thead>
            <tbody>
              {warehouses.loading && <tr><td colSpan={canVerify ? 6 : 5} className="py-6 text-center text-slate-500">{u('common.loading', 'Loading...')}</td></tr>}
              {!warehouses.loading && visible.length === 0 && <tr><td colSpan={canVerify ? 6 : 5} className="py-6 text-center text-slate-500">{u('warehouses.empty', 'No warehouses found.')}</td></tr>}
              {visible.map((row) => (
                <tr key={String(row.id)} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-2 pr-3 font-semibold text-slate-800 dark:text-white">{String(row.name || '—')}</td>
                  <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{[row.city, row.country_code].filter(Boolean).map(String).join(', ') || '—'}</td>
                  <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{Number(row.total_capacity_pallets || 0).toLocaleString()} pal.</td>
                  <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{Array.isArray(row.storage_types) ? (row.storage_types as unknown[]).join(', ') : '—'}</td>
                  <td className="py-2 pr-3"><span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', statusClass(String(row.status || 'active')))}>{String(row.status || 'active')}</span></td>
                  {canVerify && (
                    <td className="py-2 text-right">
                      {isEnabled(String(row.status || 'active')) ? (
                        <Button size="sm" variant="outline" disabled={savingId === String(row.id)} onClick={() => void setStatus(String(row.id), 'suspended')}>
                          <X className="mr-1.5 h-3.5 w-3.5" />{u('warehouses.disable', 'Disable')}
                        </Button>
                      ) : (
                        <Button size="sm" disabled={savingId === String(row.id)} onClick={() => void setStatus(String(row.id), 'verified')}>
                          <Check className="mr-1.5 h-3.5 w-3.5" />{u('warehouses.enable', 'Enable')}
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      </Card>
    </div>

    <AddWarehouseModal
      companyId={companyId}
      open={createOpen}
      lang={lang}
      onClose={() => setCreateOpen(false)}
      onCreated={() => {
        void warehouses.refresh();
        void showSuccess(u('warehouses.created', 'Warehouse created'), u('warehouses.createdText', 'The facility is now listed.'));
      }}
    />
  </>;
};
