import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { verificationCopy } from './copy';

type DocumentRow = Record<string, unknown>;

export type DriverDocumentType =
  | 'DRIVING_LICENCE'
  | 'CODE_95'
  | 'PASSPORT_ID'
  | 'DRIVER_ATTESTATION'
  | 'ADR_CERTIFICATE';

type Slot = {
  type: DriverDocumentType;
  labelKey: string;
  label: string;
  hintKey: string;
  hint: string;
  required: boolean;
  /** Required only once the driver says the condition applies to them. */
  conditional?: 'attestation' | 'adr';
};

export const SLOTS: Slot[] = [
  {
    type: 'DRIVING_LICENCE',
    labelKey: 'driverVerification.drivingLicence',
    label: 'Driving licence',
    hintKey: 'driverVerification.drivingLicenceHint',
    hint: 'Both sides, valid for the categories you drive.',
    required: true,
  },
  {
    type: 'CODE_95',
    labelKey: 'driverVerification.code95',
    label: 'Code 95',
    hintKey: 'driverVerification.code95Hint',
    hint: 'Driver CPC card or the licence entry showing code 95.',
    required: false,
  },
  {
    type: 'PASSPORT_ID',
    labelKey: 'driverVerification.passportId',
    label: 'Passport / ID number',
    hintKey: 'driverVerification.passportIdHint',
    hint: 'Passport or national ID used at border crossings.',
    required: true,
  },
  {
    type: 'DRIVER_ATTESTATION',
    labelKey: 'driverVerification.attestation',
    label: 'Driver Attestation',
    hintKey: 'driverVerification.attestationHint',
    hint: 'Where applicable — non-EU drivers working for an EU operator.',
    required: false,
    conditional: 'attestation',
  },
  {
    type: 'ADR_CERTIFICATE',
    labelKey: 'driverVerification.adr',
    label: 'ADR certificate',
    hintKey: 'driverVerification.adrHint',
    hint: 'Only if you carry dangerous goods.',
    required: false,
    conditional: 'adr',
  },
];

export function useDriverDocuments(lang: Language, userId: number, onChanged?: () => void) {
  const [rows, setRows] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<DriverDocumentType | null>(null);
  const [saving, setSaving] = useState<DriverDocumentType | null>(null);
  const [references, setReferences] = useState<Partial<Record<DriverDocumentType, string>>>({});
  const [pendingRemoval, setPendingRemoval] = useState<DocumentRow | null>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');
  const [adr, setAdr] = useState(false);
  const [attestation, setAttestation] = useState(false);
  const message = (key: string) => ui(lang, 'driverVerification.' + key, verificationCopy(lang)('error'));

  useEffect(() => {
    let active = true;
    api.documents.list({ user_id: userId, per_page: 200 }).then(response => {
      if (!active) return;
      setRows(response.data);
      const values: Partial<Record<DriverDocumentType, string>> = {};
      for (const row of response.data) {
        const type = row.type as DriverDocumentType;
        if (row.reference && !values[type]) values[type] = String(row.reference);
      }
      setReferences(values);
      setError('');
    }).catch(() => {
      if (active) setError(ui(lang, 'driverVerification.loadFailed', 'Could not load documents.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId, lang]);

  const filesFor = (type: DriverDocumentType) => rows.filter(row => row.type === type);
  const required = (slot: Slot) => slot.required || (slot.conditional === 'adr' && adr)
    || (slot.conditional === 'attestation' && attestation);
  const requiredSlots = SLOTS.filter(required);
  const count = requiredSlots.filter(slot => filesFor(slot.type).length > 0).length;

  const add = async (type: DriverDocumentType, files: File[]) => {
    setUploading(type);
    setError('');
    try {
      for (const file of files) {
        const added = await api.documents.upload({ file, userId, type, name: file.name, reference: references[type]?.trim() || null });
        setRows(current => [added, ...current]);
        onChanged?.();
      }
    } catch { setError(message('uploadFailedText')); }
    finally { setUploading(null); }
  };

  const saveNumber = async (type: DriverDocumentType) => {
    const reference = references[type]?.trim() || '';
    const changed = filesFor(type).filter(row => String(row.reference || '') !== reference);
    if (!changed.length) return;
    setSaving(type);
    setError('');
    try {
      await Promise.all(changed.map(row => api.documents.update(Number(row.id), { reference })));
      setRows(current => current.map(row => row.type === type ? { ...row, reference } : row));
    } catch { setError(message('referenceFailedTitle')); }
    finally { setSaving(null); }
  };

  const remove = async () => {
    if (!pendingRemoval) return;
    setRemoving(true);
    setError('');
    try {
      await api.documents.remove(Number(pendingRemoval.id));
      setRows(current => current.filter(row => row.id !== pendingRemoval.id));
      onChanged?.();
    } catch { setError(message('removeFailedText')); }
    finally { setRemoving(false); setPendingRemoval(null); }
  };

  return {
    loading, busy: Boolean(uploading || saving || removing), error, uploading, saving, removing,
    count, total: requiredSlots.length, required, adr, setAdr, attestation, setAttestation, references,
    setReferences, add, saveNumber, remove, pendingRemoval, setPendingRemoval,
    documents: (type: DriverDocumentType) => filesFor(type).map(row => ({
      id: Number(row.id), name: String(row.name), size: Number(row.size_bytes),
      reference: row.reference ? String(row.reference) : undefined,
      open: () => void api.documents.open(Number(row.id), String(row.name), true),
      remove: () => setPendingRemoval(row),
    })),
  };
}
