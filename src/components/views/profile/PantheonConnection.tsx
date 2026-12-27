import { ArrowUpFromLine, PlugZap, RefreshCw, Save } from 'lucide-react';
import { CountrySelect } from '../../location/CountrySelect';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { StatusBadge } from '../../ui/StatusBadge';
import type { Accounting, Row } from '../accounting/shared';
import { COPY } from './copy';
import { ProfileFooter, ProfileToggle } from './ProfileForm';

type Props = {
  acc: Accounting;
  form: Row;
  saved: Row | null;
  test: Row | null;
  busy: boolean;
  onChange: (value: Row) => void;
  onSave: () => void;
  onTest: () => void;
};

export function PantheonConnection({ acc, form, saved, test, busy, onChange, onSave, onTest }: Props) {
  const { lang, t, context } = acc;
  const text = COPY[lang === 'hr' || lang === 'sr' ? 'bs' : lang === 'de' || lang === 'bs' ? lang : 'en'];
  const change = (key: string, value: string | boolean) => onChange({ ...form, [key]: value });
  const field = (key: string, type = 'text') => {
    const label = t(`pantheon_${key}`);
    return (
      <label key={key} className="min-w-0">
        <Label>{label}</Label>
        <TextField type={type} value={String(form[key] ?? '')}
          autoComplete={type === 'password' ? 'new-password' : 'off'}
          placeholder={type === 'password' && saved ? '••••••••' : label}
          onChange={event => change(key, event.target.value)} />
      </label>
    );
  };

  return (
    <Card className="overflow-clip shadow-none" contentClassName="@container p-0" icon={PlugZap}
      title={<h2 className="font-black">{[t('pantheon'), context?.company?.name].filter(Boolean).join(' · ')}</h2>}
      subtitle={t('pantheon_licence')}>
      <form onSubmit={event => { event.preventDefault(); onSave(); }}>
        <fieldset disabled={busy} className="min-w-0 space-y-4 p-4 sm:p-5">
          {saved?.last_test_status && (
            <StatusBadge tone={saved.last_test_status === 'ok' ? 'ok' : 'bad'}>
              {t(saved.last_test_status === 'ok' ? 'pantheon_connected' : 'failed')} · {String(saved.last_tested_at ?? '').slice(0, 16)}
            </StatusBadge>
          )}
          <div className="grid items-end gap-4 sm:grid-cols-2">
            {field('host')}{field('port', 'number')}
            {field('database')}{field('schema')}
            {field('username')}{field('password', 'password')}
            {field('clerk_id', 'number')}
            <label className="min-w-0">
              <Label>{t('pantheon_default_country_code')}</Label>
              <CountrySelect id="pantheon-country" value={form.default_country_code || ''}
                onChange={code => change('default_country_code', code)}
                placeholder={text.selectCountry} searchPlaceholder={text.searchCountry}
                noResults={text.noCountries} clearLabel={text.clearCountry} />
            </label>
          </div>
          <div className="grid items-end gap-4 border-t border-slate-100 pt-4 @2xl:grid-cols-3 dark:border-slate-800">
            {field('outgoing_doc_type')}{field('incoming_doc_type')}{field('journal_doc_type')}
          </div>
          <div className="border-y border-slate-100 py-4 dark:border-slate-800">
            <ProfileToggle icon={ArrowUpFromLine} title={t('pantheon_allow_write')} checked={!!form.allow_write}
              onChange={value => change('allow_write', value)} />
          </div>
          <ProfileToggle icon={RefreshCw} title={t('pantheon_sync_enabled')} hint={t('pantheon_sync_note')}
            checked={!!form.sync_enabled} onChange={value => change('sync_enabled', value)} />
          <div className="grid items-end gap-4 sm:grid-cols-2">
            {field('sync_interval_minutes', 'number')}{field('push_entries_from', 'date')}
          </div>
          {test && <Notice static tone={test.ok ? 'info' : 'bad'}>
            {test.ok ? `${t('pantheon_connected')} · ${test.accounts} ${t('accounts')} · ${test.subjects} ${t('partners')}` : test.error}
          </Notice>}
        </fieldset>
        <ProfileFooter>
          <Button type="button" variant="outline" disabled={busy || !saved} className="h-10 gap-2 max-sm:px-3" onClick={onTest}>
            <PlugZap size={16} />{t('pantheon_test')}
          </Button>
          <Button type="submit" disabled={busy} className="h-10 gap-2 max-sm:px-3"><Save size={16} />{t('save')}</Button>
        </ProfileFooter>
      </form>
    </Card>
  );
}
