import { useId } from 'react';
import { ui } from '../../../i18n';
import type { Language } from '../../../types';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { CountrySelect } from '../../location/CountrySelect';
import { DocumentUploadField } from '../../ui/DocumentUploadField';
import { Label, SelectField, TextField } from '../../modals/AddWarehouseModal/fields';
import type { Copy } from '../workforce/shared';
import type { HireDraft, HireType, WizardStep } from './useOnboarding';

type Field = { key: keyof HireDraft; label: string; type?: string; required?: boolean; options?: { id: string; label: string }[] };

export function hiringFields(t: Copy, step: WizardStep, type: HireType): Field[] {
  const firstName = t('firstName', 'First name');
  const lastName = t('lastName', 'Last name');
  if (step === 'personal') return [
    { key: 'personnelNumber', label: t('personnelNumber', 'Personnel number') },
    { key: 'firstName', label: firstName, required: true },
    { key: 'lastName', label: lastName, required: true },
    { key: 'birth', label: t('birth', 'Date of birth'), type: 'date', required: true },
    { key: 'gender', label: t('gender', 'Gender'), required: true, options: [
      { id: 'female', label: t('female', 'Female') }, { id: 'male', label: t('male', 'Male') },
      { id: 'other', label: t('other', 'Other') }, { id: 'undisclosed', label: t('undisclosed', 'Prefer not to say') },
    ] },
    { key: 'languages', label: t('languages', 'Spoken languages') },
    { key: 'address', label: t('address', 'Address'), required: true },
    { key: 'city', label: t('city', 'City'), required: true },
    { key: 'country', label: t('country', 'Country'), type: 'country', required: true },
    { key: 'phone', label: t('phone', 'Phone'), type: 'tel' },
    { key: 'email', label: t('email', 'Personal email'), type: 'email' },
    { key: 'location', label: t('location', 'Business location'), required: true },
  ];
  if (step === 'contract') return [
    { key: 'contractType', label: t('contractType', 'Contract type'), required: true, options: [
      { id: 'permanent', label: t('permanent', 'Permanent') }, { id: 'fixed', label: t('fixed', 'Fixed-term') },
      { id: 'partTime', label: t('partTime', 'Part-time') }, { id: 'minijob', label: t('minijob', 'Minijob') },
    ] },
    { key: 'jobTitle', label: t('jobTitle', 'Job title'), required: true },
    { key: 'start', label: t('common.startDate', 'Start date'), type: 'date', required: true },
    { key: 'end', label: t('common.endDate', 'End date'), type: 'date' },
  ];
  if (step === 'bank') return [
    { key: 'iban', label: t('iban', 'IBAN') },
    { key: 'bankProof', label: t('bankProof', 'Bank document'), type: 'file' },
  ];
  const driver: Field[] = [
    { key: 'licence', label: t('licence', 'Driving licence number') },
    { key: 'licenceCountry', label: t('licenceCountry', 'Driving licence issuing country') },
    { key: 'licenceIssue', label: t('licenceIssue', 'Driving licence issue date'), type: 'date' },
    { key: 'licenceExpiry', label: t('licenceExpiry', 'Driving licence expiry'), type: 'date' },
    { key: 'categories', label: t('categories', 'Driving licence categories') },
    { key: 'licenceFront', label: t('licenceFront', 'Driving licence front'), type: 'file' },
    { key: 'licenceBack', label: t('licenceBack', 'Driving licence back'), type: 'file' },
  ];
  return [
    { key: 'profilePhoto', label: t('profilePhoto', 'Profile photo'), type: 'file' },
    { key: 'region', label: t('region', 'Document region'), options: [
      { id: 'EU', label: t('eu', 'EU') }, { id: 'NON_EU', label: t('nonEu', 'Outside the EU') },
    ] },
    { key: 'passport', label: t('passport', 'Passport or ID number') },
    { key: 'passportCountry', label: t('passportCountry', 'Passport or ID issuing country') },
    { key: 'passportExpiry', label: t('passportExpiry', 'Passport or ID expiry'), type: 'date' },
    { key: 'passportFront', label: t('passportFront', 'Passport or ID front'), type: 'file' },
    { key: 'passportBack', label: t('passportBack', 'Passport or ID back'), type: 'file' },
    ...(type === 'driver' ? driver : []),
  ];
}

export function HiringFields({ fields, draft, set, lang, t }: {
  fields: Field[];
  draft: HireDraft;
  set: (key: keyof HireDraft, value: string) => void;
  lang: Language;
  t: Copy;
}) {
  const countryId = useId();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map(({ key, label, type, required, options }) => {
        if (options) return (
          <div key={key}>
            <Label required={required}>{label}</Label>
            <SelectField aria-label={label} value={draft[key]} onChange={event => set(key, event.target.value)}>
              <option value="">{t('chooseOption', 'Choose an option')}</option>
              {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </SelectField>
          </div>
        );
        if (type === 'date') return <WorkforceDateField key={key} label={label} lang={lang}
          required={required} value={draft[key]} onChange={value => set(key, value)} />;
        if (type === 'country') return (
          <div key={key} className="min-w-0">
            <label htmlFor={countryId}><Label required={required}>{label}</Label></label>
            <CountrySelect id={countryId} value={draft[key]} onChange={value => set(key, value)}
              placeholder={ui(lang, 'onboarding.selectCountry', 'Select country')}
              searchPlaceholder={t('common.search', 'Search')}
              noResults={t('common.noOptions', 'No options found')} />
          </div>
        );
        if (type === 'file') return (
          <div key={key} className="min-w-0">
            <Label>{label}</Label>
            <DocumentUploadField lang={lang} label={label} accept={key === 'profilePhoto' ? 'image/*' : '.pdf,image/*'}
              files={draft[key] ? [{ id: key, name: draft[key], remove: () => set(key, '') }] : []}
              onFiles={([file]) => set(key, file.name)}>
              {ui(lang, 'driverVerification.dropHere', 'Drop a file or click to browse')}
            </DocumentUploadField>
          </div>
        );
        return (
          <label key={key}><Label required={required}>{label}</Label>
            <TextField type={type ?? 'text'} required={required} maxLength={150} value={draft[key]}
              onChange={event => set(key, event.target.value)} />
          </label>
        );
      })}
    </div>
  );
}

