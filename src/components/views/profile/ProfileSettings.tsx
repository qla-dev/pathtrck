import { ProfileToggle } from "./ProfileForm";
import { SmartPosSettings } from "./SmartPosSettings";
import { Calculator, Package, Route, Truck, Users, Warehouse } from "lucide-react";
import { ui } from "../../../i18n";
import { Notice } from "../../ui/Notice";
import { FieldGrid } from "../accounting/shared";
import type { ProfileState } from "./useProfile";

export function ProfileSettings({ profile }: { profile: ProfileState }) {
  const { text, form, finance, saving, setField, accounting, hr, lang } = profile;
  if (!form) return null;

  const { acc, available, visible } = accounting;
  const settings = [
    {
      key: "haveFleet", icon: Truck, title: text.haveFleet, hint: finance ? text.haveFleetLocked : text.haveFleetHint,
      checked: !finance && form.haveFleet, disabled: finance, toggle: () => setField("haveFleet", !form.haveFleet),
    },
    ...(!finance && form.haveFleet ? [
      {
        key: "transportLoads", icon: Package, title: text.transportLoads, hint: text.transportLoadsHint,
        checked: form.trackingMode !== "tours", disabled: form.trackingMode === "loads",
        toggle: () => setField("trackingMode", form.trackingMode === "both" ? "tours" : "both"),
      },
      {
        key: "driveTours", icon: Route, title: text.driveTours, hint: text.driveToursHint,
        checked: form.trackingMode !== "loads", disabled: form.trackingMode === "tours",
        toggle: () => setField("trackingMode", form.trackingMode === "both" ? "loads" : "both"),
      },
    ] : []),
    {
      key: "haveWarehouse", icon: Warehouse, title: text.haveWarehouse, hint: finance ? text.haveWarehouseLocked : text.haveWarehouseHint,
      checked: !finance && form.haveWarehouse, disabled: finance, toggle: () => setField("haveWarehouse", !form.haveWarehouse),
    },
    ...(hr.available ? [{
      key: "hr", icon: Users, title: ui(lang, "profile.hrModule", "HR module"),
      hint: ui(lang, "profile.hrModuleHint", "When off, only Team and licences stays visible in Workforce. Applies to this browser."),
      checked: hr.enabled, disabled: false, toggle: () => hr.setEnabled(!hr.enabled),
    }] : []),
    ...(available ? [{
      key: "accounting", icon: Calculator, title: acc.t("title"), hint: acc.t("profileSettingsHint"),
      checked: visible, disabled: acc.busy, toggle: () => accounting.setVisible(!visible),
    }] : []),
  ];

  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {profile.companyMode && acc.error && <Notice tone="bad">{acc.error}</Notice>}
      {settings.map(({ key, icon: Icon, title, hint, checked, disabled, toggle }) => (
        <div key={key} className="space-y-4 py-4 first:pt-0 last:pb-0">
          <ProfileToggle icon={Icon} title={title} checked={checked} disabled={disabled || saving} onChange={toggle}
            hint={<>{hint}{disabled && (key === "transportLoads" || key === "driveTours") && (
              <span className="sr-only"> {text.trackingHint}</span>
            )}</>} />
          {key === "accounting" && visible && (
            <fieldset disabled={saving} className="min-w-0">
              <legend className="sr-only">{acc.t("settings")}</legend>
              <FieldGrid
                acc={acc}
                keys={accounting.keys}
                object={accounting.values}
                onChange={accounting.setValues}
                required
                columns="sm:grid-cols-3"
              />
            </fieldset>
          )}
        </div>
      ))}
      <SmartPosSettings profile={profile} />
    </div>
  );
}
