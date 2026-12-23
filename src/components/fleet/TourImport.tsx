import { Building2, Check, ClipboardCheck, FileSpreadsheet, FileUp, LoaderCircle, Route, Truck, Warehouse } from 'lucide-react';
import { normalizeTourDate } from '../../lib/fleetTourImport';
import { Label, SectionCard, TextField } from '../modals/AddWarehouseModal/fields';
import { DateInput } from '../modals/PostLoadModal/DateInput';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { IconSelect } from '../ui/IconSelect';
import { Notice } from '../ui/Notice';
import { TourColumnMapping, TourImportFile } from './TourImportFile';
import { TourImportPreview } from './TourImportPreview';
import { useTourImport, type TourImportProps } from './useTourImport';

export function TourImport(props: TourImportProps) {
  const form = useTourImport(props);
  const { t, date, depot, activeDepots, partner, amazon, pending, preview } = form;
  const busy = pending !== null;

  return (
    <Dialog size="xl" icon={FileUp} title={t('Dodaj ili uvezi ture')}
      subtitle={t('Provjeri datum, depo i partnera prije potvrde.')}
      closeLabel={t('Zatvori')} closeDisabled={busy} onClose={props.onClose}
      footer={<>
        <Button variant="outline" className="gap-1.5 max-sm:flex-1 max-sm:px-2" disabled={busy || !form.canPreview}
          onClick={() => void form.submit(false)}>
          {pending === 'preview' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
          {t('Provjeri uvoz')}
        </Button>
        <Button className="gap-1.5 max-sm:flex-1 max-sm:px-2" disabled={busy || !form.canPreview || !preview?.valid.length}
          onClick={() => void form.submit(true)}>
          {pending === 'confirm' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {t('Potvrdi uvoz')}
        </Button>
      </>}>
      <div className="space-y-3">
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <SectionCard icon={Route} title={t('Podaci o turama')} subtitle={t('Podaci vrijede za sve ture u ovom uvozu.')}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <Label required>{t('Datum')}</Label>
                  <DateInput lang={props.lang} inDialog ariaLabel={t('Datum')} value={date.split('-').reverse().join('.')}
                    placeholder="dd.mm.yyyy" onChange={value => form.setDate(normalizeTourDate(value) ?? '')} />
                </div>
                <div className="min-w-0">
                  <Label required>{t('Depo i grad')}</Label>
                  <IconSelect icon={Warehouse} ariaLabel={t('Depo i grad')} value={depot} onChange={form.setDepot}
                    placeholder={t('Izaberi depo')} disabled={busy} searchable
                    searchPlaceholder={t('Pretraga')} noResults={t('Nema rezultata.')}
                    options={activeDepots.map(d => ({
                      value: String(d.id), icon: Warehouse,
                      label: [...new Set([d.code, d.name, d.city].filter(Boolean))].join(' · '),
                    }))} />
                </div>
                <label className="min-w-0">
                  <Label required>{t('Partner')}</Label>
                  <TextField icon={Building2} placeholder={t('Naziv partnera')} aria-label={t('Partner')}
                    value={partner} readOnly={amazon} maxLength={80} onChange={event => form.setPartner(event.target.value)} />
                </label>
                <div className="min-w-0">
                  <Label>{t('Izvor uvoza')}</Label>
                  <IconSelect icon={FileUp} ariaLabel={t('Izvor uvoza')} placeholder={t('Izvor uvoza')}
                    value={amazon ? 'amazon' : 'standard'} disabled={busy} onChange={value => form.setAmazon(value === 'amazon')}
                    options={[
                      { value: 'standard', label: t('Datoteka ili ručni unos'), icon: FileSpreadsheet },
                      { value: 'amazon', label: 'Amazon DSP', icon: Truck },
                    ]} />
                </div>
              </div>
              {form.book && amazon && !depot && <Notice static tone="warn" className="mt-3">{t('Odaberi aktivni depo.')}</Notice>}
            </SectionCard>
            <TourImportFile form={form} />
          </div>
          <TourColumnMapping form={form} />
        </fieldset>
        {form.error && <Notice static tone="bad"><span className="whitespace-pre-wrap">{form.error}</span></Notice>}
        {preview && <TourImportPreview preview={preview} amazon={amazon} t={t} />}
      </div>
    </Dialog>
  );
}
