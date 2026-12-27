import { ui } from '../../i18n';
import { StatusBadge } from '../ui/StatusBadge';
import type { CompanyVerification, CompanyVerificationProps } from './useCompanyVerification';

export function CompanyVerificationSummary({ model, details, countryName }: {
  model: CompanyVerification;
  details: CompanyVerificationProps['companyDetails'];
  countryName: (code: string) => string;
}) {
  const { t, lang, profile, latest } = model;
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
    <section className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{profile.company.name}</h3>
        {latest && <StatusBadge tone="info">{t(latest.effective_status)}</StatusBadge>}
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.filter(row => row.value).map(row => (
          <div key={row.label}>
            <dt className="text-xs text-slate-500 dark:text-slate-400">{row.label}</dt>
            <dd className="mt-0.5 text-sm [overflow-wrap:anywhere]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
