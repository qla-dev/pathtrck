import { useState } from 'react';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { dayKey } from '../workforce/shared';

export type HireType = 'driver' | 'staff';
export type HireStatus = 'review' | 'approved' | 'rejected';
export const wizardSteps = ['personal', 'contract', 'bank', 'documents'] as const;
export type WizardStep = typeof wizardSteps[number];

export type HireDraft = {
  personnelNumber: string; firstName: string; lastName: string; birth: string; gender: string; languages: string;
  country: string; city: string; address: string; phone: string; email: string; location: string;
  contractType: string; jobTitle: string; start: string; end: string; iban: string; bankProof: string;
  region: string; passport: string; passportExpiry: string; passportCountry: string; passportFront: string; passportBack: string;
  licence: string; licenceIssue: string; licenceExpiry: string; licenceCountry: string; categories: string;
  licenceFront: string; licenceBack: string; profilePhoto: string;
};
export type HiringRequest = { id: string; type: HireType; created: string; stage: number; status: HireStatus; draft: HireDraft };

export const emptyHire: HireDraft = {
  personnelNumber: '', firstName: '', lastName: '', birth: '', gender: '', languages: '',
  country: '', city: '', address: '', phone: '', email: '', location: '',
  contractType: '', jobTitle: '', start: '', end: '', iban: '', bankProof: '',
  region: 'EU', passport: '', passportExpiry: '', passportCountry: '', passportFront: '', passportBack: '',
  licence: '', licenceIssue: '', licenceExpiry: '', licenceCountry: '', categories: '', licenceFront: '', licenceBack: '', profilePhoto: '',
};

function validIban(value: string) {
  const iban = value.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rotated = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const character of rotated) {
    const value = Number.parseInt(character, 36);
    rem = (rem * (value < 10 ? 10 : 100) + value) % 97;
  }
  return rem === 1;
}

export function validate(step: WizardStep, draft: HireDraft) {
  const today = dayKey();
  if (step === 'personal') {
    const required = [draft.firstName, draft.lastName, draft.birth, draft.gender, draft.country, draft.city, draft.address, draft.location];
    if (required.some(value => !value.trim())) return 'personalRequired';
    const age = Number(today.slice(0, 4)) - Number(draft.birth.slice(0, 4))
      - Number(today.slice(5) < draft.birth.slice(5));
    if (age < 14 || age > 85) return 'birth';
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) return 'email';
  }
  if (step === 'contract') {
    if (!draft.contractType || !draft.jobTitle.trim() || !draft.start) return 'contractRequired';
    if (draft.contractType === 'fixed' && !draft.end) return 'fixedEnd';
    if (draft.end && draft.end < draft.start) return 'contractDates';
  }
  if (step === 'bank' && draft.iban && !validIban(draft.iban)) return 'iban';
  if (step === 'documents') {
    const passport = draft.passport.trim() || draft.passportFront || draft.passportBack || draft.passportExpiry || draft.passportCountry.trim();
    const licence = draft.licence.trim() || draft.licenceFront || draft.licenceBack || draft.licenceExpiry || draft.licenceIssue
      || draft.licenceCountry.trim() || draft.categories.trim();
    if (!passport && !licence) return 'documentRequired';
    if (passport && (!draft.passport.trim() || !draft.passportFront || !draft.passportCountry.trim() || !draft.passportExpiry)) return 'passportRequired';
    if (licence && (!draft.licence.trim() || !draft.licenceFront || !draft.licenceCountry.trim() || !draft.categories.trim()
      || !draft.licenceIssue || !draft.licenceExpiry)) return 'licenceRequired';
    if ((draft.passportExpiry && draft.passportExpiry < today) || (draft.licenceExpiry && draft.licenceExpiry < today)
      || (draft.licenceIssue && (draft.licenceIssue > today || draft.licenceIssue > draft.licenceExpiry))) return 'documentDates';
  }
  return null;
}

type Row = { id: number; candidate_name: string; hire_type: string; created_at?: string; stage: number;
  status: 'in_progress' | 'approved' | 'rejected'; payload?: Partial<HireDraft> | null };
const workflows = workforceResource<Row>('hiring-workflows');

async function load(companyId: number): Promise<HiringRequest[]> {
  const rows = await workflows.list(companyId);
  return rows.map(row => {
    const draft = { ...emptyHire };
    for (const key of Object.keys(draft) as (keyof HireDraft)[]) {
      const value = row.payload?.[key];
      if (typeof value === 'string') draft[key] = value;
    }
    if (!draft.firstName && !draft.lastName) draft.firstName = row.candidate_name;
    return { id: String(row.id), type: row.hire_type === 'driver' ? 'driver' : 'staff',
      created: row.created_at?.slice(0, 10) ?? '', stage: Math.max(0, Math.min(4, Number(row.stage) - 1)),
      status: row.status === 'in_progress' ? 'review' : row.status, draft };
  });
}

export function useOnboarding(companyId: number, preview: boolean) {
  const remote = useWorkforceData(preview ? 0 : companyId, load);
  const [sampleRequests, setRequests] = useState<HiringRequest[]>([]);
  const [selected, setSelected] = useState('');
  const requests = preview ? sampleRequests : remote.data ?? [];
  const active = requests.find(row => row.id === selected);

  async function create(type: HireType, draft: HireDraft) {
    if (!preview) {
      let id = '';
      const ok = await remote.write(async company => {
        const { data } = await workflows.create(company, {
          candidate_name: [draft.firstName.trim(), draft.lastName.trim()].filter(Boolean).join(' '),
          hire_type: type, stage: 2, payload: draft,
        });
        id = String(data.id);
      });
      if (ok) setSelected(id);
      return ok;
    }
    const id = crypto.randomUUID();
    const request: HiringRequest = { id, type, draft: { ...draft }, created: dayKey(), stage: 1, status: 'review' };
    setRequests(current => [request, ...current]);
    setSelected(id);
    return true;
  }

  async function decide(id: string, action: 'advance' | 'approve' | 'reject') {
    if (!preview) return remote.write(() => workflows.action(id, action));
    setRequests(current => current.map(row => {
      if (row.id !== id || row.status !== 'review') return row;
      if (action === 'reject') return { ...row, status: 'rejected' };
      if (action === 'approve' && row.stage === 4) return { ...row, status: 'approved' };
      if (action === 'advance' && row.stage < 4) return { ...row, stage: row.stage + 1 };
      return row;
    }));
    return true;
  }

  return { ...remote, requests, active, setSelected, create, decide };
}
