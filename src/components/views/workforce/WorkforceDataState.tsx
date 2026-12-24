import { Card } from '../../ui/Card';
import { InlineDataState } from '../../ui/InlineDataState';
import type { Copy } from './shared';

export function WorkforceDataState({ companyId, loading, error, retry, t }: {
  companyId: number; loading: boolean; error: boolean; retry: () => void; t: Copy;
}) {
  return (
    <Card className="shadow-none">
      <InlineDataState loading={loading} error={error ? t('common.loadError', 'Unable to load records.') : undefined}
        empty={companyId ? '' : t('common.selectCompany', 'Select a company workspace.')} onRetry={retry} />
    </Card>
  );
}
