import { Truck, Warehouse } from "lucide-react";
import { Toggle } from "../../ui/Toggle";
import type { ProfileState } from "./useProfile";

export function ProfileSettings({ profile }: { profile: ProfileState }) {
  const { text, form, finance, saving, setField } = profile;
  if (!form) return null;

  const settings = [
    { key: "haveFleet", icon: Truck, hint: finance ? text.haveFleetLocked : text.haveFleetHint },
    { key: "haveWarehouse", icon: Warehouse, hint: finance ? text.haveWarehouseLocked : text.haveWarehouseHint },
  ] as const;

  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {settings.map(({ key, icon: Icon, hint }) => (
        <div key={key} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Icon size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{text[key]}</p>
            <p id={`profile-${key}-hint`} className="mt-0.5 text-xs leading-4 text-slate-500 dark:text-slate-400">{hint}</p>
          </div>
          <Toggle
            checked={!finance && form[key]}
            disabled={finance || saving}
            aria-label={text[key]}
            aria-describedby={`profile-${key}-hint`}
            onClick={() => setField(key, !form[key])}
          />
        </div>
      ))}
    </div>
  );
}
