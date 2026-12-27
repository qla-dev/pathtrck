import { formSubtitle } from '../../../lib/formSubtitles';
import type { Language } from '../../../types';
import { useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Package, Plus, Trash2 } from 'lucide-react';
import { Dialog } from '../../ui/Dialog';
import { Button, CancelButton } from '../../ui/Button';
import { SectionCard } from '../AddWarehouseModal/fields';
import type { IconSelectOption } from '../../ui/IconSelect';
import { PackagingFields, applyPackagingPatch } from './PackagingFields';
import { EMPTY_PACKAGING, type PackagingEntry } from './types';

// Blank repeats are dropped on save, so an accidental "add another" never becomes a line.
const isFilled = (entry: PackagingEntry) =>
  Boolean(
    entry.pallets || entry.quantityMeasure || entry.lengthM || entry.widthM || entry.heightM || entry.weightKg || entry.volumeM3
  );

// A load is often made up of several different packagings - 12 pallets and 3 crates, each with
// their own size and weight. The cargo step carries the first one; the rest are added here, one
// repeat of the very same section per line, and only written back to the draft on save.
export const MorePackagingModal = ({
  lang,
  entries,
  onSave,
  onClose,
  u,
  fieldOptions,
  fieldExample,
  fieldTitle,
}: {
  lang: Language;
  entries: PackagingEntry[];
  onSave: (entries: PackagingEntry[]) => void;
  onClose: () => void;
  u: (key: string, fallback: string) => string;
  fieldOptions: (field: string, icon: LucideIcon) => IconSelectOption[];
  fieldExample: (field: string) => string;
  fieldTitle: (field: string) => string;
}): ReactNode => {
  const [draftEntries, setDraftEntries] = useState<PackagingEntry[]>(() => (entries.length ? entries : [EMPTY_PACKAGING]));

  const patchEntry = (index: number, patch: Partial<PackagingEntry>) =>
    setDraftEntries((current) => current.map((entry, position) => (position === index ? applyPackagingPatch(entry, patch) : entry)));

  return (
    <Dialog
      icon={Package}
      title={u('postLoadModal.morePackagingTitle', 'More packaging')}
      subtitle={u('postLoadModal.morePackagingHint', 'Describe every other packaging this load is made up of.')}
      closeLabel={u('common.cancel', 'Cancel')}
      onClose={onClose}
      fullscreen={false}
      size="lg"
      footer={
        <>
          <CancelButton variant="ghost" onClick={onClose}>
            {u('common.cancel', 'Cancel')}
          </CancelButton>
          <Button
            onClick={() => {
              onSave(draftEntries.filter(isFilled));
              onClose();
            }}
          >
            {u('common.save', 'Save')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {draftEntries.map((entry, index) => (
          <SectionCard
            key={index}
            icon={Package}
            title={`${u('postLoadModal.packagingLine', 'Packaging')} ${index + 2}`}
            subtitle={formSubtitle(lang, 'package')}
            action={
              <Button
                variant="ghost"
                size="sm"
                aria-label={u('common.remove', 'Remove')}
                onClick={() => setDraftEntries((current) => current.filter((_, position) => position !== index))}
              >
                <Trash2 className="h-4 w-4 text-rose-500" />
              </Button>
            }
          >
            <div className="space-y-3">
              <PackagingFields
                value={entry}
                onChange={(patch) => patchEntry(index, patch)}
                u={u}
                fieldOptions={fieldOptions}
                fieldExample={fieldExample}
                fieldTitle={fieldTitle}
              />
            </div>
          </SectionCard>
        ))}
        <Button variant="outline" className="w-full gap-2" onClick={() => setDraftEntries((current) => [...current, EMPTY_PACKAGING])}>
          <Plus className="h-4 w-4" />
          {u('postLoadModal.addPackaging', 'Add another packaging')}
        </Button>
      </div>
    </Dialog>
  );
};
