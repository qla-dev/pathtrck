import { useEffect, useState } from "react";
import { useAccountingHidden } from "../../../hooks/useAccountingNavigation";
import type { Language } from "../../../types";
import { useAccounting, type Row } from "../accounting/shared";

const defaults: Row = { jurisdiction: "FBiH", base_currency: "BAM", invoice_prefix: "INV" };
const keys = Object.keys(defaults);

export function useProfileAccounting(lang: Language, companyId?: number) {
  const acc = useAccounting(lang);
  const { context, data, company, loading, can, run, send } = acc;
  const [hidden, setHidden] = useAccountingHidden(context?.user_id, company);
  const [selection, setSelection] = useState<boolean>();
  const [draft, setDraft] = useState<Row | null>(null);

  useEffect(() => {
    setDraft(null);
    setSelection(undefined);
  }, [context?.user_id, company]);

  const available = !!companyId && company === companyId && !loading && can("setup")
    && (!context?.configured || !!data.settings);
  const initial: Row = {
    ...(data.settings ?? defaults),
    // The context returns a boolean, while the overview can contain MySQL's 0 or 1.
    pos_enabled: context?.pos_enabled ?? Boolean(Number(data.settings?.pos_enabled ?? true)),
    pos_currency: data.settings?.pos_currency ?? null,
  };
  const initiallyVisible = !!context?.configured && !hidden;
  const visible = selection ?? initiallyVisible;
  const values = draft ?? initial;
  const changed = visible && (!context?.configured || keys.some(key => values[key] !== initial[key]));
  const posAvailable = available && !context?.personal;
  const posReady = posAvailable && (!!data.settings || visible);
  const baseCurrency = visible ? values.base_currency : initial.base_currency;
  const posCurrency = values.pos_currency || baseCurrency;
  const posChanged = posReady && (values.pos_enabled !== initial.pos_enabled ||
    posCurrency !== (initial.pos_currency || baseCurrency));
  const dirty = available && (visible !== initiallyVisible || changed || posChanged);

  const cancel = () => {
    setDraft(null);
    setSelection(undefined);
    acc.setError("");
  };

  const save = async () => {
    if (!dirty) return true;
    if (changed || posChanged) {
      // A POS-only save must include the required book fields, even when their editor is hidden.
      const books = changed ? values : initial;
      const payload = Object.fromEntries(keys.map(key => [key, books[key]]));
      if (posChanged) {
        payload.pos_enabled = values.pos_enabled;
        payload.pos_currency = values.pos_currency;
      }
      if (!await run(() => send("settings", payload))) return false;
    }
    if (visible !== initiallyVisible) setHidden(!visible);
    cancel();
    return true;
  };

  return {
    acc, available, visible, setVisible: setSelection, keys, values, setValues: setDraft,
    posAvailable, posReady, posCurrency, dirty, save, cancel,
  };
}
