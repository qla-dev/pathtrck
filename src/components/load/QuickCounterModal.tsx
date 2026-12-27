import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Gavel } from 'lucide-react';

import { Language } from '../../types';
import { ui } from '../../i18n';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';

type QuickCounterModalProps = {
  open: boolean;
  lang: Language;
  currentAmount: number;
  currency: string;
  loading?: boolean;
  onClose: () => void;
  onSend: (amount: number) => void;
};

export const QuickCounterModal = ({ open, lang, currentAmount, currency, loading = false, onClose, onSend }: QuickCounterModalProps) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [amount, setAmount] = useState(() => String(currentAmount || ''));
  const recovery49=useFormRecovery({module:"loads",formKey:'quick-counter',recordKey:'new',submitPaths:[`^/offers/[^/]+/.*counter.*$`]},{amount},recovered=>{setAmount((previous:any)=>restoreFormValue(previous,recovered.amount));},{active:true,scopeReady:true});


  return (
    <AnimatePresence>
      {open && <Dialog
        size="sm"
        icon={Gavel}
        title={u('Quick counter', 'Quick counter')}
        subtitle={u('Only the price changes, everything else is copied', 'Only the price changes, everything else is copied')}
        onClose={onClose}
        closeDisabled={loading}
        closeOnBackdrop
        closeLabel={u('common.close', 'Close')}
        footer={<>
          <CancelButton variant="secondary" onClick={onClose} disabled={loading}>{u('common.cancel', 'Cancel')}</CancelButton>
          <Button disabled={loading || !amount || Number(amount) <= 0} onClick={() => onSend(Number(amount))}>
            {loading ? u('legacy.loadDetails.sendingOffer', 'Sending…') : u('Send counter', 'Send counter')}
          </Button>
        </>}
      >
        <label className="block max-w-md">
          <Label>{u('Counter amount', 'Counter amount')} ({currency})</Label>
          <TextField type="number" min="0" step="0.01" autoFocus value={amount}
            onChange={event => setAmount(event.target.value)} />
        </label>
        <p className="mt-1.5 text-xs text-slate-500">{u('Current amount', 'Current amount')}: {currency} {currentAmount.toLocaleString()}</p>
      </Dialog>}
    </AnimatePresence>
  );
};
