import { useId } from 'react';
import { ClipboardList, Loader2, Save } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Notice } from '../../ui/Notice';
import { OrderCargo } from './OrderCargo';
import { OrderDetails } from './OrderDetails';
import { OrderDocuments } from './OrderDocuments';
import { OrderRoute } from './OrderRoute';
import { useOrderCopy } from './useOrderCopy';
import type { OrderIntake } from './useOrderIntake';

export function OrderIntakeDialog({ form, onCreated }: { form: OrderIntake; onCreated: (id: number) => void }) {
  const formId = useId();
  const { label, copy } = useOrderCopy();
  const { draft, busy, uploading, close, patch, canSubmit, submit, error, loadingError } = form;
  if (!draft) return null;

  const action =
    draft.kind === 'inquiry'
      ? label('Sačuvaj upit', 'Anfrage speichern')
      : label('Kreiraj potvrđeni nalog', 'Bestätigten Auftrag erstellen');
  const locked = busy || uploading;

  return (
    <Dialog
      title={label('Novi nalog / upit', 'Neuer Auftrag / Anfrage')}
      icon={ClipboardList}
      subtitle={label('Transportne operacije', 'Transportvorgänge')}
      closeLabel={label('Zatvori', 'Schließen')}
      onClose={close}
      closeDisabled={locked}
      footer={
        <>
          {error && (
            <Notice static className="w-full text-xs sm:order-2 sm:w-auto sm:max-w-[55%]" tone="bad">
              {error}
            </Notice>
          )}
          <Button type="button" variant="outline" disabled={locked} onClick={close} className="mr-auto text-xs sm:text-sm">
            {label('Odustani', 'Abbrechen')}
          </Button>
          <Button type="submit" form={formId} disabled={locked || !canSubmit} className="order-3 gap-2 text-xs sm:text-sm">
            {locked ? <Loader2 className="size-4 shrink-0 animate-spin" /> : <Save className="size-4 shrink-0" />}
            {action}
          </Button>
        </>
      }
    >
      <div className="-m-3 min-h-[calc(100dvh-7.625rem)] bg-slate-50 p-3 sm:p-4 dark:bg-slate-950">
        <form
          id={formId}
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(onCreated);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type !== 'file')
              event.preventDefault();
          }}
        >
          {loadingError && (
            <Notice static tone="bad">
              {loadingError}
              <Button type="button" size="sm" variant="outline" className="ml-2" onClick={form.retry}>
                {copy('Pokušaj ponovo', 'Retry', 'Erneut versuchen')}
              </Button>
            </Notice>
          )}
          <fieldset disabled={busy} className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <OrderDetails draft={draft} form={form} />
              <OrderRoute draft={draft} patch={patch} />
            </div>
            <div className="min-w-0 space-y-3">
              <OrderCargo cargo={draft.cargo} patch={patch} />
              <OrderDocuments draft={draft} form={form} />
            </div>
          </fieldset>
        </form>
      </div>
    </Dialog>
  );
}
