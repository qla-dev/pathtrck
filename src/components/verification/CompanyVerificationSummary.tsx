import { Building2 } from 'lucide-react';

import { ui } from '../../i18n';
import { SummaryRow } from '../modals/PostLoadModal/SummaryRow';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import type { CompanyVerification, CompanyVerificationProps } from './useCompanyVerification';
import { VerificationProgress } from './VerificationProgress';

export function CompanyVerificationSummary({ model, details, countryName }: {
  model: CompanyVerification;
  details: CompanyVerificationProps['companyDetails'];
  countryName: (code: string) => string;
}) {
  const { t, lang, profile, latest, readOnly, count, total, scope } = model;
  if (!profile) return null;

  const country = profile.company.country_code || details?.country_code;
  const rows = [
    { label: t('headquarters'), value: [details?.address, details?.city, country && countryName(country)].filter(Boolean).join(', ') },
    { label: ui(lang, 'register.email', 'Email'), value: details?.email },
    { label: t('registrationNumber'), value: details?.registration_number },
    { label: t('taxNumber'), value: details?.tax_number },
    { label: t('vatNumber'), value: details?.vat_number },
  ];

  return (
    <>
      <Card className="shadow-none" contentClassName="px-5 py-3" icon={Building2}
        title={<span className="[overflow-wrap:anywhere]">{profile.company.name}</span>}
        headerAction={latest && <StatusBadge tone="info">{t(latest.effective_status)}</StatusBadge>}>
        {rows.filter(row => row.value).map(row => <SummaryRow key={row.label} label={row.label} value={row.value || ''} />)}
      </Card>
      {profile.can_manage && scope.country_code && (
        <VerificationProgress title={t('progress')} count={count} total={total} caption={t('required')}
          hint={readOnly && latest ? t(latest.effective_status) : t(count === total ? 'ready' : 'missing')} />
      )}
    </>
  );
}
