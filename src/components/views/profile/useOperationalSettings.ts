import { useEffect, useState } from 'react';
import { useFormRecovery } from '../../../hooks/useFormRecovery';
import { api } from '../../../services/api';
import { useOpsCopy } from '../opsCopy';

type Task = {
  key: string;
  label: string;
  phase: string;
  required_documents: string[];
  documentText?: string;
  depends_on?: string[];
  applies_when?: string[];
};
type Version = { transport_type: string | null; variant: string | null; builtin?: boolean; items: Task[] };
type Template = { mode: string; variant: string; items: Task[] };

export function useOperationalSettings(company: number, canSetup: boolean) {
  const { t } = useOpsCopy();
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [form, setForm] = useState<Template>({ mode: 'road', variant: '', items: [] });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const path = 'ops/checklist-versions';

  const template = (list: Version[], mode: string, variant: string): Template => {
    const published = list.filter(version => !version.builtin);
    const current = published.find(version => version.transport_type === mode && (version.variant || '') === variant)
      ?? published.find(version => version.transport_type === mode && !version.variant)
      ?? published.find(version => !version.transport_type && !version.variant)
      ?? list.find(version => version.builtin && version.transport_type === mode);
    return { mode, variant, items: current?.items ?? [] };
  };

  useEffect(() => {
    let live = true;
    api.accounting.get<Version[]>(company, path).then(({ data }) => {
      if (!live) return;
      setVersions(data);
      setForm(template(data, 'road', ''));
    }).catch(e => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [company]);

  useFormRecovery({
    module: 'orders', formKey: 'OperationalSettings', recordKey: 'new', companyId: company,
    submitPaths: [`^/accounting/${company}/ops/checklist-versions$`],
  }, form, recovered => {
    if (Array.isArray(recovered.items) && recovered.items.length) setForm(recovered);
  }, { active: canSetup, scopeReady: !!company && !!versions });

  const select = (mode: string, variant = '') => {
    if (!versions || (form.mode === mode && form.variant === variant)) return;
    setForm(template(versions, mode, variant));
    setNotice('');
    setError('');
  };
  const update = (index: number, patch: Partial<Task>) => {
    setForm(prev => ({ ...prev, items: prev.items.map((item, i) => i === index ? { ...item, ...patch } : item) }));
    setNotice('');
  };
  const add = () => {
    const task = { key: `task_${form.items.length + 1}`, label: t('Nova provjera'), phase: 'transport', required_documents: [] };
    setForm({ ...form, items: [...form.items, task] });
    setNotice('');
  };

  const publish = async () => {
    if (!canSetup || busy || !form.items.length) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const items = form.items.map(item => ({
        key: item.key, label: item.label, phase: item.phase || 'transport',
        required_documents: item.documentText === undefined ? item.required_documents ?? []
          : item.documentText.split(',').map(value => value.trim()).filter(Boolean),
        depends_on: item.depends_on ?? [], applies_when: item.applies_when ?? [],
      }));
      const version = { transport_type: form.mode, variant: form.variant || null, items };
      await api.accounting.send(company, path, version);
      setVersions(previous => [version, ...(previous ?? [])]);
      setForm({ ...form, items });
      setNotice(t('Nova verzija je objavljena. Aktivni nalozi zadržavaju prethodnu verziju.'));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return { ...form, error, notice, busy, loading: !versions && !error, select, update, add, publish };
}
