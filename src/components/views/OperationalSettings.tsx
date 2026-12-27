import { useRef } from 'react';
import { ClipboardList, Container, LoaderCircle, Plus, Route, Save, Truck } from 'lucide-react';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { IconSelect } from '../ui/IconSelect';
import { InlineLoading } from '../ui/InlineDataState';
import { Notice } from '../ui/Notice';
import { documentCopy, opsTaskLabel, useOpsCopy } from './opsCopy';
import { ProfileFooter } from './profile/ProfileForm';
import { useOperationalSettings } from './profile/useOperationalSettings';
import { transportModeIcons, transportModes } from './TransportFlowPanel';

export function OperationalSettings({ company, canSetup }: { company: number; canSetup: boolean }) {
  const { lang, t } = useOpsCopy();
  const copy = documentCopy(lang);
  const { mode, variant, items, select, update, add, publish, busy, loading, error, notice } = useOperationalSettings(company, canSetup);
  const newTaskIndex = useRef<number | null>(null);
  const modes = Object.entries(transportModes).map(([value, label]) => ({
    value, label: t(label), icon: transportModeIcons[value] ?? Route,
  }));
  const variants = mode === 'road' ? ['FTL', 'LTL'] : ['sea', 'rail'].includes(mode) ? ['FCL', 'LCL'] : [];
  const documents = copy('Potrebni dokumenti', 'Required documents', 'Erforderliche Dokumente');
  const separatorHint = copy('Odvojite zarezom', 'Separate with commas', 'Durch Kommas trennen');
  const taskFields = [
    ['key', t('Šifra stavke'), 100], ['label', t('Naziv zadatka'), 200], ['phase', t('Faza'), 60],
  ] as const;

  return (
    <Card className="flex flex-1 flex-col overflow-clip shadow-none" contentClassName="@container flex flex-1 flex-col p-0"
      icon={ClipboardList} title={<h2 className="font-black">{t('Operativne postavke')}</h2>}
      subtitle={t('Predlošci zadataka i potrebnih dokumenata po vrsti transporta. Država, poslovni kapaciteti i verifikacija uređuju se u profilu firme.')}
      headerClassName="flex-nowrap"
      headerAction={canSetup && !!items.length && (
        <Button type="button" variant="outline" className="shrink-0 whitespace-nowrap" disabled={busy}
          onClick={() => { newTaskIndex.current = items.length; add(); }}>
          <Plus className="size-3.5 shrink-0" />{t('Dodaj zadatak')}
        </Button>
      )}>
      <form className="flex min-w-0 flex-1 flex-col" onSubmit={event => { event.preventDefault(); void publish(); }}>
        <div className="flex-1 p-4 sm:p-5">
          {loading ? <InlineLoading label={t('Učitavanje…')} /> : <>
            {error && <Notice static tone="bad" className="mb-4">{error}</Notice>}
            {notice && <Notice static className="mb-4">{notice}</Notice>}
            {!!items.length && <>
              <div className="grid gap-4 border-b border-slate-200 pb-4 sm:grid-cols-2 dark:border-slate-800">
                <div className="min-w-0">
                  <Label>{t('Transport')}</Label>
                  <IconSelect icon={Truck} options={modes} value={mode} placeholder={t('Transport')} ariaLabel={t('Transport')}
                    onChange={value => select(value)} disabled={busy} />
                </div>
                <div className="min-w-0">
                  <Label>{t('Varijanta')}</Label>
                  <SelectField icon={Container} aria-label={t('Varijanta')} disabled={busy || !variants.length}
                    value={variant} onChange={event => select(mode, event.target.value)}>
                    <option value="">Standard</option>
                    {variants.map(code => <option key={code} value={code}>{code}</option>)}
                  </SelectField>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item, index) => (
                  <fieldset key={index} disabled={!canSetup || busy}
                    className="grid min-w-0 items-end gap-4 py-4 sm:grid-cols-2 @3xl:grid-cols-[1fr_1.45fr_1fr_1.45fr]">
                    <legend className="sr-only">{copy('Zadatak', 'Task', 'Aufgabe')} {index + 1}</legend>
                    {taskFields.map(([key, label, max]) => (
                      <label key={key} className="min-w-0">
                        <Label>{label}</Label>
                        <TextField placeholder={label} maxLength={max}
                          value={key === 'label' && item.label === item.key ? opsTaskLabel(lang, item) : (item[key] ?? '')}
                          ref={key === 'label' ? input => {
                            if (!input || newTaskIndex.current !== index) return;
                            newTaskIndex.current = null;
                            input.focus({ preventScroll: true });
                            input.select();
                            input.scrollIntoView({ block: 'center' });
                          } : undefined}
                          onChange={event => update(index, { [key]: event.target.value })} />
                      </label>
                    ))}
                    <label className="min-w-0">
                      <Label>{documents}</Label>
                      <TextField placeholder={separatorHint} title={separatorHint}
                        value={item.documentText ?? (item.required_documents ?? []).join(', ')}
                        onChange={event => update(index, { documentText: event.target.value })} />
                    </label>
                  </fieldset>
                ))}
              </div>
              <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {t('Sistemske provjere isporuke i naplate ostaju obavezne. Objavljivanje predloška ne mijenja već aktivne naloge.')}
              </p>
            </>}
          </>}
        </div>
        {canSetup && !!items.length && (
          <ProfileFooter>
            <Button type="submit" className="h-10 gap-2 max-sm:flex-1 max-sm:px-2 max-sm:text-xs" disabled={busy}>
              {busy ? <LoaderCircle size={16} className="shrink-0 animate-spin" /> : <Save size={16} className="shrink-0" />}
              {t('Objavi novu verziju')}
            </Button>
          </ProfileFooter>
        )}
      </form>
    </Card>
  );
}
