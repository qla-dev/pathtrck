import { Banknote, ReceiptText } from "lucide-react";
import { Label, SelectField } from "../../modals/AddWarehouseModal/fields";
import { optionsFor } from "../accounting/shared";
import { ProfileToggle } from "./ProfileForm";
import type { ProfileState } from "./useProfile";

export function SmartPosSettings({ profile }: { profile: ProfileState }) {
  const { acc, posAvailable, posReady, posCurrency, values, setValues } = profile.accounting;
  if (!posAvailable) return null;

  const disabled = profile.saving || acc.busy;
  const currencies = optionsFor(acc, "currency") ?? [];
  if (!currencies.some(([code]) => code === posCurrency)) currencies.unshift([posCurrency, posCurrency]);

  return (
    <div className="space-y-4 pt-4">
      <ProfileToggle
        icon={ReceiptText}
        title={acc.t("smartPos")}
        hint={acc.t(posReady ? "posEnabledHint" : "posNeedsSetup")}
        checked={posReady && values.pos_enabled}
        disabled={!posReady || disabled}
        onChange={enabled => setValues({ ...values, pos_enabled: enabled })}
      />
      {posReady && values.pos_enabled && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Label>{acc.t("posCurrency")}</Label>
            <p className="text-xs text-slate-500 dark:text-slate-400">{acc.t("posCurrencyHint")}</p>
          </div>
          <div className="w-full shrink-0 sm:w-44">
            <SelectField
              icon={Banknote}
              aria-label={acc.t("posCurrency")}
              value={posCurrency}
              disabled={disabled}
              onChange={event => setValues({ ...values, pos_currency: event.target.value })}
            >
              {currencies.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </SelectField>
          </div>
        </div>
      )}
    </div>
  );
}
