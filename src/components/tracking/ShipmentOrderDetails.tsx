import type { ReactNode } from 'react';
import type { Language } from '../../types';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { CargoReviewPanel } from '../views/CargoReviewPanel';
import { DocumentUploadCard } from '../views/LoadDocumentsPanel';
import { OpsLanguage, useOpsCopy } from '../views/opsCopy';
import { ShipmentOperationsTab } from './ShipmentOperationsTab';
import type { ShipmentDetailsSubTab } from './ShipmentDetailsOverview';
import { SupplyChainAccess } from './TransportOrderAccess';
import { TransportOrderPanel, transportOrderTabs, type ShipmentOrderTarget, type TransportOrderSection } from './TransportOrderPanel';
import { useShipmentTransportOrder } from './useShipmentTransportOrder';

type Workspace = Record<string, unknown>;
type RenderOptions = {
  orderTabs: { key: TransportOrderSection; label: string; icon: typeof transportOrderTabs[number]['icon'] }[];
  renderOrder: (section: ShipmentDetailsSubTab, openSection: (section: ShipmentDetailsSubTab) => void) => ReactNode;
};

type Props = {
  loadId: string;
  lang: Language;
  workspace: Workspace | null;
  providerCompany?: number;
  orderTarget?: ShipmentOrderTarget;
  userId?: number;
  onOpenCrm?: (company: number, id: number) => void;
  onUpdated: (workspace: Workspace) => void;
  refreshPackage: () => Promise<void>;
  render: (options: RenderOptions) => ReactNode;
};

const german: Record<TransportOrderSection, string> = {
  operations: 'Sendungsstatus',
  documents: 'Dokumente und Aktionen',
  compliance: 'Transportaufgaben und Abläufe',
  participants: 'Beteiligte',
  flow: 'Teilstrecken und Sonderleistungen',
  events: 'Verlauf und Zeitplan',
};

export function ShipmentOrderDetails(props: Props) {
  return <OpsLanguage.Provider value={props.lang}><ShipmentOrderContent {...props} /></OpsLanguage.Provider>;
}

function ShipmentOrderContent({ loadId, lang, workspace, providerCompany, orderTarget, userId, onOpenCrm, onUpdated, refreshPackage, render }: Props) {
  const { t } = useOpsCopy();
  const { data, busy, loading, error, reload, act } = useShipmentTransportOrder(loadId, providerCompany, orderTarget);
  const detail = data?.detail;
  const editableWorkspace = orderTarget?.assigned || (userId && Number(workspace?.provider_user_id) === userId);
  const orderTabs = transportOrderTabs.filter(({ value }) => {
    if (data?.company) return true;
    if (value === 'operations' || value === 'documents') return !!detail || !!workspace;
    if (value === 'compliance') return !!workspace;
    if (value === 'participants') return !!detail;
    return false;
  }).map(({ value, label, icon }) => ({ key: value, label: lang === 'de' ? german[value] : t(label), icon }));

  const refreshShipment = () => {
    orderTarget?.onChanged?.();
    return refreshPackage();
  };

  const reloadAll = () => {
    reload();
    void refreshShipment().catch(() => {});
  };

  const renderOrder: RenderOptions['renderOrder'] = (section, openSection) => {
    if (!transportOrderTabs.some(tab => tab.value === section)) return null;
    const openDocuments = () => openSection('documents');
    const errorNotice = error && <Notice tone="bad">{error} <Button variant="outline" size="sm" onClick={reload}>{t('Osvježi')}</Button></Notice>;
    const statusContent = (workspace || detail?.timeline) && (
      <ShipmentOperationsTab
        workspace={workspace || { id: detail?.order.workspace_id || 0 }}
        timeline={data?.company ? undefined : detail?.timeline}
        summaryOnly
        lang={lang}
        onUpdated={onUpdated}
        onOpenDocuments={openDocuments}
        onRefresh={detail?.order.id ? async () => { reload(); } : undefined}
      />
    );

    if (detail && data?.company) {
      return <TransportOrderPanel
        key={detail.order.id}
        company={data.company}
        detail={detail}
        members={detail.members || []}
        busy={busy}
        error={error}
        section={section as TransportOrderSection}
        setSection={openSection}
        statusContent={statusContent}
        onOpenCrm={onOpenCrm}
        reload={reloadAll}
        act={(path, payload, method) => { void act(path, payload, method, refreshShipment); }}
      />;
    }

    if (loading && !detail) return <Notice tone="info">{t('Učitavanje…')}</Notice>;
    if (section === 'operations') return <>{errorNotice}{statusContent}</>;
    if (section === 'documents') {
      const role = orderTarget?.documentRole;
      return <>{errorNotice}{detail
        ? <CargoReviewPanel portalOrder={detail.order.id} documentIntake lang={lang} initialDocumentRole={role === 'ci' || role === 'pl' ? role : undefined} onChange={reloadAll} />
        : <DocumentUploadCard lang={lang} attachTo={loadId} onUploaded={refreshPackage} />}
      </>;
    }
    if (section === 'compliance' && workspace) {
      return <>{errorNotice}<ShipmentOperationsTab workspace={workspace} lang={lang} readOnly={!editableWorkspace} onOpenDocuments={openDocuments} onUpdated={onUpdated} onLoadChanged={refreshPackage} /></>;
    }
    if (section === 'participants' && detail) return <>{errorNotice}<SupplyChainAccess order={detail.order.id} /></>;
    return errorNotice || <Notice tone="info">{lang === 'de' ? 'Keine Daten.' : ['bs', 'hr', 'sr'].includes(lang) ? 'Nema podataka.' : 'No data available.'}</Notice>;
  };

  return render({ orderTabs, renderOrder });
}
