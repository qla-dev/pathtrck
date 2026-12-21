import { LoaderCircle, Save } from "lucide-react";
import { Label, TextField, TextareaField } from "../../modals/AddWarehouseModal/fields";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { ProfileSettings } from "./ProfileSettings";
import type { ProfileForm, ProfileState } from "./useProfile";
import type { ProfileLabels } from "./copy";

type Field = {
  key: Exclude<keyof ProfileForm, "haveFleet" | "haveWarehouse">;
  label: keyof ProfileLabels;
  type?: "email" | "tel" | "url";
  country?: boolean;
};

const personalFields: Field[] = [
  { key: "name", label: "fullName" },
  { key: "email", label: "email", type: "email" },
  { key: "phone", label: "phone", type: "tel" },
  { key: "countryCode", label: "country", country: true },
  { key: "headline", label: "headline" },
  { key: "avatarUrl", label: "avatar", type: "url" },
];

const companyFields: Field[] = [
  { key: "companyName", label: "companyName" },
  { key: "companyEmail", label: "email", type: "email" },
  { key: "companyPhone", label: "phone", type: "tel" },
  { key: "companyWebsite", label: "website", type: "url" },
  { key: "companyAddress", label: "address" },
  { key: "companyCity", label: "city" },
  { key: "companyCountryCode", label: "country", country: true },
  { key: "companyLogoUrl", label: "logo", type: "url" },
  { key: "companyTaxNumber", label: "taxNumber" },
  { key: "companyVatNumber", label: "vatNumber" },
  { key: "companyRegistrationNumber", label: "registrationNumber" },
];

export function ProfileEditor({ profile }: { profile: ProfileState }) {
  const { text, form, activeTab, dirty, saving, setField, cancel, save } = profile;
  const company = activeTab === "company";
  if (!form || profile.readOnly) return null;
  if (company && !profile.canEditCompany) return <Notice tone="warn">{text.editRestricted}</Notice>;

  const description = company ? "companyDescription" : "bio";

  return (
    <form onSubmit={event => { event.preventDefault(); void save(); }}>
      {activeTab === "settings" ? <ProfileSettings profile={profile} /> : (
        <fieldset disabled={saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
          {(company ? companyFields : personalFields).map(({ key, label, type, country }) => (
            <label key={key} className="min-w-0">
              <Label>{text[label]}</Label>
              <TextField
                id={`profile-${key}`}
                type={type ?? "text"}
                required={key === "name" || key === "email" || key === "companyName"}
                placeholder={text[label]}
                value={form[key]}
                minLength={country ? 2 : undefined}
                maxLength={country ? 2 : undefined}
                onChange={event => setField(key, country ? event.target.value.toUpperCase() : event.target.value)}
              />
            </label>
          ))}
          <label className="sm:col-span-2">
            <Label>{company ? text.description : text.bio}</Label>
            <TextareaField
              value={form[description]}
              placeholder={company ? text.description : text.bio}
              maxLength={3000}
              onChange={next => setField(description, next)}
            />
          </label>
        </fieldset>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {dirty && (
          <Button type="button" variant="outline" disabled={saving} onClick={() => void cancel()}>
            {text.cancel}
          </Button>
        )}
        <Button type="submit" className="h-10 gap-2" disabled={saving || !dirty}>
          {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? text.saving : text.save}
        </Button>
      </div>
    </form>
  );
}
