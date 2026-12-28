import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { Language, Role } from '../../types';
import { verificationCopy } from './copy';
import type { EvidenceFile } from './VerificationDocument';

type Capability = 'customer' | 'carrier' | 'forwarder' | 'warehouse' | 'customs_representative' | 'overseas_agent';
type Activity = 'domestic' | 'international' | 'own_account';
type Kind = 'registration' | 'mandate' | 'vat' | 'customs_id' | 'carrier_licence' | 'vehicle_copy'
  | 'liability' | 'forwarding_order' | 'warehouse_use' | 'customs_warehouse' | 'customs_permit'
  | 'customs_mandate' | 'agency' | 'maritime';
type State = 'submitted' | 'in_review' | 'supplement_requested' | 'verified' | 'suspended' | 'rejected' | 'expired';

export type CompanyVerificationProps = {
  company: number;
  lang: Language;
  role: Role;
  userId: number;
  warehouseFirst?: boolean;
  companyDetails?: {
    address?: string | null;
    city?: string | null;
    country_code?: string | null;
    email?: string | null;
    registration_number?: string | null;
    tax_number?: string | null;
    vat_number?: string | null;
  };
  onChanged?: () => void;
};
type Scope = { country_code: string; capability: Capability; activity: Activity };
type Submission = Scope & {
  id: number; revision: number; status: State; effective_status: State; submitted_by: number;
  expires_at: string | null; reason: string | null; registry_reference: string | null;
  document_ids: number[];
  documents: { id: number; type: string; name: string; reference?: string; size_bytes: number }[];
};
type Profile = {
  company: { name: string; country_code?: string | null };
  can_manage: boolean;
  profile?: { country_code: string };
  default_country_code?: string;
  rules: {
    countries: Record<string, { name: string }>;
    activities: Activity[];
    document_options: Record<Capability, Kind[]>;
  };
  verifications: Submission[];
};
type Draft = {
  files: Partial<Record<Kind, File[]>>;
  references: Partial<Record<Kind, string>>;
  selected: Kind[];
  excluded: number[];
  registry: string;
  expires: string;
};
type Decision = { status: State; verification_method: string; reason: string };

export function publicLink(value?: string | null) {
  try {
    const url = new URL(value || '');
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function initialScope(data: Profile, role: Role, warehouseFirst?: boolean): Scope {
  const previous = data.verifications[0];
  const capability = role === 'warehouse' || warehouseFirst ? 'warehouse'
    : role === 'customs_officer' ? 'customs_representative'
    : role === 'user' ? 'customer'
    : previous?.capability || (role === 'dispatcher' ? 'forwarder' : 'carrier');
  const last = data.verifications.find(row => row.capability === capability);
  return {
    country_code: last?.country_code || data.profile?.country_code || data.default_country_code || '',
    capability,
    activity: last?.activity || (capability === 'overseas_agent' ? 'international' : 'domestic'),
  };
}

export function useCompanyVerification(props: CompanyVerificationProps) {
  const { company, lang, userId, role, warehouseFirst, onChanged } = props;
  const t = verificationCopy(lang);
  const [profile, setProfile] = useState<Profile>();
  const [scope, setScope] = useState<Scope>();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const retry = () => { setError(''); setRefresh(v => v + 1); };

  useEffect(() => {
    let cancelled = false;
    api.accounting.get<Profile>(company, 'country-profile').then(({ data }) => {
      if (cancelled) return;
      const next = { ...data, verifications: data.verifications.filter(v => v.capability in data.rules.document_options) };
      setProfile(next);
      setScope(current => current ?? initialScope(next, role, warehouseFirst));
    }).catch(e => {
      if (!cancelled) setError(e instanceof Error ? e.message : verificationCopy(lang)('error'));
    });
    return () => { cancelled = true; };
  }, [company, lang, role, warehouseFirst, refresh]);

  const selectedScope: Scope = scope ?? { country_code: '', capability: 'carrier', activity: 'domestic' };
  const { country_code, capability, activity } = selectedScope;
  const key = [country_code, capability, activity].join('/');
  const history = profile?.verifications ?? [];
  const latest = history.find(row => row.capability === capability && row.activity === activity && row.country_code === country_code);
  const kinds = profile?.rules.document_options[capability] || [];
  const stored = (kind: Kind) => latest?.documents.filter(file => file.type === 'verification_' + kind) || [];
  const draft: Draft = drafts[key] ?? {
    files: {}, references: {}, excluded: [], registry: latest?.registry_reference || '',
    expires: latest?.expires_at && new Date(latest.expires_at).getTime() > Date.now() ? latest.expires_at : '',
    selected: kinds.filter(kind => kind !== 'registration' && stored(kind).length),
  };
  const readOnly = !profile?.can_manage || Boolean(latest && !drafts[key]);
  const change = (values: Partial<Draft>) => {
    setError('');
    setDrafts(all => ({ ...all, [key]: { ...draft, ...values } }));
  };
  const discard = () => {
    setDrafts(all => {
      const copy = { ...all };
      delete copy[key];
      return copy;
    });
    setError('');
  };
  const select = (values: Partial<Scope>) => {
    setError('');
    setScope({ ...selectedScope, ...values });
  };
  const retained = (kind: Kind) => stored(kind).filter(file => !draft.excluded.includes(file.id));
  const required = (kind: Kind) => kind === 'registration' || draft.selected.includes(kind);
  const registry = publicLink(draft.registry);
  const satisfied = (kind: Kind) => Boolean(retained(kind).length || draft.files[kind]?.length || (kind === 'registration' && registry));
  const total = kinds.filter(required).length;
  const count = kinds.filter(kind => required(kind) && satisfied(kind)).length;
  const ids = kinds.flatMap(kind => retained(kind).map(file => file.id));
  const attachments = kinds.flatMap(kind => (draft.files[kind] || []).map(file => ({ kind, file })));
  const overLimit = attachments.length + ids.length > 20;
  const changed = !latest || attachments.length > 0 || draft.excluded.length > 0
    || registry !== publicLink(latest.registry_reference) || draft.expires !== (latest.expires_at || '');
  const canSubmit = changed && !busy && !readOnly && !!country_code && !overLimit && total > 0 && count === total
    && (!draft.registry.trim() || !!registry);

  const run = async (action: () => Promise<unknown>, after?: () => void) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
      if (after) {
        after();
        setProfile(undefined);
        retry();
        onChanged?.();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('error'));
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    if (!canSubmit) return;
    const fields = { ...selectedScope, ...(registry && { registry_reference: registry }), ...(draft.expires && { expires_at: draft.expires }) };
    if (!attachments.length) {
      return run(() => api.accounting.send(company, 'verifications', { ...fields, document_ids: ids }), discard);
    }
    const body = new FormData();
    Object.entries(fields).forEach(([name, value]) => body.set(name, value));
    ids.forEach(id => body.append('document_ids[]', String(id)));
    attachments.forEach(({ kind, file }, index) => {
      const prefix = 'attachments[' + index + ']';
      body.append(prefix + '[kind]', kind);
      body.append(prefix + '[file]', file);
      body.append(prefix + '[reference]', draft.references[kind]?.trim() || '');
    });
    return run(() => api.accounting.send(company, 'verifications', body), discard);
  };
  const review = (row: Submission, decision: Decision, close: () => void) =>
    run(() => api.accounting.send(company, 'verifications/' + row.id + '/review', {
      ...decision, revision: row.revision,
    }, 'PATCH'), close);
  const download = (id: number) => run(() => api.accounting.verificationEvidence(company, id));
  const documents = (kind: Kind): EvidenceFile[] => [
    ...(draft.files[kind] ?? []).map(({ name, size }, i, files) => ({
      id: 'pending-' + i, name, size, reference: draft.references[kind],
      remove: () => change({ files: { ...draft.files, [kind]: files.filter((_, index) => i !== index) } }),
    })),
    ...retained(kind).map(file => ({
      id: file.id, name: file.name, size: file.size_bytes, reference: file.reference, savedReference: true,
      open: () => void download(file.id), remove: () => change({ excluded: [...draft.excluded, file.id] }),
    })),
  ];
  const titleKey = (kind: Kind) => country_code === 'HR' && kind === 'customs_id' ? 'eori'
    : country_code === 'HR' && activity === 'international' && kind === 'carrier_licence' ? 'community' : kind;
  const roles = Object.keys(profile?.rules.document_options ?? {}) as Capability[];
  const admin = role === 'superadmin' || role === 'master';
  return {
    t, lang, profile, scope: selectedScope, select, roles, history, latest, kinds, titleKey, error, busy, retry, key,
    draft, change, discard, total, count, required, satisfied, readOnly, registry, documents,
    submit, overLimit, canSubmit, admin, userId, review, download,
    toggle: (kind: Kind) => change({ selected: required(kind) ? draft.selected.filter(k => k !== kind) : [...draft.selected, kind] }),
    add: (kind: Kind, files: File[]) => change({ files: { ...draft.files, [kind]: [...(draft.files[kind] ?? []), ...files] } }),
  };
}

export type CompanyVerification = ReturnType<typeof useCompanyVerification>;
